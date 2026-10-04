import type { CaptureRequest, RestoreRequest } from './api'

export type VersionAttempt = { kind: 'capture'; input: CaptureRequest; contentHash?: string } | { kind: 'restore'; versionId: string; input: RestoreRequest } | { kind: 'duplicate'; versionId: string; requestId: string }
const uuid = (value: unknown) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
export class VersionAttempts {
  readonly key: string
  value: VersionAttempt | null = null
  warning = ''
  private readonly storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
  constructor(owner: string, draftId: string, storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null) {
    this.storage = storage
    this.key = `swaybound:saved-version-attempt:${encodeURIComponent(owner)}:${encodeURIComponent(draftId)}`
    try {
      const raw = storage?.getItem(this.key)
      if (raw) {
        const value = JSON.parse(raw) as VersionAttempt
        if (!valid(value)) throw new Error('Invalid saved request')
        this.value = value
      }
      if (!storage) throw new Error('Unavailable tab storage')
    } catch { this.warning = 'Tab storage is unavailable or contains a damaged request. Keep this panel open while retrying; refresh history before starting another capture.' }
  }
  keep(value: VersionAttempt) {
    if (this.value) return this.value
    this.value = value
    try { if (!this.storage) throw new Error(); this.storage.setItem(this.key, JSON.stringify(value)) }
    catch { this.warning = 'This request can be retried while the panel stays open. Tab storage could not keep it across a reload.' }
    return value
  }
  clear() {
    this.value = null
    try { this.storage?.removeItem(this.key) } catch { this.warning = 'Could not clear the stored retry. A later retry remains idempotent.' }
  }
}
function valid(value: VersionAttempt) {
  if (!value || typeof value !== 'object') return false
  if (value.kind === 'duplicate') return uuid(value.versionId) && uuid(value.requestId)
  if (value.kind !== 'capture' && value.kind !== 'restore') return false
  const input = value.input
  if (!input || !uuid(input.requestId) || !Number.isSafeInteger(input.expectedRevision) || input.expectedRevision < 1) return false
  // Old retries predate this client-only acknowledgement check. Keep their
  // original request rather than assigning the hash of a later draft revision.
  if (value.kind === 'capture' && value.contentHash !== undefined && (typeof value.contentHash !== 'string' || !/^[a-f0-9]{64}$/.test(value.contentHash))) return false
  return value.kind === 'restore' ? uuid(value.versionId) : typeof value.input.name === 'string' && value.input.name.trim().length > 0 && value.input.name.length <= 80 && typeof value.input.notes === 'string' && value.input.notes.length <= 1000
}
export function versionTabStorage() { try { return window.sessionStorage } catch { return null } }
