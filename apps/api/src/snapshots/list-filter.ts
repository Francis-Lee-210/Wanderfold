import type { Prisma } from '../generated/prisma/client.js'
import { ApiError } from '../http/errors.js'

/** An opt-in presentation filter. Stored documents and direct access retain their identity. */
export type ExcludedAssetPack = 'paper-theatre-v1'
export function excludedAssetPack(value: unknown): ExcludedAssetPack | undefined {
  if (value === undefined) return undefined
  if (value !== 'paper-theatre-v1') throw new ApiError(400, 'INVALID_QUERY', 'Unsupported excluded asset pack')
  return value
}

/** V1 has no explicit pack field and is always Paper. */
export function authoredListFilter(exclude?: ExcludedAssetPack) {
  return exclude ? { schemaVersion: 2, document: { path: ['assetPackId'], not: exclude } } : {}
}
export function snapshotListFilter(exclude?: ExcludedAssetPack): Prisma.PlaytestSnapshotWhereInput {
  return exclude ? { schemaVersion: { not: 1 }, assetPackId: { not: exclude } } : {}
}
export function versionListFilter(exclude?: ExcludedAssetPack): Prisma.PublicationVersionWhereInput {
  return exclude ? { snapshot: snapshotListFilter(exclude) } : {}
}
export function excludesSnapshot(snapshot: { schemaVersion: number; assetPackId: string }, exclude?: ExcludedAssetPack) {
  return exclude !== undefined && (snapshot.schemaVersion === 1 || snapshot.assetPackId === exclude)
}
