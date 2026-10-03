import { useSyncExternalStore } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { canonicalHash, parseLevelV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { EditorModel } from '../editor/core/editor-model'
import { BrowserDraft, blankSheet } from '../editor/view/browser-draft'
import { RecoveryStore } from '../editor/core/recovery'
import { RemoteDraft } from '../projects/remote-draft'
import { ACCESS_CHANGED_EVENT, RequestError } from '../projects/api'
import type { ServerDraft } from '../projects/api'
import { SavedVersionsPanel } from './SavedVersionsPanel'
import { SavedVersionsApi } from './api'
import type { SavedVersion } from './api'

vi.mock('../community/ui', () => ({ MapPreview: ({ document }: { document: LevelDocumentV2 }) => { previewed = document; return <p>Fixed preview: {document.title}</p> } }))
vi.mock('../desktop-playtest', () => ({ DesktopPlaytest: ({ readDocument }: { readDocument: () => LevelDocumentV2 }) => <button onClick={() => { played = readDocument() }}>Play here</button> }))
const id = '00000000-0000-4000-8000-000000000001'; const versionId = '00000000-0000-4000-8000-000000000002'
let played: LevelDocumentV2 | null = null; let previewed: LevelDocumentV2 | null = null
let fixed: SavedVersion; const stops: (() => void)[] = []
const date = '2026-10-01T00:00:00Z'
function deferred<T>() { let resolve!: (value: T) => void; let reject!: (error: Error) => void; const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no }); return { promise, resolve, reject } }
async function record(title = 'Current draft', revision = 2): Promise<ServerDraft> { const document = blankSheet(title); return { id, title, document, revision, schemaVersion: 2, contentHash: await canonicalHash(document), archivedAt: null, createdAt: date, updatedAt: date } }
function legacyRailDocument(title = 'Fixed first draft') {
  const model = new EditorModel(blankSheet(title))
  const railId = model.place('railPlatform', { x: 6, y: 10 })
  const document = model.getSnapshot().document
  return parseLevelV2({ ...document, entities: document.entities.map(entity => entity.id === railId ? { ...entity, definitionVersion: 1, activation: { x: 1, y: 13, width: 5, height: 2 } } : entity) })
}
async function useLegacyFixedVersion() {
  const document = legacyRailDocument()
  const contentHash = await canonicalHash(document)
  fixed = { ...fixed, draftTitle: document.title, document, contentHash }
  vi.mocked(SavedVersionsApi.prototype.list).mockResolvedValue({ versions: [fixed], nextCursor: null })
  vi.mocked(SavedVersionsApi.prototype.get).mockResolvedValue(fixed)
  return { document, contentHash }
}
async function setup(dirty = false, waitForHistory = true, onRestoredHandler?: (draft: ServerDraft) => void) {
  const server = await record()
  const store = new RecoveryStore(localStorage, 'alice', id)
  const draft = new BrowserDraft(store, async work => work(), { document: server.document as LevelDocumentV2, baseRevision: 2 })
  const save = vi.fn(async () => record(draft.model.getSnapshot().document.title, 3))
  const remote = new RemoteDraft('alice', server, { save, create: vi.fn() }, draft)
  stops.push(draft.start(), remote.start())
  if (dirty) draft.model.setTitle('Unsaved edits')
  await draft.flush()
  const onRestored = vi.fn(onRestoredHandler)
  function Harness({ sessionValid = true }: { sessionValid?: boolean }) {
    const sync = useSyncExternalStore(remote.subscribe, remote.getSnapshot)
    return <SavedVersionsPanel remote={remote} sync={sync} sessionValid={sessionValid} onClose={() => {}} returnFocus={() => null} onRestored={onRestored} />
  }
  const view = render(<Harness />)
  if (waitForHistory) {
    await screen.findByRole('button', { name: /First idea/ })
    fireEvent.click(screen.getByRole('button', { name: /First idea/ }))
  }
  return { remote, draft, store, save, onRestored, view, Harness }
}
function openVersionForm() { fireEvent.click(screen.getByRole('button', { name: 'Save a named version' })) }
beforeEach(async () => {
  fixed = { id: versionId, draftId: id, name: 'First idea', notes: '', draftTitle: 'Fixed first draft', document: blankSheet('Fixed first draft'), schemaVersion: 2, sourceRevision: 1, contentHash: await canonicalHash(blankSheet('Fixed first draft')), createdAt: date }
  vi.spyOn(SavedVersionsApi.prototype, 'list').mockResolvedValue({ versions: [fixed], nextCursor: null })
  vi.spyOn(SavedVersionsApi.prototype, 'get').mockResolvedValue(fixed)
})
afterEach(() => { cleanup(); for (const stop of stops.splice(0)) stop(); vi.restoreAllMocks(); localStorage.clear(); sessionStorage.clear(); played = null; previewed = null })

