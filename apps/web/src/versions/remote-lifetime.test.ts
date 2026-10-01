import { afterEach, describe, expect, it, vi } from 'vitest'
import { canonicalHash } from '@journalocracy/contracts'
import { BrowserDraft, blankSheet } from '../editor/view/browser-draft'
import { RecoveryStore } from '../editor/core/recovery'
import { RemoteDraft } from '../projects/remote-draft'
import { ACCESS_CHANGED_EVENT } from '../projects/api'
import type { ServerDraft } from '../projects/api'

const id = '00000000-0000-4000-8000-000000000001'
const stops: (() => void)[] = []
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(yes => { resolve = yes }); return { promise, resolve } }
async function record(revision = 1, title = 'Current map'): Promise<ServerDraft> {
  const document = blankSheet(title)
  return { id, revision, title, document, contentHash: await canonicalHash(document), schemaVersion: 2, archivedAt: null, createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-01T00:00:00Z' }
}
async function setup() {
  const initial = await record(); const save = vi.fn(); const create = vi.fn()
  const draft = new BrowserDraft(new RecoveryStore(localStorage, 'alice', id), async work => work(), { document: blankSheet('Current map'), baseRevision: 1 })
  const remote = new RemoteDraft('alice', initial, { save, create }, draft)
  stops.push(draft.start(), remote.start())
  return { remote, draft, save, create }
}
afterEach(() => { stops.splice(0).forEach(stop => stop()); localStorage.clear() })
describe('saved version editor lifetime', () => {
  it('deduplicates simultaneous Duplicate level clicks', async () => {
    const { remote, create } = await setup(); const pending = deferred<ServerDraft>()
    create.mockReturnValue(pending.promise)
    const first = remote.saveCopy(); const second = remote.saveCopy()
    expect(first).toBe(second); expect(create).toHaveBeenCalledOnce()
    pending.resolve({ ...await record(), id: '00000000-0000-4000-8000-000000000002' })
    expect(await first).toEqual(await second)
  })
  it('invalidates a delayed save immediately when account access changes', async () => {
    const { remote, draft, save } = await setup(); const pending = deferred<ServerDraft>()
    save.mockReturnValue(pending.promise)
    draft.model.setTitle('Unsaved edits')
    const saving = remote.save()
    window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT))
    pending.resolve(await record(2, 'Unsaved edits')); await saving
    expect(remote.getSnapshot()).toMatchObject({ revision: 1, kind: 'conflict', dirty: true })
    expect(draft.model.getSnapshot().document.title).toBe('Unsaved edits')
    expect(await draft.flush()).toBe(true)
  })
})
