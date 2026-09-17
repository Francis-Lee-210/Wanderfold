import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { canonicalHash } from '@journalocracy/contracts'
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
})
