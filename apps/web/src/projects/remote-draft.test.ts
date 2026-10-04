import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { canonicalHash, parseLevelV2 } from '@journalocracy/contracts'
import { EditorModel } from '../editor/core/editor-model'
import { BrowserDraft, blankSheet } from '../editor/view/browser-draft'
import { RecoveryStore } from '../editor/core/recovery'
import { RemoteDraft } from './remote-draft'
import { RequestError } from './api'
import type { ServerDraft } from './api'

const id = '7505b2d1-c9a8-4c46-9c7a-6e93d19d8281'
async function record(title = 'Saved stage', revision = 1): Promise<ServerDraft> {
  const document = blankSheet(title)
  return { id, title, document, revision, schemaVersion: 2, contentHash: await canonicalHash(document), archivedAt: null, createdAt: '2026-09-08T00:00:00Z', updatedAt: '2026-09-08T00:00:00Z' }
}
function storage() { const data = new Map<string, string>(); return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value) }, removeItem: (key: string) => { data.delete(key) } } }
function deferred<T>() { let resolve!: (value: T) => void; let reject!: (reason: Error) => void; const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no }); return { promise, resolve, reject } }
const stops: (() => void)[] = []
function open(saved: ServerDraft, options: { store?: RecoveryStore; save?: () => Promise<ServerDraft>; create?: () => Promise<ServerDraft> } = {}) {
  const store = options.store ?? new RecoveryStore(storage(), 'alice', id)
  const draft = new BrowserDraft(store, async action => action(), { document: saved.document as ReturnType<typeof blankSheet>, baseRevision: saved.revision })
  const api = { save: vi.fn(options.save ?? (() => Promise.resolve(saved))), create: vi.fn(options.create ?? (() => Promise.resolve(saved))) }
  const remote = new RemoteDraft('alice', saved, api, draft)
  stops.push(draft.start(), remote.start())
  return { remote, draft, api, store }
}
beforeEach(() => vi.useFakeTimers())
afterEach(() => { for (const stop of stops.splice(0)) stop(); vi.useRealTimers() })
describe('Account map save coordination', () => {
  it('keeps the original server baseline when upgrading moving mechanisms and saves only explicitly', async () => {
    const model = new EditorModel(blankSheet('Saved moving stage'))
    const entityId = model.place('railPlatform', { x: 6, y: 10 })
    const placed = model.getSnapshot().document
    const document = parseLevelV2({ ...placed, entities: placed.entities.map(entity => entity.id === entityId ? { ...entity, definitionVersion: 1, activation: { x: 1, y: 13, width: 5, height: 2 } } : entity) })
    const saved = { ...await record(document.title, 4), document, contentHash: await canonicalHash(document) }
    const { remote, draft, api, store } = open(saved)
    expect(remote.getSnapshot()).toMatchObject({ kind: 'ready', dirty: true, revision: 4 })
    expect(api.save).not.toHaveBeenCalled()
    expect(saved.document.entities[0].definitionVersion).toBe(1)
    await vi.advanceTimersByTimeAsync(250)
    expect(store.load().record?.baseRevision).toBe(4)
    expect(draft.model.undo()).toBe(true)
    expect(remote.getSnapshot().dirty).toBe(false)
    expect(draft.model.redo()).toBe(true)
    const upgraded = draft.model.getSnapshot().document
    api.save.mockResolvedValue({ ...saved, revision: 5, document: upgraded, contentHash: await canonicalHash(upgraded) })
    await remote.save()
    expect(api.save).toHaveBeenCalledWith(id, 4, upgraded)
    expect(remote.getSnapshot()).toMatchObject({ kind: 'ready', dirty: false, revision: 5 })
    expect(await draft.flush()).toBe(true)
    expect(store.load().record).toMatchObject({ baseRevision: 5, document: { entities: [{ definitionVersion: 2, activation: null }] } })
    expect(await canonicalHash(saved.document)).toBe(saved.contentHash)
  })
  it('keeps a stale original recovery conflict after its editable mechanism upgrade', async () => {
    const model = new EditorModel(blankSheet('Recovered moving stage'))
    model.place('railPlatform', { x: 6, y: 10 })
    const placed = model.getSnapshot().document
    const recovered = parseLevelV2({ ...placed, entities: placed.entities.map(entity => ({ ...entity, definitionVersion: 1, activation: { x: 1, y: 13, width: 5, height: 2 } })) })
    const store = new RecoveryStore(storage(), 'alice', id)
    store.save(recovered, 1)
    const { remote, draft, api } = open(await record('Database moving stage', 3), { store })
    expect(draft.model.getSnapshot().document.entities[0]).toMatchObject({ definitionVersion: 2, activation: null })
    expect(remote.getSnapshot()).toMatchObject({ kind: 'conflict', dirty: true, revision: 3 })
    await remote.save()
    expect(api.save).not.toHaveBeenCalled()
    expect(draft.recovered?.document).toEqual(recovered)
  })
  it('correlates a slow save with its submitted document while retaining newer edits and recovery revision', async () => {
    const pending = deferred<ServerDraft>(); const first = await record(); const { remote, draft, store, api } = open(first, { save: () => pending.promise })
    draft.model.setTitle('Submitted'); const saving = remote.save()
    draft.model.setTitle('Newer unsaved title'); await remote.save()
    expect(api.save).toHaveBeenCalledTimes(1)
    pending.resolve(await record('Submitted', 2)); await saving
    expect(remote.getSnapshot()).toMatchObject({ kind: 'ready', revision: 2, dirty: true })
    expect(draft.model.getSnapshot().document.title).toBe('Newer unsaved title')
    expect(await draft.flush()).toBe(true)
    expect(store.load().record).toMatchObject({ baseRevision: 2, document: { title: 'Newer unsaved title' } })
  })
  it('preserves in-memory edits on conflict and never retries by overwriting a newer database revision', async () => {
    const { remote, draft, api } = open(await record(), { save: () => Promise.reject(new RequestError(409, 'DRAFT_CONFLICT', 'Conflict')) })
    draft.model.setTitle('Mine'); await remote.save(); await remote.save()
    expect(remote.getSnapshot()).toMatchObject({ kind: 'conflict', dirty: true, revision: 1 })
    expect(draft.model.getSnapshot().document.title).toBe('Mine'); expect(api.save).toHaveBeenCalledTimes(1)
  })
  it('restores account/project recovery with an explicit conflict when its base is stale', async () => {
    const adapter = storage(); const store = new RecoveryStore(adapter, 'alice', id)
    store.save(blankSheet('Recovered Alice'), 1)
    new RecoveryStore(adapter, 'bob', id).save(blankSheet('Bob'), 20)
    const { remote, draft, api } = open(await record('Database Alice', 3), { store })
    expect(draft.model.getSnapshot().document.title).toBe('Recovered Alice')
    expect(remote.getSnapshot().kind).toBe('conflict'); await remote.save(); expect(api.save).not.toHaveBeenCalled()
    expect(new RecoveryStore(adapter, 'bob', id).load().record?.document.title).toBe('Bob')
  })
  it('ignores a save acknowledgement after account/project disposal', async () => {
    const pending = deferred<ServerDraft>(); const { remote, draft } = open(await record(), { save: () => pending.promise })
    draft.model.setTitle('Submitted'); const saving = remote.save()
    for (const stop of stops.splice(0)) stop()
    pending.resolve(await record('Submitted', 2)); await saving
    expect(remote.getSnapshot().revision).toBe(1)
  })
  it('rejects a mismatched acknowledgement and allows retry after a connection error', async () => {
    const { remote, draft, api } = open(await record(), { save: () => Promise.reject(new RequestError(0, 'CONNECTION_FAILED', 'Offline')) })
    draft.model.setTitle('Mine'); await remote.save()
    expect(remote.getSnapshot()).toMatchObject({ kind: 'error', dirty: true, revision: 1 })
    api.save.mockResolvedValue(await record('Different map', 2)); await remote.save()
    expect(remote.getSnapshot()).toMatchObject({ kind: 'error', dirty: true, revision: 1 })
    expect(draft.model.getSnapshot().document.title).toBe('Mine')
  })
  it('reuses an uncertain create key and keeps later edits when saving a separate copy', async () => {
    const { remote, draft, api } = open(await record(), { create: () => Promise.reject(new Error('Offline')) })
    draft.model.setTitle('Original copy'); await expect(remote.saveCopy()).rejects.toThrow('Offline')
    draft.model.setTitle('Later edit'); api.create.mockResolvedValue(await record('Original copy'))
    await remote.saveCopy()
    expect(api.create.mock.calls[0]).toEqual(api.create.mock.calls[1])
    expect(draft.model.getSnapshot().document.title).toBe('Later edit')
  })
  it('commits focused fields and returns the exact acknowledged revision for continuation', async () => {
    const saved = await record('Committed title', 2)
    const { remote, draft, api } = open(await record(), { save: async () => saved })
    draft.registerInputCommit(() => draft.model.setTitle('Committed title'))
    expect(await remote.saveForContinuation()).toEqual({ revision: 2, contentHash: saved.contentHash })
    expect(api.save).toHaveBeenCalledOnce()
    expect(remote.getSnapshot().dirty).toBe(false)
    expect(remote.matchesConfirmedRevision({ revision: 2, contentHash: saved.contentHash })).toBe(true)
  })
  it('continues a clean draft without inventing a new database revision', async () => {
    const saved = await record(); const { remote, api } = open(saved)
    expect(await remote.saveForContinuation()).toEqual({ revision: 1, contentHash: saved.contentHash })
    expect(api.save).not.toHaveBeenCalled()
  })
  it('stops continuation after edits during saving, including an edit undone to the submitted content', async () => {
    const pending = deferred<ServerDraft>(); const { remote, draft, api } = open(await record(), { save: () => pending.promise })
    draft.model.setTitle('Submitted')
    const continuing = remote.saveForContinuation()
    const rejected = expect(continuing).rejects.toThrow('changed during saving')
    await vi.advanceTimersByTimeAsync(0)
    expect(api.save).toHaveBeenCalledOnce()
    draft.model.setTitle('Later'); draft.model.undo()
    pending.resolve(await record('Submitted', 2))
    await rejected
    expect(draft.model.getSnapshot().document.title).toBe('Submitted')
    expect(remote.getSnapshot().revision).toBe(2)
  })
  it('preserves failed saves and cannot continue after account disposal', async () => {
    const pending = deferred<ServerDraft>(); const { remote, draft } = open(await record(), { save: () => pending.promise })
    draft.model.setTitle('Submitted')
    const continuing = remote.saveForContinuation()
    const rejected = expect(continuing).rejects.toThrow('account or project changed')
    await vi.advanceTimersByTimeAsync(0)
    for (const stop of stops.splice(0)) stop()
    pending.resolve(await record('Submitted', 2)); await rejected
    expect(remote.getSnapshot().revision).toBe(1)
    expect(draft.model.getSnapshot().document.title).toBe('Submitted')
  })
  it('exposes an intentionally selected saved revision while keeping local edits dirty', async () => {
    const saved = await record(); const { remote, draft } = open(saved)
    draft.model.setTitle('Unsaved')
    const confirmed = remote.confirmedRevision()
    expect(confirmed).toEqual({ revision: 1, contentHash: saved.contentHash })
    expect(remote.matchesConfirmedRevision(confirmed)).toBe(false)
    expect(remote.matchesConfirmedRevision(confirmed, false)).toBe(true)
  })
})
