import { avatarIdFromImage } from '@journalocracy/contracts'
import type { AuthorProfile, CommunityReport, PlaytestSnapshot, Publication, PublicationVersion } from '../generated/prisma/client.js'
import type { AuthorProfile as ProfileView, CommunityReport as ReportView, ManagedPublication, PublicVersion, Submission } from '@journalocracy/contracts'

export const snapshotSelection = { id: true, title: true, contentHash: true, schemaVersion: true, rulesVersion: true, assetPackId: true, draftRevision: true } as const
type Snapshot = Pick<PlaytestSnapshot, keyof typeof snapshotSelection>
type Version = PublicationVersion & { snapshot: Snapshot }
export const authorInclude = { user: { select: { image: true } } } as const
type ProfileWithAvatar = AuthorProfile & { user: { image: string | null } }
export const legacyPublicAuthor = (row: AuthorProfile) => ({ id: row.id, displayName: row.displayName, bio: row.bio })
export const publicAuthor = (row: ProfileWithAvatar) => ({ ...legacyPublicAuthor(row), avatarId: avatarIdFromImage(row.user.image) })
export const profileView = (row: ProfileWithAvatar): ProfileView => ({ ...publicAuthor(row), revision: row.revision })
export const snapshotView = (row: Snapshot) => ({ id: row.id, title: row.title, contentHash: row.contentHash, schemaVersion: row.schemaVersion, rulesVersion: row.rulesVersion, assetPackId: row.assetPackId })
export const managedView = (row: Publication & { author: ProfileWithAvatar }): ManagedPublication => ({
  id: row.id, draftId: row.draftId, revision: row.revision, currentVersionId: row.currentVersionId,
  hiddenAt: row.hiddenAt?.toISOString() ?? null, blockedAt: row.blockedAt?.toISOString() ?? null,
  blockedReason: row.blockedReason, author: publicAuthor(row.author),
})
export const submissionView = (row: Version): Submission => ({
  id: row.id, number: row.number, description: row.description, difficulty: row.difficulty as Submission['difficulty'],
  sources: row.sources as Submission['sources'], status: row.status as Submission['status'], createdAt: row.createdAt.toISOString(),
  reviewedAt: row.reviewedAt?.toISOString() ?? null, reviewReason: row.reviewReason,
  snapshot: { ...snapshotView(row.snapshot), draftRevision: row.snapshot.draftRevision },
})
export const approvedView = (row: Version): PublicVersion => ({
  id: row.id, number: row.number, description: row.description, difficulty: row.difficulty as PublicVersion['difficulty'],
  sources: row.sources as PublicVersion['sources'], approvedAt: row.reviewedAt!.toISOString(), snapshot: snapshotView(row.snapshot),
})
export const reportView = (row: CommunityReport): ReportView => ({
  id: row.id, publicationId: row.publicationId, versionId: row.versionId, category: row.category as ReportView['category'],
  details: row.details, status: row.status as ReportView['status'], createdAt: row.createdAt.toISOString(),
  resolvedAt: row.resolvedAt?.toISOString() ?? null, resolution: row.resolution,
})
