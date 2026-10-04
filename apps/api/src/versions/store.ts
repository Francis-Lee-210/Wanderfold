import { createHash } from 'node:crypto'
import { canonicalJson } from '@journalocracy/contracts'
import type { Database } from '../database.js'
import type { Draft, Prisma, SavedVersion } from '../generated/prisma/client.js'
import { authoredDocument } from '../drafts/documents.js'
import { exposedDraft } from '../drafts/store.js'
import { authoredListFilter, type ExcludedAssetPack } from '../snapshots/list-filter.js'
import { ApiError } from '../http/errors.js'

export interface CaptureVersion { requestId: string; expectedRevision: number; name: string; notes: string }
export interface RestoreVersion { requestId: string; expectedRevision: number }
const fields = { id: true, draftId: true, name: true, notes: true, draftTitle: true, schemaVersion: true, contentHash: true, sourceRevision: true, createdAt: true } as const
const metadata = (row: SavedVersion) => ({ id: row.id, draftId: row.draftId, name: row.name, notes: row.notes, draftTitle: row.draftTitle, schemaVersion: row.schemaVersion, contentHash: row.contentHash, sourceRevision: row.sourceRevision, createdAt: row.createdAt })
const expose = (row: SavedVersion) => ({ ...metadata(row), document: row.document })
const hash = (value: unknown) => createHash('sha256').update(canonicalJson(value), 'utf8').digest('hex')
const missing = () => new ApiError(404, 'SAVED_VERSION_NOT_FOUND', 'This map or Saved Version is unavailable')

const invalidControl = (text: string, multiline = false) => [...text].some(char => { const code = char.charCodeAt(0); return code === 127 || (code < 32 && !(multiline && [9, 10, 13].includes(code))) })
export function versionText(name: unknown, notes: unknown) {
  if (typeof name !== 'string' || name.trim().length < 1 || name.length > 80 || invalidControl(name) || typeof notes !== 'string' || notes.length > 1000 || invalidControl(notes, true)) throw new ApiError(400, 'INVALID_VERSION_TEXT', 'Use a name of 1–80 characters and notes of at most 1,000 characters')
  return { name: name.trim(), notes: notes.trim() }
}

/** Named authoring checkpoints are independent of playable Level Snapshots.
 * All operations share the owner -> draft lock order with playtest/submission
 * creation. Captures and restore acknowledgements are immutable receipts. */
export class SavedVersionStore {
  private readonly database: Database
  constructor(database: Database) { this.database = database }
  private transaction<T>(ownerId: string, draftId: string, work: (tx: Prisma.TransactionClient, draft: Draft) => Promise<T>) {
    return this.database.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${ownerId} FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM draft WHERE id = ${draftId}::uuid AND owner_id = ${ownerId} FOR UPDATE`
      const draft = await tx.draft.findFirst({ where: { id: draftId, ownerId, archivedAt: null } })
      if (!draft) throw missing()
      return work(tx, draft)
    }, { maxWait: 10000, timeout: 10000 })
  }
  private expected(draft: Draft, revision: number) {
    if (draft.revision !== revision) throw new ApiError(409, 'DRAFT_CONFLICT', 'The Working Draft changed. Reload its saved revision before continuing.', { revision: draft.revision, contentHash: draft.contentHash })
  }
  async capture(ownerId: string, draftId: string, input: CaptureVersion) {
    const text = versionText(input.name, input.notes)
    const requestHash = hash({ expectedRevision: input.expectedRevision, ...text })
    return this.transaction(ownerId, draftId, async (tx, draft) => {
      const existing = await tx.savedVersion.findUnique({ where: { draftId_requestId: { draftId, requestId: input.requestId } } })
      if (existing) {
        if (existing.requestHash !== requestHash) throw new ApiError(409, 'VERSION_REQUEST_CONFLICT', 'This capture request was already used with different details')
        return { version: expose(existing), created: false }
      }
      this.expected(draft, input.expectedRevision)
      const data = authoredDocument(draft.document)
      if (data.contentHash !== draft.contentHash || data.schemaVersion !== draft.schemaVersion || (data.schemaVersion === 2 && data.title !== draft.title)) throw new ApiError(409, 'DRAFT_HASH_MISMATCH', 'The Working Draft needs repair before capture')
      const version = await tx.savedVersion.create({ data: { draftId, requestId: input.requestId, requestHash, ...text, draftTitle: draft.title, sourceRevision: draft.revision, document: data.document, schemaVersion: draft.schemaVersion, contentHash: draft.contentHash } })
      return { version: expose(version), created: true }
    })
  }
  async list(ownerId: string, draftId: string, limit: number, cursor?: string, excludeAssetPack?: ExcludedAssetPack) {
    return this.transaction(ownerId, draftId, async tx => {
      const where = { draftId, ...authoredListFilter(excludeAssetPack) }
      if (cursor && !await tx.savedVersion.findFirst({ where: { id: cursor, ...where }, select: { id: true } })) throw new ApiError(400, 'INVALID_CURSOR', 'Invalid Saved Versions cursor')
      const rows = await tx.savedVersion.findMany({ where, select: fields, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: limit + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) })
      return { versions: rows.slice(0, limit), nextCursor: rows.length > limit ? rows[limit - 1].id : null }
    })
  }
  async get(ownerId: string, draftId: string, versionId: string) {
    return this.transaction(ownerId, draftId, async tx => {
      const version = await tx.savedVersion.findFirst({ where: { id: versionId, draftId } })
      if (!version) throw missing()
      return expose(version)
    })
  }
  async restore(ownerId: string, draftId: string, versionId: string, input: RestoreVersion) {
    const requestHash = hash({ versionId, expectedRevision: input.expectedRevision })
    return this.transaction(ownerId, draftId, async (tx, draft) => {
      const version = await tx.savedVersion.findFirst({ where: { id: versionId, draftId } })
      if (!version) throw missing()
      const existing = await tx.savedVersionRestore.findUnique({ where: { draftId_requestId: { draftId, requestId: input.requestId } } })
      if (existing) {
        if (existing.requestHash !== requestHash) throw new ApiError(409, 'RESTORE_REQUEST_CONFLICT', 'This restore request was already used with different details')
        return { draft: existing.result, replayed: true }
      }
      this.expected(draft, input.expectedRevision)
      const data = authoredDocument(version.document)
      if (data.contentHash !== version.contentHash || data.schemaVersion !== version.schemaVersion || (data.schemaVersion === 2 && data.title !== version.draftTitle)) throw new ApiError(409, 'VERSION_HASH_MISMATCH', 'The Saved Version needs repair before restoration')
      const updated = await tx.draft.update({ where: { id: draftId }, data: { document: data.document, contentHash: version.contentHash, schemaVersion: version.schemaVersion, title: version.draftTitle, revision: { increment: 1 } } })
      // Store the exact public acknowledgement, not a pointer to the mutable
      // draft. A retry after another save never advances its revision again.
      const result = JSON.parse(JSON.stringify(exposedDraft(updated))) as Prisma.InputJsonObject
      await tx.savedVersionRestore.create({ data: { draftId, versionId, requestId: input.requestId, requestHash, result } })
      return { draft: result, replayed: false }
    })
  }
}
