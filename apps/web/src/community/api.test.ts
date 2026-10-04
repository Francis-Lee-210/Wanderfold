import { describe, expect, it, vi } from 'vitest'
import { canonicalHash, createEmptyLevelV1, upgradeV1ToV2 } from '@journalocracy/contracts'
import { LocalApi } from '../projects/api'
import { CommunityApi, readManaged, readSubmission } from './api'
import { communityRoute } from './navigation'

const id = '9aff22d3-15d7-4418-8c33-7f4c85122ce1'
const versionId = '63c7784c-b0bc-4f9a-bdb1-c6cedc84b78c'
const draftId = '8eebeb3a-1b30-400e-8626-748884bd69ed'
const snapshotId = 'feea8265-6788-4a91-9015-aa35fe5dab23'
const author = { id: '792d3b52-dea7-403b-bb87-3e79166cefe1', displayName: 'Paper author', bio: 'One fold at a time.' }
const managed = { id, draftId, revision: 2, currentVersionId: versionId, hiddenAt: null, blockedAt: null, blockedReason: null, author }
async function fixture() {
  const document = { ...upgradeV1ToV2(createEmptyLevelV1(), 'First folded stage'), assetPackId: 'glowworm-gouache-v1' as const, themeId: 'glowworm-outdoor' as const }
  const snapshot = { id: snapshotId, title: document.title, contentHash: await canonicalHash(document), schemaVersion: 2, rulesVersion: document.rulesVersion, assetPackId: document.assetPackId }
  const version = { id: versionId, number: 1, description: 'Cross the folded stage.', difficulty: 'gentle', sources: [], approvedAt: '2026-09-09T00:00:00.000Z', snapshot }
  const submission = { id: versionId, number: 1, description: version.description, difficulty: 'gentle', sources: [], status: 'pending', createdAt: '2026-09-09T00:00:00.000Z', reviewedAt: null, reviewReason: null, snapshot: { ...snapshot, draftRevision: 1 } }
  return { document, version, submission, publicDetail: { id, author, version, document } }
}
function api(value: unknown) { return new CommunityApi({ request: vi.fn().mockResolvedValue(value) }) }

