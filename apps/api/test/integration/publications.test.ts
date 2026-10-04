import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { InjectOptions } from 'fastify'
import { canonicalHash, createEmptyLevelV1, PUBLICATION_LIMITS } from '@journalocracy/contracts'
import { buildApp } from '../../src/app.js'
import { readConfig } from '../../src/config.js'
import { createServices } from '../../src/services.js'

const run = randomUUID(); const password = 'Fictional-publication-account-734!'
const ipPrefix = `127.${randomBytes(1)[0]}.${randomBytes(1)[0]}`; let address = 1
const admins = new Set<string>(); const clients: Client[] = []
interface Client { id: string; email: string; ip: string; cookie?: string }
let app: ReturnType<typeof buildApp>; let services: ReturnType<typeof createServices>; let directory: string
let alice: Client; let bob: Client; let moderator: Client; let otherModerator: Client
let document: Record<string, unknown>; let now = Date.now()
const guest = (): Client => ({ id: '', email: '', ip: `${ipPrefix}.${address++}` })
function request(client: Client, method: InjectOptions['method'], url: string, payload?: unknown, extra: Record<string, string> = {}) {
  return app.inject({ method, url, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }), remoteAddress: client.ip, headers: { host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json', ...(client.cookie ? { cookie: client.cookie } : {}), ...extra } })
}
async function register(name: string) {
  const client: Client = { ...guest(), email: `${name}-${run}@swaybound.test` }
  const signup = await request(client, 'POST', '/api/auth/sign-up/email', { name, email: client.email, password })
  expect(signup.statusCode).toBe(200); client.id = signup.json().user.id; clients.push(client)
  await services.mail.flush()
  const url = new URL((await services.mail.list()).find(mail => mail.to === client.email)!.url)
  expect([200, 302]).toContain((await request(client, 'GET', url.pathname + url.search)).statusCode)
  const login = await request(client, 'POST', '/api/auth/sign-in/email', { email: client.email, password })
  expect(login.statusCode).toBe(200)
  const cookies = login.headers['set-cookie']; client.cookie = (Array.isArray(cookies) ? cookies : [cookies ?? '']).map(cookie => cookie.split(';')[0]).join('; ')
  return client
}
const draft = async (client = alice, value = document) => (await services.drafts.create(client.id, randomUUID(), value)).draft
const input = (expectedRevision = 1) => ({ requestId: randomUUID(), expectedRevision, description: 'Cross the folded islands using a gentle tilt.', difficulty: 'gentle' })
const submit = (id: string, body = input(), client = alice) => services.publishing.submit(client.id, id, body)
const approve = (id: string, client = moderator) => services.publishing.decide(client.id, id, { decision: 'approved', reason: 'Reviewed the fixed map and supported channels.' })
async function published(client = alice, value = document) {
  const map = await draft(client, value); const pending = await submit(map.id, input(), client)
  const approved = await approve(pending.submission.id, client === moderator ? otherModerator : moderator)
  return { map, ...approved }
}

beforeAll(async () => {
  const config = readConfig(); if (new URL(config.databaseUrl).pathname !== '/swaybound_test') throw new Error('Use the dedicated test database')
  directory = await mkdtemp(join(tmpdir(), 'swaybound-publication-integration-'))
  services = createServices({ ...config, adminUserIds: admins, mailDirectory: directory }, { clock: () => new Date(now) })
  app = buildApp({}, services); await app.ready()
  document = JSON.parse(await readFile('../../docs/evidence/2026-09-08-editor/authored-map.v2.json', 'utf8'))
  alice = await register('publication-alice'); bob = await register('publication-bob')
  moderator = await register('publication-moderator'); otherModerator = await register('publication-moderator-two')
  admins.add(moderator.id); admins.add(otherModerator.id)
  for (const client of clients) await services.publishing.saveProfile(client.id, { expectedRevision: 0, displayName: `Paper author ${clients.indexOf(client) + 1}`, bio: 'A fictional local author.' })
})
beforeEach(() => { now += 86400000 })
afterEach(async () => { if (services) await services.database.draft.deleteMany({ where: { ownerId: { in: clients.map(client => client.id) } } }) })
afterAll(async () => {
  try { if (services) await services.database.user.deleteMany({ where: { id: { in: clients.map(client => client.id) }, email: { endsWith: `-${run}@swaybound.test` } } }) }
  finally { if (app) await app.close(); if (directory) await rm(directory, { recursive: true, force: true }) }
})

describe('local publication lifecycle on PostgreSQL', () => {
  it('requires an explicitly chosen public profile and compares profile revisions under concurrent writes', async () => {
    const fresh = await register('publication-new-author'); const map = await draft(fresh)
    expect((await request(fresh, 'GET', '/api/v1/author-profile')).json()).toEqual({ profile: null })
    await expect(submit(map.id, input(), fresh)).rejects.toMatchObject({ code: 'AUTHOR_PROFILE_REQUIRED' })
    const body = { expectedRevision: 0, displayName: 'Fold maker', bio: 'Paper stages.' }
    const replies = await Promise.all([request(fresh, 'PUT', '/api/v1/author-profile', body), request(fresh, 'PUT', '/api/v1/author-profile', body)])
    expect(replies.map(reply => reply.statusCode).sort()).toEqual([200, 409])
    const profile = replies.find(reply => reply.statusCode === 200)!.json().profile
    expect(profile.id).not.toBe(fresh.id); expect(Object.keys(profile).sort()).toEqual(['avatarId', 'bio', 'displayName', 'id', 'revision'])
    const publicProfile = await request(guest(), 'GET', `/api/v1/community/authors/${profile.id}`)
    expect(publicProfile.statusCode).toBe(200); expect(publicProfile.body).not.toContain(fresh.email); expect(publicProfile.body).not.toContain(fresh.id)
    expect((await request(fresh, 'PUT', '/api/v1/author-profile', { ...body, role: 'admin' })).statusCode).toBe(400)
    expect((await request(fresh, 'GET', '/api/v1/me')).json().role).toBe('author')
  })

  it('freezes submissions, approves through HTTP, keeps old version links stable and hides private fields', async () => {
    const map = await draft(); const body = input()
    const created = await request(alice, 'POST', `/api/v1/drafts/${map.id}/submissions`, body)
    expect(created.statusCode).toBe(201); const pending = created.json()
    const id = pending.publication.id
    expect((await request(guest(), 'GET', `/api/v1/community/publications/${id}`)).statusCode).toBe(404)
    await services.drafts.save(alice.id, map.id, 1, { ...document, title: 'The second paper island' })
    const own = (await services.publishing.ownPublications(alice.id)).items.find(item => item.id === id)!
    expect(own.latestSubmission).toMatchObject({ id: pending.submission.id, status: 'pending', snapshot: { title: map.title, draftRevision: 1, contentHash: map.contentHash } })
    expect(own.latestSubmission).not.toHaveProperty('document')
    const inspected = await request(moderator, 'GET', `/api/v1/submissions/${pending.submission.id}`)
    expect(inspected.statusCode).toBe(200); expect(await canonicalHash(inspected.json().document)).toBe(map.contentHash)
    expect(inspected.json().submission.snapshot.draftRevision).toBe(1)
    const decision = await request(moderator, 'POST', `/api/v1/moderation/submissions/${pending.submission.id}/decision`, { decision: 'approved', reason: '' })
    expect(decision.statusCode).toBe(200)
    const first = await request(guest(), 'GET', `/api/v1/community/publications/${id}/versions/1`)
    expect(first.statusCode).toBe(200); expect(first.json().version.snapshot.contentHash).toBe(map.contentHash)
    const next = await submit(map.id, input(2)); await approve(next.submission.id)
    const current = (await request(guest(), 'GET', `/api/v1/community/publications/${id}`)).json()
    expect(current.version.number).toBe(2); expect(current.version.snapshot.title).toBe('The second paper island')
    expect((await request(guest(), 'GET', `/api/v1/community/publications/${id}/versions/1`)).json()).toEqual(first.json())
    const history = (await request(guest(), 'GET', `/api/v1/community/publications/${id}/versions`)).json()
    expect(history.items.map((item: { number: number }) => item.number).sort()).toEqual([1, 2])
    for (const forbidden of ['reviewReason', 'reviewerId', 'requestHash', 'draftId', 'draftRevision', 'email', 'userId', alice.id, moderator.id]) {
      expect(first.body).not.toContain(forbidden)
      expect(JSON.stringify(history)).not.toContain(forbidden)
    }
    expect((await services.publishing.submissions(alice.id, id)).items).toHaveLength(2)
  })

  it('serializes idempotent retries, rejects request reuse, and binds save/submission races to the saved revision', async () => {
    const map = await draft(); const body = input()
    const replies = await Promise.all([submit(map.id, body), submit(map.id, body)])
    expect(replies.filter(reply => reply.created)).toHaveLength(1)
    expect(new Set(replies.map(reply => reply.submission.id)).size).toBe(1)
    await services.drafts.save(alice.id, map.id, 1, { ...document, title: 'Changed working draft' })
    expect((await submit(map.id, body)).submission.id).toBe(replies[0].submission.id)
    await expect(submit(map.id, { ...body, difficulty: 'demanding' })).rejects.toMatchObject({ status: 409 })
    await expect(submit(map.id, input(2))).rejects.toMatchObject({ status: 409 })
    for (let trial = 0; trial < 3; trial++) {
      const fresh = await draft()
      const [saved, submission] = await Promise.allSettled([services.drafts.save(alice.id, fresh.id, 1, { ...document, title: `Race ${trial}` }), submit(fresh.id)])
      expect(saved.status).toBe('fulfilled')
      if (submission.status === 'fulfilled') expect(submission.value.submission.snapshot.contentHash).toBe(fresh.contentHash)
      else expect(submission.reason).toMatchObject({ code: 'DRAFT_CONFLICT' })
    }
  })

  it('isolates author operations, rejects account precondition changes, and prevents self-review including trusted admins', async () => {
    const map = await draft(); const pending = await submit(map.id)
    const path = `/api/v1/drafts/${map.id}/submissions`
    expect((await request(guest(), 'POST', path, input())).statusCode).toBe(401)
    expect((await request(bob, 'POST', path, input())).statusCode).toBe(404)
    expect((await request(bob, 'POST', path, input(), { 'x-swaybound-account': alice.id })).statusCode).toBe(409)
    expect((await request(bob, 'GET', `/api/v1/submissions/${pending.submission.id}`)).statusCode).toBe(404)
    expect((await request(bob, 'POST', `/api/v1/submissions/${pending.submission.id}/withdraw`, {})).statusCode).toBe(404)
    expect((await request(alice, 'GET', '/api/v1/moderation/submissions')).statusCode).toBe(403)
    expect((await request(alice, 'POST', `/api/v1/moderation/submissions/${pending.submission.id}/decision`, { decision: 'approved', reason: '' })).statusCode).toBe(403)
    const ownMap = await draft(moderator); const own = await submit(ownMap.id, input(), moderator)
    await expect(approve(own.submission.id)).rejects.toMatchObject({ code: 'SELF_REVIEW_FORBIDDEN' })
    expect((await services.publishing.reviewQueue(moderator.id)).items.find(item => item.submission.id === own.submission.id)?.canReview).toBe(false)
    await approve(own.submission.id, otherModerator)
    await expect(services.publishing.visibility(moderator.id, own.publication.id, { expectedRevision: 2, blocked: false, reason: 'I should not unblock my own level.' }, true)).rejects.toMatchObject({ code: 'SELF_REVIEW_FORBIDDEN' })
  })

  it('enforces visitor, owner, administrator and expired-session boundaries on direct requests', async () => {
    const map = await draft(alice)
    const pending = await submit(map.id)
    const ownAdminMap = await draft(moderator)
    const adminPending = await submit(ownAdminMap.id, input(), moderator)
    const privateReads = [
      `/api/v1/drafts/${map.id}`,
      `/api/v1/drafts/${map.id}/playtest-sessions`,
      `/api/v1/author/publications/${pending.publication.id}/submissions`,
      `/api/v1/author/publications/${pending.publication.id}/play-results`,
      '/api/v1/community/my-reports',
    ]
    for (const path of privateReads) expect((await request(guest(), 'GET', path)).statusCode).toBe(401)
    for (const path of privateReads.slice(0, 4)) {
      expect((await request(alice, 'GET', path)).statusCode).toBe(200)
      expect((await request(bob, 'GET', path)).statusCode).toBe(404)
      expect((await request(moderator, 'GET', path)).statusCode).toBe(404)
    }
    expect((await request(guest(), 'GET', '/api/v1/community/publications')).statusCode).toBe(200)
    expect((await request(bob, 'GET', `/api/v1/submissions/${pending.submission.id}`)).statusCode).toBe(404)
    expect((await request(moderator, 'GET', `/api/v1/submissions/${pending.submission.id}`)).statusCode).toBe(200)
    expect((await request(guest(), 'POST', `/api/v1/drafts/${map.id}/submissions`, input())).statusCode).toBe(401)
    expect((await request(bob, 'POST', `/api/v1/drafts/${map.id}/submissions`, input())).statusCode).toBe(404)
    expect((await request(bob, 'GET', '/api/v1/moderation/reports')).statusCode).toBe(403)
    const decision = { decision: 'approved', reason: '' }
    expect((await request(bob, 'POST', `/api/v1/moderation/submissions/${pending.submission.id}/decision`, decision)).statusCode).toBe(403)
    expect((await request(moderator, 'POST', `/api/v1/moderation/submissions/${adminPending.submission.id}/decision`, decision)).json().code).toBe('SELF_REVIEW_FORBIDDEN')
    expect((await request(moderator, 'PATCH', `/api/v1/moderation/publications/${adminPending.publication.id}/visibility`, { expectedRevision: 1, blocked: true, reason: 'Independent review is required.' })).json().code).toBe('SELF_REVIEW_FORBIDDEN')
    expect((await request(otherModerator, 'POST', `/api/v1/moderation/submissions/${pending.submission.id}/decision`, decision)).statusCode).toBe(200)

    const expired = await register('publication-expired-session')
    const staleCookie = expired.cookie
    expect((await request(expired, 'POST', '/api/auth/sign-out', {})).statusCode).toBe(200)
    expired.cookie = staleCookie
    expect((await request(expired, 'GET', '/api/v1/drafts')).statusCode).toBe(401)
    expect((await request(expired, 'GET', '/api/v1/moderation/submissions')).statusCode).toBe(401)
  })

  it('records rejection/withdrawal and permits numbered resubmission without rewriting a final decision', async () => {
    const map = await draft(); const first = await submit(map.id)
    await expect(services.publishing.decide(moderator.id, first.submission.id, { decision: 'rejected', reason: '' })).rejects.toMatchObject({ status: 400 })
    const decision = { decision: 'rejected', reason: 'The spikes obscure the intended landing.' }
    await services.publishing.decide(moderator.id, first.submission.id, decision)
    const final = (await services.publishing.inspect(alice.id, first.submission.id)).submission
    expect(final.status).toBe('rejected'); expect(final.reviewReason).toBe(decision.reason)
    expect((await services.publishing.decide(moderator.id, final.id, decision)).submission.id).toBe(final.id)
    await expect(approve(final.id)).rejects.toMatchObject({ status: 409 })
    const next = await submit(map.id); expect(next.submission.number).toBe(2)
    const replies = await Promise.allSettled([services.publishing.withdraw(alice.id, next.submission.id), approve(next.submission.id)])
    expect(replies.filter(reply => reply.status === 'fulfilled')).toHaveLength(1)
    const failed = replies.find(reply => reply.status === 'rejected')!
    if (failed.status === 'rejected') expect(failed.reason).toMatchObject({ status: 409 })
    const third = await submit(map.id); expect(third.submission.number).toBe(3)
    await services.drafts.archive(alice.id, map.id, 1, true)
    await approve(third.submission.id)
    expect((await services.publishing.publicVersion(first.publication.id)).version.number).toBe(3)
    await expect(submit(map.id, input(2))).rejects.toMatchObject({ code: 'DRAFT_CONFLICT' })
  })

  it('keeps author hiding and moderator blocking independent across later approvals and archive/restore', async () => {
    const value = await published(); const id = value.publication.id
    await services.publishing.visibility(alice.id, id, { expectedRevision: 2, hidden: true })
    await expect(services.publishing.publicVersion(id, 1)).rejects.toMatchObject({ status: 404 })
    const next = await submit(value.map.id); await approve(next.submission.id)
    let state = (await services.publishing.forDraft(alice.id, value.map.id)).publication!
    expect(state.hiddenAt).not.toBeNull(); expect(state.revision).toBe(4)
    state = (await services.publishing.visibility(moderator.id, id, { expectedRevision: state.revision, blocked: true, reason: 'Reviewing the reported obstacle.' }, true)).publication
    await expect(services.publishing.visibility(alice.id, id, { expectedRevision: state.revision, hidden: false })).rejects.toMatchObject({ status: 409 })
    state = (await services.publishing.visibility(moderator.id, id, { expectedRevision: state.revision, blocked: false, reason: 'The obstacle has been reviewed.' }, true)).publication
    expect(state.hiddenAt).not.toBeNull()
    await expect(services.publishing.publicVersion(id)).rejects.toMatchObject({ status: 404 })
    await services.publishing.visibility(alice.id, id, { expectedRevision: state.revision, hidden: false })
    await services.drafts.archive(alice.id, value.map.id, 1, true)
    expect((await services.publishing.publicVersion(id, 1)).version.number).toBe(1)
    expect((await services.publishing.publicVersion(id)).version.number).toBe(2)
    await expect(services.publishing.visibility(alice.id, id, { expectedRevision: state.revision, hidden: true })).rejects.toMatchObject({ status: 409 })
  })

  it('enforces snapshot and submission invariants in PostgreSQL, including foreign ownership and final decision immutability', async () => {
    const map = await draft(); const pending = await submit(map.id)
    const row = await services.database.publicationVersion.findUniqueOrThrow({ where: { id: pending.submission.id } })
    const other = await draft(bob); const otherSnapshot = await services.playtests.create(bob.id, other.id, 1, randomUUID())
    await expect(services.database.publicationVersion.update({ where: { id: row.id }, data: { description: 'Rewritten pending payload' } })).rejects.toThrow()
    await expect(services.database.publication.update({ where: { id: pending.publication.id }, data: { currentVersionId: row.id, revision: { increment: 1 } } })).rejects.toThrow()
    await expect(services.database.publicationVersion.update({ where: { id: row.id }, data: { status: 'approved', reviewedAt: new Date(now), reviewerId: alice.id } })).rejects.toThrow()
    await approve(row.id)
    // No pending row remains: this must fail specifically at the cross-draft FK,
    // rather than accidentally passing because of the one-pending partial index.
    await expect(services.database.publicationVersion.create({ data: { ...row, id: randomUUID(), number: 2, requestId: randomUUID(), snapshotId: otherSnapshot.session.snapshot.id } })).rejects.toMatchObject({ code: 'P2003' })
    await expect(services.database.publicationVersion.update({ where: { id: row.id }, data: { status: 'rejected', reviewReason: 'Retroactive rejection' } })).rejects.toThrow()
    await expect(services.database.playtestSnapshot.update({ where: { id: row.snapshotId }, data: { title: 'Changed approved snapshot' } })).rejects.toThrow()
    const event = await services.database.publicationEvent.findFirstOrThrow({ where: { publicationId: row.publicationId } })
    await expect(services.database.publicationEvent.update({ where: { id: event.id }, data: { reason: 'Rewritten audit' } })).rejects.toThrow()
    const bobProfile = (await services.publishing.profile(bob.id)).profile!
    await expect(services.database.publication.create({ data: { draftId: (await draft()).id, authorId: bobProfile.id } })).rejects.toThrow()
  })

  it('rejects incomplete and unsupported snapshots, shares valid snapshots with playtests and retains V1 support', async () => {
    const incomplete = await draft(alice, { ...document, entities: [] })
    await expect(submit(incomplete.id)).rejects.toMatchObject({ code: 'SNAPSHOT_INVALID' })
    expect(await services.database.publication.count({ where: { draftId: incomplete.id } })).toBe(0)
    const unsupported = await draft(alice, { ...document, assetPackId: 'pixel-ruins-v1' })
    await expect(submit(unsupported.id)).rejects.toMatchObject({ code: 'RUNTIME_UNSUPPORTED' })
    const map = await draft(); const playtest = await services.playtests.create(alice.id, map.id, 1, randomUUID()); const publication = await submit(map.id)
    expect(publication.submission.snapshot.id).toBe(playtest.session.snapshot.id)
    expect((await services.playtests.resolve({ pin: playtest.access!.pin })).snapshot.contentHash).toBe(map.contentHash)
    const legacy = await published(alice, createEmptyLevelV1() as unknown as Record<string, unknown>)
    const value = await services.publishing.publicVersion(legacy.publication.id)
    expect(value.version.snapshot.rulesVersion).toBe('legacy-1'); expect(value.version.sources).toEqual([])
  })

  it('filters only approved public versions by title, difficulty, channel and public author identity', async () => {
    const one = await published(alice, { ...document, title: 'Needle 100%_fold' })
    const two = await published(bob, { ...document, title: 'Needle other fold' })
    const pending = await submit((await draft()).id)
    expect((await services.publishing.browse({})).items).toHaveLength(2)
    expect((await services.publishing.browse({ q: '%_fold' })).items.map(item => item.id)).toEqual([one.publication.id])
    expect((await services.publishing.browse({ q: 'nEEdle', difficulty: 'gentle', source: 'tiltX', author: one.publication.author.id })).items.map(item => item.id)).toEqual([one.publication.id])
    expect((await services.publishing.browse({ source: 'cameraHue' })).items).toHaveLength(0)
    await expect(services.publishing.browse({ cursor: pending.publication.id })).rejects.toMatchObject({ code: 'INVALID_CURSOR' })
    await services.publishing.visibility(bob.id, two.publication.id, { expectedRevision: 2, hidden: true })
    expect((await services.publishing.browse({})).items.map(item => item.id)).toEqual([one.publication.id])
    expect((await request(guest(), 'GET', '/api/v1/community/publications?source=madeUp')).statusCode).toBe(400)
    expect((await request(guest(), 'GET', `/api/v1/community/publications/${one.publication.id}/versions/0`)).statusCode).toBe(400)
  })

  it('handles signed-in community reports privately, serializes duplicate reports and preserves resolution history', async () => {
    const value = await published(); const id = value.publication.id
    const path = `/api/v1/community/publications/${id}/versions/1/reports`
    const body = { category: 'unplayable', details: 'The second landing seems inaccessible.' }
    expect((await request(guest(), 'POST', path, body)).statusCode).toBe(401)
    const reports = await Promise.all([request(bob, 'POST', path, body), request(bob, 'POST', path, body)])
    expect(reports.map(reply => reply.statusCode).sort()).toEqual([200, 201])
    const report = reports[0].json().report
    expect((await request(bob, 'POST', path, { ...body, details: 'Changed original report text.' })).statusCode).toBe(409)
    expect((await services.publishing.reports(alice.id)).items).toHaveLength(0)
    expect((await services.publishing.reports(bob.id)).items.map(item => item.id)).toEqual([report.id])
    const queue = await request(moderator, 'GET', '/api/v1/moderation/reports')
    expect(queue.json().items.map((item: { id: string }) => item.id)).toContain(report.id)
    expect(queue.json().items.find((item: { id: string }) => item.id === report.id).canResolve).toBe(true)
    expect((await services.publishing.reports(bob.id)).items[0]).not.toHaveProperty('canResolve')
    expect(queue.body).not.toContain(bob.email); expect(queue.body).not.toContain(bob.id)
    const resolution = { status: 'action_taken', reason: 'Blocked pending an author correction.' }
    await expect(services.publishing.resolveReport(moderator.id, report.id, resolution)).rejects.toMatchObject({ status: 409 })
    await services.publishing.visibility(moderator.id, id, { expectedRevision: 2, blocked: true, reason: 'The reported landing is being reviewed.' }, true)
    const resolved = await services.publishing.resolveReport(moderator.id, report.id, resolution)
    expect(resolved.report.status).toBe('action_taken')
    expect((await services.publishing.resolveReport(moderator.id, report.id, resolution)).report.id).toBe(report.id)
    expect((await request(bob, 'POST', path, body)).statusCode).toBe(200)
    expect((await request(otherModerator, 'POST', path, body)).statusCode).toBe(404)
    expect((await services.publishing.reports(bob.id)).items[0].resolution).toBe(resolution.reason)
    expect((await services.publishing.reports(moderator.id, undefined, true)).items).toHaveLength(0)
    const blocked = await request(moderator, 'GET', '/api/v1/moderation/blocked-publications')
    expect(blocked.json().items).toEqual([expect.objectContaining({ id, canModerate: true, latestSubmission: expect.objectContaining({ id: value.submission.id }) })])
    expect(blocked.body).not.toContain(alice.email); expect(blocked.body).not.toContain(alice.id)
    await expect(services.database.communityReport.update({ where: { id: report.id }, data: { details: 'Rewritten report' } })).rejects.toThrow()
    expect(JSON.stringify(await services.publishing.events(alice.id, id))).not.toContain(resolution.reason)
  })

  it('bounds pending capacity across concurrent drafts and paginates private/public lists without duplicates', async () => {
    const maps = await Promise.all(Array.from({ length: PUBLICATION_LIMITS.pendingPerAuthor + 1 }, () => draft()))
    const attempts = await Promise.allSettled(maps.map(map => submit(map.id)))
    expect(attempts.filter(result => result.status === 'fulfilled')).toHaveLength(PUBLICATION_LIMITS.pendingPerAuthor)
    const failure = attempts.find(result => result.status === 'rejected')!
    if (failure.status === 'rejected') expect(failure.reason).toMatchObject({ code: 'SUBMISSION_CAPACITY' })
    const queue = await services.publishing.reviewQueue(moderator.id)
    for (const row of queue.items) await approve(row.submission.id)
    const finalMap = maps.find(map => !queue.items.some(item => item.publication.draftId === map.id))!
    await approve((await submit(finalMap.id)).submission.id)
    const first = await services.publishing.browse({}); expect(first.items).toHaveLength(20); expect(first.nextCursor).not.toBeNull()
    const second = await services.publishing.browse({ cursor: first.nextCursor! }); expect(second.items).toHaveLength(1); expect(second.nextCursor).toBeNull()
    expect(new Set([...first.items, ...second.items].map(item => item.id)).size).toBe(21)
    const own = await services.publishing.ownPublications(alice.id)
    expect(own.items).toHaveLength(20); expect((await services.publishing.ownPublications(alice.id, own.nextCursor!)).items).toHaveLength(1)
  }, 20000)

  it('retains blocked publications independently of review queues and requires authorized, independent restoration', async () => {
    const path = '/api/v1/moderation/blocked-publications'
    expect((await request(guest(), 'GET', path)).statusCode).toBe(401)
    expect((await request(alice, 'GET', path)).statusCode).toBe(403)
    const map = await draft(moderator)
    const pending = await submit(map.id, input(), moderator)
    await services.publishing.visibility(otherModerator.id, pending.publication.id, { expectedRevision: 1, blocked: true, reason: 'Awaiting a local fixture review.' }, true)
    const ownBlocked = (await services.publishing.blockedPublications(moderator.id)).items[0]
    expect(ownBlocked).toMatchObject({ id: pending.publication.id, currentVersionId: null, canModerate: false, latestSubmission: { id: pending.submission.id, status: 'pending' } })
    const hidden = await services.publishing.visibility(moderator.id, pending.publication.id, { expectedRevision: 2, hidden: true })
    await services.publishing.visibility(otherModerator.id, pending.publication.id, { expectedRevision: hidden.publication.revision, blocked: false, reason: 'The temporary local fixture check is complete.' }, true)
    expect((await services.publishing.blockedPublications(otherModerator.id)).items).toHaveLength(0)
    expect((await services.publishing.inspect(moderator.id, pending.submission.id)).publication.hiddenAt).not.toBeNull()
    await expect(services.publishing.blockedPublications(otherModerator.id, pending.publication.id)).rejects.toMatchObject({ code: 'INVALID_CURSOR' })
  })

  it('requires an independent moderator for reports and rejects malformed or cross-origin write requests', async () => {
    const value = await published(moderator)
    const report = await services.publishing.report(otherModerator.id, value.publication.id, 1, { category: 'other', details: 'Please inspect this fictional publication.' })
    expect((await services.publishing.reports(moderator.id, undefined, true)).items.find(item => item.id === report.report.id)?.canResolve).toBe(false)
    expect((await services.publishing.reports(otherModerator.id, undefined, true)).items.find(item => item.id === report.report.id)?.canResolve).toBe(false)
    const resolution = { status: 'dismissed', reason: 'The fixed snapshot works as described.' }
    await expect(services.publishing.resolveReport(moderator.id, report.report.id, resolution)).rejects.toMatchObject({ code: 'SELF_REVIEW_FORBIDDEN' })
    await expect(services.publishing.resolveReport(otherModerator.id, report.report.id, resolution)).rejects.toMatchObject({ code: 'SELF_REVIEW_FORBIDDEN' })
    for (const client of [moderator, otherModerator]) {
      const denied = await request(client, 'POST', `/api/v1/moderation/reports/${report.report.id}/resolution`, resolution)
      expect(denied.statusCode).toBe(403)
      expect(denied.json().code).toBe('SELF_REVIEW_FORBIDDEN')
    }
    const third = await register('publication-independent-reviewer'); admins.add(third.id)
    const completed = await services.publishing.resolveReport(third.id, report.report.id, resolution)
    expect(completed.report.status).toBe('dismissed')
    expect((await services.publishing.reports(third.id, undefined, true)).items).toHaveLength(0)
    const map = await draft()
    for (const body of [{ ...input(), ownerId: bob.id }, { ...input(), difficulty: 'impossible' }, { ...input(), description: '\u0000hidden' }]) {
      expect((await request(alice, 'POST', `/api/v1/drafts/${map.id}/submissions`, body)).statusCode).toBe(400)
    }
    expect((await request(alice, 'POST', `/api/v1/drafts/${map.id}/submissions`, input(), { origin: 'http://evil.test' })).statusCode).toBe(403)
    expect((await request(alice, 'POST', `/api/v1/drafts/${map.id}/submissions`, { ...input(), description: 'x'.repeat(9000) })).statusCode).toBe(413)
    expect(await services.database.publication.count({ where: { draftId: map.id } })).toBe(0)
    const browser = guest()
    await Promise.all(Array.from({ length: 180 }, () => services.playtestThrottle.check('community-read', browser.ip, 180, 60, 'community')))
    const limited = await request(browser, 'GET', '/api/v1/community/publications', undefined, { 'x-forwarded-for': '192.0.2.100', 'x-swaybound-client-ip': '192.0.2.101' })
    expect(limited.statusCode).toBe(429); expect(limited.json().code).toBe('COMMUNITY_RATE_LIMIT'); expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0)
  })
})
