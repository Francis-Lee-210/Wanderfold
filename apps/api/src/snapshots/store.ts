import type { Draft, Prisma } from '../generated/prisma/client.js'
import type { RuntimeSupport } from '@journalocracy/contracts'
import { ApiError } from '../http/errors.js'
import { snapshotDocument } from '../playtests/documents.js'

/** Caller holds the owning draft row lock, shared with saves and submissions.
 * The legacy table name is retained; these immutable snapshots also back
 * community versions, independently of expiring playtest credentials. */
export async function savedSnapshot(transaction: Prisma.TransactionClient, draft: Draft, runtime: RuntimeSupport, now: Date) {
  const data = snapshotDocument(draft.document, runtime)
  if (data.contentHash !== draft.contentHash) throw new ApiError(409, 'DRAFT_HASH_MISMATCH', 'The saved map needs repair before sharing')
  const existing = await transaction.playtestSnapshot.findUnique({ where: { draftId_draftRevision: { draftId: draft.id, draftRevision: draft.revision } } })
  if (existing && existing.contentHash !== data.contentHash) throw new ApiError(409, 'SNAPSHOT_CONFLICT', 'This revision already has a different immutable snapshot')
  return existing ?? transaction.playtestSnapshot.create({ data: { draftId: draft.id, draftRevision: draft.revision, title: draft.title, ...data, createdAt: now } })
}