describe('Saved Versions restore safety', () => {
  it('labels loading and empty history and keeps the new-version action available', async () => {
    const page = deferred<{ versions: SavedVersion[]; nextCursor: null }>()
    vi.mocked(SavedVersionsApi.prototype.list).mockReturnValue(page.promise)
    await setup(false, false)
    expect(screen.getByRole('status')).toHaveTextContent('Loading Saved Versions…')
    const heading = screen.getByRole('heading', { name: 'Saved Versions' })
    expect(heading).toHaveFocus()
    expect(screen.queryByRole('region', { name: 'Saved Version actions' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close Saved Versions' })).toBeDisabled()
    await act(async () => { page.resolve({ versions: [], nextCursor: null }) })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText(/No Saved Versions yet/)).toBeInTheDocument()
    expect(screen.getByText(/Your named versions will appear here/)).toBeInTheDocument()
    expect(heading).toHaveFocus()
    expect(screen.queryByRole('region', { name: 'Saved Version actions' })).not.toBeInTheDocument()
    openVersionForm()
    expect(screen.getByLabelText('Version name')).toBeEnabled()
  })
  it('keeps selected actions outside the scroll body and preserves the player across confirmation modes', async () => {
    await setup(true)
    const dialog = screen.getByRole('dialog', { name: 'Saved Versions' })
    const actions = screen.getByRole('region', { name: 'Saved Version actions' })
    expect(actions.tagName).toBe('FOOTER')
    expect(actions.parentElement).toBe(dialog)
    expect(actions.closest('.paper-dialog__body')).toBeNull()
    expect(within(actions).getByText('First idea')).toBeInTheDocument()
    const play = within(actions).getByRole('button', { name: 'Play here' })
    const restore = within(actions).getByRole('button', { name: 'Restore to draft…' })
    expect(play).toBeEnabled()
    expect(restore).toBeEnabled()
    expect(within(actions).getByRole('button', { name: 'Duplicate level' })).toBeEnabled()
    fireEvent.click(restore)
    const confirmation = within(actions).getByRole('region', { name: 'Confirm restore' })
    const cancel = within(confirmation).getByRole('button', { name: 'Cancel restore' })
    expect(cancel).toHaveFocus()
    expect(play.isConnected).toBe(true)
    expect(play).not.toBeVisible()
    expect(within(confirmation).getByRole('button', { name: 'Save backup version, then restore' })).toBeEnabled()
    expect(within(confirmation).getByRole('button', { name: 'Discard unsaved edits and restore' })).toBeEnabled()
    fireEvent.click(cancel)
    expect(restore).toHaveFocus()
    expect(within(actions).queryByRole('region', { name: 'Confirm restore' })).not.toBeInTheDocument()
    expect(within(actions).getByRole('button', { name: 'Play here' })).toBe(play)
  })
  it('keeps footer operations blocked during refresh and after access is lost', async () => {
    const { view, Harness } = await setup()
    const page = deferred<{ versions: SavedVersion[]; nextCursor: null }>()
    vi.mocked(SavedVersionsApi.prototype.list).mockReturnValueOnce(page.promise)
    const restore = vi.spyOn(SavedVersionsApi.prototype, 'restore'), duplicate = vi.spyOn(SavedVersionsApi.prototype, 'duplicate')
    fireEvent.click(screen.getByRole('button', { name: 'Refresh history' }))
    const actions = screen.getByRole('region', { name: 'Saved Version actions' })
    const play = within(actions).getByRole('button', { name: 'Play here' })
    expect(play.closest('.saved-version-playtest')).toHaveAttribute('inert')
    expect(within(actions).getByRole('button', { name: 'Restore to draft…' })).toBeDisabled()
    expect(within(actions).getByRole('button', { name: 'Duplicate level' })).toBeDisabled()
    view.rerender(<Harness sessionValid={false} />)
    view.rerender(<Harness sessionValid />)
    await act(async () => { page.resolve({ versions: [fixed], nextCursor: null }) })
    expect(play.closest('.saved-version-playtest')).toHaveAttribute('inert')
    expect(within(actions).getByRole('button', { name: 'Restore to draft…' })).toBeDisabled()
    expect(within(actions).getByRole('button', { name: 'Duplicate level' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Close Saved Versions' })).toBeEnabled()
    fireEvent.click(within(actions).getByRole('button', { name: 'Restore to draft…' }))
    fireEvent.click(within(actions).getByRole('button', { name: 'Duplicate level' }))
    expect(restore).not.toHaveBeenCalled()
    expect(duplicate).not.toHaveBeenCalled()
  })
  it('reveals restore errors in the scroll body without moving keyboard focus from the footer', async () => {
    const scroll = vi.fn()
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView')
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scroll })
    try {
      vi.spyOn(SavedVersionsApi.prototype, 'restore').mockRejectedValue(new RequestError(0, 'CONNECTION_FAILED', 'Connection lost'))
      await setup()
      fireEvent.click(screen.getByRole('button', { name: 'Restore to draft…' }))
      const confirm = screen.getByRole('button', { name: 'Confirm restore' })
      confirm.focus()
      fireEvent.click(confirm)
      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('Connection lost')
      expect(scroll).toHaveBeenCalledWith({ block: 'nearest' })
      expect(scroll.mock.contexts.at(-1)).toBe(alert)
      expect(confirm).toHaveFocus()
      expect(confirm).toHaveTextContent('Retry restore')
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', original)
      else Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
    }
  })
  it('makes a failed history load explicit and refreshes without losing form input', async () => {
    vi.mocked(SavedVersionsApi.prototype.list).mockRejectedValueOnce(new Error('History is unavailable.'))
    await setup(false, false)
    await screen.findByRole('alert')
    expect(screen.getByRole('alert')).toHaveTextContent('History is unavailable.')
    expect(screen.queryByText('Loading Saved Versions…')).not.toBeInTheDocument()
    openVersionForm()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh history' }))
    await screen.findByRole('button', { name: /First idea/ })
    fireEvent.change(screen.getByLabelText('Version name'), { target: { value: 'After reconnecting' } })
    fireEvent.click(screen.getByRole('button', { name: 'Refresh history' }))
    await waitFor(() => expect(screen.getByLabelText('Version name')).toBeEnabled())
    expect(screen.getByLabelText('Version name')).toHaveValue('After reconnecting')
  })
  it('starts with history and a fixed preview, then preserves unfinished form input when collapsed', async () => {
    await setup()
    expect(screen.getByText('Fixed preview: Fixed first draft')).toBeInTheDocument()
    expect(screen.queryByLabelText('Version name')).not.toBeInTheDocument()
    const identity = within(screen.getByRole('region', { name: 'Saved Version preview' })).getByText('Version identity').closest('details')!
    expect(identity.open).toBe(false)
    expect(identity).toHaveTextContent(versionId)
    openVersionForm()
    fireEvent.change(screen.getByLabelText('Version name'), { target: { value: '  ' } })
    fireEvent.change(screen.getByLabelText('Notes (optional)'), { target: { value: 'Keep these notes' } })
    expect(screen.getByRole('button', { name: 'Save version' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Hide version form' }))
    openVersionForm()
    expect(screen.getByLabelText('Version name')).toHaveValue('  ')
    expect(screen.getByLabelText('Notes (optional)')).toHaveValue('Keep these notes')
  })
  it('keeps the version form and selected fixed map when contextual help closes first', async () => {
    const { draft } = await setup()
    const before = draft.model.getSnapshot()
    openVersionForm()
    fireEvent.change(screen.getByLabelText('Version name'), { target: { value: 'Still composing' } })
    const trigger = screen.getByRole('button', { name: 'Help: Saved Versions' })
    fireEvent.click(trigger)
    expect(screen.getByRole('heading', { name: 'Keep your Working Draft' })).toBeInTheDocument()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(screen.queryByRole('complementary', { name: 'Contextual guide' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Saved Versions' })).toBeInTheDocument()
    expect(screen.getByLabelText('Version name')).toHaveValue('Still composing')
    expect(screen.getByText('Fixed preview: Fixed first draft')).toBeInTheDocument()
    expect(draft.model.getSnapshot()).toBe(before)
    expect(trigger).toHaveFocus()
  })
  it('captures the clean saved revision once when Save version is clicked twice', async () => {
    const capturing = vi.spyOn(SavedVersionsApi.prototype, 'capture').mockResolvedValue({ ...fixed, name: 'Named second version', sourceRevision: 2 })
    await setup()
    openVersionForm()
    fireEvent.change(screen.getByLabelText('Version name'), { target: { value: 'Named second version' } })
    fireEvent.change(screen.getByLabelText('Notes (optional)'), { target: { value: 'Optional author notes' } })
    const button = screen.getByRole('button', { name: 'Save version' })
    fireEvent.click(button); fireEvent.click(button)
    await screen.findByText('Saved “Named second version” from revision 2. Later edits cannot change it.')
    expect(capturing).toHaveBeenCalledOnce()
    expect(capturing).toHaveBeenCalledWith(id, expect.objectContaining({ expectedRevision: 2, name: 'Named second version', notes: 'Optional author notes' }))
  })
  it('keeps the name and notes and retries the original uncertain capture', async () => {
    const capturing = vi.spyOn(SavedVersionsApi.prototype, 'capture').mockRejectedValueOnce(new RequestError(0, 'CONNECTION_FAILED', 'Connection lost')).mockResolvedValue({ ...fixed, name: 'A fixed idea', notes: 'Keep these notes', sourceRevision: 2 })
    await setup()
    openVersionForm()
    fireEvent.change(screen.getByLabelText('Version name'), { target: { value: 'A fixed idea' } })
    fireEvent.change(screen.getByLabelText('Notes (optional)'), { target: { value: 'Keep these notes' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save version' }))
    await screen.findByRole('alert')
    expect(screen.getByLabelText('Version name')).toHaveValue('A fixed idea')
    expect(screen.getByLabelText('Notes (optional)')).toHaveValue('Keep these notes')
    expect(screen.getByLabelText('Version name')).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Retry Save version' }))
    await screen.findByText('Saved “A fixed idea” from revision 2. Later edits cannot change it.')
    expect(capturing.mock.calls[0][1]).toEqual(capturing.mock.calls[1][1])
    expect(screen.queryByLabelText('Version name')).not.toBeInTheDocument()
  })
  it('previews and plays the fixed copy while cancelling dirty restore changes nothing', async () => {
    const restoring = vi.spyOn(SavedVersionsApi.prototype, 'restore')
    const { draft, store, onRestored } = await setup(true)
    expect(screen.getByText('Fixed preview: Fixed first draft')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Tile thumbnail: First idea' }).querySelectorAll('path')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Play here' }))
    expect(played).toEqual(fixed.document)
    fireEvent.click(screen.getByRole('button', { name: 'Restore to draft…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel restore' }))
    expect(restoring).not.toHaveBeenCalled(); expect(onRestored).not.toHaveBeenCalled()
    expect(draft.model.getSnapshot().document.title).toBe('Unsaved edits')
    expect(store.load().record?.document.title).toBe('Unsaved edits')
    openVersionForm()
    expect(screen.getByRole('button', { name: 'Save version' })).toBeDisabled()
  })
  it('keeps a legacy moving-mechanism Saved Version raw in preview, play and its immutable hash', async () => {
    const { document, contentHash } = await useLegacyFixedVersion()
    const { draft } = await setup()
    const preview = screen.getByRole('region', { name: 'Saved Version preview' })
    expect(preview).toHaveTextContent('Fixed preview: Fixed first draft')
    expect(previewed).toEqual(document)
    expect(previewed?.entities[0]).toMatchObject({ kind: 'railPlatform', definitionVersion: 1, activation: { x: 1, y: 13, width: 5, height: 2 } })

    const identity = within(preview).getByText('Version identity').closest('details')!
    fireEvent.click(within(identity).getByText('Version identity'))
    expect(identity).toHaveTextContent(versionId)
    expect(identity).toHaveTextContent(contentHash)
    fireEvent.click(screen.getByRole('button', { name: 'Play here' }))
    expect(played).toBe(document)
    expect(played?.entities[0]).toMatchObject({ definitionVersion: 1, activation: { x: 1, y: 13, width: 5, height: 2 } })
    expect(await canonicalHash(played!)).toBe(contentHash)
    expect(await canonicalHash(fixed.document)).toBe(contentHash)
    expect(draft.model.getSnapshot().document.entities).toEqual([])
  })
  it('acknowledges the exact old restore, then opens one dirty and undoable editable upgrade', async () => {
    const { document, contentHash } = await useLegacyFixedVersion()
    const restored: ServerDraft = { ...await record(document.title, 3), document, schemaVersion: 2, contentHash }
    const restoring = vi.spyOn(SavedVersionsApi.prototype, 'restore').mockResolvedValue(restored)
    const current = vi.spyOn(SavedVersionsApi.prototype, 'current').mockResolvedValue(restored)
    let editableDraft!: BrowserDraft
    let editableRemote!: RemoteDraft
    const save = vi.fn(async () => restored)
    const { onRestored } = await setup(false, true, serverSnapshot => {
      const store = new RecoveryStore(localStorage, 'alice', id)
      editableDraft = new BrowserDraft(store, async work => work(), { document: serverSnapshot.document as LevelDocumentV2, baseRevision: serverSnapshot.revision })
      editableRemote = new RemoteDraft('alice', serverSnapshot, { save, create: vi.fn() }, editableDraft)
      stops.push(editableDraft.start(), editableRemote.start())
    })

    fireEvent.click(screen.getByRole('button', { name: 'Restore to draft…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm restore' }))
    await waitFor(() => expect(onRestored).toHaveBeenCalledOnce())
    expect(restoring).toHaveBeenCalledWith(id, fixed, expect.objectContaining({ expectedRevision: 2 }))
    expect(current).toHaveBeenCalledWith(id)
    expect(onRestored).toHaveBeenCalledWith(restored)
    const acknowledged = onRestored.mock.calls[0][0]
    expect(acknowledged).toBe(restored)
    expect(acknowledged.document).toBe(document)
    expect(acknowledged.contentHash).toBe(contentHash)
    expect(await canonicalHash(acknowledged.document)).toBe(acknowledged.contentHash)
    expect((acknowledged.document as LevelDocumentV2).entities[0]).toMatchObject({ definitionVersion: 1, activation: { x: 1, y: 13, width: 5, height: 2 } })

    expect(editableDraft.upgradedMovingMechanisms).toBe(true)
    const editable = editableDraft.model.getSnapshot()
    expect(editable.undoLabel).toBe('Update moving mechanisms')
    expect(editable.document.entities[0]).toMatchObject({ definitionVersion: 2, activation: null })
    expect(editableRemote.getSnapshot()).toMatchObject({ kind: 'ready', dirty: true, revision: restored.revision })
    expect(save).not.toHaveBeenCalled()

    expect(editableDraft.model.undo()).toBe(true)
    expect(editableDraft.model.getSnapshot().document).toEqual(document)
    expect(editableRemote.getSnapshot().dirty).toBe(false)
    expect(editableDraft.model.undo()).toBe(false)
    expect(editableDraft.model.redo()).toBe(true)
    expect(editableDraft.model.getSnapshot().document.entities[0]).toMatchObject({ definitionVersion: 2, activation: null })
    expect(editableRemote.getSnapshot().dirty).toBe(true)
    expect(save).not.toHaveBeenCalled()
  })
  it('keeps local recovery until both the restore acknowledgement and current draft read succeed', async () => {
    const pending = deferred<ServerDraft>(); const restored = await record('Fixed first draft', 3)
    const restoring = vi.spyOn(SavedVersionsApi.prototype, 'restore').mockReturnValue(pending.promise)
    vi.spyOn(SavedVersionsApi.prototype, 'current').mockResolvedValue(restored)
    const { store, onRestored } = await setup(true)
    fireEvent.click(screen.getByRole('button', { name: 'Restore to draft…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard unsaved edits and restore' }))
    await waitFor(() => expect(restoring).toHaveBeenCalledOnce())
    expect(screen.getByRole('button', { name: 'Cancel restore' })).toBeDisabled()
    expect(store.load().record?.document.title).toBe('Unsaved edits')
    await act(async () => { pending.resolve(restored) })
    await waitFor(() => expect(onRestored).toHaveBeenCalledWith(restored))
    expect(store.load().record).toBeNull()
  })
  it('preserves editor and recovery after a revision conflict', async () => {
    vi.spyOn(SavedVersionsApi.prototype, 'restore').mockRejectedValue(new RequestError(409, 'DRAFT_CONFLICT', 'The Working Draft changed.'))
    const { draft, store, onRestored, remote } = await setup(true)
    fireEvent.click(screen.getByRole('button', { name: 'Restore to draft…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard unsaved edits and restore' }))
    expect(await screen.findByText('The Working Draft changed.')).toBeInTheDocument()
    expect(store.load().record?.document.title).toBe('Unsaved edits'); expect(draft.model.getSnapshot().document.title).toBe('Unsaved edits')
    expect(remote.getSnapshot().kind).toBe('conflict'); expect(onRestored).not.toHaveBeenCalled()
  })
  it('blocks restoration when browser recovery cannot be flushed', async () => {
    const restoring = vi.spyOn(SavedVersionsApi.prototype, 'restore')
    const { draft, store } = await setup(true)
    vi.spyOn(draft, 'flush').mockResolvedValue(false)
    fireEvent.click(screen.getByRole('button', { name: 'Restore to draft…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard unsaved edits and restore' }))
    expect(await screen.findByText(/Browser recovery could not safely preserve/)).toBeInTheDocument()
    expect(restoring).not.toHaveBeenCalled(); expect(store.load().record?.document.title).toBe('Unsaved edits')
  })
  it('captures a durable named backup of unsaved edits before restoring', async () => {
    const restoring = vi.spyOn(SavedVersionsApi.prototype, 'restore').mockResolvedValue(await record('Fixed first draft', 4))
    vi.spyOn(SavedVersionsApi.prototype, 'current').mockResolvedValue(await record('Fixed first draft', 4))
    const backup = { ...fixed, id: '00000000-0000-4000-8000-000000000003', name: 'Before restoring First idea', sourceRevision: 3, document: blankSheet('Unsaved edits') }
    const capturing = vi.spyOn(SavedVersionsApi.prototype, 'capture').mockResolvedValue(backup)
    const { save, onRestored } = await setup(true)
    fireEvent.click(screen.getByRole('button', { name: 'Restore to draft…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save backup version, then restore' }))
    await waitFor(() => expect(onRestored).toHaveBeenCalledOnce())
    expect(save).toHaveBeenCalledOnce()
    expect(capturing).toHaveBeenCalledWith(id, expect.objectContaining({ expectedRevision: 3, name: 'Before restoring First idea' }))
    expect(restoring).toHaveBeenCalledWith(id, fixed, expect.objectContaining({ expectedRevision: 3 }))
    expect(capturing.mock.invocationCallOrder[0]).toBeLessThan(restoring.mock.invocationCallOrder[0])
  })
  it('retries an uncertain restore with the same request and rejects a newer current revision', async () => {
    const restoring = vi.spyOn(SavedVersionsApi.prototype, 'restore').mockRejectedValueOnce(new RequestError(0, 'CONNECTION_FAILED', 'Connection lost')).mockResolvedValue(await record('Fixed first draft', 3))
    vi.spyOn(SavedVersionsApi.prototype, 'current').mockResolvedValue(await record('Another tab saved', 4))
    const { store, onRestored } = await setup(true)
    fireEvent.click(screen.getByRole('button', { name: 'Restore to draft…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard unsaved edits and restore' }))
    await screen.findByText('Connection lost')
    fireEvent.click(screen.getByRole('button', { name: 'Retry restore' }))
    await screen.findByText(/a newer database revision exists/)
    expect(restoring.mock.calls[0][2]).toEqual(restoring.mock.calls[1][2])
    expect(store.load().record?.document.title).toBe('Unsaved edits'); expect(onRestored).not.toHaveBeenCalled()
  })
  it.each(['prop', 'event'])('ignores a late restore response after session invalidation by %s', async method => {
    const pending = deferred<ServerDraft>(); const restoring = vi.spyOn(SavedVersionsApi.prototype, 'restore').mockReturnValue(pending.promise)
    const current = vi.spyOn(SavedVersionsApi.prototype, 'current')
    const { store, onRestored, view, Harness } = await setup(true)
    fireEvent.click(screen.getByRole('button', { name: 'Restore to draft…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard unsaved edits and restore' }))
    await waitFor(() => expect(restoring).toHaveBeenCalledOnce())
    if (method === 'prop') { view.rerender(<Harness sessionValid={false} />); view.rerender(<Harness sessionValid />) }
    else act(() => { window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT)) })
    await act(async () => { pending.resolve(await record('Fixed first draft', 3)) })
    expect(onRestored).not.toHaveBeenCalled(); expect(current).not.toHaveBeenCalled(); expect(store.load().record?.document.title).toBe('Unsaved edits')
  })
  it('does not clear recovery when the lifetime changes while a storage lock is queued', async () => {
    const store = new RecoveryStore(localStorage, 'alice', id)
    let delayed = false
    let allowed = true
    let unlock!: () => void
    const draft = new BrowserDraft(store, work => delayed ? new Promise(resolve => { unlock = () => { work(); resolve() } }) : Promise.resolve(work()), { document: blankSheet('Unsaved edits'), baseRevision: 2 })
    stops.push(draft.start())
    await draft.flush()
    delayed = true
    const clear = draft.clearForReload(() => allowed)
    allowed = false; unlock()
    expect(await clear).toBe(false); expect(store.load().record?.document.title).toBe('Unsaved edits')
  })
})
