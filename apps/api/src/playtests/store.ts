import { randomUUID } from 'node:crypto'
import { canonicalJson, parsePlaytestReport, PLAYTEST_LIMITS, PlaytestValidationError } from '@journalocracy/contracts'
import type { PlaytestReport, RuntimeSupport } from '@journalocracy/contracts'
import type { Database } from '../database.js'
import { Prisma, type PlaytestResult, type PlaytestSession, type PlaytestSnapshot } from '../generated/prisma/client.js'
import { ApiError } from '../http/errors.js'
import { credentialHash, newPlaytestPin, newPlaytestToken, pinLookup } from './credentials.js'
import { snapshotListFilter, type ExcludedAssetPack } from '../snapshots/list-filter.js'
import { savedSnapshot } from '../snapshots/store.js'
import { LOCAL_PLAYTEST_RUNTIME } from './runtime.js'
import { checkSnapshotReport } from '../snapshots/report.js'

const snapshotFields = { id: true, draftId: true, draftRevision: true, title: true, contentHash: true, schemaVersion: true, rulesVersion: true, assetPackId: true, createdAt: true } as const
type SnapshotMetadata = Pick<PlaytestSnapshot, keyof typeof snapshotFields>
type SessionMetadata = PlaytestSession & { snapshot: SnapshotMetadata }
interface Options { pinSecret: string; runtime?: RuntimeSupport; clock?: () => Date; newPin?: () => string; newToken?: () => string }

const unavailable = () => new ApiError(404, 'PLAYTEST_UNAVAILABLE', 'This playtest or credential is unavailable, expired or revoked')
const sessionSummary = (session: SessionMetadata, now: Date) => ({
  id: session.id, draftId: session.draftId, createdAt: session.createdAt, expiresAt: session.expiresAt, revokedAt: session.revokedAt,
  state: session.revokedAt ? 'revoked' : session.expiresAt <= now ? 'expired' : 'active', snapshot: session.snapshot,
})
const exposeResult = (result: PlaytestResult, sessionId: string) => ({ id: result.id, sessionId, ...result.report as unknown as PlaytestReport, clientClaimed: true as const, receivedAt: result.receivedAt })

/** Owns the immutable version / temporary capability / client-report lifecycle.
 * Draft locks serialize snapshots with saves; session locks serialize revocation,
 * resolution and idempotent results. Raw capabilities are never persisted. */
export class PlaytestStore {
  private database: Database
  private pinSecret: string
  private runtime: RuntimeSupport
  private clock: () => Date
  private makePin: () => string
  private makeToken: () => string
  constructor(database: Database, options: Options) {
    this.database = database; this.pinSecret = options.pinSecret; this.runtime = options.runtime ?? LOCAL_PLAYTEST_RUNTIME
    this.clock = options.clock ?? (() => new Date()); this.makePin = options.newPin ?? newPlaytestPin; this.makeToken = options.newToken ?? newPlaytestToken
  }

