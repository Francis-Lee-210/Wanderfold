import { PUBLICATION_DIFFICULTIES, playtestId, playtestObject } from '@journalocracy/contracts'
import type { SubmissionRequest } from './api'
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>
/** No automatic transmission: a pending request always needs an explicit retry. */
export class SubmissionAttempt {
  private storage: Storage | null
  private key: string
  value: SubmissionRequest | null = null
  warning = ''
  constructor(owner: string, draftId: string, storage: Storage | null) {
    this.storage = storage; this.key = `swaybound.publication-attempt.v1:${owner}:${draftId}`
    try {
      const raw = storage?.getItem(this.key)
      if (raw) {
        const row = playtestObject(JSON.parse(raw), ['requestId', 'expectedRevision', 'description', 'difficulty'])
        const requestId = playtestId(row.requestId)
        if (typeof row.expectedRevision !== 'number' || !Number.isInteger(row.expectedRevision) || row.expectedRevision < 1 || row.expectedRevision >= 2147483647 || typeof row.description !== 'string' || !row.description.trim() || row.description.length > 1200 || !PUBLICATION_DIFFICULTIES.includes(row.difficulty as SubmissionRequest['difficulty'])) throw new Error('Invalid stored retry')
        this.value = { requestId, expectedRevision: row.expectedRevision, description: row.description, difficulty: row.difficulty as SubmissionRequest['difficulty'] }
      }
      if (!storage) this.warning = 'Tab storage is unavailable. Keep this panel open until your submission is acknowledged.'
    } catch { this.warning = 'The saved retry could not be read. Refresh version history before submitting again.' }
  }
  keep(value: SubmissionRequest) {
    this.value ??= value
    try { if (!this.storage) throw new Error(); this.storage.setItem(this.key, JSON.stringify(this.value)) }
    catch { this.warning = 'The pending request is kept in this panel only. Check version history before reopening it.' }
    return this.value
  }
  clear() {
    try { this.storage?.removeItem(this.key); this.warning = ''; this.value = null }
    catch { this.warning = 'The saved retry could not be removed. Reopening may show the same acknowledged request.'; this.value = null }
  }
}
export function tabStorage() { try { return sessionStorage } catch { return null } }
