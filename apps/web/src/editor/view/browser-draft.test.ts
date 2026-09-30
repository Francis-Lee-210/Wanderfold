import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RecoveryStore } from '../core/recovery'
import { BrowserDraft } from './browser-draft'

function storage() {
  const map = new Map<string, string>()
  return { getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value) }, removeItem: (key: string) => { map.delete(key) } }
}
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())
describe('Browser draft lifecycle', () => {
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
