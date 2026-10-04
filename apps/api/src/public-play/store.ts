import { canonicalJson, parsePublicPlayReport, playtestHash, PUBLIC_PLAY_LIMITS, PlaytestValidationError } from '@journalocracy/contracts'
import type { PublicPlayReport, PublicPlayResult } from '@journalocracy/contracts'
import type { Database } from '../database.js'
import type { Prisma, PublicationPlayResult } from '../generated/prisma/client.js'
import { ApiError, exactBody, uuid } from '../http/errors.js'
import { credentialHash, newPlaytestToken } from '../playtests/credentials.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../playtests/runtime.js'
import { snapshotDocument } from '../playtests/documents.js'
import { approvedView, legacyPublicAuthor } from '../publishing/views.js'
import { versionListFilter } from '../snapshots/list-filter.js'
import { listInput, versionNumber } from '../publishing/input.js'
import { checkSnapshotReport } from '../snapshots/report.js'

const unavailable = () => new ApiError(404, 'PUBLIC_PLAY_UNAVAILABLE', 'This public play credential or version is unavailable')
const resultView = (row: PublicationPlayResult): PublicPlayResult => ({ id: row.id, ...row.report as unknown as PublicPlayReport, clientClaimed: true, receivedAt: row.receivedAt.toISOString() })

/** Issues result-only capabilities for fixed public versions. Public visibility
 * gates new starts, while already-issued grants may deliver offline completions. */
