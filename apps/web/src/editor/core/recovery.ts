import { canonicalJson, parseLevelV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'

export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}
export interface RecoveryRecord {
  readonly version: 1
  readonly owner: string
  readonly project: string
  readonly generation: number
  readonly savedAt: number
  readonly baseRevision: number | null
  readonly document: LevelDocumentV2
}
export interface RecoveryResult { readonly record: RecoveryRecord | null; readonly damagedSlots: number }

/** Two alternating local copies; this never claims to save to the server. */
export class RecoveryStore {
  private readonly storage: KeyValueStorage
  private readonly owner: string
  private readonly project: string
  private readonly prefix: string
  constructor(storage: KeyValueStorage, owner: string, project: string) {
    this.storage = storage; this.owner = owner; this.project = project
    this.prefix = `swaybound:recovery:${encodeURIComponent(owner)}:${encodeURIComponent(project)}`
  }
  load(): RecoveryResult {
    const records: RecoveryRecord[] = []; let damagedSlots = 0
    for (let slot = 0; slot < 2; slot++) {
      const text = this.storage.getItem(`${this.prefix}:${slot}`)
      if (text === null) continue
      try {
        if (text.length > 600000) throw new Error('Recovery file is too large.')
        const record = JSON.parse(text) as RecoveryRecord
        if (Object.keys(record).some(key => !['version', 'owner', 'project', 'generation', 'savedAt', 'baseRevision', 'document'].includes(key))) throw new Error('Unknown recovery fields.')
        if (record.version !== 1 || record.owner !== this.owner || record.project !== this.project || !Number.isSafeInteger(record.generation) || record.generation < 0 || !Number.isFinite(record.savedAt) || (record.baseRevision !== null && (!Number.isSafeInteger(record.baseRevision) || record.baseRevision < 0))) throw new Error('Invalid recovery metadata.')
        const document = parseLevelV2(record.document)
        records.push({ ...record, document })
      } catch { damagedSlots++ }
    }
    records.sort((a, b) => b.generation - a.generation)
    return { record: records[0] ?? null, damagedSlots }
  }
  save(document: LevelDocumentV2, baseRevision: number | null, now = Date.now()): RecoveryRecord {
    if (baseRevision !== null && (!Number.isSafeInteger(baseRevision) || baseRevision < 0)) throw new Error('Invalid server revision.')
    const previous = this.load().record
    const generation = (previous?.generation ?? -1) + 1
    if (!Number.isSafeInteger(generation) || !Number.isFinite(now) || now < 0) throw new Error('Invalid recovery generation or timestamp.')
    const record: RecoveryRecord = { version: 1, owner: this.owner, project: this.project, generation, savedAt: now, baseRevision, document: parseLevelV2(document) }
    // Synchronous storage exceptions propagate to UI; never show a false success.
    this.storage.setItem(`${this.prefix}:${generation % 2}`, canonicalJson(record))
    return record
  }
  clear() { for (let slot = 0; slot < 2; slot++) this.storage.removeItem(`${this.prefix}:${slot}`) }
}