  async create(ownerId: string, draftId: string, expectedRevision: number, requestId: string) {
    // Release expired PIN allocations outside the owner/draft transaction to
    // avoid cross-owner lock ordering. Session expiry still uses the API clock.
    await this.database.playtestSession.updateMany({ where: { expiresAt: { lte: this.clock() }, pinLookup: { not: null } }, data: { pinLookup: null } })
    for (let attempt = 0; attempt < 8; attempt++) {
      const pin = this.makePin(); const token = this.makeToken()
      try {
        return await this.database.$transaction(async transaction => {
          await transaction.$queryRaw`SELECT id FROM "user" WHERE id = ${ownerId} FOR UPDATE`
          await transaction.$queryRaw`SELECT id FROM draft WHERE id = ${draftId}::uuid AND owner_id = ${ownerId} FOR UPDATE`
          const draft = await transaction.draft.findFirst({ where: { id: draftId, ownerId } })
          if (!draft) throw new ApiError(404, 'DRAFT_NOT_FOUND', 'Map not found')
          const existing = await transaction.playtestSession.findUnique({ where: { draftId_requestId: { draftId, requestId } }, include: { snapshot: { select: snapshotFields } } })
          if (existing) {
            if (existing.snapshot.draftRevision !== expectedRevision) throw new ApiError(409, 'PLAYTEST_CREATE_KEY_CONFLICT', 'This request already belongs to another saved revision')
            return { created: false, session: sessionSummary(existing, this.clock()), access: null }
          }
          if (draft.revision !== expectedRevision || draft.archivedAt) throw new ApiError(409, 'DRAFT_CONFLICT', 'Save or restore the current draft revision before creating a playtest', { revision: draft.revision, archived: draft.archivedAt !== null })
          const now = this.clock()
          const activeElsewhere = await transaction.playtestSession.count({ where: { draft: { ownerId }, draftId: { not: draftId }, revokedAt: null, expiresAt: { gt: now } } })
          if (activeElsewhere >= PLAYTEST_LIMITS.activePerOwner) throw new ApiError(409, 'ACTIVE_PLAYTEST_LIMIT', 'Revoke another active playtest before creating one for this map')
          const snapshot = await savedSnapshot(transaction, draft, this.runtime, now)
          await transaction.playtestSession.updateMany({ where: { draftId, revokedAt: null }, data: { revokedAt: now, pinLookup: null } })
          const session = await transaction.playtestSession.create({ data: { id: randomUUID(), draftId, snapshotId: snapshot.id, requestId, tokenHash: credentialHash(token), pinLookup: pinLookup(pin, this.pinSecret), createdAt: now, expiresAt: new Date(now.getTime() + PLAYTEST_LIMITS.lifetimeMs) }, include: { snapshot: { select: snapshotFields } } })
          return { created: true, session: sessionSummary(session, now), access: { token, pin, qrUrl: `swaybound://play/session?token=${token}` } }
        }, { maxWait: 10000, timeout: 10000 })
      } catch (error) {
        // The unique nullable PIN allocation handles collisions across owners.
        // Retrying the whole rolled-back transaction preserves the old session.
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002' || !/pin_lookup|token_hash|pinLookup|tokenHash/.test(JSON.stringify(error.meta))) throw error
      }
    }
    throw new ApiError(503, 'PLAYTEST_ALLOCATION_FAILED', 'Could not allocate a playtest code. The previous playtest was preserved.')
  }

  async list(ownerId: string, draftId: string, cursor?: string, excludeAssetPack?: ExcludedAssetPack) {
    if (!await this.database.draft.findFirst({ where: { id: draftId, ownerId }, select: { id: true } })) throw new ApiError(404, 'DRAFT_NOT_FOUND', 'Map not found')
    const where = { draftId, ...(excludeAssetPack ? { snapshot: snapshotListFilter(excludeAssetPack) } : {}) }
    if (cursor && !await this.database.playtestSession.findFirst({ where: { id: cursor, ...where }, select: { id: true } })) throw new ApiError(400, 'INVALID_CURSOR', 'Invalid playtest list cursor')
    const rows = await this.database.playtestSession.findMany({ where, include: { snapshot: { select: snapshotFields } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 21, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) })
    const now = this.clock()
    return { sessions: rows.slice(0, 20).map(row => sessionSummary(row, now)), nextCursor: rows.length > 20 ? rows[19].id : null }
  }

  async get(ownerId: string, sessionId: string) {
    const session = await this.database.playtestSession.findFirst({ where: { id: sessionId, draft: { ownerId } }, include: { snapshot: { select: snapshotFields }, draft: { select: { revision: true } } } })
    if (!session) throw unavailable()
    const results = await this.database.playtestResult.findMany({ where: { grant: { sessionId } }, orderBy: [{ receivedAt: 'desc' }, { id: 'desc' }], take: PLAYTEST_LIMITS.resultsPerSession })
    return { session: sessionSummary(session, this.clock()), currentDraftRevision: session.draft.revision, results: results.map(row => exposeResult(row, sessionId)) }
  }

