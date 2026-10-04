import { errorMessage, RequestError } from '../projects/api'
import { AccessVault } from './access-vault'
import type { Access, PlaytestApi, Session, SessionDetail } from './api'
import { WEB_EXCLUDED_ASSET_PACK } from '../editor/web-availability'

interface PanelState {
  busy: boolean; loaded: boolean; sessions: Session[]; nextCursor: string | null
  detail: SessionDetail | null; access: Access | null; error: string; notice: string
  pendingRevision: number | null; storageAvailable: boolean
}
type Api = Pick<PlaytestApi, 'list' | 'get' | 'create' | 'revoke'>
type CreateRevision = number | ((current: () => boolean) => Promise<{ revision: number; contentHash: string }>)
/** The owner/map lifetime owns requests, credential restoration and retries.
 * No stale reply may update a later map or recreate cleared account credentials. */
export class PlaytestPanelModel {
  private state: PanelState
  private listeners = new Set<() => void>()
  private active = false
  private generation = 0
  readonly draftId: string
  private api: Api
  private vault: AccessVault
  private now: () => number
  constructor(draftId: string, api: Api, vault: AccessVault, now = () => Date.now()) {
    this.draftId = draftId; this.api = api; this.vault = vault; this.now = now
    this.state = { busy: false, loaded: false, sessions: [], nextCursor: null, detail: null, access: null, error: '', notice: '', pendingRevision: vault.attempt?.revision ?? null, storageAvailable: vault.durable }
  }
  getSnapshot = () => this.state
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener) }
  private update(value: Partial<PanelState>) { this.state = { ...this.state, ...value, pendingRevision: this.vault.attempt?.revision ?? null, storageAvailable: this.vault.durable }; for (const listener of this.listeners) listener() }
  start() { this.active = true; void this.refresh(); return () => { this.active = false; this.generation++; this.state = { ...this.state, busy: false, access: null } } }
  private async run(work: (valid: () => boolean) => Promise<void>) {
    if (!this.active || this.state.busy) return
    const generation = this.generation; const valid = () => this.active && generation === this.generation
    this.update({ busy: true, error: '' })
    try { await work(valid) } catch (error) { if (valid()) this.update({ error: errorMessage(error), access: null }) }
    finally { if (valid()) this.update({ busy: false }) }
  }
  tick() {
    this.vault.prune(this.state.sessions, this.now())
    const expired = (session: Session): Session => session.state === 'active' && Date.parse(session.expiresAt) <= this.now() ? { ...session, state: 'expired' } : session
    const sessions = this.state.sessions.map(expired)
    const current = this.state.detail
    const session = current ? expired(current.session) : null
    if (sessions.some((item, index) => item !== this.state.sessions[index]) || session !== current?.session && current !== null) this.update({ sessions, detail: current && session ? { ...current, session } : null, access: session?.state === 'active' ? this.state.access : null })
  }
  async refresh() {
    await this.run(async valid => {
      const page = await this.api.list(this.draftId)
      if (!valid()) return
      const sessions = page.sessions.filter(session => session.snapshot.assetPackId !== WEB_EXCLUDED_ASSET_PACK)
      this.vault.prune(sessions, this.now())
      const selectedId = sessions.some(session => session.id === this.state.detail?.session.id) ? this.state.detail?.session.id : sessions[0]?.id
      const detail = selectedId ? await this.api.get(selectedId) : null
      if (!valid()) return
      this.accept(detail)
      // Preserve already-loaded history pages, updating the newest page in place.
      const older = this.state.sessions.filter(session => session.snapshot.assetPackId !== WEB_EXCLUDED_ASSET_PACK && !page.sessions.some(row => row.id === session.id))
      this.update({ loaded: true, sessions: [...sessions, ...older], nextCursor: older.length ? this.state.nextCursor : page.nextCursor })
    })
  }
  private accept(detail: SessionDetail | null) {
    if (detail && detail.session.draftId !== this.draftId) throw new Error('This playtest belongs to a different map.')
    if (detail?.session.snapshot.assetPackId === WEB_EXCLUDED_ASSET_PACK) throw new Error('This theme is available only on Mobile.')
    this.update({ detail, access: detail ? this.vault.confirmed(detail.session, this.now()) : null })
  }
  async select(id: string) { await this.run(async valid => { const detail = await this.api.get(id); if (valid()) { this.accept(detail); this.update({ notice: '' }) } }) }
  async more() {
    const cursor = this.state.nextCursor
    if (!cursor) return
    await this.run(async valid => {
      const page = await this.api.list(this.draftId, cursor)
      if (valid()) this.update({ sessions: [...this.state.sessions, ...page.sessions.filter(session => session.snapshot.assetPackId !== WEB_EXCLUDED_ASSET_PACK && !this.state.sessions.some(row => row.id === session.id))], nextCursor: page.nextCursor })
    })
  }
  async create(revision: CreateRevision) {
    await this.run(async valid => {
      // An uncertain response is retried with the same saved revision and key,
      // even if the editor now has a newer revision. Never create twice silently.
      let attempt = this.vault.attempt
      if (!attempt) {
        const selected = typeof revision === 'number' ? { revision } : await revision(valid)
        if (!valid()) return
        attempt = { ...selected, requestId: crypto.randomUUID() }
      }
      this.vault.setAttempt(attempt); this.update({ notice: '' })
      let created
      try { created = await this.api.create(this.draftId, attempt.revision, attempt.requestId) }
      catch (error) {
        if (valid() && error instanceof RequestError && error.status >= 400 && error.status < 500) this.vault.setAttempt(null)
        throw error
      }
      if (!valid()) return
      if (attempt.contentHash && created.session.snapshot.contentHash !== attempt.contentHash) throw new Error('The phone playtest does not match the acknowledged saved map. Its access has not been shared; refresh before continuing.')
      if (created.session.snapshot.assetPackId === WEB_EXCLUDED_ASSET_PACK) {
        // A confirmed old retry is complete, even when its fixed theme is now
        // unavailable on Web. The next explicit create must use the current draft.
        this.vault.setAttempt(null)
        throw new Error('The earlier playtest belongs to a theme available only on Mobile. Its access has not been shared. Create a new playtest to use the current saved revision.')
      }
      this.vault.store(created.session, created.access)
      this.update({ notice: created.access ? 'This playtest is ready. Later edits will not change its saved version.' : 'The earlier request created this playtest, but its PIN and QR code were not received. Create a replacement to get new access; it will revoke the earlier session.' })
      const detail = await this.api.get(created.session.id)
      if (!valid()) return
      this.accept(detail)
      const page = await this.api.list(this.draftId)
      if (valid()) this.update({ loaded: true, sessions: page.sessions.filter(session => session.snapshot.assetPackId !== WEB_EXCLUDED_ASSET_PACK), nextCursor: page.nextCursor })
    })
  }
  async revoke() {
    const detail = this.state.detail
    if (!detail) return
    await this.run(async valid => {
      const session = await this.api.revoke(detail.session.id)
      if (!valid()) return
      this.vault.prune([session], this.now())
      this.update({ detail: { ...detail, session }, sessions: this.state.sessions.map(row => row.id === session.id ? session : row), access: null, notice: 'Playtest revoked. Its QR code, PIN and result credentials no longer work.' })
    })
  }
}