describe('community browser transport and fixed identities', () => {
  it('verifies the complete public map hash, version number and requested publication before displaying it', async () => {
    const value = await fixture()
    expect((await api(value.publicDetail).publicDetail(id, 1)).document).toEqual(value.document)
    await expect(api({ ...value.publicDetail, document: { ...value.document, title: 'Changed after approval' } }).publicDetail(id, 1)).rejects.toThrow('fixed version')
    await expect(api(value.publicDetail).publicDetail(id, 2)).rejects.toThrow('inconsistent')
    await expect(api({ ...value.publicDetail, id: draftId }).publicDetail(id, 1)).rejects.toThrow('inconsistent')
    await expect(api({ ...value.publicDetail, author: { ...author, email: 'private@example.test' } }).publicDetail(id)).rejects.toThrow('inconsistent')
  })
  it('does not accept private metadata in public lists, duplicate rows, impossible states or contradictory visibility', async () => {
    const { publicDetail, submission } = await fixture()
    const row = { id: publicDetail.id, author: publicDetail.author, version: publicDetail.version }
    expect((await api({ items: [row], nextCursor: null }).browse(new URLSearchParams())).items).toHaveLength(1)
    await expect(api({ items: [row, row], nextCursor: null }).browse(new URLSearchParams())).rejects.toThrow('inconsistent')
    await expect(api({ items: [{ ...row, reviewerId: 'private-id' }], nextCursor: null }).browse(new URLSearchParams())).rejects.toThrow('inconsistent')
    expect(() => readSubmission({ ...submission, status: 'approved' })).toThrow('inconsistent')
    expect(() => readSubmission({ ...submission, status: 'rejected', reviewedAt: '2026-09-09T01:00:00.000Z', reviewReason: '' })).toThrow('inconsistent')
    expect(() => readManaged({ ...managed, blockedReason: 'A reason without a block' })).toThrow('inconsistent')
  })
  it('uses account preconditions and rejects an acknowledgement for another saved revision', async () => {
    const { submission } = await fixture()
    const response = { created: true, publication: { ...managed, currentVersionId: null, revision: 1 }, submission }
    const transport = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(response)))
    const client = new CommunityApi(new LocalApi(transport).forAccount('author-session-id'))
    const body = { expectedRevision: 1, requestId: id, description: submission.description, difficulty: 'gentle' as const }
    expect((await client.submit(draftId, body)).submission.snapshot.draftRevision).toBe(1)
    expect(transport.mock.calls[0][1]).toMatchObject({ credentials: 'include', headers: { 'X-Swaybound-Account': 'author-session-id' }, body: JSON.stringify(body) })
    await expect(api({ ...response, submission: { ...submission, snapshot: { ...submission.snapshot, draftRevision: 2 } } }).submit(draftId, body)).rejects.toThrow('inconsistent')
    await expect(api({ ...response, publication: { ...response.publication, draftId: snapshotId } }).submit(draftId, body)).rejects.toThrow('inconsistent')
  })
  it('checks profile, visibility and report resolutions before treating a write as acknowledged', async () => {
    expect(await api({ profile: { ...author, revision: 1 } }).saveProfile(0, author.displayName, author.bio)).toMatchObject({ revision: 1 })
    await expect(api({ profile: { ...author, revision: 3 } }).saveProfile(0, author.displayName, author.bio)).rejects.toThrow('inconsistent')
    await expect(api({ publication: { ...managed, revision: 3 } }).visibility(managed, true)).rejects.toThrow('inconsistent')
    const report = { id: versionId, publicationId: id, versionId, category: 'other', details: 'A concrete report.', status: 'dismissed', createdAt: '2026-09-09T00:00:00.000Z', resolvedAt: '2026-09-09T01:00:00.000Z', resolution: 'The inspected version works.' }
    expect((await api({ created: false, report }).report(id, { id: versionId, number: 1 }, 'other', report.details)).versionId).toBe(versionId)
    await expect(api({ created: false, report: { ...report, versionId: snapshotId } }).report(id, { id: versionId, number: 1 }, 'other', report.details)).rejects.toThrow('inconsistent')
    expect((await api({ report }).resolveReport(versionId, 'dismissed', report.resolution)).id).toBe(versionId)
    await expect(api({ report: { ...report, resolution: 'A different response.' } }).resolveReport(versionId, 'dismissed', report.resolution)).rejects.toThrow('inconsistent')
    expect((await api({ items: [{ ...report, status: 'open', resolution: null, resolvedAt: null, canResolve: false }], nextCursor: null }).reports(true)).items[0].canResolve).toBe(false)
  })
  it('parses only supported local frontend routes and preserves fixed version identities', () => {
    expect(communityRoute('/community')).toEqual({ kind: 'browse' })
    expect(communityRoute('/community/blocked')).toEqual({ kind: 'blocked' })
    expect(communityRoute(`/community/stages/${id}/versions/2`)).toEqual({ kind: 'stage', id, number: 2 })
    expect(communityRoute(`/community/manage/${id}`)).toEqual({ kind: 'manage', id })
    expect(communityRoute('/community/forum')).toEqual({ kind: 'forum' })
    expect(communityRoute('/community/forum/new')).toEqual({ kind: 'post-new' })
    expect(communityRoute(`/community/forum/posts/${id}`)).toEqual({ kind: 'post', id })
    expect(communityRoute(`/community/forum/posts/${id}/edit`)).toEqual({ kind: 'post-edit', id })
    expect(communityRoute('/community/rankings')).toEqual({ kind: 'rankings' })
    expect(communityRoute('/community/moderation/content')).toEqual({ kind: 'content-moderation' })
    for (const path of [`/community/stages/${id}/versions/0`, `/community/stages/${id}/versions/201`, '/community/stages/https://evil.test', `/community/review/${id}/extra`]) expect(communityRoute(path)).toEqual({ kind: 'missing' })
    for (const path of ['/community/forum/posts/not-a-uuid', `/community/forum/posts/${id}/unexpected`, '/community/FORUM']) expect(communityRoute(path)).toEqual({ kind: 'missing' })
  })
  it('checks blocked-stage state and independent moderation metadata before exposing restoration', async () => {
    const { submission } = await fixture()
    const blocked = { ...managed, blockedAt: '2026-09-09T01:00:00.000Z', blockedReason: 'A local fixture check.', latestSubmission: submission, canModerate: false }
    expect((await api({ items: [blocked], nextCursor: null }).blocked()).items[0].canModerate).toBe(false)
    await expect(api({ items: [{ ...blocked, canModerate: 'yes' }], nextCursor: null }).blocked()).rejects.toThrow('inconsistent')
    await expect(api({ items: [{ ...blocked, blockedAt: null, blockedReason: null }], nextCursor: null }).blocked()).rejects.toThrow('inconsistent')
  })
  it('loads public-play results through the owner route with fixed version and server cursor', async () => {
    const { submission } = await fixture()
    const row = { id: draftId, publicationId: id, versionId, versionNumber: 1, clientClaimed: true, receivedAt: '2026-09-09T02:00:00.000Z', completion: { clientResultId: author.id, snapshotId, contentHash: submission.snapshot.contentHash, rulesVersion: submission.snapshot.rulesVersion, outcome: 'passed', attempts: 2, durationMs: 16800, inputUsage: { movement: ['touch'], world: [] } } }
    const transport = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ items: [row], nextCursor: null }))
    const client = new CommunityApi(new LocalApi(transport).forAccount('author-session-id'))
    expect((await client.playResults(id, submission, versionId)).items).toEqual([row])
    expect(String(transport.mock.calls[0][0])).toContain(`/api/v1/author/publications/${id}/play-results?version=1&cursor=${versionId}`)
    expect(String(transport.mock.calls[0][0])).toContain('excludeAssetPack=paper-theatre-v1')
    expect(transport.mock.calls[0][1]).toMatchObject({ credentials: 'include', headers: { 'X-Swaybound-Account': 'author-session-id' } })
    for (const change of [{ publicationId: draftId }, { versionId: snapshotId }, { versionNumber: 2 }, { clientClaimed: false }, { grantId: author.id }, { token: 'must-not-display' }, { completion: { ...row.completion, snapshotId: author.id } }, { completion: { ...row.completion, contentHash: '0'.repeat(64) } }, { completion: { ...row.completion, rulesVersion: 'legacy-1' } }, { completion: { ...row.completion, inputUsage: { movement: [], world: [{ source: 'pressure', origins: ['native'] }] } } }]) {
      await expect(api({ items: [{ ...row, ...change }], nextCursor: null }).playResults(id, submission)).rejects.toThrow('inconsistent')
    }
    await expect(api({ items: [row, row], nextCursor: null }).playResults(id, submission)).rejects.toThrow('inconsistent')
    await expect(api({ items: [row], nextCursor: row.id }).playResults(id, submission)).rejects.toThrow('inconsistent')
  })
  it('accepts only a bounded result page with a progressing last-row cursor', async () => {
    const { submission } = await fixture()
    const rows = Array.from({ length: 20 }, (_, index) => ({ id: `f6e60b47-a8c8-4cb9-b58c-${String(index).padStart(12, '0')}`, publicationId: id, versionId, versionNumber: 1, clientClaimed: true, receivedAt: '2026-09-09T02:00:00.000Z', completion: { clientResultId: author.id, snapshotId, contentHash: submission.snapshot.contentHash, rulesVersion: submission.snapshot.rulesVersion, outcome: 'passed', attempts: 1, durationMs: 100, inputUsage: { movement: ['replay'], world: [] } } }))
    const nextCursor = rows.at(-1)!.id
    expect((await api({ items: rows, nextCursor }).playResults(id, submission)).items).toHaveLength(20)
    for (const page of [{ items: rows, nextCursor: rows[0].id }, { items: [...rows, { ...rows[0], id: author.id }], nextCursor: null }, { items: [], nextCursor }]) await expect(api(page).playResults(id, submission)).rejects.toThrow('inconsistent')
    await expect(api({ items: rows, nextCursor }).playResults(id, submission, nextCursor)).rejects.toThrow('inconsistent')
  })
})


