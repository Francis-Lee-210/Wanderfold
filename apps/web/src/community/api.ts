import { isAvatarId, canonicalHash, CHANNELS, COMMUNITY_REPORT_CATEGORIES, parseLevelV1, parseLevelV2, parsePublicPlayResult, playtestDate, playtestHash, playtestId, playtestObject, PUBLICATION_DIFFICULTIES, SUBMISSION_STATES } from '@journalocracy/contracts'
import type { AvatarId, AuthorProfile, ChannelSource, CommunityReport, LevelDocumentV1, LevelDocumentV2, ManagedPublication, PublicAuthor, PublicPublication, PublicVersion, ReportedContent, Submission } from '@journalocracy/contracts'
import type { LocalApi } from '../projects/api'
import { WEB_EXCLUDED_ASSET_PACK } from '../editor/web-availability'

export interface Page<T> { items: T[]; nextCursor: string | null }
export interface SubmissionRequest { requestId: string; expectedRevision: number; description: string; difficulty: PublicVersion['difficulty'] }
export interface Inspection { publication: ManagedPublication; submission: Submission; document: LevelDocumentV1 | LevelDocumentV2 }
export interface PublicDetail extends PublicPublication { document: LevelDocumentV1 | LevelDocumentV2 }
export interface ReviewItem { publication: ManagedPublication; submission: Submission; canReview: boolean }
export interface OwnPublication extends ManagedPublication { latestSubmission: Submission | null }
export interface BlockedPublication extends OwnPublication { canModerate: boolean }
export interface ForumPost { id: string; title: string; body: string; author: string; avatarId?: AvatarId; mine: boolean; linkedMap: { id: string; versionNumber: number; title: string } | null; revision: number; replyCount: number; createdAt: string; updatedAt: string; deleted: boolean }
export interface ForumFilters { q?: string; author?: string; publication?: string }
export interface ForumComment { id: string; floorNumber: number; body: string; deleted: boolean; hidden: boolean; author: string; avatarId?: AvatarId; mine: boolean; replyTo: { id: string; floorNumber: number; author: string; avatarId?: AvatarId; visible: boolean; excerpt: string | null } | null; revision: number; createdAt: string; updatedAt: string }
export interface MapFeedback { publicationId: string; currentVersionId: string; voteCount: number; voted: boolean; reviewCount: number; averageRating: number | null; canVote: boolean; canReview: boolean }
export interface PlayerReview { id: string; rating: number; body: string; author: string; avatarId?: AvatarId; createdAt: string; updatedAt: string; revision: number; mine: boolean }
export interface OwnPlayerReview { id: string; rating: number; body: string; revision: number; deleted: boolean; hidden: boolean }
export interface ReviewWriteReceipt { publicationId: string; version: number; averageRating: number | null; reviewCount: number; myReview: OwnPlayerReview }
interface ReportTargetState { id: string; body: string; revision: number; deleted: boolean; hidden: boolean }
interface ContentReportBase { id: string; targetId: string; reporter: string; avatarId?: AvatarId; reason: 'spam' | 'harassment' | 'inappropriate' | 'other'; details: string; createdAt: string; reportedContent: ReportedContent | null }
export type ContentReport = ContentReportBase & (
  | { type: 'post'; target: ReportTargetState & { title: string } }
  | { type: 'comment'; target: ReportTargetState & { postId: string; floorNumber: number } }
  | { type: 'review'; target: ReportTargetState & { publicationId: string; version: { number: number }; rating: number } }
)
export interface CommunityRanking { sort: 'votes' | 'rating'; formula: 'rating-v1' | null; minimumReviews: number; priorMean: number | null; priorReviews: number | null; items: Array<{ id: string; versionNumber: number; versionId: string; title: string; author: string; avatarId?: AvatarId; votes: number; reviewCount: number; averageRating: number | null; rankingScore: number; createdAt: string }>; nextCursor: string | null }
const invalid = (): never => { throw new Error('The server returned inconsistent community data. Refresh before continuing.') }
const object = (value: unknown, fields: readonly string[]) => { try { return playtestObject(value, fields) } catch { return invalid() } }
const avatarObject = (value: unknown, fields: readonly string[]) => object(value, [...fields, ...(value && typeof value === 'object' && Object.hasOwn(value, 'avatarId') ? ['avatarId'] : [])])
const avatarFields = (row: Record<string, unknown>): { avatarId?: AvatarId } => row.avatarId === undefined ? {} : isAvatarId(row.avatarId) ? { avatarId: row.avatarId } : invalid()
const integer = (value: unknown, minimum = 1, maximum = 2147483646) => typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= maximum ? value : invalid()
const text = (value: unknown, maximum: number, minimum = 0) => typeof value === 'string' && value.length <= maximum && value.trim().length >= minimum ? value : invalid()
const enumValue = <T extends string>(value: unknown, choices: readonly T[]): T => typeof value === 'string' && choices.includes(value as T) ? value as T : invalid()
const optionalDate = (value: unknown) => value === null ? null : playtestDate(value)
function ownPlayerReview(value: unknown): OwnPlayerReview {
  const row = object(value, ['id', 'rating', 'body', 'revision', 'deleted', 'hidden'])
  if (typeof row.deleted !== 'boolean' || typeof row.hidden !== 'boolean') return invalid()
  return { id: playtestId(row.id), rating: integer(row.rating, 1, 5), body: text(row.body, 2000, 1), revision: integer(row.revision), deleted: row.deleted, hidden: row.hidden }
}
function reviewReceipt(value: unknown, id: string, versionNumber: number, expectedRevision: number, deleted: boolean): ReviewWriteReceipt {
  const row = object(value, ['publicationId', 'version', 'averageRating', 'reviewCount', 'myReview'])
  const reviewCount = integer(row.reviewCount, 0)
  const averageRating = row.averageRating === null ? null : typeof row.averageRating === 'number' && Number.isFinite(row.averageRating) && row.averageRating >= 1 && row.averageRating <= 5 ? row.averageRating : invalid()
  const result = { publicationId: playtestId(row.publicationId), version: integer(row.version, 1, 200), averageRating, reviewCount, myReview: ownPlayerReview(row.myReview) }
  if (result.publicationId !== id || result.version !== versionNumber || result.myReview.revision !== expectedRevision + 1 || result.myReview.deleted !== deleted || (reviewCount === 0) !== (averageRating === null)) return invalid()
  return result
}
function reportedContent(value: unknown, type: ContentReport['type']): ReportedContent | null {
  if (value === null) return null
  const row = object(value, ['schemaVersion', 'type', 'revision', 'body', ...(type === 'post' ? ['title'] : type === 'review' ? ['rating'] : [])])
  if (row.schemaVersion !== 1 || row.type !== type) return invalid()
  const base = { schemaVersion: 1 as const, revision: integer(row.revision), body: text(row.body, type === 'post' ? 10000 : type === 'comment' ? 3000 : 2000, 1) }
  if (type === 'post') return { ...base, type, title: text(row.title, 120, 1) }
  if (type === 'review') return { ...base, type, rating: integer(row.rating, 1, 5) }
  return { ...base, type }
}
function readContentReport(value: unknown): ContentReport {
  const row = avatarObject(value, ['id', 'type', 'targetId', 'reporter', 'reason', 'details', 'createdAt', 'reportedContent', 'target'])
  const type = enumValue(row.type, ['post', 'comment', 'review'] as const)
  const saved = reportedContent(row.reportedContent, type)
  const current = object(row.target, ['id', 'revision', 'body', 'deleted', 'hidden', ...(type === 'post' ? ['title'] : type === 'comment' ? ['postId', 'floorNumber'] : ['publicationId', 'version', 'rating'])])
  if (typeof current.deleted !== 'boolean' || typeof current.hidden !== 'boolean') return invalid()
  const target = { id: playtestId(current.id), body: text(current.body, type === 'post' ? 10000 : type === 'comment' ? 3000 : 2000), revision: integer(current.revision), deleted: current.deleted, hidden: current.hidden }
  const base = { id: playtestId(row.id), targetId: playtestId(row.targetId), reporter: text(row.reporter, 60, 1), ...avatarFields(row), reason: enumValue(row.reason, ['spam', 'harassment', 'inappropriate', 'other'] as const), details: text(row.details, 1000, 5), createdAt: playtestDate(row.createdAt), reportedContent: saved }
  if (target.id !== base.targetId || (saved && saved.revision > target.revision)) return invalid()
  if (type === 'post') return { ...base, type, target: { ...target, title: text(current.title, 120, 1) } }
  if (type === 'comment') return { ...base, type, target: { ...target, postId: playtestId(current.postId), floorNumber: integer(current.floorNumber) } }
  return { ...base, type, target: { ...target, publicationId: playtestId(current.publicationId), version: { number: integer(object(current.version, ['number']).number, 1, 200) }, rating: integer(current.rating, 1, 5) } }
}
const readForumPost = (value: unknown): ForumPost => {
  const row = avatarObject(value, ['id', 'title', 'body', 'author', 'mine', 'linkedMap', 'revision', 'replyCount', 'createdAt', 'updatedAt', 'deleted'])
  const linkedMap = row.linkedMap === null ? null : object(row.linkedMap, ['id', 'versionNumber', 'title'])
  if (typeof row.mine !== 'boolean' || typeof row.deleted !== 'boolean') return invalid()
  return { id: playtestId(row.id), title: text(row.title, 120), body: text(row.body, 10000), author: text(row.author, 60, 1), ...avatarFields(row), mine: row.mine, linkedMap: linkedMap ? { id: playtestId(linkedMap.id), versionNumber: integer(linkedMap.versionNumber, 1, 200), title: text(linkedMap.title, 80) } : null, revision: integer(row.revision), replyCount: integer(row.replyCount, 0), createdAt: playtestDate(row.createdAt), updatedAt: playtestDate(row.updatedAt), deleted: row.deleted }
}
const readForumComment = (value: unknown): ForumComment => {
  const row = avatarObject(value, ['id', 'floorNumber', 'body', 'deleted', 'hidden', 'author', 'mine', 'replyTo', 'revision', 'createdAt', 'updatedAt'])
  const reply = row.replyTo === null ? null : avatarObject(row.replyTo, ['id', 'floorNumber', 'author', 'visible', 'excerpt'])
  if (typeof row.deleted !== 'boolean' || typeof row.hidden !== 'boolean' || typeof row.mine !== 'boolean') return invalid()
  return { id: playtestId(row.id), floorNumber: integer(row.floorNumber), body: text(row.body, 3000), deleted: row.deleted, hidden: row.hidden, author: text(row.author, 60, 1), ...avatarFields(row), mine: row.mine as boolean, replyTo: reply ? { id: playtestId(reply.id), floorNumber: integer(reply.floorNumber), author: text(reply.author, 60, 1), ...avatarFields(reply), visible: typeof reply.visible === 'boolean' ? reply.visible : invalid(), excerpt: reply.excerpt === null ? null : text(reply.excerpt, 180) } : null, revision: integer(row.revision), createdAt: playtestDate(row.createdAt), updatedAt: playtestDate(row.updatedAt) }
}
function readFeedback(value: unknown): MapFeedback {
  const row = object(value, ['publicationId', 'currentVersionId', 'voteCount', 'voted', 'reviewCount', 'averageRating', 'canVote', 'canReview'])
  if (![row.voted, row.canVote, row.canReview].every(item => typeof item === 'boolean') || !(row.averageRating === null || (typeof row.averageRating === 'number' && row.averageRating >= 1 && row.averageRating <= 5))) return invalid()
  return { publicationId: playtestId(row.publicationId), currentVersionId: playtestId(row.currentVersionId), voteCount: integer(row.voteCount, 0), voted: row.voted as boolean, reviewCount: integer(row.reviewCount, 0), averageRating: row.averageRating as number | null, canVote: row.canVote as boolean, canReview: row.canReview as boolean }
}
const sources = (value: unknown): ChannelSource[] => Array.isArray(value) && value.length <= Object.keys(CHANNELS).length && new Set(value).size === value.length ? value.map(item => enumValue(item, Object.keys(CHANNELS) as ChannelSource[])) : invalid()
export function readAuthor(value: unknown): PublicAuthor {
  const row = avatarObject(value, ['id', 'displayName', 'bio'])
  return { id: playtestId(row.id), displayName: text(row.displayName, 60, 1), bio: text(row.bio, 600), ...avatarFields(row) }
}
function profile(value: unknown): AuthorProfile | null {
  if (value === null) return null
  const row = avatarObject(value, ['id', 'displayName', 'bio', 'revision']); const { revision, ...author } = row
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
export function webVisibleSnapshot(snapshot: Pick<PublicVersion['snapshot'], 'schemaVersion' | 'assetPackId'>): boolean {
  return snapshot.schemaVersion !== 1 && snapshot.assetPackId !== WEB_EXCLUDED_ASSET_PACK
}
function webQuery(input = new URLSearchParams()): string {
  const query = new URLSearchParams(input)
  query.set('excludeAssetPack', WEB_EXCLUDED_ASSET_PACK)
  return `?${query}`
}
const cursorQuery = (cursor?: string | null) => webQuery(cursor ? new URLSearchParams({ cursor: playtestId(cursor) }) : undefined)
function visiblePage<T>(result: Page<T>, snapshot: (item: T) => PublicVersion['snapshot'] | null): Page<T> {
  return { ...result, items: result.items.filter(item => { const value = snapshot(item); return value === null || webVisibleSnapshot(value) }) }
}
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
    return visiblePage(page(await this.api.request(`/api/v1/author/publications${cursorQuery(cursor)}`), value => {
      const row = object(value, ['id', 'draftId', 'revision', 'currentVersionId', 'hiddenAt', 'blockedAt', 'blockedReason', 'author', 'latestSubmission'])
      const { latestSubmission, ...managed } = row
      return { ...readManaged(managed), latestSubmission: latestSubmission === null ? null : readSubmission(latestSubmission) }
    }), item => item.latestSubmission?.snapshot ?? null)
  }
  async history(id: string, cursor?: string | null): Promise<Page<Submission> & { publication: ManagedPublication; mobileOnly?: boolean }> {
    const row = object(await this.api.request(`/api/v1/author/publications/${playtestId(id)}/submissions${cursorQuery(cursor)}`), ['publication', 'items', 'nextCursor'])
    const result = { publication: readManaged(row.publication), ...visiblePage(page({ items: row.items, nextCursor: row.nextCursor }, readSubmission), item => item.snapshot) }
    if (result.publication.id !== id) return invalid()
    if (!cursor && !result.items.length && result.nextCursor === null) {
      // Direct management links still explain a hidden theme. This metadata
      // probe never returns hidden rows or mounts their maps/actions.
      const original = object(await this.api.request(`/api/v1/author/publications/${playtestId(id)}/submissions`), ['publication', 'items', 'nextCursor'])
      if (readManaged(original.publication).id !== id) return invalid()
      const originals = page({ items: original.items, nextCursor: original.nextCursor }, readSubmission)
      const latest = originals.items[0]
      if (latest && !webVisibleSnapshot(latest.snapshot)) return { ...result, mobileOnly: true }
    }
    return result
  }
  async playResults(id: string, version: Pick<Submission, 'id' | 'number' | 'snapshot' | 'sources'>, cursor?: string | null) {
    const query = new URLSearchParams({ version: String(integer(version.number, 1, 200)) })
    if (cursor) query.set('cursor', playtestId(cursor))
    const response = await this.api.request(`/api/v1/author/publications/${playtestId(id)}/play-results${webQuery(query)}`)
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
    return visiblePage(page(await this.api.request(`/api/v1/moderation/blocked-publications${cursorQuery(cursor)}`), value => {
      const row = object(value, ['id', 'draftId', 'revision', 'currentVersionId', 'hiddenAt', 'blockedAt', 'blockedReason', 'author', 'latestSubmission', 'canModerate'])
      const { latestSubmission, canModerate, ...managed } = row
      const publication = readManaged(managed)
      if (!publication.blockedAt || typeof canModerate !== 'boolean') return invalid()
      return { ...publication, latestSubmission: latestSubmission === null ? null : readSubmission(latestSubmission), canModerate }
    }), item => item.latestSubmission?.snapshot ?? null)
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
  async browse(query: URLSearchParams) { const withAvatars = new URLSearchParams(query); withAvatars.set('avatars', '1'); return visiblePage(page(await this.api.request(`/api/v1/community/publications${webQuery(withAvatars)}`), publication), item => item.version.snapshot) }
  async author(id: string) { const author = readAuthor(object(await this.api.request(`/api/v1/community/authors/${playtestId(id)}`), ['author']).author); return author.id === id ? author : invalid() }
  async publicDetail(id: string, number?: number): Promise<PublicDetail> {
    const row = object(await this.api.request(`${stagePath(id)}${number === undefined ? '' : `/versions/${integer(number, 1, 200)}`}?avatars=1`), ['id', 'author', 'version', 'document'])
    const result = publication({ id: row.id, author: row.author, version: row.version })
    if (result.id !== id || (number !== undefined && result.version.number !== number)) return invalid()
    return { ...result, document: await checkedDocument(row.document, result.version.snapshot) }
  }
  async publicHistory(id: string, cursor?: string | null) { return visiblePage(page(await this.api.request(`${stagePath(id)}/versions${cursorQuery(cursor)}`), version), item => item.snapshot) }
  async reviews(cursor?: string | null): Promise<Page<ReviewItem>> {
    const result = page(await this.api.request(`/api/v1/moderation/submissions${cursorQuery(cursor)}`), value => {
      const row = object(value, ['publication', 'submission', 'canReview']); const submission = readSubmission(row.submission)
      if (typeof row.canReview !== 'boolean' || submission.status !== 'pending') return invalid()
      return { id: submission.id, publication: readManaged(row.publication), submission, canReview: row.canReview }
    })
    return { ...result, items: result.items.filter(item => webVisibleSnapshot(item.submission.snapshot)).map(({ publication, submission, canReview }) => ({ publication, submission, canReview })) }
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

  async forumPosts(cursor?: string | null, filters: ForumFilters = {}) {
    const query = new URLSearchParams()
    if (filters.q) query.set('q', filters.q)
    if (filters.author) query.set('author', filters.author)
    if (filters.publication) query.set('publication', playtestId(filters.publication))
    if (cursor) query.set('cursor', playtestId(cursor))
    return page(await this.api.request(`/api/v1/community/forum/posts${webQuery(query)}`), readForumPost)
  }
  async forumPost(id: string, privateView = false) {
    return readForumPost(object(await this.api.request(`/api/v1/community/forum/posts/${playtestId(id)}${privateView ? '/mine' : ''}${webQuery()}`), ['post']).post)
  }
  async createForumPost(input: { requestId: string; title: string; body: string; linkedPublicationId: string | null; linkedVersionId: string | null }) {
    const result = object(await this.api.request('/api/v1/community/forum/posts', input), ['created', 'post'])
    return { created: typeof result.created === 'boolean' ? result.created : invalid(), post: readForumPost(result.post) }
  }
  async editForumPost(id: string, expectedRevision: number, title: string, body: string) {
    return readForumPost(object(await this.api.request(`/api/v1/community/forum/posts/${playtestId(id)}`, { expectedRevision, title, body }, 'PATCH'), ['post']).post)
  }
  async deleteForumPost(id: string, expectedRevision: number) {
    return readForumPost(object(await this.api.request(`/api/v1/community/forum/posts/${playtestId(id)}`, { expectedRevision }, 'DELETE'), ['post']).post)
  }
  async forumComments(postId: string, options: { afterFloor?: number; aroundFloor?: number; privateView?: boolean } = {}) {
    const query = new URLSearchParams()
    if (options.afterFloor !== undefined) query.set('afterFloor', String(integer(options.afterFloor, 0)))
    if (options.aroundFloor !== undefined) query.set('aroundFloor', String(integer(options.aroundFloor)))
    const suffix = options.privateView ? '/mine' : ''
    const result = object(await this.api.request(`/api/v1/community/forum/posts/${playtestId(postId)}/comments${suffix}${webQuery(query)}`), ['items', 'nextCursor'])
    if (!Array.isArray(result.items) || !(result.nextCursor === null || (typeof result.nextCursor === 'string' && /^\d+$/.test(result.nextCursor)))) return invalid()
    return { items: result.items.map(readForumComment), nextCursor: result.nextCursor as string | null }
  }
  async createForumComment(postId: string, input: { requestId: string; body: string; replyToCommentId: string | null }) {
    const result = object(await this.api.request(`/api/v1/community/forum/posts/${playtestId(postId)}/comments`, input), ['created', 'comment'])
    return { created: typeof result.created === 'boolean' ? result.created : invalid(), comment: readForumComment(result.comment) }
  }
  async editForumComment(id: string, expectedRevision: number, body: string) {
    return readForumComment(object(await this.api.request(`/api/v1/community/forum/comments/${playtestId(id)}`, { expectedRevision, body }, 'PATCH'), ['comment']).comment)
  }
  async deleteForumComment(id: string, expectedRevision: number) {
    return readForumComment(object(await this.api.request(`/api/v1/community/forum/comments/${playtestId(id)}`, { expectedRevision }, 'DELETE'), ['comment']).comment)
  }
  async mapFeedback(id: string, mine = false) {
    return readFeedback(await this.api.request(`${stagePath(id)}/${mine ? 'my-feedback' : 'feedback'}`))
  }
  async voteForMap(id: string, voted: boolean) {
    return readFeedback(await this.api.request(`${stagePath(id)}/vote`, { voted }, 'PUT'))
  }
  async playerReviews(id: string, versionNumber: number, mine = false, cursor?: string | null) {
    const path = `${stagePath(id)}/versions/${integer(versionNumber, 1, 200)}/${mine ? 'my-review' : 'player-reviews'}`
    const result = object(await this.api.request(`${path}${cursorQuery(cursor)}`), ['publicationId', 'version', 'current', 'averageRating', 'reviewCount', 'items', 'nextCursor', ...(mine ? ['canReview', 'myReview'] : [])])
    if (!Array.isArray(result.items) || !(result.nextCursor === null || typeof result.nextCursor === 'string') || typeof result.current !== 'boolean') return invalid()
    const items: PlayerReview[] = result.items.map(value => {
      const row = avatarObject(value, ['id', 'rating', 'body', 'author', 'createdAt', 'updatedAt', 'revision', 'mine'])
      if (typeof row.mine !== 'boolean') return invalid()
      return { id: playtestId(row.id), rating: integer(row.rating, 1, 5), body: text(row.body, 2000, 1), author: text(row.author, 60, 1), ...avatarFields(row), createdAt: playtestDate(row.createdAt), updatedAt: playtestDate(row.updatedAt), revision: integer(row.revision), mine: row.mine }
    })
    const avg = result.averageRating
    const base = { publicationId: playtestId(result.publicationId), version: integer(result.version, 1, 200), current: result.current, averageRating: avg === null ? null : typeof avg === 'number' && avg >= 1 && avg <= 5 ? avg : invalid(), reviewCount: integer(result.reviewCount, 0), items, nextCursor: result.nextCursor as string | null }
    if (!mine) return base
    const own = result.myReview === null ? null : object(result.myReview, ['id', 'rating', 'body', 'revision', 'deleted', 'hidden'])
    if (own && (typeof own.deleted !== 'boolean' || typeof own.hidden !== 'boolean')) return invalid()
    return { ...base, canReview: typeof result.canReview === 'boolean' ? result.canReview : invalid(), myReview: own ? { id: playtestId(own.id), rating: integer(own.rating, 1, 5), body: text(own.body, 2000, 1), revision: integer(own.revision), deleted: own.deleted as boolean, hidden: own.hidden as boolean } : null }
  }
  async savePlayerReview(id: string, versionNumber: number, expectedRevision: number, rating: number, body: string): Promise<ReviewWriteReceipt> {
    const result = reviewReceipt(await this.api.request(`${stagePath(id)}/versions/${integer(versionNumber, 1, 200)}/my-review`, { expectedRevision, rating, body }, 'PUT'), id, versionNumber, expectedRevision, false)
    return result.myReview.rating === rating && result.myReview.body === body.trim() ? result : invalid()
  }
  async deletePlayerReview(id: string, versionNumber: number, expectedRevision: number): Promise<ReviewWriteReceipt> {
    return reviewReceipt(await this.api.request(`${stagePath(id)}/versions/${integer(versionNumber, 1, 200)}/my-review`, { expectedRevision }, 'DELETE'), id, versionNumber, expectedRevision, true)
  }
  async rankings(sort: 'votes' | 'rating', cursor?: string | null): Promise<CommunityRanking> {
    const query = new URLSearchParams({ sort }); if (cursor) query.set('cursor', cursor)
    const row = object(await this.api.request(`/api/v1/community/rankings${webQuery(query)}`), ['sort', 'formula', 'minimumReviews', 'priorMean', 'priorReviews', 'items', 'nextCursor'])
    if (row.sort !== sort || !Array.isArray(row.items)) return invalid()
    const items = row.items.map(value => {
      const item = avatarObject(value, ['id', 'versionNumber', 'versionId', 'title', 'author', 'votes', 'reviewCount', 'averageRating', 'rankingScore', 'createdAt'])
      return { id: playtestId(item.id), versionNumber: integer(item.versionNumber, 1, 200), versionId: playtestId(item.versionId), title: text(item.title, 80), author: text(item.author, 60, 1), ...avatarFields(item), votes: integer(item.votes, 0), reviewCount: integer(item.reviewCount, 0), averageRating: item.averageRating === null ? null : typeof item.averageRating === 'number' ? item.averageRating : invalid(), rankingScore: typeof item.rankingScore === 'number' ? item.rankingScore : invalid(), createdAt: playtestDate(item.createdAt) }
    })
    if (!(row.nextCursor === null || (typeof row.nextCursor === 'string' && /^[0-9a-f-]{36}:(20|40|60|80|100|120|140|160|180)$/i.test(row.nextCursor)))) return invalid()
    return { sort, formula: row.formula === null ? null : 'rating-v1', minimumReviews: integer(row.minimumReviews, 0), priorMean: row.priorMean === null ? null : Number(row.priorMean), priorReviews: row.priorReviews === null ? null : integer(row.priorReviews, 0), items, nextCursor: row.nextCursor as string | null }
  }
  async reportForumContent(type: 'post' | 'comment' | 'review', id: string, reason: string, details: string) {
    return object(await this.api.request(`/api/v1/community/content/${type}/${playtestId(id)}/reports`, { reason, details }), ['created', 'report'])
  }
  async contentReports(cursor?: string | null): Promise<Page<ContentReport>> {
    const result = page(await this.api.request(`/api/v1/moderation/community-reports${cursorQuery(cursor)}`), readContentReport)
    if (result.nextCursor && (result.nextCursor === cursor || result.nextCursor !== result.items.at(-1)?.id)) return invalid()
    return result
  }
  async resolveContentReport(id: string, status: 'dismissed' | 'action_taken', resolution: string) {
    const report = object(object(await this.api.request(`/api/v1/moderation/community-reports/${playtestId(id)}/resolution`, { status, resolution }), ['report']).report, ['id', 'status', 'resolution'])
    if (report.id !== id || report.status !== status || report.resolution !== resolution.trim()) return invalid()
    return { report: { id, status, resolution: resolution.trim() } }
  }
  async moderateForumContent(type: 'post' | 'comment' | 'review', id: string, hidden: boolean, reason: string) {
    const result = object(await this.api.request(`/api/v1/moderation/community-content/${type}/${playtestId(id)}/visibility`, { hidden, reason }, 'PATCH'), ['type', 'id', 'hidden'])
    if (result.type !== type || result.id !== id || result.hidden !== hidden) return invalid()
    return { type, id, hidden }
  }
}
