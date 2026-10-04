import type { AvatarId } from './avatars.js';
import type { ChannelSource } from './catalogue.js';

export const PUBLICATION_DIFFICULTIES = ['gentle', 'moderate', 'demanding'] as const;
export const SUBMISSION_STATES = ['pending', 'approved', 'rejected', 'withdrawn'] as const;
export const COMMUNITY_REPORT_CATEGORIES = ['spam', 'offensive', 'unplayable', 'privacy', 'other'] as const;
export const PUBLICATION_LIMITS = { pageSize: 20, pendingPerAuthor: 20, versionsPerPublication: 200 } as const;
export type PublicationDifficulty = typeof PUBLICATION_DIFFICULTIES[number];
export type SubmissionState = typeof SUBMISSION_STATES[number];
export type CommunityReportCategory = typeof COMMUNITY_REPORT_CATEGORIES[number];

/** Explicitly chosen public identity, never the authentication user record. */
export interface PublicAuthor {
  readonly id: string;
  readonly displayName: string;
  readonly avatarId?: AvatarId;
  readonly bio: string;
}
export interface AuthorProfile extends PublicAuthor { readonly revision: number }
export interface PublishedSnapshot {
  readonly id: string;
  readonly title: string;
  readonly contentHash: string;
  readonly schemaVersion: number;
  readonly rulesVersion: string;
  readonly assetPackId: string;
}
export interface PublicVersion {
  readonly id: string;
  readonly number: number;
  readonly description: string;
  readonly difficulty: PublicationDifficulty;
  readonly sources: readonly ChannelSource[];
  readonly approvedAt: string;
  readonly snapshot: PublishedSnapshot;
}
export interface PublicPublication {
  readonly id: string;
  readonly author: PublicAuthor;
  readonly version: PublicVersion;
}
export interface Submission {
  readonly id: string;
  readonly number: number;
  readonly description: string;
  readonly difficulty: PublicationDifficulty;
  readonly sources: readonly ChannelSource[];
  readonly status: SubmissionState;
  readonly createdAt: string;
  readonly reviewedAt: string | null;
  readonly reviewReason: string | null;
  readonly snapshot: PublishedSnapshot & { readonly draftRevision: number };
}
export interface ManagedPublication {
  readonly id: string;
  readonly draftId: string;
  readonly revision: number;
  readonly currentVersionId: string | null;
  readonly hiddenAt: string | null;
  readonly blockedAt: string | null;
  readonly blockedReason: string | null;
  readonly author: PublicAuthor;
}
export interface CommunityReport {
  readonly id: string;
  readonly publicationId: string;
  readonly versionId: string;
  readonly category: CommunityReportCategory;
  readonly details: string;
  readonly status: 'open' | 'dismissed' | 'action_taken';
  readonly createdAt: string;
  readonly resolvedAt: string | null;
  readonly resolution: string | null;
}
