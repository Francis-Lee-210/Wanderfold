import { canonicalHash, CHANNELS, COMMUNITY_REPORT_CATEGORIES, parseLevelV1, parseLevelV2, parsePublicPlayResult, playtestDate, playtestHash, playtestId, playtestObject, PUBLICATION_DIFFICULTIES, SUBMISSION_STATES } from '@journalocracy/contracts'
import type { AuthorProfile, ChannelSource, CommunityReport, LevelDocumentV1, LevelDocumentV2, ManagedPublication, PublicAuthor, PublicPublication, PublicVersion, Submission } from '@journalocracy/contracts'
import type { LocalApi } from '../projects/api'

export interface Page<T> { items: T[]; nextCursor: string | null }
export interface SubmissionRequest { requestId: string; expectedRevision: number; description: string; difficulty: PublicVersion['difficulty'] }
export interface Inspection { publication: ManagedPublication; submission: Submission; document: LevelDocumentV1 | LevelDocumentV2 }
export interface PublicDetail extends PublicPublication { document: LevelDocumentV1 | LevelDocumentV2 }
export interface ReviewItem { publication: ManagedPublication; submission: Submission; canReview: boolean }
export interface OwnPublication extends ManagedPublication { latestSubmission: Submission | null }
export interface BlockedPublication extends OwnPublication { canModerate: boolean }
const invalid = (): never => { throw new Error('The server returned inconsistent community data. Refresh before continuing.') }
const object = (value: unknown, fields: readonly string[]) => { try { return playtestObject(value, fields) } catch { return invalid() } }
const integer = (value: unknown, minimum = 1, maximum = 2147483646) => typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= maximum ? value : invalid()
const text = (value: unknown, maximum: number, minimum = 0) => typeof value === 'string' && value.length <= maximum && value.trim().length >= minimum ? value : invalid()
const enumValue = <T extends string>(value: unknown, choices: readonly T[]): T => typeof value === 'string' && choices.includes(value as T) ? value as T : invalid()
const optionalDate = (value: unknown) => value === null ? null : playtestDate(value)
const sources = (value: unknown): ChannelSource[] => Array.isArray(value) && value.length <= Object.keys(CHANNELS).length && new Set(value).size === value.length ? value.map(item => enumValue(item, Object.keys(CHANNELS) as ChannelSource[])) : invalid()
export function readAuthor(value: unknown): PublicAuthor {
  const row = object(value, ['id', 'displayName', 'bio'])
  return { id: playtestId(row.id), displayName: text(row.displayName, 60, 1), bio: text(row.bio, 600) }
}
function profile(value: unknown): AuthorProfile | null {
  if (value === null) return null
  const row = object(value, ['id', 'displayName', 'bio', 'revision']); const { revision, ...author } = row
  return { ...readAuthor(author), revision: integer(revision) }
}
function snapshot(value: unknown, privateRevision = false) {
  const row = object(value, ['id', 'title', 'contentHash', 'schemaVersion', 'rulesVersion', 'assetPackId', ...(privateRevision ? ['draftRevision'] : [])])
  const schemaVersion = integer(row.schemaVersion, 1, 2)
  const rulesVersion = enumValue(row.rulesVersion, schemaVersion === 1 ? ['legacy-1'] : ['swaybound-1'])
  return { id: playtestId(row.id), title: text(row.title, 80), contentHash: playtestHash(row.contentHash), schemaVersion, rulesVersion, assetPackId: text(row.assetPackId, 80, 1), ...(privateRevision ? { draftRevision: integer(row.draftRevision) } : {}) }
}
export function readSubmission(value: unknown): Submission {
  const row = object(value, ['id', 'number', 'description', 'difficulty', 'sources', 'status', 'createdAt', 'reviewedAt', 'reviewReason', 'snapshot'])
  const status = enumValue(row.status, SUBMISSION_STATES); const reviewedAt = optionalDate(row.reviewedAt); const createdAt = playtestDate(row.createdAt)
  const reviewReason = row.reviewReason === null ? null : text(row.reviewReason, 1000)
  if ((status === 'pending') !== (reviewedAt === null) || (status === 'pending' && reviewReason !== null) || (status === 'rejected' && (!reviewReason || reviewReason.trim().length < 5)) || (reviewedAt && Date.parse(reviewedAt) < Date.parse(createdAt))) return invalid()
  const snap = snapshot(row.snapshot, true)
  return { id: playtestId(row.id), number: integer(row.number, 1, 200), description: text(row.description, 1200, 1), difficulty: enumValue(row.difficulty, PUBLICATION_DIFFICULTIES), sources: sources(row.sources), status, createdAt, reviewedAt, reviewReason, snapshot: { ...snap, draftRevision: snap.draftRevision! } }
}
export function readManaged(value: unknown): ManagedPublication {
  const row = object(value, ['id', 'draftId', 'revision', 'currentVersionId', 'hiddenAt', 'blockedAt', 'blockedReason', 'author'])
  const blockedAt = optionalDate(row.blockedAt); const blockedReason = row.blockedReason === null ? null : text(row.blockedReason, 1000, 5)
  if ((blockedAt === null) !== (blockedReason === null)) return invalid()
  return { id: playtestId(row.id), draftId: playtestId(row.draftId), revision: integer(row.revision), currentVersionId: row.currentVersionId === null ? null : playtestId(row.currentVersionId), hiddenAt: optionalDate(row.hiddenAt), blockedAt, blockedReason, author: readAuthor(row.author) }
}
function version(value: unknown): PublicVersion {
  const row = object(value, ['id', 'number', 'description', 'difficulty', 'sources', 'approvedAt', 'snapshot'])
  return { id: playtestId(row.id), number: integer(row.number, 1, 200), description: text(row.description, 1200, 1), difficulty: enumValue(row.difficulty, PUBLICATION_DIFFICULTIES), sources: sources(row.sources), approvedAt: playtestDate(row.approvedAt), snapshot: snapshot(row.snapshot) }
}
function publication(value: unknown): PublicPublication {
  const row = object(value, ['id', 'author', 'version'])
  return { id: playtestId(row.id), author: readAuthor(row.author), version: version(row.version) }
}
function report(value: unknown): CommunityReport {
  const row = object(value, ['id', 'publicationId', 'versionId', 'category', 'details', 'status', 'createdAt', 'resolvedAt', 'resolution'])
  const status = enumValue(row.status, ['open', 'dismissed', 'action_taken'] as const); const resolvedAt = optionalDate(row.resolvedAt); const createdAt = playtestDate(row.createdAt)
  const resolution = row.resolution === null ? null : text(row.resolution, 1000, 5)
  if ((status === 'open') !== (resolvedAt === null) || (status === 'open') !== (resolution === null) || (resolvedAt && Date.parse(resolvedAt) < Date.parse(createdAt))) return invalid()
  return { id: playtestId(row.id), publicationId: playtestId(row.publicationId), versionId: playtestId(row.versionId), category: enumValue(row.category, COMMUNITY_REPORT_CATEGORIES), details: text(row.details, 1000, 5), status, createdAt, resolvedAt, resolution }
}
function page<T extends { id: string }>(value: unknown, read: (value: unknown) => T): Page<T> {
  const row = object(value, ['items', 'nextCursor'])
  if (!Array.isArray(row.items) || row.items.length > 20) return invalid()
  const items = row.items.map(read)
  if (new Set(items.map(item => item.id)).size !== items.length) return invalid()
  return { items, nextCursor: row.nextCursor === null ? null : playtestId(row.nextCursor) }
}
async function checkedDocument(value: unknown, snap: PublicVersion['snapshot']) {
  const document = snap.schemaVersion === 1 ? parseLevelV1(value) : parseLevelV2(value, 'playable')
  if (await canonicalHash(document) !== snap.contentHash || (document.schemaVersion === 2 && (document.title !== snap.title || document.rulesVersion !== snap.rulesVersion || document.assetPackId !== snap.assetPackId))) throw new Error('This downloaded map does not match its fixed version. It has not been opened.')
  return document
}
const cursorQuery = (cursor?: string | null) => cursor ? `?cursor=${playtestId(cursor)}` : ''
const stagePath = (id: string) => `/api/v1/community/publications/${playtestId(id)}`

