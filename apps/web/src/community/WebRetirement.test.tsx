import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { canonicalHash, COMPONENTS, componentDefaults, createEmptyLevelV1, parseLevelV2, upgradeV1ToV2 } from '@journalocracy/contracts'
import type { LevelDocumentV1, LevelDocumentV2, Submission } from '@journalocracy/contracts'
import { render } from '../test/router'
import { renderMap } from '../editor/view/map-renderer'
import { CommunityApi } from './api'
import { StagePage } from './PublicPages'
import { ReviewPage } from './ModerationPages'
import { PublicationHistory } from './PublicationHistory'
import { MapPreview } from './ui'

vi.mock('../editor/view/map-renderer', () => ({ renderMap: vi.fn() }))
const id = (number: number) => `9aff22d3-15d7-4418-8c33-${String(number).padStart(12, '0')}`
const now = '2026-10-04T00:00:00.000Z'
const author = { id: id(100), displayName: 'A map author', bio: '' }
const managed = { id: id(1), draftId: id(2), revision: 1, currentVersionId: id(3), hiddenAt: null, blockedAt: null, blockedReason: null, author }
const paper = () => upgradeV1ToV2(createEmptyLevelV1(), 'Mobile Paper stage')
const gouache = () => ({ ...paper(), assetPackId: 'glowworm-gouache-v1' as const, themeId: 'glowworm-outdoor' as const, title: 'Available cave stage' })
async function fixed(document: LevelDocumentV1 | LevelDocumentV2, number = 1) {
  const snapshot = { id: id(10 + number), title: document.schemaVersion === 1 ? 'Legacy Mobile stage' : document.title, contentHash: await canonicalHash(document), schemaVersion: document.schemaVersion, rulesVersion: document.schemaVersion === 1 ? 'legacy-1' : document.rulesVersion, assetPackId: document.schemaVersion === 1 ? 'paper-theatre-v1' : document.assetPackId }
  const version = { id: id(20 + number), number, description: 'A fixed map version.', difficulty: 'gentle' as const, sources: [], approvedAt: now, snapshot }
  const submission: Submission = { id: version.id, number, description: version.description, difficulty: 'gentle', sources: [], status: 'pending', createdAt: now, reviewedAt: null, reviewReason: null, snapshot: { ...snapshot, draftRevision: number } }
  return { document, version, submission, publicDetail: { id: managed.id, author, version, document } }
}
function client(response: unknown) { const request = vi.fn().mockResolvedValue(response); return { api: new CommunityApi({ request }), request } }
afterEach(() => { cleanup(); vi.clearAllMocks() })

describe('Web theme retirement keeps immutable data readable', () => {
  it.each([1, 2])('reads and verifies Paper V%s, then shows only the Mobile notice on a direct public URL', async schema => {
    const fixture = await fixed(schema === 1 ? createEmptyLevelV1() : paper())
    const { api, request } = client(fixture.publicDetail)
    render(<StagePage api={api} accountApi={null} id={managed.id} number={1} account={null} sessionValid />)
    await screen.findByText('This theme is available only on Mobile.')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Download stage JSON' })).not.toBeInTheDocument()
    expect(screen.queryByText('Report this version')).not.toBeInTheDocument()
    expect(renderMap).not.toHaveBeenCalled()
    expect(request).toHaveBeenCalledTimes(1)
    expect((await api.publicDetail(managed.id, 1)).document).toEqual(fixture.document)
    const altered = client({ ...fixture.publicDetail, version: { ...fixture.version, snapshot: { ...fixture.version.snapshot, contentHash: '0'.repeat(64) } } })
    await expect(altered.api.publicDetail(managed.id, 1)).rejects.toThrow('fixed version')
  })
  it('never mounts a renderer for implicit Paper V1 or explicit Paper V2 previews', () => {
    const view = render(<MapPreview document={createEmptyLevelV1()} title="Legacy map" />)
    expect(screen.getByText('This theme is available only on Mobile.')).toBeInTheDocument()
    view.rerender(<MapPreview document={paper()} title="Paper map" />)
    expect(view.container.querySelector('canvas')).toBeNull()
    expect(renderMap).not.toHaveBeenCalled()
  })
  it('keeps a non-Paper row but stops a document containing a Mobile-only component before preview or interaction', async () => {
    const definition = COMPONENTS.quietCrystal
    const document = parseLevelV2({ ...gouache(),
      entities: [...gouache().entities, { id: 'legacy-quiet', kind: 'quietCrystal', definitionVersion: definition.version, x: 3, y: 3, width: definition.width[2], height: definition.height[2], rotation: 0, parameters: componentDefaults('quietCrystal'), binding: 'sound', activation: { x: 2, y: 8, width: 3, height: 2 }, track: [] }],
      channels: [{ id: 'sound', source: 'audioLevel', fallback: 'slider' }],
    }, 'playable')
    const fixture = await fixed(document)
    const listing = client({ items: [{ id: managed.id, author, version: fixture.version }], nextCursor: null })
    expect((await listing.api.browse(new URLSearchParams())).items).toHaveLength(1)
    const { api } = client(fixture.publicDetail)
    render(<StagePage api={api} accountApi={null} id={managed.id} account={null} sessionValid />)
    await screen.findByText(/This map contains components available only on Mobile:/)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByText('Report this version')).not.toBeInTheDocument()
    expect(renderMap).not.toHaveBeenCalled()
  })
  it('hides Paper review actions even when an old direct moderator URL is opened', async () => {
    const fixture = await fixed(paper())
    const request = vi.fn().mockImplementation(async (path: string) => path.endsWith('/author-profile') ? { profile: { ...author, id: id(101), revision: 1 } } : { publication: managed, submission: fixture.submission, document: fixture.document })
    render(<ReviewPage api={new CommunityApi({ request })} id={fixture.submission.id} />)
    await screen.findByText('This theme is available only on Mobile.')
    expect(screen.queryByRole('button', { name: /Approve|Reject|Block publication/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(renderMap).not.toHaveBeenCalled()
  })
  it('uses a metadata-only probe to explain an empty hidden management history without exposing rows or actions', async () => {
    const fixture = await fixed(paper())
    const request = vi.fn().mockImplementation(async (path: string) => ({ publication: managed, items: path.includes('excludeAssetPack=') ? [] : [fixture.submission], nextCursor: null }))
    render(<PublicationHistory api={new CommunityApi({ request })} publicationId={managed.id} />)
    await screen.findByText('This theme is available only on Mobile.')
    expect(screen.queryByText(fixture.submission.snapshot.title)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Hide from community|Withdraw|Inspect fixed/ })).not.toBeInTheDocument()
    expect(request).toHaveBeenCalledTimes(2)
    expect(renderMap).not.toHaveBeenCalled()
  })
})

