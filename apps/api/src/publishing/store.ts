import { createHash } from 'node:crypto'
import { canonicalJson, parseLevelV2, PUBLICATION_LIMITS } from '@journalocracy/contracts'
import { Prisma } from '../generated/prisma/client.js'
import type { Database } from '../database.js'
import { ApiError, exactBody, revision } from '../http/errors.js'
import { excludesSnapshot, versionListFilter, type ExcludedAssetPack } from '../snapshots/list-filter.js'
import { savedSnapshot } from '../snapshots/store.js'
import { snapshotDocument } from '../playtests/documents.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../playtests/runtime.js'
import { browseInput, choice, profileInput, reportInput, submissionInput, textField } from './input.js'
import { authorInclude, legacyPublicAuthor, approvedView, managedView, profileView, publicAuthor, reportView, snapshotSelection, submissionView } from './views.js'

type Transaction = Prisma.TransactionClient
const order = [{ createdAt: 'desc' }, { id: 'desc' }] as const
const versionInclude = { snapshot: { select: snapshotSelection } } as const
const visible: Prisma.PublicationWhereInput = { hiddenAt: null, blockedAt: null, currentVersion: { is: { status: 'approved' } } }
const missing = () => new ApiError(404, 'PUBLICATION_NOT_FOUND', 'This publication or version is unavailable')
const conflict = (message: string) => new ApiError(409, 'PUBLICATION_CONFLICT', message)
const after = (row: { id: string; createdAt: Date } | null) => row ? { OR: [{ createdAt: { lt: row.createdAt } }, { createdAt: row.createdAt, id: { lt: row.id } }] } : {}
const page = <T extends { id: string }, V>(rows: T[], view: (row: T) => V) => ({ items: rows.slice(0, PUBLICATION_LIMITS.pageSize).map(view), nextCursor: rows.length > PUBLICATION_LIMITS.pageSize ? rows[PUBLICATION_LIMITS.pageSize - 1].id : null })
const cursorCheck = <T>(cursor: string | undefined, row: T | null) => { if (cursor && !row) throw new ApiError(400, 'INVALID_CURSOR', 'This list changed. Refresh its first page.'); return row }
const literalSearch = (value: string) => value.replace(/[\\%_]/g, '\\$&')

/** Owns the state transitions and permission checks; HTTP never supplies ownership. */
export class PublishingStore {
  private database: Database
  private admins: ReadonlySet<string>
  private clock: () => Date
  constructor(database: Database, admins: ReadonlySet<string>, clock: () => Date = () => new Date()) { this.database = database; this.admins = admins; this.clock = clock }
  private transaction<T>(work: (transaction: Transaction) => Promise<T>) { return this.database.$transaction(work, { maxWait: 10000, timeout: 10000 }) }
  private admin(userId: string) { if (!this.admins.has(userId)) throw new ApiError(403, 'MODERATOR_REQUIRED', 'A server-configured moderator is required') }
  private async lock(transaction: Transaction, id: string) {
    await transaction.$queryRaw`SELECT id FROM publication WHERE id = ${id}::uuid FOR UPDATE`
    const row = await transaction.publication.findUnique({ where: { id }, include: { author: { include: authorInclude } } })
    if (!row) throw missing()
    return row
  }
  private async audit(transaction: Transaction, publicationId: string, actorId: string, action: string, reason = '', versionNumber?: number) {
    await transaction.publicationEvent.create({ data: { publicationId, actorId, action, reason, versionNumber, createdAt: this.clock() } })
  }
  private async owned(userId: string, id: string, database: Transaction = this.database) {
    const row = await database.publication.findFirst({ where: { id, author: { userId } }, include: { author: { include: authorInclude } } })
    if (!row) throw missing()
    return row
  }

