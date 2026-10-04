import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { blankThemeSheet } from '../authoring-policy'
import { EditorModel } from '../core/editor-model'
import { RecoveryStore } from '../core/recovery'
import type { RecoveryRecord } from '../core/recovery'
import { getWebAvailability } from '../web-availability'

export function blankSheet(title = 'Untitled fold'): LevelDocumentV2 {
  return blankThemeSheet(title)
}
export function starterSheet(): LevelDocumentV2 {
  const model = new EditorModel(blankSheet('The first fold'))
  model.paintRectangle({ x: 0, y: 17, width: 32, height: 1 }, { layer: 'terrain', value: 'solid' })
  model.place('playerSpawn', { x: 2, y: 16 }); model.place('goal', { x: 29, y: 16 })
  return model.getSnapshot().document
}
export interface RecoveryStatus { kind: 'saved' | 'pending' | 'error' | 'conflict'; text: string }
export type LocalLock = (action: () => void) => Promise<void>
export interface DraftSeed { document: LevelDocumentV2; baseRevision: number | null; storagePrefix?: string }

/** Browser lifecycle adapter. The document model remains storage-independent. */
export class BrowserDraft {
  readonly model: EditorModel
  readonly recovered: RecoveryRecord | null
  readonly storagePrefix: string
  readonly upgradedMovingMechanisms: boolean
  readonly recoveryBlocked: boolean
  readonly unavailableRecovery: RecoveryRecord | null
  private readonly store: RecoveryStore | null
  private readonly lock: LocalLock | null
  private generation: number | null = null
  private state: RecoveryStatus
  private listeners = new Set<() => void>()
  private inputCommits = new Set<() => void>()
  private timer: ReturnType<typeof setTimeout> | undefined
  private unsubscribe: (() => void) | undefined
  private running = false
  private document: LevelDocumentV2
  private baseRevision: number | null
  constructor(store: RecoveryStore | null, lock: LocalLock | null, seed?: DraftSeed) {
    this.store = store; this.lock = lock
    this.storagePrefix = seed?.storagePrefix ?? DRAFT_STORAGE_PREFIX
    this.baseRevision = seed?.baseRevision ?? null
    let document = seed?.document ?? starterSheet(); let state: RecoveryStatus = { kind: 'pending', text: 'Preparing local recovery…' }
    let recoveredRecord: RecoveryRecord | null = null
    let unavailableRecovery: RecoveryRecord | null = null
    let blocked = !getWebAvailability(document).available
    try {
      if (!store) throw new Error('Browser storage is unavailable. Export a copy to keep your work.')
      const recovered = store.load()
      if (recovered.record) {
        const availability = getWebAvailability(recovered.record.document)
        if (!availability.available) {
          blocked = true
          unavailableRecovery = recovered.record
          state = { kind: 'error', text: `${availability.message} Browser recovery was not applied. Its original copies are preserved; export the unavailable recovery JSON to keep its original map.` }
        } else { recoveredRecord = recovered.record; document = recovered.record.document; this.baseRevision = recovered.record.baseRevision; this.generation = recovered.record.generation; state = { kind: 'saved', text: recovered.damagedSlots ? 'Recovered the previous valid local copy.' : 'Restored from this browser.' } }
      }
      else if (recovered.damagedSlots) state = { kind: 'error', text: 'Local recovery copies are damaged. A fresh sheet is open; import an exported copy if available.' }
    } catch (error) { state = { kind: 'error', text: error instanceof Error ? error.message : 'Local recovery is unavailable.' } }
    this.recovered = recoveredRecord
    this.recoveryBlocked = blocked
    this.unavailableRecovery = unavailableRecovery
    this.model = new EditorModel(document)
    const opened = this.model.getSnapshot().document
    if (!blocked) this.model.upgradeMovingMechanisms()
    this.document = this.model.getSnapshot().document
    this.upgradedMovingMechanisms = this.document !== opened
    // Upgrade only the editable lifetime. Recovery retains its original base
    // revision and the remote save tracker still compares with the server copy.
    if (this.upgradedMovingMechanisms && state.kind !== 'error') state = { kind: 'pending', text: 'Moving mechanisms updated. Preparing local recovery…' }
    this.state = state
  }
  getSnapshot = () => this.state
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener) }
  private status(state: RecoveryStatus) { this.state = state; for (const listener of this.listeners) listener() }
  setBaseRevision(revision: number | null) { this.baseRevision = revision; this.schedule() }
  registerInputCommit(commit: () => void) { this.inputCommits.add(commit); return () => { this.inputCommits.delete(commit) } }
  commitPendingInputs() { for (const commit of this.inputCommits) commit() }
  /** Navigation awaits this; a debounce alone must not lose the last edit. */
  async flush(): Promise<boolean> {
    this.commitPendingInputs()
    clearTimeout(this.timer)
    if (this.state.kind === 'saved') return true
    if (this.recoveryBlocked || !this.store || !this.lock || this.state.kind === 'conflict') return false
    await this.persist()
    return this.state.kind as RecoveryStatus['kind'] === 'saved'
  }
  /** Explicit discard removes only the recovery generation this tab opened. */
  async clearForReload(canClear: () => boolean = () => true): Promise<boolean> {
    if (this.recoveryBlocked || !this.store || !this.lock || this.state.kind === 'conflict') return false
    let cleared = false
    try {
      await this.lock(() => {
        if (!canClear()) return
        if ((this.store!.load().record?.generation ?? null) !== this.generation) { this.externalChange(); return }
        this.store!.clear()
        cleared = true
      })
    } catch { this.status({ kind: 'error', text: 'Could not clear local recovery. Export JSON before closing.' }) }
    if (cleared) { this.running = false; clearTimeout(this.timer); this.unsubscribe?.() }
    return cleared
  }
  start() {
    this.running = true
    this.unsubscribe = this.model.subscribe(() => {
      const next = this.model.getSnapshot().document
      if (next === this.document) return
      this.document = next; this.schedule()
    })
    if (this.state.kind === 'pending') this.schedule()
    return () => { this.running = false; clearTimeout(this.timer); this.unsubscribe?.() }
  }
  /** Called for another window's storage event; no silent last-writer overwrite. */
  externalChange() {
    try {
      if ((this.store?.load().record?.generation ?? null) !== this.generation) {
        clearTimeout(this.timer); this.status({ kind: 'conflict', text: 'This draft changed in another tab. Export your copy, then reload to use the other tab’s version.' })
      }
    } catch { this.status({ kind: 'error', text: 'Cannot read local recovery. Export a copy before closing.' }) }
  }
  private schedule() {
    clearTimeout(this.timer)
    if (this.recoveryBlocked) return
    if (this.state.kind === 'conflict') return
    if (!this.store || !this.lock) { this.status({ kind: 'error', text: 'Safe local recovery is unavailable in this browser. Export JSON to keep your changes.' }); return }
    this.status({ kind: 'pending', text: 'Writing local recovery…' })
    this.timer = setTimeout(() => { void this.persist() }, 200)
  }
  private async persist() {
    const document = this.document
    const baseRevision = this.baseRevision
    try {
      await this.lock!(() => {
        if (!this.running || document !== this.document || baseRevision !== this.baseRevision || this.state.kind === 'conflict') return
        if ((this.store!.load().record?.generation ?? null) !== this.generation) { this.externalChange(); return }
        const record = this.store!.save(document, baseRevision)
        this.generation = record.generation
        this.status({ kind: 'saved', text: 'Recovery copy saved in this browser.' })
      })
    } catch { if (this.running && document === this.document) this.status({ kind: 'error', text: 'Local recovery failed, possibly because storage is full. Export JSON to keep your changes.' }) }
  }
}
export const DRAFT_STORAGE_PREFIX = 'swaybound:recovery:local:workshop:'
export function openBrowserDraft(): BrowserDraft {
  return openScopedDraft('local', 'workshop')
}
export function openScopedDraft(owner: string, project: string, seed?: DraftSeed): BrowserDraft {
  let store: RecoveryStore | null = null
  try { store = new RecoveryStore(window.localStorage, owner, project) } catch { /* Read access can be denied by browser settings. */ }
  const prefix = `swaybound:recovery:${encodeURIComponent(owner)}:${encodeURIComponent(project)}:`
  const lock: LocalLock | null = navigator.locks ? action => navigator.locks.request(owner === 'local' && project === 'workshop' ? 'swaybound-local-workshop' : prefix, () => action()) : null
  return new BrowserDraft(store, lock, seed ? { ...seed, storagePrefix: prefix } : undefined)
}