export class PublicPlayStore {
  private database: Database
  private clock: () => Date
  constructor(database: Database, clock: () => Date = () => new Date()) { this.database = database; this.clock = clock }
  async start(publicationId: string, number: number, value: unknown) {
    const body = exactBody(value, ['versionId', 'contentHash'])
    const versionId = uuid(body.versionId)
    let contentHash: string
    try { contentHash = playtestHash(body.contentHash) } catch { throw new ApiError(400, 'INVALID_PUBLIC_PLAY', 'Expected the reviewed public map hash') }
    return this.database.$transaction(async transaction => {
      await transaction.$queryRaw`SELECT id FROM publication WHERE id = ${publicationId}::uuid FOR UPDATE`
      const version = await transaction.publicationVersion.findFirst({ where: { publicationId, number, status: 'approved', publication: { hiddenAt: null, blockedAt: null, currentVersionId: { not: null } } }, include: { snapshot: true, publication: { include: { author: true } } } })
      if (!version) throw unavailable()
      if (version.id !== versionId || version.snapshot.contentHash !== contentHash) throw new ApiError(409, 'PUBLIC_VERSION_MISMATCH', 'Reload and review the exact public version before playing')
      const checked = snapshotDocument(version.snapshot.document, LOCAL_PLAYTEST_RUNTIME)
      if (checked.contentHash !== contentHash) throw new ApiError(409, 'PUBLIC_VERSION_MISMATCH', 'The stored public map identity is inconsistent')
      const now = this.clock()
      if (await transaction.publicationPlayGrant.count({ where: { versionId, expiresAt: { gt: now } } }) >= PUBLIC_PLAY_LIMITS.activeGrantsPerVersion) throw new ApiError(409, 'PUBLIC_PLAY_CAPACITY', 'This version has reached its active play-entry limit. Try again later.')
      const token = newPlaytestToken()
      const grant = await transaction.publicationPlayGrant.create({ data: { publicationId, versionId, tokenHash: credentialHash(token), createdAt: now, expiresAt: new Date(now.getTime() + PUBLIC_PLAY_LIMITS.lifetimeMs) } })
      return { id: publicationId, author: legacyPublicAuthor(version.publication.author), version: approvedView(version), document: checked.document, resultGrant: { id: grant.id, token, createdAt: now.toISOString(), expiresAt: grant.expiresAt.toISOString() } }
    }, { maxWait: 10000, timeout: 10000 })
  }
  async report(grantId: string, token: string, value: unknown) {
    let report: PublicPlayReport
    try { report = parsePublicPlayReport(value) } catch (error) { if (error instanceof PlaytestValidationError || error instanceof TypeError) throw new ApiError(422, 'INVALID_PUBLIC_PLAY_RESULT', 'The public completion report is invalid'); throw error }
    const tokenHash = credentialHash(token)
    const candidate = await this.database.publicationPlayGrant.findFirst({ where: { id: grantId, tokenHash }, select: { id: true } })
    if (!candidate) throw unavailable()
    const serialized = canonicalJson(report), reportHash = credentialHash(serialized)
    return this.database.$transaction(async transaction => {
      await transaction.$queryRaw`SELECT id FROM publication_play_grant WHERE id = ${grantId}::uuid FOR UPDATE`
      const grant = await transaction.publicationPlayGrant.findUnique({ where: { id: grantId }, include: { version: { include: { snapshot: true } } } })
      if (!grant || grant.tokenHash !== tokenHash) throw unavailable()
      const now = this.clock()
      if (grant.expiresAt <= now) throw new ApiError(410, 'PUBLIC_PLAY_EXPIRED', 'The result credential expired before delivery was confirmed')
      if (report.publicationId !== grant.publicationId || report.versionId !== grant.versionId || report.versionNumber !== grant.version.number) throw new ApiError(409, 'PUBLIC_VERSION_MISMATCH', 'The report does not belong to this public version')
      checkSnapshotReport(report.completion, grant.version.snapshot)
      const key = { grantId_clientResultId: { grantId, clientResultId: report.completion.clientResultId } }
      const existing = await transaction.publicationPlayResult.findUnique({ where: key })
      if (existing) {
        if (existing.reportHash !== reportHash) throw new ApiError(409, 'RESULT_KEY_CONFLICT', 'This completion identifier already belongs to different data')
        return { created: false, result: { ...resultView(existing), grantId } }
      }
      if (await transaction.publicationPlayResult.count({ where: { grantId } }) >= PUBLIC_PLAY_LIMITS.resultsPerGrant) throw new ApiError(409, 'PUBLIC_PLAY_RESULT_LIMIT', 'Start this public stage again before sending another result')
      const saved = await transaction.publicationPlayResult.create({ data: { grantId, clientResultId: report.completion.clientResultId, report: JSON.parse(serialized) as Prisma.InputJsonObject, reportHash, receivedAt: now } })
      return { created: true, result: { ...resultView(saved), grantId } }
    }, { maxWait: 10000, timeout: 10000 })
  }
  async results(ownerId: string, publicationId: string, value: unknown) {
    const { query, cursor, excludeAssetPack } = listInput(value, ['version'])
    const number = query.version === undefined ? undefined : versionNumber(String(query.version))
    if (!await this.database.publication.findFirst({ where: { id: publicationId, author: { userId: ownerId } }, select: { id: true } })) throw unavailable()
    const where = { grant: { publicationId, ...(number === undefined && !excludeAssetPack ? {} : { version: { ...(number === undefined ? {} : { number }), ...versionListFilter(excludeAssetPack) } }) } }
    const boundary = cursor ? await this.database.publicationPlayResult.findFirst({ where: { ...where, id: cursor }, select: { id: true, receivedAt: true } }) : null
    if (cursor && !boundary) throw new ApiError(400, 'INVALID_CURSOR', 'Refresh the public results list before continuing')
    const rows = await this.database.publicationPlayResult.findMany({ where: { ...where, ...(boundary ? { OR: [{ receivedAt: { lt: boundary.receivedAt } }, { receivedAt: boundary.receivedAt, id: { lt: boundary.id } }] } : {}) }, orderBy: [{ receivedAt: 'desc' }, { id: 'desc' }], take: PUBLIC_PLAY_LIMITS.pageSize + 1 })
    return { items: rows.slice(0, PUBLIC_PLAY_LIMITS.pageSize).map(resultView), nextCursor: rows.length > PUBLIC_PLAY_LIMITS.pageSize ? rows[PUBLIC_PLAY_LIMITS.pageSize - 1].id : null }
  }
}
