import { canonicalJson, upgradeV1ToV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { SaveTracker } from '../editor/core/save-tracker'
import { openScopedDraft } from '../editor/view/browser-draft'
import type { BrowserDraft } from '../editor/view/browser-draft'
import { ACCESS_CHANGED_EVENT, errorMessage, RequestError } from './api'
import type { LocalApi, ServerDraft } from './api'
import { assertWebAvailable } from '../editor/web-availability'

export interface SyncState { kind: 'ready' | 'saving' | 'conflict' | 'error'; text: string; dirty: boolean; revision: number }
export interface SavedDraftRevision { revision: number; contentHash: string }
const editable = (record: ServerDraft) => record.document.schemaVersion === 2 ? record.document : upgradeV1ToV2(record.document, record.title)

/** One account + one project lifetime. Late responses cannot update a new editor. */
export class RemoteDraft {
  readonly draft: BrowserDraft
  readonly owner: string
  private record: ServerDraft
  private api: Pick<LocalApi, 'save' | 'create'>
  private tracker: SaveTracker
  private state: SyncState
  private listeners = new Set<() => void>()
  private active = false
  private generation = 0
  private originalIsV1: boolean
  private copying: Promise<ServerDraft> | null = null
  private copyAttempt: { document: LevelDocumentV2; requestId: string } | null = null
  constructor(owner: string, record: ServerDraft, api: Pick<LocalApi, 'save' | 'create'>, draft?: BrowserDraft) {
    assertWebAvailable(record.document)
    this.owner = owner; this.record = record; this.api = api
    const document = editable(record)
    this.draft = draft ?? openScopedDraft(owner, record.id, { document, baseRevision: record.revision })
    this.tracker = new SaveTracker(document, record.revision)
    this.originalIsV1 = record.schemaVersion === 1
    const recovered = this.draft.recovered
    const stale = recovered !== null && recovered.baseRevision !== record.revision && canonicalJson(recovered.document) !== canonicalJson(document)
    this.state = { kind: stale || record.archivedAt ? 'conflict' : 'ready', text: record.archivedAt ? 'This map is archived. Restore it from My stages, or duplicate this level.' : stale ? `Recovered edits are based on revision ${recovered.baseRevision ?? 'unknown'}; the database is at revision ${record.revision}. Save a copy to keep both versions.` : this.originalIsV1 ? 'V1 opened as an editable V2 copy. Save explicitly to upgrade this draft.' : this.draft.upgradedMovingMechanisms ? `Database revision ${record.revision} · Moving mechanisms updated in this draft. Save draft to keep the update.` : `Database revision ${record.revision}`, dirty: this.isDirty(), revision: record.revision }
  }
  get id() { return this.record.id }
  requireReload(text: string) { if (this.active) this.update({ kind: 'conflict', text }) }
  getSnapshot = () => this.state
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener) }
  private isDirty() { return this.originalIsV1 || this.tracker.isDirty(this.draft.model.getSnapshot().document) }
  private update(state: Partial<SyncState> = {}) { this.state = { ...this.state, ...state, dirty: this.isDirty() }; for (const listener of this.listeners) listener() }
  start() {
    this.active = true
    if (this.state.kind === 'saving') this.update({ kind: 'conflict', text: 'A save was interrupted by an account change. Reload the database revision before saving again.' })
    if (this.state.kind !== 'conflict' && this.draft.recovered && this.draft.recovered.baseRevision !== this.record.revision) this.draft.setBaseRevision(this.record.revision)
    const stop = this.draft.model.subscribe(() => this.update())
    const invalidate = () => { this.active = false; this.generation++; this.update({ kind: 'conflict', text: 'The account session changed. Check account access and reload before saving.' }) }
    window.addEventListener(ACCESS_CHANGED_EVENT, invalidate)
    return () => { this.active = false; this.generation++; stop(); window.removeEventListener(ACCESS_CHANGED_EVENT, invalidate) }
  }
  async save() {
    if (!this.active || this.state.kind === 'saving' || this.state.kind === 'conflict' || !this.isDirty()) return
    const generation = this.generation; const ticket = this.tracker.begin(this.draft.model.getSnapshot().document)
    this.update({ kind: 'saving', text: `Saving changes based on revision ${ticket.expectedRevision}…` })
    try {
      const result = await this.api.save(this.id, ticket.expectedRevision!, ticket.document)
      if (!this.active || generation !== this.generation) return
      if (result.id !== this.id || result.revision !== ticket.expectedRevision! + 1 || result.archivedAt || canonicalJson(result.document) !== canonicalJson(ticket.document)) throw new Error('The server did not acknowledge the submitted map. Your current edits are still here.')
      this.tracker.acknowledge(ticket.sequence, result.revision); this.record = result; this.originalIsV1 = false
      this.draft.setBaseRevision(result.revision)
      this.update({ kind: 'ready', revision: result.revision, text: `Saved to ${import.meta.env.PROD ? 'the database' : 'the local database'} · revision ${result.revision}` })
    } catch (error) {
      if (!this.active || generation !== this.generation) return
      this.tracker.fail(ticket.sequence)
      this.update({ kind: error instanceof RequestError && [404, 409].includes(error.status) ? 'conflict' : 'error', text: error instanceof RequestError && error.code === 'DRAFT_CONFLICT' ? 'The database changed while you were editing. Your edits are preserved. Duplicate level, or reload the database version.' : errorMessage(error) })
    }
  }
  /** Only an acknowledged, unchanged editor revision may continue into capture.
   * A browser-storage error is reported separately from a successful server save;
   * an ownership conflict must stop this flow before any server write. */
  async saveForContinuation(): Promise<SavedDraftRevision> {
    this.draft.commitPendingInputs()
    const generation = this.generation
    const localRevision = this.draft.model.getSnapshot().revision
    const current = () => this.active && generation === this.generation
    const unchanged = () => this.draft.model.getSnapshot().revision === localRevision
    if (!current() || this.state.kind === 'saving' || this.state.kind === 'conflict') throw new Error(this.state.kind === 'saving' ? 'Wait for the current draft save to finish before continuing.' : this.state.text)
    await this.draft.flush()
    if (!current()) throw new Error('The account or project changed. Reopen this panel before continuing.')
    if (!unchanged()) throw new Error('The draft changed while preparing the save. Your edits are preserved; try again to include them.')
    if (this.draft.getSnapshot().kind === 'conflict') throw new Error('Another tab changed browser recovery. Resolve the conflict before saving and continuing.')
    await this.save()
    if (!current()) throw new Error('The account or project changed. Reopen this panel before continuing.')
    if (!unchanged() || this.isDirty()) throw new Error(this.state.kind === 'ready' ? 'The draft changed during saving. Your new edits are preserved; save again before creating a fixed version.' : this.state.text)
    return this.confirmedRevision()
  }
  /** The deliberately chosen saved revision can be used while local edits remain. */
  confirmedRevision(): SavedDraftRevision {
    if (!this.active || this.state.kind !== 'ready' || this.draft.getSnapshot().kind === 'conflict') throw new Error(this.state.text || 'Resolve the draft save state before continuing.')
    return { revision: this.record.revision, contentHash: this.record.contentHash }
  }
  matchesConfirmedRevision(saved: SavedDraftRevision, requireClean = true): boolean {
    return this.active && this.state.kind === 'ready' && this.record.revision === saved.revision && this.record.contentHash === saved.contentHash && this.draft.getSnapshot().kind !== 'conflict' && (!requireClean || !this.isDirty())
  }
  /** A failed create retains its key/content so retry cannot create duplicates. */
  saveCopy(): Promise<ServerDraft> {
    if (this.copying) return this.copying
    this.copying = this.copyOnce().finally(() => { this.copying = null })
    return this.copying
  }
  private async copyOnce(): Promise<ServerDraft> {
    if (!this.active || this.state.kind === 'saving') throw new Error('Check the active account before duplicating this level.')
    const generation = this.generation
    if (!this.copyAttempt) this.copyAttempt = { document: this.draft.model.getSnapshot().document, requestId: crypto.randomUUID() }
    const attempt = this.copyAttempt
    const result = await this.api.create(attempt.document, attempt.requestId)
    if (!this.active || generation !== this.generation) throw new Error('The account or project changed. Any completed copy remains in its owner’s My stages.')
    if (canonicalJson(result.document) !== canonicalJson(attempt.document)) throw new Error('The new copy did not match the submitted map.')
    this.copyAttempt = null
    return result
  }
}
