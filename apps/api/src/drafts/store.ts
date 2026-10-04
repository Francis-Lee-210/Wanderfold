import type { Database } from '../database.js'
import { Prisma, type Draft } from '../generated/prisma/client.js'
import { ApiError } from '../http/errors.js'
import { authoredListFilter, type ExcludedAssetPack } from '../snapshots/list-filter.js'
import { authoredDocument } from './documents.js'

const summary = { id: true, title: true, schemaVersion: true, contentHash: true, revision: true, archivedAt: true, createdAt: true, updatedAt: true } as const
export const exposedDraft = (draft: Draft) => ({ id: draft.id, title: draft.title, schemaVersion: draft.schemaVersion, contentHash: draft.contentHash, document: draft.document, revision: draft.revision, archivedAt: draft.archivedAt, createdAt: draft.createdAt, updatedAt: draft.updatedAt })

/** Owns authoring transactions. Caller supplies an authenticated owner ID, never
 * a request-body owner. Updates hold the row lock until the returned read. */
export class DraftStore {
  private database: Database
  constructor(database: Database) { this.database = database }

  async list(ownerId: string, archived: boolean, limit: number, cursor?: string, excludeAssetPack?: ExcludedAssetPack) {
    const where = { ownerId, archivedAt: archived ? { not: null } : null, ...authoredListFilter(excludeAssetPack) }
    if (cursor && !await this.database.draft.findFirst({ where: { ...where, id: cursor }, select: { id: true } })) throw new ApiError(400, 'INVALID_CURSOR', 'The list cursor is no longer available')
    const values = await this.database.draft.findMany({ where, select: summary, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: limit + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) })
    return { drafts: values.slice(0, limit), nextCursor: values.length > limit ? values[limit - 1].id : null }
  }

  async get(ownerId: string, id: string) {
    const draft = await this.database.draft.findFirst({ where: { id, ownerId } })
    if (!draft) throw new ApiError(404, 'DRAFT_NOT_FOUND', 'Map not found')
    return exposedDraft(draft)
  }

  async create(ownerId: string, createKey: string, document: unknown) {
    const data = authoredDocument(document)
    try {
      const draft = await this.database.draft.create({ data: { ownerId, createKey, ...data } })
      return { draft: exposedDraft(draft), created: true }
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error
      const existing = await this.database.draft.findUnique({ where: { ownerId_createKey: { ownerId, createKey } } })
      if (!existing || existing.contentHash !== data.contentHash || existing.revision !== 1) throw new ApiError(409, 'CREATE_KEY_CONFLICT', 'This create request was already used; reload the map list')
      return { draft: exposedDraft(existing), created: false }
    }
  }

  async save(ownerId: string, id: string, expectedRevision: number, document: unknown) {
    const data = authoredDocument(document)
    return this.mutate(ownerId, id, expectedRevision, false, { ...data, revision: { increment: 1 } })
  }

  async archive(ownerId: string, id: string, expectedRevision: number, archived: boolean) {
    return this.mutate(ownerId, id, expectedRevision, !archived, { archivedAt: archived ? new Date() : null, revision: { increment: 1 } })
  }

  private async mutate(ownerId: string, id: string, expectedRevision: number, wasArchived: boolean, data: Prisma.DraftUpdateManyMutationInput) {
    return this.database.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT id FROM "user" WHERE id = ${ownerId} FOR UPDATE`
      await transaction.$queryRaw`SELECT id FROM draft WHERE id = ${id}::uuid AND owner_id = ${ownerId} FOR UPDATE`
      const result = await transaction.draft.updateMany({ where: { id, ownerId, revision: expectedRevision, archivedAt: wasArchived ? { not: null } : null }, data })
      const current = await transaction.draft.findFirst({ where: { id, ownerId } })
      if (!current) throw new ApiError(404, 'DRAFT_NOT_FOUND', 'Map not found')
      if (result.count !== 1) throw new ApiError(409, 'DRAFT_CONFLICT', 'The saved revision or archive state changed', { revision: current.revision, contentHash: current.contentHash, archived: current.archivedAt !== null })
      return exposedDraft(current)
    })
  }
}