  async profile(userId: string) {
    const row = await this.database.authorProfile.findUnique({ where: { userId }, include: authorInclude })
    return { profile: row ? profileView(row) : null }
  }
  async saveProfile(userId: string, value: unknown) {
    const input = profileInput(value)
    return this.transaction(async transaction => {
      await transaction.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`
      const existing = await transaction.authorProfile.findUnique({ where: { userId }, include: authorInclude })
      if ((existing?.revision ?? 0) !== input.expectedRevision) throw conflict('Your author profile changed. Reload before saving.')
      const data = { displayName: input.displayName, bio: input.bio }
      const row = existing ? await transaction.authorProfile.update({ where: { userId }, data: { ...data, revision: { increment: 1 } }, include: authorInclude }) : await transaction.authorProfile.create({ data: { userId, ...data, createdAt: this.clock() }, include: authorInclude })
      return { profile: profileView(row) }
    })
  }
  async forDraft(userId: string, draftId: string) {
    const draft = await this.database.draft.findFirst({ where: { id: draftId, ownerId: userId }, include: { publication: { include: { author: { include: authorInclude } } } } })
    if (!draft) throw missing()
    return { publication: draft.publication ? managedView(draft.publication) : null }
  }
  async ownPublications(userId: string, cursor?: string, excludeAssetPack?: ExcludedAssetPack) {
    if (excludeAssetPack) return this.filteredManagedPublications(userId, cursor, excludeAssetPack)
    const where = { author: { userId } }
    const boundary = cursorCheck(cursor, cursor ? await this.database.publication.findFirst({ where: { ...where, id: cursor } }) : null)
    return page(await this.database.publication.findMany({ where: { ...where, ...after(boundary) }, include: { author: { include: authorInclude }, versions: { orderBy: { number: 'desc' }, take: 1, include: versionInclude } }, orderBy: [...order], take: PUBLICATION_LIMITS.pageSize + 1 }), row => ({ ...managedView(row), latestSubmission: row.versions[0] ? submissionView(row.versions[0]) : null }))
  }
  async blockedPublications(userId: string, cursor?: string, excludeAssetPack?: ExcludedAssetPack) {
    this.admin(userId)
    if (excludeAssetPack) return this.filteredManagedPublications(userId, cursor, excludeAssetPack, true)
    const where: Prisma.PublicationWhereInput = { blockedAt: { not: null } }
    const boundary = cursorCheck(cursor, cursor ? await this.database.publication.findFirst({ where: { ...where, id: cursor } }) : null)
    return page(await this.database.publication.findMany({ where: { ...where, ...after(boundary) }, include: { author: { include: authorInclude }, versions: { orderBy: { number: 'desc' }, take: 1, include: versionInclude } }, orderBy: [...order], take: PUBLICATION_LIMITS.pageSize + 1 }), row => ({ ...managedView(row), latestSubmission: row.versions[0] ? submissionView(row.versions[0]) : null, canModerate: row.author.userId !== userId }))
  }
  /** Select the same latest fixed submission that the managed card displays.
   * SQL applies this correlated predicate before pagination; repeatable read keeps
   * the selected IDs and the subsequently loaded card versions consistent. */
  private async filteredManagedPublications(userId: string, cursor: string | undefined, excludeAssetPack: ExcludedAssetPack, moderator = false) {
    return this.database.$transaction(async transaction => {
      const where: Prisma.PublicationWhereInput = moderator ? { blockedAt: { not: null } } : { author: { userId } }
      const include = { author: { include: authorInclude }, versions: { orderBy: { number: 'desc' as const }, take: 1, include: versionInclude } } as const
      const boundary = cursorCheck(cursor, cursor ? await transaction.publication.findFirst({ where: { ...where, id: cursor }, include }) : null)
      if (boundary && (!boundary.versions[0] || excludesSnapshot(boundary.versions[0].snapshot, excludeAssetPack))) throw new ApiError(400, 'INVALID_CURSOR', 'This list changed. Refresh its first page.')
      const ids = await transaction.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        SELECT p.id FROM publication p
        JOIN author_profile a ON a.id = p.author_id
        JOIN LATERAL (SELECT v.snapshot_id FROM publication_version v WHERE v.publication_id = p.id ORDER BY v.number DESC LIMIT 1) latest ON true
        JOIN playtest_snapshot s ON s.id = latest.snapshot_id
        WHERE ${moderator ? Prisma.sql`p.blocked_at IS NOT NULL` : Prisma.sql`a.user_id = ${userId}`}
          AND s.schema_version <> 1 AND s.asset_pack_id <> ${excludeAssetPack}
          ${boundary ? Prisma.sql`AND (p.created_at < ${boundary.createdAt} OR (p.created_at = ${boundary.createdAt} AND p.id < ${boundary.id}::uuid))` : Prisma.empty}
        ORDER BY p.created_at DESC, p.id DESC LIMIT ${PUBLICATION_LIMITS.pageSize + 1}
      `)
      const rows = await transaction.publication.findMany({ where: { ...where, id: { in: ids.map(row => row.id) } }, include, orderBy: [...order] })
      return page(rows, row => ({ ...managedView(row), latestSubmission: row.versions[0] ? submissionView(row.versions[0]) : null, ...(moderator ? { canModerate: row.author.userId !== userId } : {}) }))
    }, { isolationLevel: 'RepeatableRead' })
  }
  async submit(userId: string, draftId: string, value: unknown) {
    const input = submissionInput(value)
    const requestHash = createHash('sha256').update(canonicalJson({ expectedRevision: input.expectedRevision, description: input.description, difficulty: input.difficulty })).digest('hex')
    return this.transaction(async transaction => {
      // Consistent user -> draft -> publication order serializes capacity, snapshots and retries.
      await transaction.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`
      await transaction.$queryRaw`SELECT id FROM draft WHERE id = ${draftId}::uuid AND owner_id = ${userId} FOR UPDATE`
      const draft = await transaction.draft.findFirst({ where: { id: draftId, ownerId: userId } })
      if (!draft) throw missing()
      const author = await transaction.authorProfile.findUnique({ where: { userId }, include: authorInclude })
      if (!author) throw new ApiError(409, 'AUTHOR_PROFILE_REQUIRED', 'Choose your public author name before submitting')
      const existing = await transaction.publication.findUnique({ where: { draftId } })
      const publication = existing ? await this.lock(transaction, existing.id) : await transaction.publication.create({ data: { draftId, authorId: author.id, createdAt: this.clock() }, include: { author: { include: authorInclude } } })
      const previous = await transaction.publicationVersion.findUnique({ where: { publicationId_requestId: { publicationId: publication.id, requestId: input.requestId } }, include: versionInclude })
      if (previous) {
        if (previous.requestHash !== requestHash) throw conflict('This submission request ID was already used for different content')
        return { created: false, publication: managedView(publication), submission: submissionView(previous) }
      }
      if (draft.archivedAt || draft.revision !== input.expectedRevision) throw new ApiError(409, 'DRAFT_CONFLICT', 'Save and reload the active working draft before submitting')
      if (await transaction.publicationVersion.count({ where: { publicationId: publication.id, status: 'pending' } })) throw conflict('Review or withdraw the pending submission before submitting another version')
      if (await transaction.publicationVersion.count({ where: { publication: { authorId: author.id }, status: 'pending' } }) >= PUBLICATION_LIMITS.pendingPerAuthor) throw new ApiError(409, 'SUBMISSION_CAPACITY', 'Review or withdraw an existing submission first')
      const last = await transaction.publicationVersion.aggregate({ where: { publicationId: publication.id }, _max: { number: true } })
      const number = (last._max.number ?? 0) + 1
      if (number > PUBLICATION_LIMITS.versionsPerPublication) throw new ApiError(409, 'VERSION_CAPACITY', 'This publication has reached its version limit')
      const snapshot = await savedSnapshot(transaction, draft, LOCAL_PLAYTEST_RUNTIME, this.clock())
      const sources = snapshot.schemaVersion === 2 ? [...new Set(parseLevelV2(snapshot.document, 'playable').channels.map(channel => channel.source))].sort() : []
      const submission = await transaction.publicationVersion.create({ data: { publicationId: publication.id, draftId, snapshotId: snapshot.id, number, requestId: input.requestId, requestHash, description: input.description, difficulty: input.difficulty, sources, createdAt: this.clock() }, include: versionInclude })
      await this.audit(transaction, publication.id, userId, 'submitted', '', number)
      return { created: true, publication: managedView(publication), submission: submissionView(submission) }
    })
  }
  async submissions(userId: string, publicationId: string, cursor?: string, excludeAssetPack?: ExcludedAssetPack) {
    const publication = await this.owned(userId, publicationId)
    const where = { publicationId, ...versionListFilter(excludeAssetPack) }
    const boundary = cursorCheck(cursor, cursor ? await this.database.publicationVersion.findFirst({ where: { ...where, id: cursor } }) : null)
    const result = page(await this.database.publicationVersion.findMany({ where: { ...where, ...(boundary ? { number: { lt: boundary.number } } : {}) }, include: versionInclude, orderBy: { number: 'desc' }, take: PUBLICATION_LIMITS.pageSize + 1 }), submissionView)
    return { publication: managedView(publication), ...result }
  }
  async inspect(userId: string, submissionId: string) {
    const row = await this.database.publicationVersion.findFirst({ where: { id: submissionId, ...(this.admins.has(userId) ? {} : { publication: { author: { userId } } }) }, include: { snapshot: true, publication: { include: { author: { include: authorInclude } } } } })
    if (!row) throw missing()
    return { publication: managedView(row.publication), submission: submissionView(row), document: row.snapshot.document }
  }
  async decide(userId: string, submissionId: string, value: unknown) {
    this.admin(userId)
    const body = exactBody(value, ['decision', 'reason'])
    const decision = choice(body.decision, ['approved', 'rejected'] as const)
    const reason = textField(body.reason, 'Review reason', decision === 'rejected' ? 5 : 0, 1000)
    return this.finishSubmission(userId, submissionId, decision, reason || null)
  }
  async withdraw(userId: string, submissionId: string) { return this.finishSubmission(userId, submissionId, 'withdrawn', null) }
  private async finishSubmission(userId: string, submissionId: string, status: 'approved' | 'rejected' | 'withdrawn', reason: string | null) {
    return this.transaction(async transaction => {
      const identity = await transaction.publicationVersion.findUnique({ where: { id: submissionId }, select: { publicationId: true } })
      if (!identity) throw missing()
      const publication = await this.lock(transaction, identity.publicationId)
      if (status === 'withdrawn') { if (publication.author.userId !== userId) throw missing() }
      else {
        this.admin(userId)
        if (publication.author.userId === userId) throw new ApiError(403, 'SELF_REVIEW_FORBIDDEN', 'Another moderator must review your submission')
      }
      const row = await transaction.publicationVersion.findUniqueOrThrow({ where: { id: submissionId }, include: { snapshot: true } })
      if (row.status !== 'pending') {
        if (row.status === status && row.reviewerId === userId && row.reviewReason === reason) return { publication: managedView(publication), submission: submissionView(row) }
        throw conflict('This submission already has a final decision')
      }
      if (status === 'approved') snapshotDocument(row.snapshot.document, LOCAL_PLAYTEST_RUNTIME)
      const updated = await transaction.publicationVersion.update({ where: { id: submissionId }, data: { status, reviewedAt: this.clock(), reviewerId: userId, reviewReason: reason }, include: versionInclude })
      const selected = status === 'approved' ? await transaction.publication.update({ where: { id: publication.id }, data: { currentVersionId: submissionId, revision: { increment: 1 } }, include: { author: { include: authorInclude } } }) : publication
      await this.audit(transaction, publication.id, userId, status, reason ?? '', row.number)
      return { publication: managedView(selected), submission: submissionView(updated) }
    })
  }
  async visibility(userId: string, publicationId: string, value: unknown, moderator = false) {
    if (moderator) this.admin(userId)
    const body = exactBody(value, moderator ? ['expectedRevision', 'blocked', 'reason'] : ['expectedRevision', 'hidden'])
    const expectedRevision = revision(body.expectedRevision)
    const enabled = moderator ? body.blocked : body.hidden
    if (typeof enabled !== 'boolean') throw new ApiError(400, 'INVALID_PUBLICATION_INPUT', 'Expected a visibility state')
    const reason = moderator ? textField(body.reason, 'Moderation reason', 5, 1000) : ''
    return this.transaction(async transaction => {
      const row = await this.lock(transaction, publicationId)
      if (!moderator && row.author.userId !== userId) throw missing()
      if (moderator && row.author.userId === userId) throw new ApiError(403, 'SELF_REVIEW_FORBIDDEN', 'Another moderator must handle your publication')
      if (row.revision !== expectedRevision) throw conflict('Publication state changed. Refresh before continuing.')
      if (!moderator && !enabled && (row.blockedAt || !row.currentVersionId)) throw conflict('An available approved version is required before publishing')
      const changed = await transaction.publication.update({ where: { id: row.id }, data: { ...(moderator ? { blockedAt: enabled ? this.clock() : null, blockedReason: enabled ? reason : null } : { hiddenAt: enabled ? this.clock() : null }), revision: { increment: 1 } }, include: { author: { include: authorInclude } } })
      await this.audit(transaction, row.id, userId, moderator ? enabled ? 'blocked' : 'unblocked' : enabled ? 'hidden' : 'restored', reason)
      return { publication: managedView(changed) }
    })
  }

  async browse(value: unknown) {
    const input = browseInput(value)
    const version: Prisma.PublicationVersionWhereInput = {
      status: 'approved', ...versionListFilter(input.excludeAssetPack), ...(input.difficulty ? { difficulty: input.difficulty } : {}), ...(input.source ? { sources: { has: input.source } } : {}),
      ...(input.search ? { OR: [{ description: { contains: literalSearch(input.search), mode: 'insensitive' } }, { snapshot: { title: { contains: literalSearch(input.search), mode: 'insensitive' } } }] } : {}),
    }
    const where: Prisma.PublicationWhereInput = { ...visible, ...(input.author ? { authorId: input.author } : {}), currentVersion: { is: version } }
    const boundary = cursorCheck(input.cursor, input.cursor ? await this.database.publication.findFirst({ where: { ...where, id: input.cursor } }) : null)
    return page(await this.database.publication.findMany({ where: { ...where, ...after(boundary) }, include: { author: { include: authorInclude }, currentVersion: { include: versionInclude } }, orderBy: [...order], take: PUBLICATION_LIMITS.pageSize + 1 }), row => ({ id: row.id, author: input.avatars ? publicAuthor(row.author) : legacyPublicAuthor(row.author), version: approvedView(row.currentVersion!) }))
  }
  async publicAuthor(authorId: string) {
    const row = await this.database.authorProfile.findUnique({ where: { id: authorId }, include: authorInclude })
    if (!row) throw missing()
    return { author: publicAuthor(row) }
  }
  private async available(publicationId: string, database: Transaction = this.database) {
    const row = await database.publication.findFirst({ where: { id: publicationId, ...visible }, include: { author: { include: authorInclude } } })
    if (!row) throw missing()
    return row
  }
  async publicVersion(publicationId: string, number?: number, avatars = false) {
    // A transaction keeps visibility and selected version in one consistent read.
    return this.database.$transaction(async transaction => {
      const publication = await this.available(publicationId, transaction)
      const row = await transaction.publicationVersion.findFirst({ where: { publicationId, status: 'approved', ...(number ? { number } : { id: publication.currentVersionId! }) }, include: { snapshot: true } })
      if (!row) throw missing()
      return { id: publicationId, author: avatars ? publicAuthor(publication.author) : legacyPublicAuthor(publication.author), version: approvedView(row), document: row.snapshot.document }
    }, { isolationLevel: 'RepeatableRead' })
  }
  async publicHistory(publicationId: string, cursor?: string, excludeAssetPack?: ExcludedAssetPack) {
    return this.database.$transaction(async transaction => {
      await this.available(publicationId, transaction)
      const where = { publicationId, status: 'approved', ...versionListFilter(excludeAssetPack) }
      const boundary = cursorCheck(cursor, cursor ? await transaction.publicationVersion.findFirst({ where: { ...where, id: cursor } }) : null)
      return page(await transaction.publicationVersion.findMany({ where: { ...where, ...(boundary ? { number: { lt: boundary.number } } : {}) }, include: versionInclude, orderBy: { number: 'desc' }, take: PUBLICATION_LIMITS.pageSize + 1 }), approvedView)
    }, { isolationLevel: 'RepeatableRead' })
  }
  async reviewQueue(userId: string, cursor?: string, excludeAssetPack?: ExcludedAssetPack) {
    this.admin(userId)
    const where = { status: 'pending', ...versionListFilter(excludeAssetPack) }
    const boundary = cursorCheck(cursor, cursor ? await this.database.publicationVersion.findFirst({ where: { ...where, id: cursor } }) : null)
    return page(await this.database.publicationVersion.findMany({ where: { ...where, ...after(boundary) }, include: { ...versionInclude, publication: { include: { author: { include: authorInclude } } } }, orderBy: [...order], take: PUBLICATION_LIMITS.pageSize + 1 }), row => ({ publication: managedView(row.publication), submission: submissionView(row), canReview: row.publication.author.userId !== userId }))
  }
  async report(userId: string, publicationId: string, number: number, value: unknown) {
    const input = reportInput(value)
    return this.transaction(async transaction => {
      await this.lock(transaction, publicationId)
      // Exact retries remain readable after takedown; new reports require current public access.
      const version = await transaction.publicationVersion.findFirst({ where: { publicationId, number, status: 'approved' } })
      if (!version) throw missing()
      const previous = await transaction.communityReport.findUnique({ where: { reporterId_versionId: { reporterId: userId, versionId: version.id } } })
      if (previous) {
        if (previous.category !== input.category || previous.details !== input.details) throw conflict('You already reported this version; its original report is retained')
        return { created: false, report: reportView(previous) }
      }
      await this.available(publicationId, transaction)
      const row = await transaction.communityReport.create({ data: { publicationId, versionId: version.id, reporterId: userId, ...input, createdAt: this.clock() } })
      return { created: true, report: reportView(row) }
    })
  }
  async reports(userId: string, cursor?: string, moderator = false, excludeAssetPack?: ExcludedAssetPack) {
    if (moderator) this.admin(userId)
    const where = { ...(moderator ? { status: 'open' } : { reporterId: userId }), ...(excludeAssetPack ? { version: versionListFilter(excludeAssetPack) } : {}) }
    const boundary = cursorCheck(cursor, cursor ? await this.database.communityReport.findFirst({ where: { ...where, id: cursor } }) : null)
    return page(await this.database.communityReport.findMany({ where: { ...where, ...after(boundary) }, include: { publication: { include: { author: { include: authorInclude } } } }, orderBy: [...order], take: PUBLICATION_LIMITS.pageSize + 1 }), row => ({ ...reportView(row), ...(moderator ? { canResolve: row.reporterId !== userId && row.publication.author.userId !== userId } : {}) }))
  }
  async resolveReport(userId: string, id: string, value: unknown) {
    this.admin(userId)
    const body = exactBody(value, ['status', 'reason'])
    const status = choice(body.status, ['dismissed', 'action_taken'] as const)
    const reason = textField(body.reason, 'Resolution', 5, 1000)
    return this.transaction(async transaction => {
      const identity = await transaction.communityReport.findUnique({ where: { id }, select: { publicationId: true } })
      if (!identity) throw missing()
      const publication = await this.lock(transaction, identity.publicationId)
      const row = await transaction.communityReport.findUniqueOrThrow({ where: { id } })
      if (publication.author.userId === userId || row.reporterId === userId) throw new ApiError(403, 'SELF_REVIEW_FORBIDDEN', 'Another moderator must handle this report')
      if (row.status !== 'open') {
        if (row.status === status && row.resolverId === userId && row.resolution === reason) return { report: reportView(row) }
        throw conflict('This report already has a final resolution')
      }
      if (status === 'action_taken' && !publication.blockedAt) throw conflict('Block the publication before marking a takedown report as action taken')
      const updated = await transaction.communityReport.update({ where: { id }, data: { status, resolvedAt: this.clock(), resolverId: userId, resolution: reason } })
      await this.audit(transaction, publication.id, userId, 'report_resolved')
      return { report: reportView(updated) }
    })
  }
  async events(userId: string, publicationId: string, cursor?: string, excludeAssetPack?: ExcludedAssetPack) {
    if (!this.admins.has(userId)) await this.owned(userId, publicationId)
    else if (!await this.database.publication.findUnique({ where: { id: publicationId } })) throw missing()
    const versions = excludeAssetPack ? await this.database.publicationVersion.findMany({ where: { publicationId }, select: { number: true, snapshot: { select: { schemaVersion: true, assetPackId: true } } }, orderBy: { number: 'desc' } }) : null
    const where: Prisma.PublicationEventWhereInput = { publicationId, ...(versions ? { AND: [{ OR: [
      { versionNumber: { in: versions.filter(row => !excludesSnapshot(row.snapshot, excludeAssetPack)).map(row => row.number) } },
      ...(versions[0] && !excludesSnapshot(versions[0].snapshot, excludeAssetPack) ? [{ versionNumber: null }] : []),
    ] }] } : {}) }
    const boundary = cursorCheck(cursor, cursor ? await this.database.publicationEvent.findFirst({ where: { ...where, id: cursor } }) : null)
    return page(await this.database.publicationEvent.findMany({ where: { ...where, ...after(boundary) }, orderBy: [...order], take: PUBLICATION_LIMITS.pageSize + 1 }), row => ({ id: row.id, action: row.action, versionNumber: row.versionNumber, reason: row.reason, createdAt: row.createdAt.toISOString() }))
  }
}
