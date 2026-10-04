import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { InjectOptions } from 'fastify'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { playtestObject } from '@journalocracy/contracts'
import { buildApp } from '../../src/app.js'
import { readConfig } from '../../src/config.js'
import { createServices } from '../../src/services.js'

const run = randomUUID().slice(0, 8)
const password = 'Fictional-community-fixture-734!'
const ipPrefix = `127.${randomBytes(1)[0]}.${randomBytes(1)[0]}`
const admins = new Set<string>(); const userIds: string[] = []; const rankingIds = new Set<string>()
interface Client { id: string; username: string; cookie: string }
let address = 1; let now = Date.now(); let directory: string; let document: Record<string, unknown>
let services: ReturnType<typeof createServices>; let app: ReturnType<typeof buildApp>
let owner: Client; let member: Client; let moderator: Client; let reviewers: string[]

function request(client: Client | null, method: InjectOptions['method'], url: string, payload?: unknown, extra: Record<string, string> = {}) {
  return app.inject({ method, url, remoteAddress: `${ipPrefix}.${address++}`, headers: {
    host: new URL(services.config.authUrl).host, origin: services.config.webOrigin, 'content-type': 'application/json',
    ...(client ? { cookie: client.cookie, 'x-swaybound-account': client.id } : {}), ...extra,
  }, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }) })
}

async function register(name: string): Promise<Client> {
  const username = `community_${name}_${run}`
  const signup = await request(null, 'POST', '/api/auth/sign-up/identity', { username, password, name: 'Fictional community fixture' })
  expect(signup.statusCode).toBe(200)
  const user = await services.database.user.findFirstOrThrow({ where: { username } })
  userIds.push(user.id)
  const login = await request(null, 'POST', '/api/auth/sign-in/identity', { identifier: username, password })
  expect(login.statusCode).toBe(200)
  const values = login.headers['set-cookie']
  return { id: user.id, username, cookie: (Array.isArray(values) ? values : [values ?? '']).map(value => value.split(';')[0]).join('; ') }
}

async function published(title = 'A fixed community fixture') {
  const draft = (await services.drafts.create(owner.id, randomUUID(), { ...document, title })).draft
  const pending = await services.publishing.submit(owner.id, draft.id, { requestId: randomUUID(), expectedRevision: 1, description: 'A fixed map for community regression checks.', difficulty: 'gentle' })
  return services.publishing.decide(moderator.id, pending.submission.id, { decision: 'approved', reason: 'Reviewed this disposable community fixture.' })
}

async function post() {
  const result = await request(member, 'POST', '/api/v1/community/forum/posts', { requestId: randomUUID(), title: 'A numbered discussion', body: 'Each reply has a stable floor.', linkedPublicationId: null, linkedVersionId: null })
  expect(result.statusCode).toBe(201)
  return result.json().post as { id: string; revision: number }
}

beforeAll(async () => {
  const config = readConfig(); const database = new URL(config.databaseUrl)
  if (database.hostname !== '127.0.0.1' || database.pathname !== '/swaybound_test') throw new Error('Use only the dedicated loopback test database')
  directory = await mkdtemp(join(tmpdir(), 'swaybound-community-integration-'))
  services = createServices({ ...config, adminUserIds: admins, mailDirectory: directory }, { clock: () => new Date(now) })
  app = buildApp({}, services); await app.ready()
  document = JSON.parse(await readFile('../../docs/evidence/2026-09-08-editor/authored-map.v2.json', 'utf8'))
  owner = await register('owner'); member = await register('member'); moderator = await register('moderator')
  admins.add(moderator.id)
  await services.publishing.saveProfile(owner.id, { expectedRevision: 0, displayName: 'Community fixture author', bio: 'A disposable local test identity.' })
  reviewers = [member.id]
  for (let index = 0; index < 5; index++) {
    const id = randomUUID(); userIds.push(id); reviewers.push(id)
    await services.database.user.create({ data: { id, name: 'Synthetic community reviewer', username: `reviewer_${index}_${run}`, email: `${randomBytes(32).toString('hex')}@identity.swaybound.invalid`, emailEnabled: false, emailVerified: false, createdAt: new Date(), updatedAt: new Date() } })
  }
})
beforeEach(() => { now += 86400000 })
afterEach(async () => {
  if (!services) return
  await services.database.user.updateMany({ where: { id: { in: userIds } }, data: { image: null } })
  await services.database.forumPost.deleteMany({ where: { authorUserId: { in: userIds } } })
  await services.database.draft.deleteMany({ where: { ownerId: { in: userIds } } })
  await services.database.communityRankingSnapshot.deleteMany({ where: { id: { in: [...rankingIds] } } }); rankingIds.clear()
})
afterAll(async () => {
  try { if (services) await services.database.user.deleteMany({ where: { id: { in: userIds } } }) }
  finally { if (app) await app.close(); if (directory) await rm(directory, { recursive: true, force: true }) }
})

