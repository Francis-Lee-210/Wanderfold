import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { InjectOptions } from 'fastify'
import { canonicalHash, createEmptyLevelV1 } from '@journalocracy/contracts'
import { buildApp } from '../../src/app.js'
import { createServices } from '../../src/services.js'
import { readConfig } from '../../src/config.js'

const run = randomUUID(), admins = new Set<string>(), clients: Client[] = [], rankingIds = new Set<string>()
const prefix = `127.${randomBytes(1)[0]}.${randomBytes(1)[0]}`
const filter = 'excludeAssetPack=paper-theatre-v1'
interface Client { id: string; email: string; ip: string; cookie?: string }
let services: ReturnType<typeof createServices>, app: ReturnType<typeof buildApp>, directory: string
let owner: Client, moderator: Client, reader: Client, document: Record<string, unknown>
function request(client: Client, method: InjectOptions['method'], url: string, payload?: unknown) {
  return app.inject({ method, url, remoteAddress: client.ip, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }), headers: { host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json', ...(client.cookie ? { cookie: client.cookie } : {}) } })
}
async function register(name: string) {
  const client: Client = { id: '', email: `${name}-${run}@swaybound.test`, ip: `${prefix}.${clients.length + 1}` }
  const password = 'Fictional-retirement-fixture-734!'
  const signup = await request(client, 'POST', '/api/auth/sign-up/email', { name, email: client.email, password })
  expect(signup.statusCode).toBe(200); client.id = signup.json().user.id; clients.push(client)
  await services.mail.flush()
  const url = new URL((await services.mail.list()).find(mail => mail.to === client.email)!.url)
  expect([200, 302]).toContain((await request(client, 'GET', url.pathname + url.search)).statusCode)
  const login = await request(client, 'POST', '/api/auth/sign-in/email', { email: client.email, password })
  expect(login.statusCode).toBe(200)
  const cookies = login.headers['set-cookie']; client.cookie = (Array.isArray(cookies) ? cookies : [cookies ?? '']).map(value => value.split(';')[0]).join('; ')
  return client
}
function level(paper: boolean, title = 'Retirement fixture') { return { ...document, title, ...(paper ? {} : { assetPackId: 'glowworm-gouache-v1', themeId: 'glowworm-cave' }) } }
const draft = async (value: unknown) => (await services.drafts.create(owner.id, randomUUID(), value)).draft
const capture = (draftId: string, expectedRevision: number) => services.versions.capture(owner.id, draftId, { requestId: randomUUID(), expectedRevision, name: 'Fixed checkpoint', notes: '' })
const submit = (draftId: string, expectedRevision: number) => services.publishing.submit(owner.id, draftId, { requestId: randomUUID(), expectedRevision, description: 'A fictional immutable retirement fixture.', difficulty: 'gentle' })
async function published(value: unknown) {
  const map = await draft(value), pending = await submit(map.id, 1)
  const approved = await services.publishing.decide(moderator.id, pending.submission.id, { decision: 'approved', reason: 'Fictional fixture approval.' })
  return { map, ...approved }
}
async function mixedPublication() {
  const first = await published(level(true, `Retirement ${run}`))
  await services.drafts.save(owner.id, first.map.id, 1, level(false, `Retirement ${run}`))
  const pending = await submit(first.map.id, 2)
  const second = await services.publishing.decide(moderator.id, pending.submission.id, { decision: 'approved', reason: 'Fictional fixture approval.' })
  return { first, second }
}
beforeAll(async () => {
  const config = readConfig(); if (new URL(config.databaseUrl).pathname !== '/swaybound_test') throw new Error('Use the dedicated test database')
  directory = await mkdtemp(join(tmpdir(), 'swaybound-paper-retirement-'))
  services = createServices({ ...config, adminUserIds: admins, mailDirectory: directory }); app = buildApp({}, services); await app.ready()
  document = JSON.parse(await readFile('../../docs/evidence/2026-09-08-editor/authored-map.v2.json', 'utf8'))
  owner = await register('retirement-author'); moderator = await register('retirement-moderator'); reader = await register('retirement-reader'); admins.add(moderator.id)
  await services.publishing.saveProfile(owner.id, { expectedRevision: 0, displayName: 'Retirement fixture author', bio: '' })
})
afterEach(async () => {
  if (!services) return
  const ids = clients.map(client => client.id)
  await services.database.communityContentReport.deleteMany({ where: { reporterUserId: { in: ids } } })
  await services.database.forumPost.deleteMany({ where: { authorUserId: { in: ids } } })
  await services.database.playerMapReview.deleteMany({ where: { reviewerUserId: { in: ids } } })
  await services.database.draft.deleteMany({ where: { ownerId: { in: ids } } })
  await services.database.communityRankingSnapshot.deleteMany({ where: { id: { in: [...rankingIds] } } }); rankingIds.clear()
})
afterAll(async () => {
  try { if (services) await services.database.user.deleteMany({ where: { id: { in: clients.map(client => client.id) }, email: { endsWith: `-${run}@swaybound.test` } } }) }
  finally { if (app) await app.close(); if (directory) await rm(directory, { recursive: true, force: true }) }
})

describe('opt-in Web Paper retirement against PostgreSQL', () => {
  it('filters mixed V1/V2 drafts before pagination and keeps direct reads and ownership unchanged', async () => {
    const older = await draft(level(false, 'Older Cave'))
    for (let i = 0; i < 22; i++) await draft(level(true, `Paper ${i}`))
    const newer = await draft(level(false, 'Newer Cave')), legacy = await draft(createEmptyLevelV1())
    const first = await request(owner, 'GET', `/api/v1/drafts?limit=1&${filter}`)
    expect(first.statusCode).toBe(200); expect(first.json().drafts.map((row: { id: string }) => row.id)).toEqual([newer.id])
    const second = await request(owner, 'GET', `/api/v1/drafts?limit=1&${filter}&cursor=${first.json().nextCursor}`)
    expect(second.json().drafts.map((row: { id: string }) => row.id)).toEqual([older.id]); expect(second.json().nextCursor).toBeNull()
    expect((await request(owner, 'GET', '/api/v1/drafts?limit=50')).json().drafts).toHaveLength(25)
    expect((await request(owner, 'GET', `/api/v1/drafts/${legacy.id}`)).json().document).toEqual(createEmptyLevelV1())
    expect((await request(reader, 'GET', `/api/v1/drafts/${older.id}`)).statusCode).toBe(404)
    expect((await request(owner, 'GET', `/api/v1/drafts?${filter}&cursor=${legacy.id}`)).statusCode).toBe(400)
    await services.drafts.archive(owner.id, newer.id, 1, true)
    expect((await request(owner, 'GET', `/api/v1/drafts?state=archived&${filter}`)).json().drafts.map((row: { id: string }) => row.id)).toEqual([newer.id])
  })

  it('uses saved/session snapshots after theme switches and preserves Paper restore and PIN access', async () => {
    const map = await draft(createEmptyLevelV1()), legacy = (await capture(map.id, 1)).version
    await services.playtests.create(owner.id, map.id, 1, randomUUID())
    await services.drafts.save(owner.id, map.id, 1, level(false, 'Cave A')); const a = (await capture(map.id, 2)).version
    const caveSession = await services.playtests.create(owner.id, map.id, 2, randomUUID())
    await services.drafts.save(owner.id, map.id, 2, level(true)); const paperVersion = (await capture(map.id, 3)).version
    const paperSession = await services.playtests.create(owner.id, map.id, 3, randomUUID())
    await services.drafts.save(owner.id, map.id, 3, level(false, 'Cave B')); const b = (await capture(map.id, 4)).version
    const base = `/api/v1/drafts/${map.id}`
    const first = await request(owner, 'GET', `${base}/saved-versions?limit=1&${filter}`)
    expect(first.json().versions[0].id).toBe(b.id)
    const second = await request(owner, 'GET', `${base}/saved-versions?limit=1&${filter}&cursor=${first.json().nextCursor}`)
    expect(second.json().versions[0].id).toBe(a.id); expect(second.json().nextCursor).toBeNull()
    expect((await request(owner, 'GET', `${base}/saved-versions`)).json().versions).toHaveLength(4)
    expect((await request(owner, 'GET', `${base}/saved-versions?${filter}&cursor=${paperVersion.id}`)).statusCode).toBe(400)
    expect((await request(owner, 'GET', `${base}/playtest-sessions?${filter}`)).json().sessions.map((row: { id: string }) => row.id)).toEqual([caveSession.session.id])
    expect((await request(owner, 'GET', `${base}/playtest-sessions`)).json().sessions).toHaveLength(3)
    const resolved = await request(reader, 'POST', '/api/v1/playtest-sessions/resolve', { pin: paperSession.access!.pin })
    expect(resolved.statusCode).toBe(200); expect(resolved.json().snapshot.contentHash).toBe(paperVersion.contentHash)
    expect((await request(owner, 'GET', `${base}/saved-versions/${legacy.id}`)).json().contentHash).toBe(legacy.contentHash)
    const restored = await request(owner, 'POST', `${base}/saved-versions/${legacy.id}/restore`, { requestId: randomUUID(), expectedRevision: 4 })
    expect(restored.statusCode).toBe(200); expect(restored.json().draft.document).toEqual(createEmptyLevelV1())
    expect(await canonicalHash(restored.json().draft.document)).toBe(legacy.contentHash)
    expect((await request(owner, 'GET', `${base}/saved-versions?${filter}`)).json().versions).toHaveLength(2)
    expect((await request(reader, 'GET', `${base}/saved-versions?${filter}`)).statusCode).toBe(404)
  })

  it('uses latest submission for managed cards and each fixed version for public/history/review/report lists', async () => {
    const { first, second } = await mixedPublication(), id = second.publication.id
    await services.drafts.save(owner.id, first.map.id, 2, level(true)); const latest = await submit(first.map.id, 3)
    await services.drafts.save(owner.id, first.map.id, 3, level(false, 'Mutable draft must not decide'))
    expect((await request(owner, 'GET', `/api/v1/author/publications?${filter}`)).json().items).toEqual([])
    expect((await request(owner, 'GET', '/api/v1/author/publications')).json().items[0].latestSubmission.id).toBe(latest.submission.id)
    const browse = await request(reader, 'GET', `/api/v1/community/publications?author=${second.publication.author.id}&${filter}`)
    expect(browse.json().items.map((row: { id: string }) => row.id)).toEqual([id])
    const history = await request(reader, 'GET', `/api/v1/community/publications/${id}/versions?${filter}`)
    expect(history.json().items.map((row: { number: number }) => row.number)).toEqual([2])
    expect((await request(reader, 'GET', `/api/v1/community/publications/${id}/versions`)).json().items).toHaveLength(2)
    expect((await request(reader, 'GET', `/api/v1/community/publications/${id}/versions/1`)).json().document.assetPackId).toBe('paper-theatre-v1')
    expect((await request(owner, 'GET', `/api/v1/submissions/${latest.submission.id}`)).json().document.assetPackId).toBe('paper-theatre-v1')
    expect((await request(moderator, 'GET', `/api/v1/moderation/submissions?${filter}`)).json().items.some((row: { submission: { id: string } }) => row.submission.id === latest.submission.id)).toBe(false)
    expect((await request(moderator, 'GET', '/api/v1/moderation/submissions')).json().items.some((row: { submission: { id: string } }) => row.submission.id === latest.submission.id)).toBe(true)
    for (const number of [1, 2]) await services.publishing.report(reader.id, id, number, { category: 'other', details: 'Fictional fixed-version report.' })
    for (const [client, path] of [[reader, '/api/v1/community/my-reports'], [moderator, '/api/v1/moderation/reports']] as const) {
      const filtered = await request(client, 'GET', `${path}?${filter}`)
      expect(filtered.json().items.filter((row: { publicationId: string }) => row.publicationId === id).map((row: { versionId: string }) => row.versionId)).toEqual([second.submission.id])
      expect((await request(client, 'GET', path)).json().items.filter((row: { publicationId: string }) => row.publicationId === id)).toHaveLength(2)
    }
    const events = await request(owner, 'GET', `/api/v1/publications/${id}/events?${filter}`)
    expect(events.json().items.length).toBeGreaterThan(0); expect(events.json().items.every((row: { versionNumber: number }) => row.versionNumber === 2)).toBe(true)
    await services.publishing.visibility(moderator.id, id, { expectedRevision: second.publication.revision, blocked: true, reason: 'Fictional blocked fixture.' }, true)
    expect((await request(moderator, 'GET', `/api/v1/moderation/blocked-publications?${filter}`)).json().items.some((row: { id: string }) => row.id === id)).toBe(false)
    expect((await request(moderator, 'GET', '/api/v1/moderation/blocked-publications')).json().items.some((row: { id: string }) => row.id === id)).toBe(true)
  })

  it('fills latest-submission pages before applying the fixed page size', async () => {
    const supported = []
    for (let i = 0; i < 21; i++) supported.push((await published(level(false, `Cave ${i}`))).publication.id)
    await published(level(true)); await published(createEmptyLevelV1())
    const first = await request(owner, 'GET', `/api/v1/author/publications?${filter}`)
    expect(first.statusCode).toBe(200); expect(first.json().items).toHaveLength(20)
    const next = await request(owner, 'GET', `/api/v1/author/publications?${filter}&cursor=${first.json().nextCursor}`)
    expect(next.json().items).toHaveLength(1); expect(next.json().nextCursor).toBeNull()
    expect([...first.json().items, ...next.json().items].map((row: { id: string }) => row.id).sort()).toEqual(supported.sort())
  }, 40000)

  it('retains forum discussion, filters review targets/counts, and redacts fixed Paper attachments', async () => {
    const { first, second } = await mixedPublication(), id = second.publication.id
    const post = (await services.community.createPost(owner.id, { requestId: randomUUID(), title: `Discussion ${run}`, body: 'Keep the discussion while its old map is Mobile-only.', linkedPublicationId: id, linkedVersionId: first.submission.id })).post
    await services.community.createComment(reader.id, post.id, { requestId: randomUUID(), body: 'The discussion reply remains available.', replyToCommentId: null })
    for (const suffix of ['', '/mine']) {
      const filtered = await request(owner, 'GET', `/api/v1/community/forum/posts/${post.id}${suffix}?${filter}`)
      expect(filtered.json().post).toMatchObject({ body: post.body, linkedMap: null, replyCount: 1 })
    }
    expect((await request(reader, 'GET', `/api/v1/community/forum/posts/${post.id}`)).json().post.linkedMap.versionNumber).toBe(1)
    expect((await request(reader, 'GET', `/api/v1/community/forum/posts?publication=${id}&${filter}`)).json().items[0]).toMatchObject({ id: post.id, linkedMap: null })
    expect((await request(reader, 'GET', `/api/v1/community/forum/posts/${post.id}/comments?${filter}`)).json().items[0].body).toBe('The discussion reply remains available.')
    const reviews = []
    for (const number of [1, 2]) {
      const saved = await services.community.saveReview(reader.id, id, number, { expectedRevision: 0, rating: 4, body: 'A fixed version review.' })
      reviews.push(saved.myReview!.id)
      await services.community.report(owner.id, 'review', saved.myReview!.id, { reason: 'other', details: 'Fictional review report.' })
    }
    await services.community.report(reader.id, 'post', post.id, { reason: 'other', details: 'Fictional discussion report.' })
    const queued = (await request(moderator, 'GET', `/api/v1/moderation/community-reports?${filter}`)).json().items
    expect(queued.map((row: { targetId: string }) => row.targetId)).toContain(post.id)
    expect(queued.map((row: { targetId: string }) => row.targetId)).toContain(reviews[1])
    expect(queued.map((row: { targetId: string }) => row.targetId)).not.toContain(reviews[0])
    expect((await request(reader, 'GET', `/api/v1/community/publications/${id}/versions/1/player-reviews`)).json().reviewCount).toBe(1)
    expect((await request(reader, 'GET', `/api/v1/community/publications/${id}/versions/1/player-reviews?${filter}`)).statusCode).toBe(404)
    expect((await request(reader, 'GET', `/api/v1/community/publications/${id}/versions/2/player-reviews?${filter}`)).json()).toMatchObject({ reviewCount: 1, averageRating: 4 })
    const createRanking = vi.spyOn(services.database.communityRankingSnapshot, 'create')
    try {
      const rankings = await services.community.rankings({ excludeAssetPack: 'paper-theatre-v1' })
      rankingIds.add((await createRanking.mock.results[0].value).id)
      expect(rankings.items.some(row => row.id === id)).toBe(true)
      expect(JSON.stringify(rankings)).not.toContain('_excludeAssetPack')
    } finally { createRanking.mockRestore() }
    for (const path of ['/api/v1/drafts', `/api/v1/drafts/${first.map.id}/saved-versions`, `/api/v1/drafts/${first.map.id}/playtest-sessions`, '/api/v1/community/publications', '/api/v1/community/rankings', '/api/v1/author/publications', `/api/v1/author/publications/${id}/submissions`, `/api/v1/community/publications/${id}/versions`, `/api/v1/community/forum/posts/${post.id}`, `/api/v1/community/forum/posts/${post.id}/comments`, '/api/v1/moderation/submissions', '/api/v1/moderation/reports', '/api/v1/moderation/blocked-publications', '/api/v1/moderation/community-reports']) {
      const response = await request(moderator, 'GET', `${path}?excludeAssetPack=unsupported`)
      expect(response.statusCode, path).toBe(400)
      expect(response.json().code, path).toBe('INVALID_QUERY')
    }
  })
})
