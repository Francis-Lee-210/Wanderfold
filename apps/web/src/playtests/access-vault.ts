import { playtestHash, playtestId } from '@journalocracy/contracts'
import { readAccess } from './api'
import type { Access, Session } from './api'

const prefix = 'swaybound:playtest-tab:v1:'
let identityGeneration = 0
let retainedOwner: string | null = null
interface Attempt { requestId: string; revision: number; contentHash?: string }
interface Stored { owner: string; draftId: string; attempt: Attempt | null; share: { sessionId: string; expiresAt: string; hash: string; access: Access } | null }
export const tabStorage = (): Storage | null => { try { return window.sessionStorage } catch { return null } }
/** Intentionally never touches localStorage or map recovery records. */
export function clearPlaytestAccess(storage = tabStorage()) {
  identityGeneration++; retainedOwner = null
  if (!storage) return
  try { for (let i = storage.length - 1; i >= 0; i--) { const key = storage.key(i); if (key?.startsWith(prefix)) storage.removeItem(key) } } catch { /* Inaccessible storage cannot be used to restore access either. */ }
}
export function retainPlaytestOwner(owner: string, storage = tabStorage()) {
  if (retainedOwner !== owner) { identityGeneration++; retainedOwner = owner }
  if (!storage) return
  const keep = `${prefix}${encodeURIComponent(owner)}:`
  try { for (let i = storage.length - 1; i >= 0; i--) { const key = storage.key(i); if (key?.startsWith(prefix) && !key.startsWith(keep)) storage.removeItem(key) } } catch { /* Restoration still requires an owner read. */ }
}
export class AccessVault {
  private identityGeneration = identityGeneration
  private key: string
  private value: Stored
  private persisted = true
  private draftId: string
  private storage: Storage | null
  constructor(owner: string, draftId: string, storage: Storage | null = tabStorage()) {
    this.draftId = draftId; this.storage = storage
    this.key = `${prefix}${encodeURIComponent(owner)}:${draftId}`
    this.value = { owner, draftId, attempt: null, share: null }
    try {
      const raw = storage?.getItem(this.key)
      if (raw && raw.length <= 2048) {
        const value = JSON.parse(raw) as Stored
        if (value.owner !== owner || value.draftId !== draftId) throw new Error('Wrong account')
        if (value.attempt) { playtestId(value.attempt.requestId); if (!Number.isSafeInteger(value.attempt.revision) || value.attempt.revision < 1) throw new Error('Invalid attempt'); if (value.attempt.contentHash !== undefined) playtestHash(value.attempt.contentHash) }
        if (value.share) { playtestId(value.share.sessionId); readAccess(value.share.access); if (!Number.isFinite(Date.parse(value.share.expiresAt))) throw new Error('Invalid expiry') }
        this.value = { owner, draftId, attempt: value.attempt ?? null, share: value.share ?? null }
      }
    } catch { this.save() }
  }
  get durable() { return this.persisted && this.storage !== null }
  get attempt() { return this.value.attempt }
  setAttempt(attempt: Attempt | null) { this.value.attempt = attempt; this.save() }
  store(session: Session, access: Access | null) {
    this.value.share = access ? { sessionId: session.id, expiresAt: session.expiresAt, hash: session.snapshot.contentHash, access } : null
    this.value.attempt = null; this.save()
  }
  /** Call only after an authenticated owner read for this exact map/session. */
  confirmed(session: Session, now: number): Access | null {
    if (this.identityGeneration !== identityGeneration) return null
    const share = this.value.share
    if (!share) return null
    if (session.draftId !== this.draftId || session.id !== share.sessionId) return null
    if (session.state !== 'active' || Date.parse(session.expiresAt) <= now || share.expiresAt !== session.expiresAt || share.hash !== session.snapshot.contentHash) { this.forgetShare(); return null }
    return readAccess(share.access)
  }
  forgetShare() { this.value.share = null; this.save() }
  prune(sessions: Session[], now: number) {
    const share = this.value.share
    if (share && (Date.parse(share.expiresAt) <= now || sessions.some(session => (session.id === share.sessionId && session.state !== 'active') || (session.state === 'active' && session.id !== share.sessionId)))) this.forgetShare()
  }
  private save() {
    // Session invalidation can precede React's disposal effect. A late successful
    // create must not write its old account's capabilities back during that gap.
    if (this.identityGeneration !== identityGeneration) { this.value.share = null; this.value.attempt = null; return }
    try { if (!this.storage) throw new Error('Unavailable'); this.storage.setItem(this.key, JSON.stringify(this.value)); this.persisted = true } catch { this.persisted = false }
  }
}