/** Every mutation uses the account-scoped LocalApi and verifies its acknowledgement. */
export class CommunityApi {
  private api: Pick<LocalApi, 'request'>
  constructor(api: Pick<LocalApi, 'request'>) { this.api = api }
  async profile() { return profile(object(await this.api.request('/api/v1/author-profile'), ['profile']).profile) }
  async saveProfile(expectedRevision: number, displayName: string, bio: string) {
    const result = profile(object(await this.api.request('/api/v1/author-profile', { expectedRevision, displayName, bio }, 'PUT'), ['profile']).profile)
    if (!result || result.revision !== expectedRevision + 1 || result.displayName !== displayName.trim() || result.bio !== bio.trim()) return invalid()
    return result
  }
  async forDraft(id: string) {
    const row = object(await this.api.request(`/api/v1/drafts/${playtestId(id)}/publication`), ['publication'])
    const result = row.publication === null ? null : readManaged(row.publication)
    return result === null || result.draftId === id ? result : invalid()
  }
  async own(cursor?: string | null) {
    return page(await this.api.request(`/api/v1/author/publications${cursorQuery(cursor)}`), value => {
      const row = object(value, ['id', 'draftId', 'revision', 'currentVersionId', 'hiddenAt', 'blockedAt', 'blockedReason', 'author', 'latestSubmission'])
      const { latestSubmission, ...managed } = row
      return { ...readManaged(managed), latestSubmission: latestSubmission === null ? null : readSubmission(latestSubmission) }
    })
  }
  async history(id: string, cursor?: string | null) {
    const row = object(await this.api.request(`/api/v1/author/publications/${playtestId(id)}/submissions${cursorQuery(cursor)}`), ['publication', 'items', 'nextCursor'])
    const result = { publication: readManaged(row.publication), ...page({ items: row.items, nextCursor: row.nextCursor }, readSubmission) }
    return result.publication.id === id ? result : invalid()
  }
  async playResults(id: string, version: Pick<Submission, 'id' | 'number' | 'snapshot' | 'sources'>, cursor?: string | null) {
    const query = new URLSearchParams({ version: String(integer(version.number, 1, 200)) })
    if (cursor) query.set('cursor', playtestId(cursor))
    const response = await this.api.request(`/api/v1/author/publications/${playtestId(id)}/play-results?${query}`)
    const result = page(response, value => {
      try {
        const item = parsePublicPlayResult(value), report = item.completion, snapshot = version.snapshot
        if (item.publicationId !== id || item.versionId !== version.id || item.versionNumber !== version.number || report.snapshotId !== snapshot.id || report.contentHash !== snapshot.contentHash || report.rulesVersion !== snapshot.rulesVersion || report.inputUsage.world.some(input => !version.sources.includes(input.source))) return invalid()
        return item
      } catch { return invalid() }
    })
    if (result.nextCursor !== null && (result.items.length !== 20 || result.nextCursor !== result.items.at(-1)?.id || result.nextCursor === cursor)) return invalid()
    return result
  }
  async blocked(cursor?: string | null): Promise<Page<BlockedPublication>> {
    return page(await this.api.request(`/api/v1/moderation/blocked-publications${cursorQuery(cursor)}`), value => {
      const row = object(value, ['id', 'draftId', 'revision', 'currentVersionId', 'hiddenAt', 'blockedAt', 'blockedReason', 'author', 'latestSubmission', 'canModerate'])
      const { latestSubmission, canModerate, ...managed } = row
      const publication = readManaged(managed)
      if (!publication.blockedAt || typeof canModerate !== 'boolean') return invalid()
      return { ...publication, latestSubmission: latestSubmission === null ? null : readSubmission(latestSubmission), canModerate }
    })
  }
  async submit(draftId: string, input: SubmissionRequest) {
    const row = object(await this.api.request(`/api/v1/drafts/${playtestId(draftId)}/submissions`, input), ['created', 'publication', 'submission'])
    const result = { publication: readManaged(row.publication), submission: readSubmission(row.submission) }
    if (typeof row.created !== 'boolean' || result.publication.draftId !== draftId || result.submission.snapshot.draftRevision !== input.expectedRevision || result.submission.description !== input.description.trim() || result.submission.difficulty !== input.difficulty) return invalid()
    return result
  }
  async inspect(id: string): Promise<Inspection> {
    const row = object(await this.api.request(`/api/v1/submissions/${playtestId(id)}`), ['publication', 'submission', 'document'])
    const submission = readSubmission(row.submission)
    if (submission.id !== id) return invalid()
    return { publication: readManaged(row.publication), submission, document: await checkedDocument(row.document, submission.snapshot) }
  }
  async withdraw(id: string) { return this.decisionResult(await this.api.request(`/api/v1/submissions/${playtestId(id)}/withdraw`, {}), id, 'withdrawn') }
  async decide(id: string, decision: 'approved' | 'rejected', reason: string) { return this.decisionResult(await this.api.request(`/api/v1/moderation/submissions/${playtestId(id)}/decision`, { decision, reason }), id, decision) }
  private decisionResult(value: unknown, id: string, state: Submission['status']) {
    const row = object(value, ['publication', 'submission']); const result = { publication: readManaged(row.publication), submission: readSubmission(row.submission) }
    return result.submission.id === id && result.submission.status === state ? result : invalid()
  }
  async visibility(publication: ManagedPublication, enabled: boolean, moderator = false, reason = '') {
    const value = await this.api.request(`/api/v1/${moderator ? 'moderation' : 'author'}/publications/${publication.id}/visibility`, { expectedRevision: publication.revision, ...(moderator ? { blocked: enabled, reason } : { hidden: enabled }) }, 'PATCH')
    const result = readManaged(object(value, ['publication']).publication)
    if (result.id !== publication.id || result.revision !== publication.revision + 1 || (moderator ? result.blockedAt !== null : result.hiddenAt !== null) !== enabled) return invalid()
    return result
  }
  async browse(query: URLSearchParams) { return page(await this.api.request(`/api/v1/community/publications${query.size ? `?${query}` : ''}`), publication) }
  async author(id: string) { const author = readAuthor(object(await this.api.request(`/api/v1/community/authors/${playtestId(id)}`), ['author']).author); return author.id === id ? author : invalid() }
  async publicDetail(id: string, number?: number): Promise<PublicDetail> {
    const row = object(await this.api.request(`${stagePath(id)}${number === undefined ? '' : `/versions/${integer(number, 1, 200)}`}`), ['id', 'author', 'version', 'document'])
    const result = publication({ id: row.id, author: row.author, version: row.version })
    if (result.id !== id || (number !== undefined && result.version.number !== number)) return invalid()
    return { ...result, document: await checkedDocument(row.document, result.version.snapshot) }
  }
  async publicHistory(id: string, cursor?: string | null) { return page(await this.api.request(`${stagePath(id)}/versions${cursorQuery(cursor)}`), version) }
  async reviews(cursor?: string | null): Promise<Page<ReviewItem>> {
    const result = page(await this.api.request(`/api/v1/moderation/submissions${cursorQuery(cursor)}`), value => {
      const row = object(value, ['publication', 'submission', 'canReview']); const submission = readSubmission(row.submission)
      if (typeof row.canReview !== 'boolean' || submission.status !== 'pending') return invalid()
      return { id: submission.id, publication: readManaged(row.publication), submission, canReview: row.canReview }
    })
    return { ...result, items: result.items.map(({ publication, submission, canReview }) => ({ publication, submission, canReview })) }
  }
  async report(id: string, version: Pick<PublicVersion, 'id' | 'number'>, category: CommunityReport['category'], details: string) {
    const versionId = playtestId(version.id)
    const row = object(await this.api.request(`${stagePath(id)}/versions/${integer(version.number, 1, 200)}/reports`, { category, details }), ['created', 'report'])
    const result = report(row.report)
    return typeof row.created === 'boolean' && result.publicationId === id && result.versionId === versionId && result.category === category && result.details === details.trim() ? result : invalid()
  }
  async reports(moderator = false, cursor?: string | null): Promise<Page<CommunityReport & { canResolve?: boolean }>> {
    return page(await this.api.request(`/api/v1/${moderator ? 'moderation/reports' : 'community/my-reports'}${cursorQuery(cursor)}`), value => {
      if (!moderator) return report(value)
      const row = object(value, ['id', 'publicationId', 'versionId', 'category', 'details', 'status', 'createdAt', 'resolvedAt', 'resolution', 'canResolve'])
      const { canResolve, ...rest } = row
      return typeof canResolve === 'boolean' ? { ...report(rest), canResolve } : invalid()
    })
  }
  async resolveReport(id: string, status: 'dismissed' | 'action_taken', reason: string) {
    const result = report(object(await this.api.request(`/api/v1/moderation/reports/${playtestId(id)}/resolution`, { status, reason }), ['report']).report)
    return result.id === id && result.status === status && result.resolution === reason.trim() ? result : invalid()
  }
}