describe('Web list requests exclude each concrete Paper snapshot', () => {
  it('filters V1/V2 Paper rows without altering caller filters or discarding a paging cursor', async () => {
    const mobile = await fixed(paper()), legacy = await fixed(createEmptyLevelV1(), 2), available = await fixed(gouache(), 3)
    const { api, request } = client({ items: [mobile, legacy, available].map((value, index) => ({ id: id(30 + index), author, version: value.version })), nextCursor: id(32) })
    const filters = new URLSearchParams({ q: 'stage', cursor: id(29) })
    const result = await api.browse(filters)
    expect(result.items.map(item => item.version.id)).toEqual([available.version.id])
    expect(result.nextCursor).toBe(id(32))
    expect(filters.has('excludeAssetPack')).toBe(false)
    expect(request.mock.calls[0][0]).toContain('excludeAssetPack=paper-theatre-v1')
    expect(request.mock.calls[0][0]).toContain('cursor=' + id(29))
  })
  it('filters public/author version histories, current list snapshots, and pending reviews while retaining permissions', async () => {
    const mobile = await fixed(paper()), available = await fixed(gouache(), 2)
    const versions = client({ items: [mobile.version, available.version], nextCursor: null })
    expect((await versions.api.publicHistory(managed.id)).items.map(item => item.id)).toEqual([available.version.id])
    const history = client({ publication: managed, items: [mobile.submission, available.submission], nextCursor: null })
    expect((await history.api.history(managed.id)).items.map(item => item.id)).toEqual([available.submission.id])
    const own = client({ items: [mobile, available].map((item, index) => ({ ...managed, id: id(40 + index), latestSubmission: item.submission })), nextCursor: null })
    expect((await own.api.own()).items.map(item => item.latestSubmission?.id)).toEqual([available.submission.id])
    const blocked = client({ items: [mobile, available].map((item, index) => ({ ...managed, id: id(40 + index), blockedAt: now, blockedReason: 'A retained moderation decision.', latestSubmission: item.submission, canModerate: false })), nextCursor: null })
    expect((await blocked.api.blocked()).items.map(item => item.canModerate)).toEqual([false])
    const reviews = client({ items: [mobile, available].map(item => ({ publication: managed, submission: item.submission, canReview: false })), nextCursor: null })
    expect((await reviews.api.reviews()).items.map(item => item.canReview)).toEqual([false])
    for (const value of [versions, history, own, blocked, reviews]) expect(value.request.mock.calls[0][0]).toContain('excludeAssetPack=paper-theatre-v1')
  })
  it('keeps exclusion on report, ranking and forum attachment queries, including later pages and private reads', async () => {
    const request = vi.fn().mockImplementation(async (path: string) => {
      if (path.includes('/rankings')) return { sort: 'votes', formula: null, minimumReviews: 0, priorMean: null, priorReviews: null, items: [], nextCursor: null }
      if (path.includes('/player-reviews') || path.includes('/my-review')) return { publicationId: id(1), version: 1, current: true, averageRating: null, reviewCount: 0, items: [], nextCursor: null, ...(path.includes('/my-review') ? { canReview: false, myReview: null } : {}) }
      if (path.includes('/forum/posts/') && !path.includes('/comments')) return { post: { id: id(1), title: 'Discussion retained', body: 'A conversation with a hidden map attachment.', author: 'A reader', mine: false, linkedMap: null, revision: 1, replyCount: 0, createdAt: now, updatedAt: now, deleted: false } }
      return { items: [], nextCursor: null }
    })
    const api = new CommunityApi({ request })
    await api.reports(false, id(9)); await api.reports(true, id(9)); await api.rankings('votes', id(9) + ':20')
    await api.forumPosts(id(9), { q: 'discussion' }); await api.forumPost(id(1)); await api.forumPost(id(1), true)
    await api.forumComments(id(1), { afterFloor: 20 }); await api.forumComments(id(1), { privateView: true }); await api.contentReports(id(9))
    await api.playerReviews(id(1), 1, false, id(9)); await api.playerReviews(id(1), 1, true)
    for (const [path] of request.mock.calls) expect(path).toContain('excludeAssetPack=paper-theatre-v1')
  })
})
