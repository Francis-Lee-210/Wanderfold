import { avatarIdFromImage } from '@journalocracy/contracts'
import { createHash, randomUUID } from 'node:crypto'
import type { ReportedContent } from '@journalocracy/contracts'
import type { Prisma } from '../generated/prisma/client.js'
import type { Database } from '../database.js'
import { excludedAssetPack, excludesSnapshot, versionListFilter, type ExcludedAssetPack } from '../snapshots/list-filter.js'
import { ApiError, uuid } from '../http/errors.js'
import { commentEditInput, commentInput, editInput, floorPageInput, pageInput, playerReviewInput, postInput, postPageInput, reportInput, resolutionInput } from './input.js'

type Tx = Prisma.TransactionClient
const visible = { hiddenAt: null, blockedAt: null, currentVersion: { is: { status: 'approved' } } } satisfies Prisma.PublicationWhereInput
const unavailable = () => new ApiError(404, 'COMMUNITY_CONTENT_NOT_FOUND', 'This community content is unavailable')
const conflict = (message: string) => new ApiError(409, 'COMMUNITY_CONFLICT', message)
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const literalSearch = (value: string) => value.replace(/[\\%_]/g, '\\$&')
const authorName = (user: { username: string | null; image: string | null; authorProfile: { displayName: string } | null } | null) => user?.authorProfile?.displayName ?? user?.username ?? 'Community member'
const postInclude = { author: { select: { username: true, image: true, authorProfile: { select: { displayName: true } } } }, linkedPublication: { select: { id: true, hiddenAt: true, blockedAt: true, currentVersion: { select: { status: true } } } }, linkedVersion: { select: { number: true, snapshot: { select: { title: true, schemaVersion: true, assetPackId: true } } } }, _count: { select: { comments: { where: { deletedAt: null, hiddenAt: null } } } } } as const
const commentInclude = { author: { select: { username: true, image: true, authorProfile: { select: { displayName: true } } } }, replyTo: { include: { author: { select: { username: true, image: true, authorProfile: { select: { displayName: true } } } } } } } as const

export class CommunityStore {
  private readonly db: Database
  private readonly admins: ReadonlySet<string>
  private readonly clock: () => Date
  constructor(db: Database, admins: ReadonlySet<string>, clock: () => Date = () => new Date()) { this.db = db; this.admins = admins; this.clock = clock }

  private transaction<T>(work: (tx: Tx) => Promise<T>) { return this.db.$transaction(work, { maxWait: 10000, timeout: 10000 }) }
  private admin(userId: string) { if (!this.admins.has(userId)) throw new ApiError(403, 'MODERATOR_REQUIRED', 'A server-configured moderator is required') }

  private async publicPublication(id: string, tx: Tx | Database = this.db) {
    const row = await tx.publication.findFirst({ where: { id, ...visible }, include: { author: { select: { userId: true } }, currentVersion: true } })
    if (!row || !row.currentVersion) throw unavailable()
    return row
  }

  private async postRow(id: string, tx: Tx | Database = this.db, includeDeleted = false) {
    const row = await tx.forumPost.findFirst({ where: { id, hiddenAt: null, ...(includeDeleted ? {} : { deletedAt: null }) }, include: postInclude })
    if (!row) throw unavailable()
    return row
  }

  private postView(row: Awaited<ReturnType<CommunityStore['postRow']>>, userId?: string, excludeAssetPack?: ExcludedAssetPack) {
    const linked = row.linkedVersion && !excludesSnapshot(row.linkedVersion.snapshot, excludeAssetPack) && row.linkedPublication && row.linkedPublication.hiddenAt === null && row.linkedPublication.blockedAt === null && row.linkedPublication.currentVersion?.status === 'approved'
      ? { id: row.linkedPublication.id, versionNumber: row.linkedVersion.number, title: row.linkedVersion.snapshot.title }
      : null
    return { id: row.id, title: row.deletedAt ? 'Post deleted' : row.title, body: row.deletedAt ? '' : row.body, author: authorName(row.author), avatarId: avatarIdFromImage(row.author?.image), mine: userId !== undefined && row.authorUserId === userId, linkedMap: linked, revision: row.revision, replyCount: row._count.comments, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(), deleted: row.deletedAt !== null }
  }

