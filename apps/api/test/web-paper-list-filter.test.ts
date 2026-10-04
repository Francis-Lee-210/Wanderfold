import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import type { Database } from '../src/database.js'
import { DraftStore } from '../src/drafts/store.js'
import { SavedVersionStore } from '../src/versions/store.js'
import { PlaytestStore } from '../src/playtests/store.js'
import { PublishingStore } from '../src/publishing/store.js'
import { CommunityStore } from '../src/community/store.js'
import { browseInput, listInput } from '../src/publishing/input.js'
import { floorPageInput, pageInput, postPageInput } from '../src/community/input.js'
import { authoredListFilter, excludedAssetPack, excludesSnapshot, snapshotListFilter, versionListFilter } from '../src/snapshots/list-filter.js'

const paper = 'paper-theatre-v1' as const
const cave = 'glowworm-gouache-v1'
const database = (value: object) => value as Database
const clock = () => new Date('2026-10-04T00:00:00Z')

describe('optional Paper list filter', () => {
  it('accepts only the explicit opt-in and keeps absent input unchanged', () => {
    expect(excludedAssetPack(undefined)).toBeUndefined()
    expect(excludedAssetPack(paper)).toBe(paper)
    for (const value of [null, '', ' paper-theatre-v1', 'pixel-ruins-v1', 'false', 1, false, [paper], [paper, paper], {}]) {
      expect(() => excludedAssetPack(value)).toThrowError(expect.objectContaining({ status: 400, code: 'INVALID_QUERY' }))
      for (const parse of [listInput, browseInput, pageInput, postPageInput, floorPageInput]) expect(() => parse({ excludeAssetPack: value })).toThrow()
    }
    for (const parse of [listInput, browseInput, pageInput, postPageInput]) expect(parse({ excludeAssetPack: paper })).toMatchObject({ excludeAssetPack: paper })
    expect(floorPageInput({ excludeAssetPack: paper, afterFloor: '3' })).toEqual({ limit: 20, afterFloor: 3 })
    expect(authoredListFilter()).toEqual({})
    expect(snapshotListFilter()).toEqual({})
    expect(versionListFilter()).toEqual({})
    expect(excludesSnapshot({ schemaVersion: 1, assetPackId: cave }, paper)).toBe(true)
    expect(excludesSnapshot({ schemaVersion: 2, assetPackId: cave }, paper)).toBe(false)
  })

  it('filters draft documents before take and rejects excluded cursor rows', async () => {
    const rows = Array.from({ length: 45 }, (_, i) => ({ id: String(i), schemaVersion: i === 0 ? 1 : 2, document: { assetPackId: i < 24 ? paper : cave } }))
    const findMany = vi.fn(async ({ where, take }: { where: { schemaVersion?: number }; take: number }) => rows.filter(row => !where.schemaVersion || (row.schemaVersion === 2 && row.document.assetPackId !== paper)).slice(0, take))
    const findFirst = vi.fn().mockResolvedValue(null)
    const store = new DraftStore(database({ draft: { findMany, findFirst } }))
    const filtered = await store.list('owner', false, 20, undefined, paper)
    expect(filtered.drafts).toHaveLength(20)
    expect(filtered.nextCursor).toBe('43')
    expect(findMany.mock.calls[0][0]).toMatchObject({ where: { ownerId: 'owner', archivedAt: null, ...authoredListFilter(paper) }, take: 21 })
    expect((await store.list('owner', false, 20)).drafts[0].id).toBe('0')
    await expect(store.list('owner', false, 20, 'excluded', paper)).rejects.toMatchObject({ code: 'INVALID_CURSOR' })
    expect(findFirst).toHaveBeenLastCalledWith(expect.objectContaining({ where: expect.objectContaining(authoredListFilter(paper)) }))
  })

  it('uses each Saved Version document even when its current Working Draft is Paper', async () => {
    const tx = { $queryRaw: vi.fn(), draft: { findFirst: vi.fn().mockResolvedValue({ id: 'draft', document: { assetPackId: paper } }) }, savedVersion: { findMany: vi.fn().mockResolvedValue([]) } }
    const store = new SavedVersionStore(database({ $transaction: (work: (transaction: typeof tx) => unknown) => work(tx) }))
    await store.list('owner', 'draft', 1, undefined, paper)
    expect(tx.savedVersion.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { draftId: 'draft', ...authoredListFilter(paper) }, take: 2 }))
    await store.list('owner', 'draft', 1)
    expect(tx.savedVersion.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { draftId: 'draft' } }))
  })

  it('filters old playtest sessions by their fixed snapshot, independently of draft theme', async () => {
    const findMany = vi.fn().mockResolvedValue([])
    const db = database({ draft: { findFirst: vi.fn().mockResolvedValue({ id: 'draft' }) }, playtestSession: { findMany } })
    const store = new PlaytestStore(db, { pinSecret: 'fixture-only', clock })
    await store.list('owner', 'draft', undefined, paper)
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { draftId: 'draft', snapshot: snapshotListFilter(paper) }, take: 21 }))
    await store.list('owner', 'draft')
    expect(findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { draftId: 'draft' } }))
  })

  it('filters public, history, review and report queries through their selected immutable versions', async () => {
    const publication = { findFirst: vi.fn().mockResolvedValue({ id: 'publication', author: { id: 'author', displayName: 'Fixture author', bio: '', user: { image: null } } }), findMany: vi.fn().mockResolvedValue([]) }
    const publicationVersion = { findMany: vi.fn().mockResolvedValue([]) }
    const communityReport = { findMany: vi.fn().mockResolvedValue([]) }
    const db = { publication, publicationVersion, communityReport, $transaction: (work: (transaction: object) => unknown) => work(db) }
    const store = new PublishingStore(database(db), new Set(['moderator']), clock)
    await store.browse({ excludeAssetPack: paper, author: randomUUID() })
    expect(publication.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: expect.objectContaining({ currentVersion: { is: { status: 'approved', ...versionListFilter(paper) } } }), take: 21 }))
    await store.publicHistory('publication', undefined, paper)
    expect(publicationVersion.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { publicationId: 'publication', status: 'approved', ...versionListFilter(paper) }, take: 21 }))
    await store.submissions('owner', 'publication', undefined, paper)
    expect(publicationVersion.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { publicationId: 'publication', ...versionListFilter(paper) } }))
    await store.reviewQueue('moderator', undefined, paper)
    expect(publicationVersion.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { status: 'pending', ...versionListFilter(paper) } }))
    await expect(store.reviewQueue('owner', undefined, paper)).rejects.toMatchObject({ status: 403 })
    await store.reports('owner', undefined, false, paper)
    expect(communityReport.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { reporterId: 'owner', version: versionListFilter(paper) } }))
    await store.reports('moderator', undefined, true, paper)
    expect(communityReport.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { status: 'open', version: versionListFilter(paper) } }))
  })

  it('selects the latest immutable managed card before pagination, with no administrator exception', async () => {
    const query = vi.fn().mockResolvedValue([])
    const findMany = vi.fn().mockResolvedValue([])
    const tx = { $queryRaw: query, publication: { findMany } }
    const store = new PublishingStore(database({ ...tx, $transaction: (work: (value: typeof tx) => unknown) => work(tx) }), new Set(['moderator']), clock)
    await store.ownPublications('owner', undefined, paper)
    expect(query.mock.calls[0][0].sql).toMatch(/JOIN LATERAL.*ORDER BY v.number DESC LIMIT 1/s)
    expect(query.mock.calls[0][0].sql).toMatch(/s.asset_pack_id <>.*ORDER BY p.created_at DESC.*LIMIT/s)
    expect(query.mock.calls[0][0].values).toEqual(['owner', paper, 21])
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { author: { userId: 'owner' }, id: { in: [] } } }))
    await store.blockedPublications('moderator', undefined, paper)
    expect(query.mock.calls[1][0].sql).toContain('p.blocked_at IS NOT NULL')
    expect(query.mock.calls[1][0].values).toEqual([paper, 21])
    await expect(store.blockedPublications('owner', undefined, paper)).rejects.toMatchObject({ status: 403 })
    query.mockClear()
    await store.ownPublications('owner')
    expect(query).not.toHaveBeenCalled()
  })

  it('redacts a fixed Paper attachment without removing forum text or replies', async () => {
    const row = { id: 'post', title: 'Discussion', body: 'Keep this discussion.', revision: 1, authorUserId: 'author', author: { username: 'reader', image: null, authorProfile: null }, createdAt: clock(), updatedAt: clock(), deletedAt: null, _count: { comments: 7 }, linkedPublication: { id: 'publication', hiddenAt: null, blockedAt: null, currentVersion: { status: 'approved' } }, linkedVersion: { number: 1, snapshot: { title: 'Original Paper title', schemaVersion: 1, assetPackId: paper } } }
    const store = new CommunityStore(database({ forumPost: { findFirst: vi.fn().mockResolvedValue(row), findMany: vi.fn().mockResolvedValue([row]) } }), new Set(), clock)
    expect((await store.listPosts({ excludeAssetPack: paper })).items[0]).toMatchObject({ title: 'Discussion', body: 'Keep this discussion.', replyCount: 7, linkedMap: null })
    expect((await store.getPost('post', undefined, paper)).post.linkedMap).toBeNull()
    expect((await store.getPost('post')).post.linkedMap).toMatchObject({ title: 'Original Paper title', versionNumber: 1 })
  })

  it('filters ranking candidates before counts and pagination, binds cursors and hides internal markers', async () => {
    const rows = Array.from({ length: 46 }, (_, index) => ({ id: randomUUID(), createdAt: new Date(clock().getTime() + index), currentVersionId: randomUUID(), author: { displayName: 'Fixture author', user: { image: null } }, currentVersion: { id: '', number: 1, snapshot: { title: String(index), assetPackId: index < 25 ? paper : cave } } }))
    for (const row of rows) row.currentVersion.id = row.currentVersionId
    const snapshots = new Map<string, { id: string; sort: string; items: unknown[] }>()
    const publications = vi.fn(async ({ where, include }: { where: { id?: { in: string[] }; currentVersion: { is: { snapshot?: unknown } } }; include?: unknown }) => rows.filter(row => (!where.id || where.id.in.includes(row.id)) && (!where.currentVersion.is.snapshot || row.currentVersion.snapshot.assetPackId !== paper)).map(row => include ? row : { id: row.id, currentVersionId: row.currentVersionId, author: { user: row.author.user } }))
    const votes = vi.fn().mockResolvedValue([])
    const db = database({ publication: { findMany: publications }, mapVote: { groupBy: votes }, playerMapReview: { groupBy: vi.fn().mockResolvedValue([]) }, communityRankingSnapshot: { deleteMany: vi.fn(), create: vi.fn(async ({ data }: { data: { sort: string; items: unknown[] } }) => { const row = { id: randomUUID(), ...data }; snapshots.set(row.id, row); return row }), findFirst: vi.fn(async ({ where }: { where: { id: string } }) => snapshots.get(where.id)) } })
    const store = new CommunityStore(db, new Set(), clock)
    const first = await store.rankings({ excludeAssetPack: paper })
    expect(first.items).toHaveLength(20)
    expect(votes.mock.calls[0][0].where.publicationId.in).toHaveLength(21)
    expect(JSON.stringify(first)).not.toContain('_excludeAssetPack')
    const second = await store.rankings({ excludeAssetPack: paper, cursor: first.nextCursor })
    expect(second.items).toHaveLength(1)
    expect(second.nextCursor).toBeNull()
    await expect(store.rankings({ cursor: first.nextCursor })).rejects.toMatchObject({ code: 'INVALID_CURSOR' })
    const legacy = await store.rankings({})
    expect(legacy.items[0]).toMatchObject({ title: '0' })
    await expect(store.rankings({ excludeAssetPack: paper, cursor: legacy.nextCursor })).rejects.toMatchObject({ code: 'INVALID_CURSOR' })
  })
})