it('opts into portraits and validates the public avatar catalogue without accepting private fields', async () => {
  const value = await fixture()
  const response = { ...value.publicDetail, author: { ...author, avatarId: '52-summit' } }
  const request = vi.fn().mockResolvedValue(response)
  const client = new CommunityApi({ request })
  expect((await client.publicDetail(id, 1)).author.avatarId).toBe('52-summit')
  expect(request).toHaveBeenCalledWith(`/api/v1/community/publications/${id}/versions/1?avatars=1`)
  request.mockResolvedValue({ items: [{ id, author: response.author, version: value.version }], nextCursor: null })
  const query = new URLSearchParams('q=paper')
  expect((await client.browse(query)).items[0].author.avatarId).toBe('52-summit')
  expect(request).toHaveBeenLastCalledWith('/api/v1/community/publications?q=paper&avatars=1&excludeAssetPack=paper-theatre-v1')
  expect(query.has('avatars')).toBe(false)
  expect(query.has('excludeAssetPack')).toBe(false)
  for (const avatarId of ['https://external.invalid/avatar.png', 'missing', null]) {
    await expect(api({ ...response, author: { ...author, avatarId } }).publicDetail(id)).rejects.toThrow('inconsistent')
  }
  await expect(api({ ...response, author: { ...response.author, userId: 'private' } }).publicDetail(id)).rejects.toThrow('inconsistent')
})
