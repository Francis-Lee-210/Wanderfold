import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseLevelV2 } from '@journalocracy/contracts'
import { EditorModel } from '../core/editor-model'
import { RecoveryStore } from '../core/recovery'
import { BrowserDraft, blankSheet } from './browser-draft'

function legacyMovingSheet() {
  const model = new EditorModel(blankSheet('Legacy moving stage'))
  const id = model.place('railPlatform', { x: 6, y: 10 })
  const document = model.getSnapshot().document
  return parseLevelV2({ ...document, entities: document.entities.map(entity => entity.id === id ? { ...entity, definitionVersion: 1, activation: { x: 1, y: 13, width: 5, height: 2 } } : entity) })
}

function storage() {
  const map = new Map<string, string>()
  return { getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value) }, removeItem: (key: string) => { map.delete(key) } }
}
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())
describe('Browser draft lifecycle', () => {
  it('upgrades an editable seed once, preserves its original undo state and writes recovery without an extra edit', async () => {
    const original = legacyMovingSheet()
    const store = new RecoveryStore(storage(), 'alice', 'moving')
    const draft = new BrowserDraft(store, async action => action(), { document: original, baseRevision: 9 })
    expect(draft.upgradedMovingMechanisms).toBe(true)
    expect(draft.getSnapshot().kind).toBe('pending')
    expect(draft.model.getSnapshot().document.entities[0]).toMatchObject({ definitionVersion: 2, activation: null })
    expect(original.entities[0].activation).toEqual({ x: 1, y: 13, width: 5, height: 2 })
    const stop = draft.start()
    await vi.advanceTimersByTimeAsync(250)
    expect(store.load().record).toMatchObject({ baseRevision: 9, document: { entities: [{ definitionVersion: 2, activation: null }] } })
    expect(draft.model.undo()).toBe(true)
    expect(draft.model.getSnapshot().document).toEqual(original)
    await vi.advanceTimersByTimeAsync(250)
    expect(draft.model.getSnapshot().undoLabel).toBeNull()
    expect(store.load().record?.document).toEqual(original)
    expect(draft.model.redo()).toBe(true)
    expect(await draft.flush()).toBe(true)
    expect(store.load().record?.document.entities[0].definitionVersion).toBe(2)
    stop()
  })
  it('upgrades the selected recovery copy while retaining its old base revision and receipt', async () => {
    const original = legacyMovingSheet()
    const store = new RecoveryStore(storage(), 'alice', 'moving')
    const recovery = store.save(original, 3)
    const draft = new BrowserDraft(store, async action => action(), { document: blankSheet('Newer database'), baseRevision: 8 })
    expect(draft.recovered).toEqual(recovery)
    expect(draft.recovered?.document.entities[0].definitionVersion).toBe(1)
    const stop = draft.start()
    await vi.advanceTimersByTimeAsync(250)
    expect(store.load().record).toMatchObject({ generation: recovery.generation + 1, baseRevision: 3, document: { title: original.title, entities: [{ definitionVersion: 2, activation: null }] } })
    stop()
  })
  it('does not add history or rewrite an already upgraded recovery copy', async () => {
    const original = legacyMovingSheet()
    const current = parseLevelV2({ ...original, entities: original.entities.map(entity => ({ ...entity, definitionVersion: 2, activation: null })) })
    const store = new RecoveryStore(storage(), 'alice', 'moving')
    const recovery = store.save(current, 3)
    const draft = new BrowserDraft(store, async action => action(), { document: current, baseRevision: 3 })
    const stop = draft.start()
    await vi.advanceTimersByTimeAsync(250)
    expect(draft.upgradedMovingMechanisms).toBe(false)
    expect(draft.model.getSnapshot().undoLabel).toBeNull()
    expect(draft.getSnapshot().kind).toBe('saved')
    expect(store.load().record).toEqual(recovery)
    stop()
  })
  it('clears only the opened recovery generation on explicit reload', async () => {
    const store = new RecoveryStore(storage(), 'alice', 'map')
    const first = new BrowserDraft(store, async action => action()); const stop = first.start()
    first.model.setTitle('Mine'); expect(await first.flush()).toBe(true)
    const second = new BrowserDraft(store, async action => action()); const stopSecond = second.start()
    first.model.setTitle('Another tab'); expect(await first.flush()).toBe(true)
    expect(await second.clearForReload()).toBe(false)
    expect(store.load().record?.document.title).toBe('Another tab')
    expect(await first.clearForReload()).toBe(true)
    expect(store.load().record).toBeNull()
    stop(); stopSecond()
  })
  it('detects another writer inside the exclusive lock and preserves both the local edits and stored copy', async () => {
    const store = new RecoveryStore(storage(), 'local', 'workshop')
    const first = new BrowserDraft(store, async action => action()); const stopFirst = first.start()
    await vi.advanceTimersByTimeAsync(250)
    const second = new BrowserDraft(store, async action => action()); const stopSecond = second.start()
    first.model.setTitle('First tab'); await vi.advanceTimersByTimeAsync(250)
    second.model.setTitle('Second tab'); await vi.advanceTimersByTimeAsync(250)
    expect(second.getSnapshot().kind).toBe('conflict')
    expect(second.model.getSnapshot().document.title).toBe('Second tab')
    expect(store.load().record!.document.title).toBe('First tab')
    second.model.setTitle('Still mine'); await vi.advanceTimersByTimeAsync(250)
    expect(store.load().record!.document.title).toBe('First tab')
    stopFirst(); stopSecond()
  })
  it('does not let an old queued lock callback overwrite a newer edit or write after disposal', async () => {
    const store = new RecoveryStore(storage(), 'local', 'workshop'); const callbacks: (() => void)[] = []
    const draft = new BrowserDraft(store, action => new Promise(resolve => { callbacks.push(() => { action(); resolve() }) })); const stop = draft.start()
    await vi.advanceTimersByTimeAsync(250); draft.model.setTitle('Newer'); callbacks.shift()!()
    expect(store.load().record).toBeNull()
    await vi.advanceTimersByTimeAsync(250); stop(); callbacks.shift()!()
    expect(store.load().record).toBeNull()
  })
  it('reports write failures and missing lock support without claiming changes are saved', async () => {
    const adapter = storage(); const store = new RecoveryStore(adapter, 'local', 'workshop')
    const draft = new BrowserDraft(store, async action => action()); const stop = draft.start()
    adapter.setItem = () => { throw new Error('quota') }
    await vi.advanceTimersByTimeAsync(250); expect(draft.getSnapshot().kind).toBe('error')
    expect(store.load().record).toBeNull(); stop()
    const unavailable = new BrowserDraft(store, null); const close = unavailable.start()
    unavailable.model.setTitle('Unsaved'); expect(unavailable.getSnapshot().kind).toBe('error'); close()
  })
})
