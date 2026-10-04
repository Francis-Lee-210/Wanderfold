import { canonicalHash, canonicalJson } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { RecoveryStore } from '../editor/core/recovery'
import type { KeyValueStorage, RecoveryRecord } from '../editor/core/recovery'
import { DRAFT_STORAGE_PREFIX } from '../editor/view/browser-draft'
import type { LocalApi, ServerDraft } from './api'
import { assertWebAvailable } from '../editor/web-availability'

export const LEGACY_IMPORT_PREFIX = 'swaybound:legacy-import:'
type LegacySource = { rawSlots: readonly (string | null)[]; record: RecoveryRecord | null; damagedSlots: number; fingerprint: string }
export type LegacyDraft = { kind: 'absent' } | { kind: 'unavailable' } | ({ kind: 'ready' | 'damaged' } & LegacySource)
interface ImportAttempt { version: 1; owner: string; contentHash: string; requestId: string; draftId: string | null }
export type LegacyImportLock = <T>(key: string, action: () => Promise<T>) => Promise<T>

/** Read only: never start BrowserDraft, seed a map, or alter the old slots. */
export function readLegacyDraft(storage: KeyValueStorage): LegacyDraft {
  try {
    const rawSlots = [storage.getItem(`${DRAFT_STORAGE_PREFIX}0`), storage.getItem(`${DRAFT_STORAGE_PREFIX}1`)]
    if (rawSlots.every(slot => slot === null)) return { kind: 'absent' }
    const { record, damagedSlots } = new RecoveryStore(storage, 'local', 'workshop').load()
    return { kind: record ? 'ready' : 'damaged', rawSlots, record, damagedSlots, fingerprint: JSON.stringify(rawSlots) }
  } catch { return { kind: 'unavailable' } }
}

export function legacyExport(source: LegacySource) {
  if (source.record) return { filename: 'wanderfold-browser-draft.v2.json', text: canonicalJson(source.record.document) }
  return { filename: 'wanderfold-browser-recovery.json', text: JSON.stringify({ format: 'swaybound-browser-recovery-backup-v1', copies: source.rawSlots.map((raw, index) => ({ key: `${DRAFT_STORAGE_PREFIX}${index}`, raw })) }, null, 2) }
}

function attemptKey(owner: string, contentHash: string) { return `${LEGACY_IMPORT_PREFIX}${encodeURIComponent(owner)}:${contentHash}` }
function readAttempt(storage: KeyValueStorage, key: string, owner: string, contentHash: string): ImportAttempt | null {
  const raw = storage.getItem(key)
  if (!raw) return null
  let value: ImportAttempt
  try { value = JSON.parse(raw) as ImportAttempt } catch { throw new Error('The browser import receipt is damaged. Export the original draft before retrying.') }
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1 || value.owner !== owner || value.contentHash !== contentHash || !/^[0-9a-f-]{36}$/i.test(value.requestId) || !(value.draftId === null || /^[0-9a-f-]{36}$/i.test(value.draftId))) throw new Error('The browser import receipt is damaged. Export the original draft before retrying.')
  return value
}

export async function legacyImportReceipt(storage: KeyValueStorage, owner: string, document: LevelDocumentV2) {
  const hash = await canonicalHash(document)
  return readAttempt(storage, attemptKey(owner, hash), owner, hash)
}

/** Persist uncertainty before sending. An explicit retry uses the same owner,
 * payload and request ID; successful imports leave both original slots intact. */
export async function importLegacyDraft(options: {
  source: LegacySource & { record: RecoveryRecord }
  owner: string
  storage: KeyValueStorage
  lock: LegacyImportLock | null
  api: Pick<LocalApi, 'create' | 'get'>
  canOpen: () => boolean
  onOpen: (record: ServerDraft) => boolean
}) {
  const { source, owner, storage, lock, api, canOpen, onOpen } = options
  assertWebAvailable(source.record.document)
  if (!lock) throw new Error('Safe import needs browser tab locking. Export JSON, then import it into a signed-in project.')
  const contentHash = await canonicalHash(source.record.document)
  const key = attemptKey(owner, contentHash)
  return lock(key, async () => {
    if (!canOpen()) throw new Error('Check your signed-in account before importing. The original browser draft is unchanged.')
    const current = readLegacyDraft(storage)
    if (current.kind !== 'ready' || current.fingerprint !== source.fingerprint) throw new Error('The browser draft changed in another tab. Review the latest copy before importing.')
    let attempt = readAttempt(storage, key, owner, contentHash)
    if (!attempt) {
      attempt = { version: 1, owner, contentHash, requestId: crypto.randomUUID(), draftId: null }
      try { storage.setItem(key, JSON.stringify(attempt)) } catch { throw new Error('Browser storage could not preserve the import request. No import was sent; export JSON to keep your draft.') }
    }
    const record = attempt.draftId ? await api.get(attempt.draftId) : await api.create(source.record.document, attempt.requestId)
    assertWebAvailable(record.document)
    if (!attempt.draftId && (record.contentHash !== contentHash || record.revision !== 1 || record.archivedAt !== null)) throw new Error('The imported stage did not match the browser draft. The original copies are unchanged.')
    // onOpen performs the App's synchronous session/owner check immediately
    // before navigation. Until it succeeds the stored request remains retryable.
    if (!canOpen() || !onOpen(record)) throw new Error('The account session changed before import could open. Check your session and retry; the original draft and import request are preserved.')
    try { storage.setItem(key, JSON.stringify({ ...attempt, draftId: record.id })) } catch {
      // The original durable UUID still protects a retry if receipt storage fills.
    }
    return record
  })
}
