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
  await services.database.forumPost.deleteMany({ where: { authorUserId: { in: userIds } } })
  await services.database.draft.deleteMany({ where: { ownerId: { in: userIds } } })
  await services.database.communityRankingSnapshot.deleteMany({ where: { id: { in: [...rankingIds] } } }); rankingIds.clear()
})
afterAll(async () => {
  try { if (services) await services.database.user.deleteMany({ where: { id: { in: userIds } } }) }
  finally { if (app) await app.close(); if (directory) await rm(directory, { recursive: true, force: true }) }
})

describe('community regressions on real PostgreSQL and HTTP routes', () => {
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
    const second = await request(null, 'GET', `/api/v1/community/rankings?sort=rating&cursor=${cursor}`)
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