  async listPosts(value: unknown) {
    const { limit, cursor, search, author, publication, excludeAssetPack } = postPageInput(value)
    const publicNames: Prisma.UserWhereInput[] = author ? [
      { authorProfile: { is: { displayName: { contains: literalSearch(author), mode: 'insensitive' } } } },
      { authorProfile: { is: null }, username: { contains: literalSearch(author), mode: 'insensitive' } },
      ...('Community member'.toLowerCase().includes(author.toLowerCase()) ? [{ authorProfile: { is: null }, username: null }] : []),
    ] : []
    const where: Prisma.ForumPostWhereInput = {
      deletedAt: null, hiddenAt: null,
      ...(search ? { OR: [{ title: { contains: literalSearch(search), mode: 'insensitive' } }, { body: { contains: literalSearch(search), mode: 'insensitive' } }] } : {}),
      ...(author ? { author: { OR: publicNames } } : {}),
      ...(publication ? { linkedPublicationId: publication, linkedPublication: { is: visible } } : {}),
    }
    const boundary = cursor ? await this.db.forumPost.findUnique({ where: { id: cursor }, select: { id: true, createdAt: true } }) : null
    if (cursor && !boundary) throw new ApiError(400, 'INVALID_CURSOR', 'This list changed. Refresh the first page.')
    const rows = await this.db.forumPost.findMany({ where: { AND: [where, ...(boundary ? [{ OR: [{ createdAt: { lt: boundary.createdAt } }, { createdAt: boundary.createdAt, id: { lt: boundary.id } }] }] : [])] }, include: postInclude, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: limit + 1 })
    return { items: rows.slice(0, limit).map(row => this.postView(row, undefined, excludeAssetPack)), nextCursor: rows.length > limit ? rows[limit - 1].id : null }
  }