describe('community regressions on real PostgreSQL and HTTP routes', () => {
  it('discovers forum posts by literal keyword, displayed public author and available linked map', async () => {
    const map = await published()
    await services.publishing.saveProfile(moderator.id, { expectedRevision: 0, displayName: 'Visible forum name', bio: '' })
    const create = async (client: Client, title: string, body: string, linked = false) => {
      const response = await request(client, 'POST', '/api/v1/community/forum/posts', { requestId: randomUUID(), title, body, linkedPublicationId: linked ? map.publication.id : null, linkedVersionId: linked ? map.submission.id : null })
      expect(response.statusCode).toBe(201)
      return response.json().post.id as string
    }
    const linked = await create(moderator, 'Paper %_\\ literal', 'A 纸张 discussion.', true)
    const bodyMatch = await create(member, 'Another discussion', 'Paper %_\\ literal', true)
    await create(member, 'Paper ordinary wildcard match', 'An unlinked discussion.')
    const browse = async (filters: Record<string, string>) => {
      const response = await request(null, 'GET', `/api/v1/community/forum/posts?${new URLSearchParams(filters)}`)
      expect(response.statusCode).toBe(200)
      return response.json().items as Array<{ id: string; linkedMap: unknown }>
    }
    expect((await browse({ q: '%_\\', author: 'VISIBLE forum', publication: map.publication.id })).map(item => item.id)).toEqual([linked])
    expect((await browse({ q: '纸张' })).map(item => item.id)).toEqual([linked])
    expect((await browse({ q: '%_\\', author: member.username })).map(item => item.id)).toEqual([bodyMatch])
    expect(await browse({ author: moderator.username })).toEqual([])
    await services.publishing.visibility(owner.id, map.publication.id, { expectedRevision: map.publication.revision, hidden: true })
    expect(await browse({ publication: map.publication.id })).toEqual([])
    expect((await browse({ q: '%_\\' })).map(item => item.linkedMap)).toEqual([null, null])
  })

  it('continues a filtered forum cursor after its boundary is edited, hidden or deleted', async () => {
    const ids = []
    for (let index = 0; index < 3; index++) {
      const response = await request(member, 'POST', '/api/v1/community/forum/posts', { requestId: randomUUID(), title: 'Cursor needle', body: `A matching discussion ${index}.`, linkedPublicationId: null, linkedVersionId: null })
      expect(response.statusCode).toBe(201); ids.push(response.json().post.id as string)
    }
    const first = await request(null, 'GET', '/api/v1/community/forum/posts?q=needle&limit=2')
    expect(first.statusCode).toBe(200)
    const cursor = first.json().nextCursor as string
    const remaining = ids.filter(id => !first.json().items.some((item: { id: string }) => item.id === id))
    expect(remaining).toHaveLength(1)
    const continued = async () => {
      const response = await request(null, 'GET', `/api/v1/community/forum/posts?q=needle&limit=2&cursor=${cursor}`)
      expect(response.statusCode).toBe(200)
      expect(response.json().items.map((item: { id: string }) => item.id)).toEqual(remaining)
      expect(response.json().nextCursor).toBeNull()
    }
    expect((await request(member, 'PATCH', `/api/v1/community/forum/posts/${cursor}`, { expectedRevision: 1, title: 'Changed title', body: 'No longer matching the keyword.' })).statusCode).toBe(200)
    now += 1000
    expect((await request(member, 'POST', '/api/v1/community/forum/posts', { requestId: randomUUID(), title: 'New cursor needle', body: 'A later creation must stay on the first page.', linkedPublicationId: null, linkedVersionId: null })).statusCode).toBe(201)
    await continued()
    const visibility = `/api/v1/moderation/community-content/post/${cursor}/visibility`
    expect((await request(moderator, 'PATCH', visibility, { hidden: true, reason: 'Hide the cursor boundary during pagination.' })).statusCode).toBe(200)
    await continued()
    expect((await request(moderator, 'PATCH', visibility, { hidden: false, reason: 'Restore the boundary before its author deletes it.' })).statusCode).toBe(200)
    expect((await request(member, 'DELETE', `/api/v1/community/forum/posts/${cursor}`, { expectedRevision: 2 })).statusCode).toBe(200)
    await continued()
  })

  it('continues the moderation queue when the twentieth report is resolved before loading the next page', async () => {
    const reports: string[] = []
    for (let index = 0; index < 25; index++) {
      now += 600000
      const discussion = await post()
      const response = await request([owner, member, moderator][index % 3], 'POST', `/api/v1/community/content/post/${discussion.id}/reports`, { reason: 'other', details: `Review this queued discussion ${index}.` })
      expect(response.statusCode).toBe(200); reports.push(response.json().report.id as string)
    }
    const first = await request(moderator, 'GET', '/api/v1/moderation/community-reports')
    expect(first.statusCode).toBe(200)
    expect(first.json().items.map((item: { id: string }) => item.id)).toEqual(reports.slice(0, 20))
    expect(first.json().nextCursor).toBe(reports[19])
    expect((await request(moderator, 'POST', `/api/v1/moderation/community-reports/${reports[19]}/resolution`, { status: 'dismissed', resolution: 'The cursor boundary report has been reviewed.' })).statusCode).toBe(200)
    const continued = await request(moderator, 'GET', `/api/v1/moderation/community-reports?cursor=${reports[19]}`)
    expect(continued.statusCode).toBe(200)
    expect(continued.json().items.map((item: { id: string }) => item.id)).toEqual(reports.slice(20))
    expect(continued.json().nextCursor).toBeNull()
  })

  it('keeps reported post text and revision while showing the current edited or deleted content', async () => {
    const discussion = await post()
    const reportPath = `/api/v1/community/content/post/${discussion.id}/reports`
    const input = { reason: 'harassment', details: 'Retain the text accepted with this report.' }
    const submitted = await request(owner, 'POST', reportPath, input)
    expect(submitted.statusCode).toBe(200)
    const reportId = submitted.json().report.id as string
    expect((await request(member, 'PATCH', `/api/v1/community/forum/posts/${discussion.id}`, { expectedRevision: 1, title: 'An edited title', body: 'The author replaced the original text.' })).statusCode).toBe(200)
    const queued = await request(moderator, 'GET', '/api/v1/moderation/community-reports')
    expect(queued.statusCode).toBe(200)
    const item = queued.json().items.find((entry: { id: string }) => entry.id === reportId)
    expect(item).toMatchObject({
      reportedContent: { schemaVersion: 1, type: 'post', revision: 1, title: 'A numbered discussion', body: 'Each reply has a stable floor.' },
      target: { id: discussion.id, revision: 2, title: 'An edited title', body: 'The author replaced the original text.', deleted: false, hidden: false },
    })
    const retry = await request(owner, 'POST', reportPath, input)
    expect(retry.statusCode).toBe(200)
    expect(retry.json()).toEqual({ created: false, report: { id: reportId, status: 'open' } })
    expect((await request(member, 'DELETE', `/api/v1/community/forum/posts/${discussion.id}`, { expectedRevision: 2 })).statusCode).toBe(200)
    expect((await request(owner, 'POST', reportPath, input)).json()).toEqual(retry.json())
    const afterDelete = (await request(moderator, 'GET', '/api/v1/moderation/community-reports')).json().items.find((entry: { id: string }) => entry.id === reportId)
    expect(afterDelete.reportedContent).toEqual(item.reportedContent)
    expect(afterDelete.target).toMatchObject({ revision: 3, title: 'Post deleted', body: '', deleted: true, hidden: false })
  })

  it('rejects database rewrites of accepted report evidence and final resolutions', async () => {
    const discussion = await post()
    const response = await request(owner, 'POST', `/api/v1/community/content/post/${discussion.id}/reports`, { reason: 'other', details: 'A report whose accepted evidence must remain fixed.' })
    expect(response.statusCode).toBe(200)
    const id = response.json().report.id as string
    const invalidEvidence = [
      { schemaVersion: 1, type: 'post', revision: 1, body: 'A title is missing.' },
      { schemaVersion: 1, type: 'comment', revision: 1, body: 'The target is a post.' },
      { schemaVersion: 1, type: 'post', revision: 0, title: 'Invalid revision', body: 'A saved revision must be positive.' },
      { schemaVersion: 1, type: 'post', revision: 1, title: 'Unexpected field', body: 'No account fields belong in evidence.', accountId: 'private' },
    ]
    for (const [index, reportedContent] of invalidEvidence.entries()) {
      await expect(services.database.communityContentReport.create({ data: { id: randomUUID(), reporterUserId: reviewers[index + 1], postId: discussion.id, reason: 'other', details: 'A deliberately malformed database-seam fixture.', reportedContent, createdAt: new Date(now) } })).rejects.toThrow()
    }
    await expect(services.database.communityContentReport.update({ where: { id }, data: { details: 'A rewritten original allegation.' } })).rejects.toThrow()
    await expect(services.database.$executeRaw`UPDATE community_content_report SET reported_content = NULL WHERE id = ${id}::uuid`).rejects.toThrow()
    expect((await request(moderator, 'POST', `/api/v1/moderation/community-reports/${id}/resolution`, { status: 'dismissed', resolution: 'An ordinary final resolution is still permitted.' })).statusCode).toBe(200)
    await expect(services.database.communityContentReport.update({ where: { id }, data: { resolution: 'A rewritten final decision.' } })).rejects.toThrow()
    const next = await request(owner, 'POST', `/api/v1/community/content/post/${discussion.id}/reports`, { reason: 'other', details: 'A new report after the earlier final resolution.' })
    expect(next.statusCode).toBe(200); expect(next.json().created).toBe(true)
    expect(next.json().report.id).not.toBe(id)
  })

  it('retains floor and rating evidence across concurrent retries and later edits or takedowns', async () => {
    const discussion = await post()
    const created = await request(member, 'POST', `/api/v1/community/forum/posts/${discussion.id}/comments`, { requestId: randomUUID(), body: 'The reported floor text.', replyToCommentId: null })
    expect(created.statusCode).toBe(201)
    const commentId = created.json().comment.id as string
    const commentPath = `/api/v1/community/content/comment/${commentId}/reports`
    const input = { reason: 'other', details: 'Preserve the accepted contribution for review.' }
    const duplicates = await Promise.all([request(owner, 'POST', commentPath, input), request(owner, 'POST', commentPath, input)])
    expect(duplicates.map(item => item.statusCode)).toEqual([200, 200])
    expect(duplicates.map(item => item.json().created).sort()).toEqual([false, true])
    expect(duplicates[0].json().report.id).toBe(duplicates[1].json().report.id)
    const map = await published()
    const reviewPath = `/api/v1/community/publications/${map.publication.id}/versions/1/my-review`
    const review = await request(member, 'PUT', reviewPath, { expectedRevision: 0, rating: 5, body: 'The reported five-star review.' })
    expect(review.statusCode).toBe(200)
    const reviewId = review.json().myReview.id as string
    const contentPath = `/api/v1/community/content/review/${reviewId}/reports`
    const report = await request(owner, 'POST', contentPath, input)
    expect(report.statusCode).toBe(200)
    expect((await request(member, 'PATCH', `/api/v1/community/forum/comments/${commentId}`, { expectedRevision: 1, body: 'A later replacement floor.' })).statusCode).toBe(200)
    expect((await request(moderator, 'PATCH', `/api/v1/moderation/community-content/comment/${commentId}/visibility`, { hidden: true, reason: 'The current floor is hidden after reporting.' })).statusCode).toBe(200)
    expect((await request(member, 'PUT', reviewPath, { expectedRevision: 1, rating: 1, body: 'A later replacement rating.' })).statusCode).toBe(200)
    expect((await request(member, 'DELETE', reviewPath, { expectedRevision: 2 })).statusCode).toBe(200)
    const queued = await request(moderator, 'GET', '/api/v1/moderation/community-reports')
    expect(queued.statusCode).toBe(200)
    expect(queued.json().items.find((item: { targetId: string }) => item.targetId === commentId)).toMatchObject({
      reportedContent: { schemaVersion: 1, type: 'comment', revision: 1, body: 'The reported floor text.' },
      target: { id: commentId, postId: discussion.id, floorNumber: 1, revision: 2, body: 'A later replacement floor.', hidden: true, deleted: false },
    })
    expect(queued.json().items.find((item: { targetId: string }) => item.targetId === reviewId)).toMatchObject({
      reportedContent: { schemaVersion: 1, type: 'review', revision: 1, rating: 5, body: 'The reported five-star review.' },
      target: { id: reviewId, publicationId: map.publication.id, version: { number: 1 }, revision: 3, rating: 1, body: 'A later replacement rating.', hidden: false, deleted: true },
    })
    expect((await request(owner, 'POST', commentPath, input)).json()).toEqual({ created: false, report: duplicates[0].json().report })
    expect((await request(owner, 'POST', contentPath, input)).json()).toEqual({ created: false, report: report.json().report })
    expect((await request(moderator, 'POST', commentPath, input)).statusCode).toBe(404)
    expect((await request(moderator, 'POST', contentPath, input)).statusCode).toBe(404)
  })

  it('leaves historical reports without invented evidence and captures one consistent revision during concurrent editing', async () => {
    const discussion = await post()
    const legacy = await services.database.communityContentReport.create({ data: { id: randomUUID(), reporterUserId: moderator.id, postId: discussion.id, reason: 'other', details: 'A historical report without a captured text snapshot.', createdAt: new Date(now) } })
    const input = { reason: 'other', details: 'Capture the authoritative revision accepted by the server.' }
    const [submitted, edited] = await Promise.all([
      request(owner, 'POST', `/api/v1/community/content/post/${discussion.id}/reports`, input),
      request(member, 'PATCH', `/api/v1/community/forum/posts/${discussion.id}`, { expectedRevision: 1, title: 'A concurrently replaced title', body: 'A concurrently replaced body.' }),
    ])
    expect(submitted.statusCode).toBe(200); expect(edited.statusCode).toBe(200)
    const queue = await request(moderator, 'GET', '/api/v1/moderation/community-reports')
    expect(queue.statusCode).toBe(200)
    expect(queue.json().items.find((item: { id: string }) => item.id === legacy.id)).toMatchObject({ reportedContent: null, target: { revision: 2, deleted: false, hidden: false } })
    const evidence = queue.json().items.find((item: { id: string }) => item.id === submitted.json().report.id).reportedContent
    expect([
      { schemaVersion: 1, type: 'post', revision: 1, title: 'A numbered discussion', body: 'Each reply has a stable floor.' },
      { schemaVersion: 1, type: 'post', revision: 2, title: 'A concurrently replaced title', body: 'A concurrently replaced body.' },
    ]).toContainEqual(evidence)
    const retry = await request(owner, 'POST', `/api/v1/community/content/post/${discussion.id}/reports`, input)
    expect(retry.json()).toEqual({ created: false, report: submitted.json().report })
  })

  it('accepts a review report and linked forum post concurrently from the same account without a lock cycle', async () => {
    const map = await published()
    const review = await request(member, 'PUT', `/api/v1/community/publications/${map.publication.id}/versions/1/my-review`, { expectedRevision: 0, rating: 4, body: 'A fixed review used by the concurrent publication requests.' })
    expect(review.statusCode).toBe(200)
    const pending: Array<ReturnType<typeof request>> = []
    let responses: Awaited<ReturnType<typeof request>>[] = []
    const waitForBlockedRequests = async (blocker: number, minimum: number) => {
      const deadline = Date.now() + 3000
      while (Date.now() < deadline) {
        const [row] = await services.database.$queryRaw<Array<{ count: number }>>`
          WITH RECURSIVE waiting(pid) AS (
            SELECT pid FROM pg_stat_activity WHERE ${blocker} = ANY(pg_blocking_pids(pid))
            UNION
            SELECT a.pid FROM pg_stat_activity a JOIN waiting w ON w.pid = ANY(pg_blocking_pids(a.pid))
          ) SELECT count(*)::int AS count FROM waiting
        `
        if (row.count >= minimum) return
        await new Promise(resolve => setTimeout(resolve, 20))
      }
      throw new Error(`The concurrent HTTP fixtures did not reach ${minimum} blocked database requests`)
    }
    try {
      await services.database.$transaction(async tx => {
        const [blocker] = await tx.$queryRaw<Array<{ pid: number }>>`SELECT pg_backend_pid() AS pid`
        await tx.$queryRaw`SELECT id FROM publication WHERE id = ${map.publication.id}::uuid FOR UPDATE`
        // Queue the report first, then let post creation hold the same user's
        // row while both operations wait for this externally held map lock.
        pending.push(request(member, 'POST', `/api/v1/community/content/review/${review.json().myReview.id}/reports`, { reason: 'other', details: 'Review the fixed text during concurrent forum creation.' }))
        await waitForBlockedRequests(blocker.pid, 1)
        pending.push(request(member, 'POST', '/api/v1/community/forum/posts', { requestId: randomUUID(), title: 'A concurrent linked discussion', body: 'Linking a map must not deadlock another account request.', linkedPublicationId: map.publication.id, linkedVersionId: map.submission.id }))
        await waitForBlockedRequests(blocker.pid, 2)
      }, { maxWait: 10000, timeout: 20000 })
    } finally {
      responses = await Promise.all(pending)
    }
    expect(responses.map(response => response.statusCode)).toEqual([200, 201])
    const queued = await request(moderator, 'GET', '/api/v1/moderation/community-reports')
    expect(queued.statusCode).toBe(200)
    expect(queued.json().items.find((item: { id: string }) => item.id === responses[0].json().report.id)).toMatchObject({ reportedContent: { schemaVersion: 1, type: 'review', revision: 1, rating: 4, body: 'A fixed review used by the concurrent publication requests.' } })
    expect((await request(null, 'GET', `/api/v1/community/forum/posts/${responses[1].json().post.id}`)).json().post.linkedMap).toMatchObject({ id: map.publication.id, versionNumber: 1 })
  })

  it('returns an exact public review payload while keeping own-review state authenticated', async () => {
    const map = await published(); const path = `/api/v1/community/publications/${map.publication.id}/versions/1`
    const saved = await request(member, 'PUT', `${path}/my-review`, { expectedRevision: 0, rating: 4, body: 'A readable fixed-version review.' })
    expect(saved.statusCode).toBe(200)
    const guest = await request(null, 'GET', `${path}/player-reviews`)
    expect(guest.statusCode).toBe(200)
    const payload = playtestObject(guest.json(), ['publicationId', 'version', 'current', 'averageRating', 'reviewCount', 'items', 'nextCursor'])
    expect(payload).toMatchObject({ publicationId: map.publication.id, version: 1, averageRating: 4, reviewCount: 1, items: [{ author: member.username, rating: 4, mine: false }] })
    for (const privateValue of [member.id, owner.id, moderator.id, 'identity.swaybound.invalid', 'canReview', 'myReview']) expect(guest.body).not.toContain(privateValue)
    const own = await request(member, 'GET', `${path}/my-review`)
    expect(own.statusCode).toBe(200)
    expect(own.json()).toMatchObject({ canReview: true, myReview: { body: 'A readable fixed-version review.', rating: 4, revision: 1 }, items: [{ mine: true }] })
    expect((await request(owner, 'GET', `${path}/my-review`)).json()).toMatchObject({ canReview: false, myReview: null })
    expect((await request(null, 'GET', `${path}/my-review`)).statusCode).toBe(401)
    expect((await request(member, 'GET', `${path}/my-review`, undefined, { 'x-swaybound-account': owner.id })).statusCode).toBe(409)
  })

  it('continues using its numeric nextCursor after deleting the boundary floor and preserves reply targets', async () => {
    const discussion = await post(); const path = `/api/v1/community/forum/posts/${discussion.id}/comments`
    const comments: Array<{ id: string; floorNumber: number; revision: number }> = []
    for (let index = 1; index <= 22; index++) {
      const created = await request(member, 'POST', path, { requestId: randomUUID(), body: `Floor contribution ${index}.`, replyToCommentId: null })
      expect(created.statusCode).toBe(201); comments.push(created.json().comment)
    }
    const boundary = comments[19]
    const replyInput = { requestId: randomUUID(), body: 'A reply to the twentieth floor.', replyToCommentId: boundary.id }
    const reply = await request(member, 'POST', path, replyInput)
    expect(reply.statusCode).toBe(201)
    const retry = await request(member, 'POST', path, replyInput)
    expect(retry.statusCode).toBe(200); expect(retry.json().comment.id).toBe(reply.json().comment.id)
    const first = await request(null, 'GET', path)
    expect(first.json().nextCursor).toBe('20')
    expect((await request(member, 'DELETE', `/api/v1/community/forum/comments/${boundary.id}`, { expectedRevision: boundary.revision })).statusCode).toBe(200)
    const continued = await request(null, 'GET', `${path}?cursor=${first.json().nextCursor}`)
    expect(continued.statusCode).toBe(200)
    expect(continued.json().items.map((item: { floorNumber: number }) => item.floorNumber)).toEqual([21, 22, 23])
    expect(continued.json()).toMatchObject({ nextCursor: null, items: [{ floorNumber: 21 }, { floorNumber: 22 }, { floorNumber: 23, replyTo: { floorNumber: 20, visible: false, excerpt: null } }] })
    expect((await request(null, 'GET', path)).json().items[19]).toMatchObject({ floorNumber: 20, deleted: true, body: '' })
    for (const query of ['cursor=', 'cursor=-1', 'cursor=NaN', 'afterFloor=', 'afterFloor=-1', 'aroundFloor=0', 'aroundFloor=2&afterFloor=1', 'cursor=2&afterFloor=2', 'cursor=1&cursor=2']) {
      expect((await request(null, 'GET', `${path}?${query}`)).statusCode, query).toBe(400)
    }
    expect((await request(null, 'GET', '/api/v1/community/forum/posts?cursor=20')).statusCode).toBe(400)
  })

  it('refreshes captured ranking totals and eligibility without moving later cursor positions', async () => {
    const maps = []
    for (let index = 0; index < 42; index++) maps.push(await published(`Ranking fixture ${index}`))
    await services.database.playerMapReview.createMany({ data: maps.flatMap(map => reviewers.map(reviewerUserId => ({ publicationId: map.publication.id, versionId: map.submission.id, reviewerUserId, rating: 4, body: 'A public rating for a ranking fixture.', createdAt: new Date(now), updatedAt: new Date(now) }))) })
    await services.database.mapVote.createMany({ data: maps.map(map => ({ publicationId: map.publication.id, voterUserId: member.id })) })
    const first = await request(null, 'GET', '/api/v1/community/rankings?sort=rating')
    expect(first.statusCode).toBe(200)
    expect(first.json().items).toHaveLength(20)
    const cursor = first.json().nextCursor as string; const snapshotId = cursor.split(':')[0]; rankingIds.add(snapshotId)
    const snapshot = await services.database.communityRankingSnapshot.findUniqueOrThrow({ where: { id: snapshotId } })
    const captured = snapshot.items as Array<{ id: string; versionId: string }>
    expect(captured.map(item => item.id)).toEqual(maps.map(map => map.publication.id).sort())
    const voteSnapshot = await services.community.rankings({ sort: 'votes' })
    rankingIds.add(voteSnapshot.nextCursor!.split(':')[0])
    const [ineligible, changed, hidden] = captured.slice(20, 23)
    for (const reviewerUserId of reviewers.slice(0, 2)) {
      const review = await services.database.playerMapReview.findUniqueOrThrow({ where: { versionId_reviewerUserId: { versionId: ineligible.versionId, reviewerUserId } } })
      await services.community.moderate(moderator.id, 'review', review.id, { hidden: true, reason: 'A hidden review must not contribute to rankings.' })
    }
    const concealed = await services.database.playerMapReview.findUniqueOrThrow({ where: { versionId_reviewerUserId: { versionId: changed.versionId, reviewerUserId: reviewers[1] } } })
    await services.community.moderate(moderator.id, 'review', concealed.id, { hidden: true, reason: 'Refresh the displayed aggregate after hiding this review.' })
    await services.community.saveReview(member.id, changed.id, 1, { expectedRevision: 1, rating: 1, body: 'The rating changed after the first page was captured.' })
    await services.community.vote(member.id, changed.id, true)
    await services.publishing.visibility(owner.id, hidden.id, { expectedRevision: maps.find(map => map.publication.id === hidden.id)!.publication.revision, hidden: true })
    expect((await request(owner, 'PATCH', '/api/v1/me/avatar', { avatarId: '52-summit' })).statusCode).toBe(200)
    const second = await request(null, 'GET', `/api/v1/community/rankings?sort=rating&cursor=${cursor}`)
    expect(second.json().items.every((item: { avatarId: string }) => item.avatarId === '52-summit')).toBe(true)
    expect(second.statusCode).toBe(200)
    const expectedIds = captured.slice(20, 40).map(item => item.id).filter(id => id !== ineligible.id && id !== hidden.id)
    expect(second.json().items.map((item: { id: string }) => item.id)).toEqual(expectedIds)
    expect(second.json().items.find((item: { id: string }) => item.id === changed.id)).toMatchObject({ votes: 1, reviewCount: 5, averageRating: 3.4, rankingScore: 3.2 })
    expect(second.json().nextCursor).toBe(`${snapshotId}:40`)
    const last = await request(null, 'GET', `/api/v1/community/rankings?sort=rating&cursor=${second.json().nextCursor}`)
    expect(last.json().items.map((item: { id: string }) => item.id)).toEqual(captured.slice(40).map(item => item.id))
    await services.community.vote(member.id, changed.id, false)
    await services.community.saveReview(member.id, changed.id, 1, { expectedRevision: 2 }, true)
    const afterRemoval = await request(null, 'GET', `/api/v1/community/rankings?sort=rating&cursor=${cursor}`)
    expect(afterRemoval.json().items.some((item: { id: string }) => item.id === changed.id)).toBe(false)
    const votePage = await services.community.rankings({ sort: 'votes', cursor: voteSnapshot.nextCursor! })
    expect(votePage.items.find(item => item.id === changed.id)).toMatchObject({ votes: 0, reviewCount: 4, averageRating: 4, rankingScore: 3.444444 })
    expect((await services.database.communityRankingSnapshot.findUniqueOrThrow({ where: { id: snapshotId } })).items).toEqual(snapshot.items)
  }, 60000)

  it('restricts text moderation to configured administrators without exposing private identities', async () => {
    const discussion = await post(); const reportPath = `/api/v1/community/content/post/${discussion.id}/reports`
    const report = await request(owner, 'POST', reportPath, { reason: 'other', details: 'Please check this disposable forum content.' })
    expect(report.statusCode).toBe(200)
    const queuePath = '/api/v1/moderation/community-reports'
    const visibilityPath = `/api/v1/moderation/community-content/post/${discussion.id}/visibility`
    expect((await request(null, 'GET', queuePath)).statusCode).toBe(401)
    expect((await request(member, 'GET', queuePath)).statusCode).toBe(403)
    expect((await request(member, 'PATCH', visibilityPath, { hidden: true, reason: 'An ordinary author cannot moderate text.' })).statusCode).toBe(403)
    const queue = await request(moderator, 'GET', queuePath)
    expect(queue.statusCode).toBe(200)
    expect(queue.json().items).toContainEqual(expect.objectContaining({ id: report.json().report.id, reporter: 'Community fixture author' }))
    for (const privateValue of [owner.id, member.id, moderator.id, 'identity.swaybound.invalid', 'reporterUserId', 'authorUserId']) expect(queue.body).not.toContain(privateValue)
    expect((await request(moderator, 'PATCH', visibilityPath, { hidden: true, reason: 'Hide this inappropriate test discussion.' })).statusCode).toBe(200)
    expect((await request(null, 'GET', `/api/v1/community/forum/posts/${discussion.id}`)).statusCode).toBe(404)
    expect((await request(moderator, 'PATCH', visibilityPath, { hidden: false, reason: 'Restore this reviewed test discussion.' })).statusCode).toBe(200)
    expect((await request(null, 'GET', `/api/v1/community/forum/posts/${discussion.id}`)).statusCode).toBe(200)
    expect(await services.database.communityModerationEvent.count({ where: { postId: discussion.id, actorUserId: moderator.id } })).toBe(2)
  })
})