  async revoke(ownerId: string, sessionId: string) {
    return this.database.$transaction(async transaction => {
      await transaction.$queryRaw`SELECT s.id FROM playtest_session s JOIN draft d ON d.id = s.draft_id WHERE s.id = ${sessionId}::uuid AND d.owner_id = ${ownerId} FOR UPDATE OF s`
      const session = await transaction.playtestSession.findFirst({ where: { id: sessionId, draft: { ownerId } } })
      if (!session) throw unavailable()
      const now = this.clock()
      const updated = await transaction.playtestSession.update({ where: { id: sessionId }, data: { revokedAt: session.revokedAt ?? now, pinLookup: null }, include: { snapshot: { select: snapshotFields } } })
      return { session: sessionSummary(updated, now) }
    })
  }

  async resolve(credential: { pin: string } | { token: string }) {
    const where = 'pin' in credential ? { pinLookup: pinLookup(credential.pin, this.pinSecret) } : { tokenHash: credentialHash(credential.token) }
    const candidate = await this.database.playtestSession.findFirst({ where, select: { id: true } })
    if (!candidate) throw unavailable()
    return this.database.$transaction(async transaction => {
      await transaction.$queryRaw`SELECT id FROM playtest_session WHERE id = ${candidate.id}::uuid FOR UPDATE`
      const session = await transaction.playtestSession.findUnique({ where: { id: candidate.id }, include: { snapshot: true } })
      if (!session) throw unavailable()
      const now = this.clock()
      if (session.revokedAt || session.expiresAt <= now || ('pin' in credential && session.pinLookup !== pinLookup(credential.pin, this.pinSecret))) throw unavailable()
      if (await transaction.playtestResultGrant.count({ where: { sessionId: session.id } }) >= PLAYTEST_LIMITS.grantsPerSession) throw new ApiError(409, 'RESULT_GRANT_LIMIT', 'This playtest has reached its device-entry limit. Ask the author for a new playtest.')
      const token = this.makeToken()
      const grant = await transaction.playtestResultGrant.create({ data: { sessionId: session.id, tokenHash: credentialHash(token), createdAt: now, expiresAt: session.expiresAt } })
      return { sessionId: session.id, expiresAt: session.expiresAt, snapshot: session.snapshot, resultGrant: { id: grant.id, token, expiresAt: grant.expiresAt } }
    })
  }

  async report(sessionId: string, token: string, value: unknown) {
    let report: PlaytestReport
    try { report = parsePlaytestReport(value) } catch (error) { if (error instanceof PlaytestValidationError) throw new ApiError(422, 'INVALID_PLAYTEST_RESULT', error.message); throw error }
    const candidate = await this.database.playtestResultGrant.findUnique({ where: { tokenHash: credentialHash(token) }, select: { id: true, sessionId: true } })
    if (!candidate || candidate.sessionId !== sessionId) throw unavailable()
    const serialized = canonicalJson(report); const reportHash = credentialHash(serialized)
    return this.database.$transaction(async transaction => {
      await transaction.$queryRaw`SELECT id FROM playtest_session WHERE id = ${sessionId}::uuid FOR UPDATE`
      const grant = await transaction.playtestResultGrant.findUnique({ where: { id: candidate.id }, include: { session: { include: { snapshot: true } } } })
      if (!grant) throw unavailable()
      const { session } = grant; const now = this.clock()
      if (session.revokedAt || session.expiresAt <= now || grant.expiresAt <= now) throw unavailable()
      checkSnapshotReport(report, session.snapshot)
      const existing = await transaction.playtestResult.findUnique({ where: { grantId_clientResultId: { grantId: grant.id, clientResultId: report.clientResultId } } })
      if (existing) {
        if (existing.reportHash !== reportHash) throw new ApiError(409, 'RESULT_KEY_CONFLICT', 'This completion identifier was already submitted with different data')
        return { created: false, result: exposeResult(existing, sessionId) }
      }
      if (await transaction.playtestResult.count({ where: { grant: { sessionId } } }) >= PLAYTEST_LIMITS.resultsPerSession) throw new ApiError(409, 'PLAYTEST_RESULT_LIMIT', 'This playtest has reached its report limit. Ask the author for a new playtest.')
      const saved = await transaction.playtestResult.create({ data: { grantId: grant.id, clientResultId: report.clientResultId, report: JSON.parse(serialized) as Prisma.InputJsonObject, reportHash, receivedAt: now } })
      return { created: true, result: exposeResult(saved, sessionId) }
    })
  }
}
