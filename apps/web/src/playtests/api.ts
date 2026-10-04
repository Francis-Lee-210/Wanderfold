import { parsePlaytestLink, parsePlaytestReport, playtestDate, playtestHash, playtestId, playtestObject, playtestToken, PLAYTEST_LIMITS } from '@journalocracy/contracts'
import type { PlaytestReport, PlaytestSnapshot } from '@journalocracy/contracts'
import type { LocalApi } from '../projects/api'

export interface Session {
  id: string; draftId: string; createdAt: string; expiresAt: string; revokedAt: string | null
  state: 'active' | 'expired' | 'revoked'; snapshot: Omit<PlaytestSnapshot, 'document'>
}
export interface Access { token: string; pin: string; qrUrl: string }
export interface Result extends PlaytestReport { id: string; sessionId: string; clientClaimed: true; receivedAt: string }
export interface SessionDetail { session: Session; currentDraftRevision: number; results: Result[] }
export interface SessionPage { sessions: Session[]; nextCursor: string | null }
export interface CreatedSession { session: Session; access: Access | null }
const invalid = (): never => { throw new Error('The server returned inconsistent playtest metadata. Refresh before sharing or testing.') }
const revision = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : invalid()

export function readAccess(value: unknown): Access {
  const access = playtestObject(value, ['token', 'pin', 'qrUrl'])
  const token = playtestToken(access.token)
  if (typeof access.pin !== 'string' || !/^\d{6}$/.test(access.pin) || parsePlaytestLink(access.qrUrl).token !== token) return invalid()
  return { token, pin: access.pin, qrUrl: access.qrUrl as string }
}
export function readSession(value: unknown): Session {
  const row = playtestObject(value, ['id', 'draftId', 'createdAt', 'expiresAt', 'revokedAt', 'state', 'snapshot'])
  const snap = playtestObject(row.snapshot, ['id', 'draftId', 'draftRevision', 'title', 'schemaVersion', 'rulesVersion', 'assetPackId', 'contentHash', 'createdAt'])
  const draftId = playtestId(row.draftId); const schemaVersion = snap.schemaVersion
  if (snap.draftId !== draftId || (schemaVersion !== 1 && schemaVersion !== 2) || (schemaVersion === 1 ? snap.rulesVersion !== 'legacy-1' : snap.rulesVersion !== 'swaybound-1') || !['paper-theatre-v1', 'pixel-ruins-v1', 'glowworm-gouache-v1', 'alpine-gouache-v1', 'round-door-gouache-v1'].includes(String(snap.assetPackId)) || typeof snap.title !== 'string' || snap.title.length > 80 || !['active', 'expired', 'revoked'].includes(String(row.state))) return invalid()
  const createdAt = playtestDate(row.createdAt); const expiresAt = playtestDate(row.expiresAt)
  const revokedAt = row.revokedAt === null ? null : playtestDate(row.revokedAt)
  const snapshotCreatedAt = playtestDate(snap.createdAt)
  if (Date.parse(expiresAt) - Date.parse(createdAt) !== PLAYTEST_LIMITS.lifetimeMs || Date.parse(snapshotCreatedAt) > Date.parse(createdAt) || (row.state === 'revoked') !== (revokedAt !== null)) return invalid()
  return { id: playtestId(row.id), draftId, createdAt, expiresAt, revokedAt, state: row.state as Session['state'], snapshot: { id: playtestId(snap.id), draftId, draftRevision: revision(snap.draftRevision), title: snap.title, schemaVersion: schemaVersion as 1 | 2, rulesVersion: snap.rulesVersion as string, assetPackId: snap.assetPackId as string, contentHash: playtestHash(snap.contentHash), createdAt: snapshotCreatedAt } }
}
export function readDetail(value: unknown): SessionDetail {
  const row = playtestObject(value, ['session', 'currentDraftRevision', 'results']); const session = readSession(row.session)
  if (!Array.isArray(row.results) || row.results.length > PLAYTEST_LIMITS.resultsPerSession) return invalid()
  const results = row.results.map(raw => {
    const item = playtestObject(raw, ['id', 'sessionId', 'clientClaimed', 'receivedAt', 'clientResultId', 'snapshotId', 'contentHash', 'rulesVersion', 'outcome', 'attempts', 'durationMs', 'inputUsage'])
    const { id, sessionId, clientClaimed, receivedAt, ...report } = item
    const checked = parsePlaytestReport(report)
    if (sessionId !== session.id || clientClaimed !== true || checked.snapshotId !== session.snapshot.id || checked.contentHash !== session.snapshot.contentHash || checked.rulesVersion !== session.snapshot.rulesVersion) return invalid()
    return { ...checked, id: playtestId(id), sessionId: session.id, clientClaimed: true as const, receivedAt: playtestDate(receivedAt) }
  })
  const currentDraftRevision = revision(row.currentDraftRevision)
  if (currentDraftRevision < session.snapshot.draftRevision || new Set(results.map(result => result.id)).size !== results.length) return invalid()
  return { session, currentDraftRevision, results }
}
export class PlaytestApi {
  private api: Pick<LocalApi, 'request'>
  constructor(api: Pick<LocalApi, 'request'>) { this.api = api }
  async list(draftId: string, cursor?: string): Promise<SessionPage> {
    const value = playtestObject(await this.api.request(`/api/v1/drafts/${playtestId(draftId)}/playtest-sessions?excludeAssetPack=paper-theatre-v1${cursor ? `&cursor=${playtestId(cursor)}` : ''}`), ['sessions', 'nextCursor'])
    if (!Array.isArray(value.sessions) || value.sessions.length > 20) return invalid()
    const sessions = value.sessions.map(readSession)
    if (sessions.some(session => session.draftId !== draftId) || new Set(sessions.map(session => session.id)).size !== sessions.length) return invalid()
    return { sessions, nextCursor: value.nextCursor === null ? null : playtestId(value.nextCursor) }
  }
  async get(id: string) {
    const result = readDetail(await this.api.request(`/api/v1/playtest-sessions/${playtestId(id)}`))
    return result.session.id === id ? result : invalid()
  }
  async create(draftId: string, expectedRevision: number, requestId: string): Promise<CreatedSession> {
    const row = playtestObject(await this.api.request('/api/v1/playtest-sessions', { draftId, expectedRevision, requestId }), ['created', 'session', 'access'])
    const session = readSession(row.session)
    if (session.draftId !== draftId || session.snapshot.draftRevision !== expectedRevision || typeof row.created !== 'boolean' || row.created !== (row.access !== null)) return invalid()
    return { session, access: row.access === null ? null : readAccess(row.access) }
  }
  async revoke(id: string) {
    const row = playtestObject(await this.api.request(`/api/v1/playtest-sessions/${playtestId(id)}/revoke`, {}), ['session']); const session = readSession(row.session)
    return session.id === id && session.state === 'revoked' ? session : invalid()
  }
}