it('updates existing public bylines without exposing private identity or changing the mobile public-play format', async () => {
  const map = await published()
  const discussion = await post()
  const comments = `/api/v1/community/forum/posts/${discussion.id}/comments`
  const first = await request(owner, 'POST', comments, { requestId: randomUUID(), body: 'A saved author comment.', replyToCommentId: null })
  expect(first.statusCode).toBe(201)
  expect((await request(member, 'POST', comments, { requestId: randomUUID(), body: 'A reply to the saved comment.', replyToCommentId: first.json().comment.id })).statusCode).toBe(201)
  const version = `/api/v1/community/publications/${map.publication.id}/versions/1`
  expect((await request(member, 'PUT', `${version}/my-review`, { expectedRevision: 0, rating: 4, body: 'A saved review by this traveller.' })).statusCode).toBe(200)
  expect((await request(owner, 'PATCH', '/api/v1/me/avatar', { avatarId: '54-home' })).statusCode).toBe(200)
  expect((await request(member, 'PATCH', '/api/v1/me/avatar', { avatarId: '53-tekapo' })).statusCode).toBe(200)
  const publicPost = await request(null, 'GET', `/api/v1/community/forum/posts/${discussion.id}`)
  expect(publicPost.json().post.avatarId).toBe('53-tekapo')
  const floors = await request(null, 'GET', comments)
  expect(floors.json().items).toMatchObject([{ avatarId: '54-home' }, { avatarId: '53-tekapo', replyTo: { avatarId: '54-home' } }])
  const reviews = await request(null, 'GET', `${version}/player-reviews`)
  expect(reviews.json().items).toMatchObject([{ avatarId: '53-tekapo' }])
  const profile = (await services.publishing.profile(owner.id)).profile!
  expect((await request(null, 'GET', `/api/v1/community/authors/${profile.id}`)).json().author.avatarId).toBe('54-home')
  const browse = await request(null, 'GET', `/api/v1/community/publications?author=${profile.id}&avatars=1`)
  expect(browse.json().items[0].author.avatarId).toBe('54-home')
  const web = await request(null, 'GET', `${version}?avatars=1`)
  expect(web.json().author.avatarId).toBe('54-home')
  for (const response of [publicPost, floors, reviews, browse, web]) {
    for (const privateValue of [owner.id, member.id, 'identity.swaybound.invalid', 'userId', 'image']) expect(response.body).not.toContain(privateValue)
  }
  const mobile = await request(null, 'GET', version)
  expect(Object.keys(mobile.json().author).sort()).toEqual(['bio', 'displayName', 'id'])
  const mobileList = await request(null, 'GET', `/api/v1/community/publications?author=${profile.id}`)
  expect(Object.keys(mobileList.json().items[0].author).sort()).toEqual(['bio', 'displayName', 'id'])
  const grant = await request(null, 'POST', `${version}/play-grants`, { versionId: map.submission.id, contentHash: map.submission.snapshot.contentHash })
  expect(grant.statusCode).toBe(201)
  expect(Object.keys(grant.json().author).sort()).toEqual(['bio', 'displayName', 'id'])
})