  async createPost(userId: string, value: unknown) {
    const input = postInput(value)
    const requestHash = digest(input)
    return this.transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`
      const previous = await tx.forumPost.findUnique({ where: { authorUserId_requestId: { authorUserId: userId, requestId: input.requestId } }, include: postInclude })
      if (previous) {
        if (previous.requestHash !== requestHash) throw conflict('This request ID was already used for different post content')
        return { created: false, post: this.postView(previous, userId) }
      }
      if (input.linkedPublicationId && input.linkedVersionId) {
        const publication = await this.publicPublication(input.linkedPublicationId, tx)
        const version = await tx.publicationVersion.findFirst({ where: { id: input.linkedVersionId, publicationId: publication.id, status: 'approved' } })
        if (!version) throw unavailable()
      }
      const row = await tx.forumPost.create({ data: { authorUserId: userId, title: input.title, body: input.body, linkedPublicationId: input.linkedPublicationId, linkedVersionId: input.linkedVersionId, requestId: input.requestId, requestHash, createdAt: this.clock() }, include: postInclude })
      return { created: true, post: this.postView(row, userId) }
    })
  }

  async getPost(id: string, userId?: string, excludeAssetPack?: ExcludedAssetPack) { return { post: this.postView(await this.postRow(id, this.db, true), userId, excludeAssetPack) } }

  async editPost(userId: string, id: string, value: unknown) {
    const input = editInput(value)
    if (!input.title && !input.body) throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Provide a title or body')
    return this.transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM forum_post WHERE id = ${id}::uuid FOR UPDATE`
      const current = await tx.forumPost.findFirst({ where: { id, deletedAt: null, hiddenAt: null }, include: postInclude })
      if (!current) throw unavailable()
      if (current.authorUserId !== userId) throw unavailable()
      if (current.revision !== input.expectedRevision) throw conflict('This post changed. Reload before editing.')
      const row = await tx.forumPost.update({ where: { id }, data: { ...(input.title ? { title: input.title } : {}), ...(input.body ? { body: input.body } : {}), revision: { increment: 1 }, updatedAt: this.clock() }, include: postInclude })
      return { post: this.postView(row, userId) }
    })
  }

  async deletePost(userId: string, id: string, expectedRevision: number) {
    return this.transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM forum_post WHERE id = ${id}::uuid FOR UPDATE`
      const row = await tx.forumPost.findFirst({ where: { id, deletedAt: null, hiddenAt: null }, include: postInclude })
      if (!row) throw unavailable()
      if (row.authorUserId !== userId) throw unavailable()
      if (row.revision !== expectedRevision) throw conflict('This post changed. Reload before deleting.')
      const deleted = await tx.forumPost.update({ where: { id }, data: { title: 'Post deleted', body: '', deletedAt: this.clock(), revision: { increment: 1 }, updatedAt: this.clock() }, include: postInclude })
      return { post: this.postView(deleted, userId) }
    })
  }

  private commentView(row: { id: string; authorUserId: string | null; floorNumber: number; body: string; revision: number; createdAt: Date; updatedAt: Date; deletedAt: Date | null; hiddenAt: Date | null; author: { username: string | null; image: string | null; authorProfile: { displayName: string } | null } | null; replyTo: { id: string; floorNumber: number; deletedAt: Date | null; hiddenAt: Date | null; body: string; author: { username: string | null; image: string | null; authorProfile: { displayName: string } | null } | null } | null }, userId?: string) {
    const replyTo = row.replyTo ? { id: row.replyTo.id, floorNumber: row.replyTo.floorNumber, author: authorName(row.replyTo.author), avatarId: avatarIdFromImage(row.replyTo.author?.image), visible: row.replyTo.deletedAt === null && row.replyTo.hiddenAt === null, excerpt: row.replyTo.deletedAt === null && row.replyTo.hiddenAt === null ? row.replyTo.body.slice(0, 180) : null } : null
    return { id: row.id, floorNumber: row.floorNumber, body: row.deletedAt || row.hiddenAt ? '' : row.body, deleted: row.deletedAt !== null, hidden: row.hiddenAt !== null, author: authorName(row.author), avatarId: avatarIdFromImage(row.author?.image), mine: userId !== undefined && row.authorUserId === userId, replyTo, revision: row.revision, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() }
  }

  async listComments(postId: string, value: unknown, userId?: string) {
    await this.postRow(postId)
    const { limit, afterFloor } = floorPageInput(value)
    const rows = await this.db.forumComment.findMany({ where: { postId, floorNumber: { gt: afterFloor } }, include: commentInclude, orderBy: { floorNumber: 'asc' }, take: limit + 1 })
    return { items: rows.slice(0, limit).map(row => this.commentView(row, userId)), nextCursor: rows.length > limit ? String(rows[limit - 1].floorNumber) : null }
  }

  async createComment(userId: string, postId: string, value: unknown) {
    const input = commentInput(value)
    const requestHash = digest(input)
    return this.transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM forum_post WHERE id = ${postId}::uuid FOR UPDATE`
      const post = await tx.forumPost.findFirst({ where: { id: postId, deletedAt: null, hiddenAt: null } })
      if (!post) throw unavailable()
      const previous = await tx.forumComment.findFirst({ where: { postId, authorUserId: userId, requestId: input.requestId }, include: commentInclude })
      if (previous) {
        if (previous.requestHash !== requestHash) throw conflict('This request ID was already used for different comment content')
        return { created: false, comment: this.commentView(previous, userId) }
      }
      if (input.replyToCommentId) {
        await tx.$queryRaw`SELECT id FROM forum_comment WHERE id = ${input.replyToCommentId}::uuid AND post_id = ${postId}::uuid FOR UPDATE`
        const target = await tx.forumComment.findFirst({ where: { id: input.replyToCommentId, postId, deletedAt: null, hiddenAt: null } })
        if (!target) throw unavailable()
      }
      const floorNumber = post.nextFloorNumber
      await tx.forumPost.update({ where: { id: postId }, data: { nextFloorNumber: { increment: 1 } } })
      const row = await tx.forumComment.create({ data: { postId, authorUserId: userId, floorNumber, replyToCommentId: input.replyToCommentId, body: input.body, requestId: input.requestId, requestHash, createdAt: this.clock() }, include: commentInclude })
      return { created: true, comment: this.commentView(row, userId) }
    })
  }

  async editComment(userId: string, id: string, value: unknown) {
    const input = commentEditInput(value)
    return this.transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM forum_comment WHERE id = ${id}::uuid FOR UPDATE`
      const row = await tx.forumComment.findFirst({ where: { id, deletedAt: null, hiddenAt: null, post: { deletedAt: null, hiddenAt: null } }, include: commentInclude })
      if (!row || row.authorUserId !== userId) throw unavailable()
      if (row.revision !== input.expectedRevision) throw conflict('This floor changed. Reload before editing.')
      const updated = await tx.forumComment.update({ where: { id }, data: { body: input.body, revision: { increment: 1 }, updatedAt: this.clock() }, include: commentInclude })
      return { comment: this.commentView(updated, userId) }
    })
  }

  async deleteComment(userId: string, id: string, expectedRevision: number) {
    return this.transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM forum_comment WHERE id = ${id}::uuid FOR UPDATE`
      const row = await tx.forumComment.findFirst({ where: { id, deletedAt: null, hiddenAt: null, post: { deletedAt: null, hiddenAt: null } }, include: commentInclude })
      if (!row || row.authorUserId !== userId) throw unavailable()
      if (row.revision !== expectedRevision) throw conflict('This floor changed. Reload before deleting.')
      const deleted = await tx.forumComment.update({ where: { id }, data: { body: '', deletedAt: this.clock(), revision: { increment: 1 }, updatedAt: this.clock() }, include: commentInclude })
      return { comment: this.commentView(deleted, userId) }
    })
  }

  async feedback(publicationId: string, userId?: string) {
    const publication = await this.publicPublication(publicationId)
    const versionId = publication.currentVersionId!
    const [votes, reviews] = await Promise.all([
      this.db.mapVote.count({ where: { publicationId } }),
      this.db.playerMapReview.aggregate({ where: { versionId, deletedAt: null, hiddenAt: null }, _count: { _all: true }, _avg: { rating: true } }),
    ])
    const mine = userId ? await this.db.mapVote.findUnique({ where: { publicationId_voterUserId: { publicationId, voterUserId: userId } } }) : null
    return { publicationId, currentVersionId: versionId, voteCount: votes, voted: mine !== null, reviewCount: reviews._count._all, averageRating: reviews._avg.rating === null ? null : Number(reviews._avg.rating.toFixed(2)), canVote: publication.author.userId !== userId, canReview: publication.author.userId !== userId }
  }

  async vote(userId: string, publicationId: string, enabled: boolean) {
    return this.transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM publication WHERE id = ${publicationId}::uuid FOR UPDATE`
      const publication = await this.publicPublication(publicationId, tx)
      if (publication.author.userId === userId) throw new ApiError(403, 'SELF_VOTE_FORBIDDEN', 'Authors cannot vote for their own publication')
      if (enabled) await tx.mapVote.upsert({ where: { publicationId_voterUserId: { publicationId, voterUserId: userId } }, create: { publicationId, voterUserId: userId, createdAt: this.clock() }, update: {} })
      else await tx.mapVote.deleteMany({ where: { publicationId, voterUserId: userId } })
      const [voteCount, aggregate, mine] = await Promise.all([
        tx.mapVote.count({ where: { publicationId } }),
        tx.playerMapReview.aggregate({ where: { versionId: publication.currentVersionId!, deletedAt: null, hiddenAt: null }, _count: { _all: true }, _avg: { rating: true } }),
        tx.mapVote.findUnique({ where: { publicationId_voterUserId: { publicationId, voterUserId: userId } } }),
      ])
      return { publicationId, currentVersionId: publication.currentVersionId, voteCount, voted: mine !== null, reviewCount: aggregate._count._all, averageRating: aggregate._avg.rating === null ? null : Number(aggregate._avg.rating.toFixed(2)), canVote: true, canReview: true }
    })
  }

  async listPlayerReviews(publicationId: string, versionNumber: number, value: unknown, userId?: string) {
    const { limit, cursor, excludeAssetPack } = pageInput(value)
    const publication = await this.publicPublication(publicationId)
    const version = await this.db.publicationVersion.findFirst({ where: { publicationId, number: versionNumber, status: 'approved', ...versionListFilter(excludeAssetPack) }, select: { id: true, number: true } })
    if (!version) throw unavailable()
    const boundary = cursor ? await this.db.playerMapReview.findFirst({ where: { id: cursor, versionId: version.id, deletedAt: null, hiddenAt: null } }) : null
    if (cursor && !boundary) throw new ApiError(400, 'INVALID_CURSOR', 'This review list changed. Refresh the first page.')
    const rows = await this.db.playerMapReview.findMany({ where: { versionId: version.id, deletedAt: null, hiddenAt: null, ...(boundary ? { OR: [{ createdAt: { lt: boundary.createdAt } }, { createdAt: boundary.createdAt, id: { lt: boundary.id } }] } : {}) }, include: { reviewer: { select: { id: true, username: true, image: true, authorProfile: { select: { displayName: true } } } } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: limit + 1 })
    return { publicationId, version: version.number, current: publication.currentVersionId === version.id, averageRating: null, reviewCount: await this.db.playerMapReview.count({ where: { versionId: version.id, deletedAt: null, hiddenAt: null } }), items: rows.slice(0, limit).map(row => ({ id: row.id, rating: row.rating, body: row.body, author: authorName(row.reviewer), avatarId: avatarIdFromImage(row.reviewer?.image), createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(), revision: row.revision, mine: userId === row.reviewerUserId })), nextCursor: rows.length > limit ? rows[limit - 1].id : null }
  }

  async reviews(publicationId: string, versionNumber: number, value: unknown, userId?: string) {
    const result = await this.listPlayerReviews(publicationId, versionNumber, value, userId)
    const { excludeAssetPack } = pageInput(value)
    const publication = await this.publicPublication(publicationId)
    const version = await this.db.publicationVersion.findFirst({ where: { publicationId, number: versionNumber, status: 'approved', ...versionListFilter(excludeAssetPack) }, select: { id: true } })
    if (!version) throw unavailable()
    const [aggregate, mine] = await Promise.all([
      this.db.playerMapReview.aggregate({ where: { versionId: version.id, deletedAt: null, hiddenAt: null }, _count: { _all: true }, _avg: { rating: true } }),
      userId ? this.db.playerMapReview.findUnique({ where: { versionId_reviewerUserId: { versionId: version.id, reviewerUserId: userId } } }) : null,
    ])
    return { ...result, averageRating: aggregate._avg.rating === null ? null : Number(aggregate._avg.rating.toFixed(2)), reviewCount: aggregate._count._all, ...(userId === undefined ? {} : { canReview: publication.author.userId !== userId, myReview: mine ? { id: mine.id, rating: mine.rating, body: mine.body, revision: mine.revision, deleted: mine.deletedAt !== null, hidden: mine.hiddenAt !== null } : null }) }
  }

  async saveReview(userId: string, publicationId: string, versionNumber: number, value: unknown, remove = false) {
    const input = remove ? null : playerReviewInput(value)
    if (remove && (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => key !== 'expectedRevision'))) throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Expected a review revision')
    const target = remove ? value as { expectedRevision: number } : input!
    if (!Number.isInteger(target.expectedRevision) || target.expectedRevision < 0) throw new ApiError(400, 'INVALID_REVISION', 'Expected a saved review revision')
    return this.transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM publication WHERE id = ${publicationId}::uuid FOR UPDATE`
      const publication = await this.publicPublication(publicationId, tx)
      if (publication.author.userId === userId) throw new ApiError(403, 'SELF_REVIEW_FORBIDDEN', 'Authors cannot review their own publication')
      const version = await tx.publicationVersion.findFirst({ where: { publicationId, number: versionNumber, status: 'approved' } })
      if (!version) throw unavailable()
      const current = await tx.playerMapReview.findUnique({ where: { versionId_reviewerUserId: { versionId: version.id, reviewerUserId: userId } } })
      if ((current?.revision ?? 0) !== target.expectedRevision) throw conflict('Your review changed. Reload before saving.')
      const now = this.clock()
      if (remove) {
        if (!current || current.deletedAt) throw unavailable()
        if (current.hiddenAt) throw conflict('A moderator hid this review. Contact the moderation team before changing it.')
        await tx.playerMapReview.update({ where: { id: current.id }, data: { deletedAt: now, revision: { increment: 1 }, updatedAt: now } })
      } else if (current) {
        if (current.hiddenAt) throw conflict('A moderator hid this review. Contact the moderation team before changing it.')
        await tx.playerMapReview.update({ where: { id: current.id }, data: { rating: input!.rating, body: input!.body, deletedAt: null, revision: { increment: 1 }, updatedAt: now } })
      } else {
        await tx.playerMapReview.create({ data: { publicationId, versionId: version.id, reviewerUserId: userId, rating: input!.rating, body: input!.body, createdAt: now, updatedAt: now } })
      }
      const [aggregate, saved] = await Promise.all([
        tx.playerMapReview.aggregate({ where: { versionId: version.id, deletedAt: null, hiddenAt: null }, _count: { _all: true }, _avg: { rating: true } }),
        tx.playerMapReview.findUnique({ where: { versionId_reviewerUserId: { versionId: version.id, reviewerUserId: userId } } }),
      ])
      return { publicationId, version: versionNumber, averageRating: aggregate._avg.rating === null ? null : Number(aggregate._avg.rating.toFixed(2)), reviewCount: aggregate._count._all, myReview: saved ? { id: saved.id, rating: saved.rating, body: saved.body, revision: saved.revision, deleted: saved.deletedAt !== null, hidden: saved.hiddenAt !== null } : null }
    })
  }

  private async rankingFeedback(targets: Array<{ id: string; versionId: string }>) {
    const [votes, reviews] = await Promise.all([
      targets.length ? this.db.mapVote.groupBy({ by: ['publicationId'], where: { publicationId: { in: targets.map(item => item.id) } }, _count: { _all: true } }) : [],
      targets.length ? this.db.playerMapReview.groupBy({ by: ['versionId'], where: { versionId: { in: targets.map(item => item.versionId) }, deletedAt: null, hiddenAt: null }, _count: { _all: true }, _sum: { rating: true }, _avg: { rating: true } }) : [],
    ])
    const voteCounts = new Map(votes.map(row => [row.publicationId, row._count._all]))
    const reviewStats = new Map(reviews.map(row => [row.versionId, row]))
    return new Map(targets.map(target => {
      const stats = reviewStats.get(target.versionId)
      const reviewCount = stats?._count._all ?? 0
      return [target.id, {
        votes: voteCounts.get(target.id) ?? 0,
        reviewCount,
        averageRating: reviewCount ? Number(stats!._avg.rating!.toFixed(2)) : null,
        rankingScore: Number((((stats?._sum.rating ?? 0) + 15) / (reviewCount + 5)).toFixed(6)),
      }]
    }))
  }

  async rankings(value: unknown) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError(400, 'INVALID_QUERY', 'Invalid ranking query')
    const query = value as Record<string, unknown>
    if (Object.keys(query).some(key => !['sort', 'cursor', 'excludeAssetPack'].includes(key))) throw new ApiError(400, 'INVALID_QUERY', 'Unexpected ranking query')
    const excludeAssetPack = excludedAssetPack(query.excludeAssetPack)
    const availableWhere = { ...visible, currentVersion: { is: { status: 'approved', ...versionListFilter(excludeAssetPack) } } }
    const sort = query.sort === undefined ? 'votes' : query.sort
    if (sort !== 'votes' && sort !== 'rating') throw new ApiError(400, 'INVALID_QUERY', 'Choose vote or rating rankings')
    const limit = 20
    await this.db.communityRankingSnapshot.deleteMany({ where: { expiresAt: { lte: this.clock() } } })
    let snapshotId: string; let offset = 0; let snapshotItems: unknown[]
    if (query.cursor === undefined) {
      const publications = await this.db.publication.findMany({ where: availableWhere, include: { author: true, currentVersion: { include: { snapshot: { select: { title: true } } } } } })
      const feedback = await this.rankingFeedback(publications.map(item => ({ id: item.id, versionId: item.currentVersionId! })))
      const items = publications.map(row => {
        const version = row.currentVersion!
        return { id: row.id, versionNumber: version.number, versionId: version.id, title: version.snapshot.title, author: row.author.displayName, ...feedback.get(row.id)!, createdAt: row.createdAt.toISOString() }
      }).filter(row => sort === 'votes' || row.reviewCount >= 5)
      items.sort(sort === 'votes'
        ? (a, b) => b.votes - a.votes || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
        : (a, b) => b.rankingScore - a.rankingScore || b.reviewCount - a.reviewCount || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
      // Internal row marker binds the captured ordering to this optional filter.
      // It never leaves the ranking DTO and needs no schema/cursor migration.
      snapshotItems = items.slice(0, 200).map(item => ({ ...item, ...(excludeAssetPack ? { _excludeAssetPack: excludeAssetPack } : {}) }))
      const created = await this.db.communityRankingSnapshot.create({ data: { sort, items: snapshotItems as Prisma.InputJsonValue, createdAt: this.clock(), expiresAt: new Date(this.clock().getTime() + 300000) } })
      snapshotId = created.id
    } else {
      if (typeof query.cursor !== 'string') throw new ApiError(400, 'INVALID_CURSOR', 'Refresh this ranking page.')
      const match = /^([0-9a-f-]{36}):(20|40|60|80|100|120|140|160|180)$/i.exec(query.cursor)
      if (!match) throw new ApiError(400, 'INVALID_CURSOR', 'Refresh this ranking page.')
      snapshotId = uuid(match[1])
      offset = Number(match[2])
      const stored = await this.db.communityRankingSnapshot.findFirst({ where: { id: snapshotId, sort, expiresAt: { gt: this.clock() } } })
      if (!stored || !Array.isArray(stored.items)) throw new ApiError(409, 'RANKING_EXPIRED', 'This ranking page expired. Refresh the rankings.')
      snapshotItems = stored.items
      if (snapshotItems.some(item => !item || typeof item !== 'object' || Array.isArray(item) || (item as Record<string, unknown>)._excludeAssetPack !== excludeAssetPack)) throw new ApiError(400, 'INVALID_CURSOR', 'Refresh the rankings after changing the asset-pack filter.')
    }
    const selected = snapshotItems.slice(offset, offset + limit) as Array<{ id: string; versionId: string; [key: string]: unknown }>
    if (selected.length) {
      const available = await this.db.publication.findMany({ where: { id: { in: selected.map(item => item.id) }, ...availableWhere }, select: { id: true, currentVersionId: true, author: { select: { user: { select: { image: true } } } } } })
      const current = new Set(available.filter(item => selected.some(rank => rank.id === item.id && rank.versionId === item.currentVersionId)).map(item => item.id))
      const surviving = selected.filter(item => current.has(item.id))
      const feedback = await this.rankingFeedback(surviving)
      // Keep captured positions, but never return stale hidden-review totals or eligibility.
      const avatars = new Map(available.map(item => [item.id, avatarIdFromImage(item.author.user.image)]))
      const items = surviving.map(item => { const publicItem = { ...item }; delete publicItem._excludeAssetPack; return { ...publicItem, avatarId: avatars.get(item.id)!, ...feedback.get(item.id)! } }).filter(item => sort === 'votes' || item.reviewCount >= 5)
      const nextOffset = offset + limit
      return { sort, formula: sort === 'rating' ? 'rating-v1' : null, minimumReviews: sort === 'rating' ? 5 : 0, priorMean: sort === 'rating' ? 3 : null, priorReviews: sort === 'rating' ? 5 : null, items, nextCursor: nextOffset < snapshotItems.length ? `${snapshotId}:${nextOffset}` : null }
    }
    return { sort, formula: sort === 'rating' ? 'rating-v1' : null, minimumReviews: sort === 'rating' ? 5 : 0, priorMean: sort === 'rating' ? 3 : null, priorReviews: sort === 'rating' ? 5 : null, items: [], nextCursor: null }
  }

  async report(userId: string, type: string, id: string, value: unknown) {
    const input = reportInput(value)
    if (!['post', 'comment', 'review'].includes(type)) throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Choose a community content type')
    const key = type === 'post' ? { postId: id } : type === 'comment' ? { commentId: id } : { playerReviewId: id }
    try {
      return await this.transaction(async tx => {
        // Follow authoring's parent -> content lock order so visibility,
        // revisions and the accepted evidence describe one consistent state.
        if (type === 'post') {
          await tx.$queryRaw`SELECT id FROM forum_post WHERE id = ${id}::uuid FOR UPDATE`
        } else if (type === 'comment') {
          const identity = await tx.forumComment.findUnique({ where: { id }, select: { postId: true } })
          if (!identity) throw unavailable()
          await tx.$queryRaw`SELECT id FROM forum_post WHERE id = ${identity.postId}::uuid FOR UPDATE`
          await tx.$queryRaw`SELECT id FROM forum_comment WHERE id = ${id}::uuid FOR UPDATE`
        } else {
          const identity = await tx.playerMapReview.findUnique({ where: { id }, select: { publicationId: true } })
          if (!identity) throw unavailable()
          // Its identity is fixed: serialize visibility changes while allowing
          // linked posts' FK checks to take KEY SHARE without a user-lock cycle.
          await tx.$queryRaw`SELECT id FROM publication WHERE id = ${identity.publicationId}::uuid FOR NO KEY UPDATE`
          await tx.$queryRaw`SELECT id FROM player_map_review WHERE id = ${id}::uuid FOR UPDATE`
        }
        // A response retry retains its original evidence after an edit or
        // takedown. Only a new report requires current public availability.
        const prior = await tx.communityContentReport.findFirst({ where: { reporterUserId: userId, status: 'open', ...key } })
        if (prior) return { created: false, report: { id: prior.id, status: prior.status } }
        let reportedContent: ReportedContent
        if (type === 'post') {
          const row = await tx.forumPost.findFirst({ where: { id, deletedAt: null, hiddenAt: null }, select: { revision: true, title: true, body: true } })
          if (!row) throw unavailable()
          reportedContent = { schemaVersion: 1, type: 'post', ...row }
        } else if (type === 'comment') {
          const row = await tx.forumComment.findFirst({ where: { id, deletedAt: null, hiddenAt: null, post: { deletedAt: null, hiddenAt: null } }, select: { revision: true, body: true } })
          if (!row) throw unavailable()
          reportedContent = { schemaVersion: 1, type: 'comment', ...row }
        } else {
          const row = await tx.playerMapReview.findFirst({ where: { id, deletedAt: null, hiddenAt: null, publication: visible }, select: { revision: true, rating: true, body: true } })
          if (!row) throw unavailable()
          reportedContent = { schemaVersion: 1, type: 'review', ...row }
        }
        const row = await tx.communityContentReport.create({ data: { id: randomUUID(), reporterUserId: userId, ...key, reason: input.reason, details: input.details, reportedContent: reportedContent as Prisma.InputJsonValue, createdAt: this.clock() } })
        return { created: true, report: { id: row.id, status: row.status } }
      })
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        const existing = await this.db.communityContentReport.findFirst({ where: { reporterUserId: userId, status: 'open', ...key } })
        if (existing) return { created: false, report: { id: existing.id, status: existing.status } }
      }
      throw error
    }
  }

  async contentReports(userId: string, value: unknown) {
    this.admin(userId)
    const { limit, cursor, excludeAssetPack } = pageInput(value)
    // Forum discussion survives; only map-review targets inherit a map filter.
    const filter: Prisma.CommunityContentReportWhereInput = excludeAssetPack ? { AND: [{ OR: [{ playerReviewId: null }, { playerReview: { is: { version: versionListFilter(excludeAssetPack) } } }] }] } : {}
    const boundary = cursor ? await this.db.communityContentReport.findFirst({ where: { id: cursor, ...filter }, select: { id: true, createdAt: true } }) : null
    if (cursor && !boundary) throw new ApiError(400, 'INVALID_CURSOR', 'This moderation queue changed. Refresh the first page.')
    const state = { revision: true, deletedAt: true, hiddenAt: true } as const
    const rows = await this.db.communityContentReport.findMany({ where: { status: 'open', ...filter, ...(boundary ? { OR: [{ createdAt: { gt: boundary.createdAt } }, { createdAt: boundary.createdAt, id: { gt: boundary.id } }] } : {}) }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], take: limit + 1, include: { reporter: { select: { username: true, image: true, authorProfile: { select: { displayName: true } } } }, post: { select: { id: true, title: true, body: true, ...state } }, comment: { select: { id: true, floorNumber: true, body: true, postId: true, ...state } }, playerReview: { select: { id: true, body: true, rating: true, publicationId: true, version: { select: { number: true } }, ...state } } } })
    return { items: rows.slice(0, limit).map(row => {
      const current = row.post ?? row.comment ?? row.playerReview
      const target = current ? (() => { const { deletedAt, hiddenAt, ...content } = current; return { ...content, deleted: deletedAt !== null, hidden: hiddenAt !== null } })() : null
      return { id: row.id, type: row.postId ? 'post' : row.commentId ? 'comment' : 'review', targetId: row.postId ?? row.commentId ?? row.playerReviewId, reporter: authorName(row.reporter), avatarId: avatarIdFromImage(row.reporter?.image), reason: row.reason, details: row.details, createdAt: row.createdAt.toISOString(), reportedContent: row.reportedContent as ReportedContent | null, target }
    }), nextCursor: rows.length > limit ? rows[limit - 1].id : null }
  }

  async resolveContentReport(userId: string, id: string, value: unknown) {
    this.admin(userId)
    const input = resolutionInput(value)
    const row = await this.db.communityContentReport.findFirst({ where: { id, status: 'open' } })
    if (!row) throw unavailable()
    const result = await this.db.communityContentReport.updateMany({ where: { id, status: 'open' }, data: { status: input.status, resolution: input.resolution, resolverUserId: userId, resolvedAt: this.clock() } })
    if (!result.count) throw conflict('Another moderator already handled this report.')
    return { report: { id, status: input.status, resolution: input.resolution } }
  }

  async moderate(userId: string, type: string, id: string, value: unknown) {
    this.admin(userId)
    if (!['post', 'comment', 'review'].includes(type)) throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Choose a community content type')
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Expected a visibility change')
    const body = value as Record<string, unknown>
    if (Object.keys(body).some(key => !['hidden', 'reason'].includes(key)) || typeof body.hidden !== 'boolean') throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Expected hidden and reason fields')
    const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
    if (reason.length < 5 || reason.length > 1000) throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Moderation reason must contain 5–1000 characters')
    const target = type === 'post' ? { postId: id } : type === 'comment' ? { commentId: id } : { playerReviewId: id }
    return this.transaction(async tx => {
      if (type === 'post') {
        await tx.$queryRaw`SELECT id FROM forum_post WHERE id = ${id}::uuid FOR UPDATE`
        if (!await tx.forumPost.findUnique({ where: { id } })) throw unavailable()
        await tx.forumPost.update({ where: { id }, data: { hiddenAt: body.hidden ? this.clock() : null } })
      } else if (type === 'comment') {
        await tx.$queryRaw`SELECT id FROM forum_comment WHERE id = ${id}::uuid FOR UPDATE`
        if (!await tx.forumComment.findUnique({ where: { id } })) throw unavailable()
        await tx.forumComment.update({ where: { id }, data: { hiddenAt: body.hidden ? this.clock() : null } })
      } else {
        await tx.$queryRaw`SELECT id FROM player_map_review WHERE id = ${id}::uuid FOR UPDATE`
        if (!await tx.playerMapReview.findUnique({ where: { id } })) throw unavailable()
        await tx.playerMapReview.update({ where: { id }, data: { hiddenAt: body.hidden ? this.clock() : null } })
      }
      await tx.communityModerationEvent.create({ data: { id: randomUUID(), actorUserId: userId, ...target, action: body.hidden ? 'hidden' : 'restored', reason, createdAt: this.clock() } })
      return { type, id, hidden: body.hidden }
    })
  }
}
