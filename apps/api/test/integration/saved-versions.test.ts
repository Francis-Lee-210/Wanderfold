import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { InjectOptions } from 'fastify'
import { canonicalHash, createEmptyLevelV1, createLevelV2 } from '@journalocracy/contracts'
import { buildApp } from '../../src/app.js'
import { createServices } from '../../src/services.js'
import { readConfig } from '../../src/config.js'

const run = randomUUID(); const clients: Client[] = []; const admins = new Set<string>()
const ipPrefix = `127.${randomBytes(1)[0]}.${randomBytes(1)[0]}`
interface Client { id: string; email: string; ip: string; cookie?: string }
let app: ReturnType<typeof buildApp>; let services: ReturnType<typeof createServices>; let directory: string
let alice: Client; let bob: Client; let document: Record<string, unknown>
function request(client: Client, method: InjectOptions['method'], url: string, payload?: unknown, headers: Record<string, string> = {}) {
  return app.inject({ method, url, remoteAddress: client.ip, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }), headers: { host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json', ...(client.cookie ? { cookie: client.cookie } : {}), ...headers } })
}
async function register(name: string): Promise<Client> {
  const client: Client = { id: '', email: `${name}-${run}@swaybound.test`, ip: `${ipPrefix}.${clients.length + 1}` }
  const password = 'Saved-version-fixture-734!'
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
const path = (draftId: string, versionId?: string) => `/api/v1/drafts/${draftId}/saved-versions${versionId ? `/${versionId}` : ''}`
const captureInput = (expectedRevision = 1, name = 'First idea') => ({ requestId: randomUUID(), expectedRevision, name, notes: 'A fixed authoring checkpoint.' })
const draft = async (value: unknown = document, client = alice) => (await services.drafts.create(client.id, randomUUID(), value)).draft
async function capture(draftId: string, expectedRevision = 1, name = 'First idea') {
  const response = await request(alice, 'POST', path(draftId), captureInput(expectedRevision, name))
  expect(response.statusCode).toBe(201); return response.json()
}
const restore = (draftId: string, versionId: string, expectedRevision: number, requestId = randomUUID(), client = alice) => request(client, 'POST', `${path(draftId, versionId)}/restore`, { expectedRevision, requestId })
beforeAll(async () => {
  const config = readConfig(); if (new URL(config.databaseUrl).pathname !== '/swaybound_test') throw new Error('Use the dedicated PostgreSQL test database')
  directory = await mkdtemp(join(tmpdir(), 'swaybound-saved-versions-'))
  services = createServices({ ...config, adminUserIds: admins, mailDirectory: directory }); app = buildApp({}, services); await app.ready()
  document = JSON.parse(await readFile('../../docs/evidence/2026-09-08-editor/authored-map.v2.json', 'utf8'))
  alice = await register('versions-alice'); bob = await register('versions-bob'); admins.add(bob.id)
})
afterAll(async () => {
  try { if (services) await services.database.user.deleteMany({ where: { id: { in: clients.map(client => client.id) }, email: { endsWith: `-${run}@swaybound.test` } } }) }
  finally { if (app) await app.close(); if (directory) await rm(directory, { recursive: true, force: true }) }
})

describe('Saved Versions on real PostgreSQL', () => {
  it('captures incomplete V2, restores an earlier named copy atomically, and retains both fixed documents', async () => {
    const incomplete = { ...createLevelV2('Unfinished'), entities: [] }
    const map = await draft(incomplete); const first = await capture(map.id)
    expect(first).toMatchObject({ sourceRevision: 1, schemaVersion: 2, draftTitle: 'Unfinished', contentHash: map.contentHash, document: incomplete })
    expect(await canonicalHash(first.document)).toBe(first.contentHash)
    await expect(services.playtests.create(alice.id, map.id, 1, randomUUID())).rejects.toMatchObject({ status: 422 })
    await services.drafts.save(alice.id, map.id, 1, { ...incomplete, title: 'Second draft' })
    const second = await capture(map.id, 2, 'Second idea')
    const restored = await restore(map.id, first.id, 2)
    expect(restored.statusCode).toBe(200)
    expect(restored.json()).toMatchObject({ replayed: false, draft: { id: map.id, title: 'Unfinished', revision: 3, contentHash: first.contentHash, document: incomplete } })
    expect((await request(alice, 'GET', path(map.id, first.id))).json()).toEqual(first)
    expect((await request(alice, 'GET', path(map.id, second.id))).json()).toEqual(second)
    const page = await request(alice, 'GET', `${path(map.id)}?limit=1`)
    expect(page.statusCode).toBe(200); expect(page.json().versions).toHaveLength(1)
    expect(page.json().versions[0]).not.toHaveProperty('document'); expect(page.json().versions[0]).not.toHaveProperty('requestHash')
    const older = await request(alice, 'GET', `${path(map.id)}?limit=1&cursor=${page.json().nextCursor}`)
    expect(older.json().versions).toHaveLength(1); expect(older.json().versions[0].id).not.toBe(page.json().versions[0].id); expect(older.json().nextCursor).toBeNull()
  })
  it('restores and duplicates V1 without conversion or publication/playtest identity', async () => {
    const v1 = createEmptyLevelV1(); const map = await draft(v1); const fixed = await capture(map.id)
    await services.drafts.save(alice.id, map.id, 1, document)
    const restored = await restore(map.id, fixed.id, 2)
    expect(restored.json().draft).toMatchObject({ schemaVersion: 1, title: map.title, contentHash: map.contentHash, document: v1, revision: 3 })
    const copy = await request(alice, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document: fixed.document })
    expect(copy.statusCode).toBe(201); expect(copy.json().id).not.toBe(map.id); expect(copy.json().document).toEqual(v1)
    expect(await services.database.playtestSnapshot.count({ where: { draftId: copy.json().id } })).toBe(0)
    expect(await services.database.publication.count({ where: { draftId: copy.json().id } })).toBe(0)
    expect((await request(alice, 'GET', path(copy.json().id))).json().versions).toEqual([])
  })
  it('derives owners from sessions and hides cross-owner, cross-project and archived versions', async () => {
    const map = await draft(); const other = await draft(); const fixed = await capture(map.id)
    const guest = { id: '', email: '', ip: `${ipPrefix}.220` }
    expect((await request(guest, 'GET', path(map.id))).statusCode).toBe(401)
    for (const reply of [await request(bob, 'GET', path(map.id)), await request(bob, 'GET', path(map.id, fixed.id)), await restore(map.id, fixed.id, 1, randomUUID(), bob), await request(alice, 'GET', path(other.id, fixed.id)), await restore(other.id, fixed.id, 1)]) expect(reply.statusCode).toBe(404)
    expect((await request(bob, 'POST', path(map.id), captureInput(), { 'x-swaybound-account': alice.id })).json().code).toBe('SESSION_CHANGED')
    expect((await request(alice, 'POST', path(map.id), { ...captureInput(), ownerId: bob.id })).statusCode).toBe(400)
    expect((await request(alice, 'GET', `${path(other.id)}?cursor=${fixed.id}`)).statusCode).toBe(400)
    expect((await request(alice, 'GET', `${path(map.id)}?limit=21`)).statusCode).toBe(400)
    await services.drafts.archive(alice.id, map.id, 1, true)
    for (const reply of [await request(alice, 'GET', path(map.id)), await request(alice, 'GET', path(map.id, fixed.id)), await restore(map.id, fixed.id, 2), await request(alice, 'POST', path(map.id), captureInput(2))]) expect(reply.statusCode).toBe(404)
    await services.drafts.archive(alice.id, map.id, 2, false)
    expect((await request(alice, 'GET', path(map.id, fixed.id))).json()).toEqual(fixed)
  })
  it('deduplicates concurrent captures and retains the exact original after the Working Draft advances', async () => {
    const map = await draft(); const input = captureInput()
    const replies = await Promise.all([request(alice, 'POST', path(map.id), input), request(alice, 'POST', path(map.id), input)])
    expect(replies.map(reply => reply.statusCode).sort()).toEqual([200, 201]); expect(replies[0].json()).toEqual(replies[1].json())
    await services.drafts.save(alice.id, map.id, 1, { ...document, title: 'Later changes' })
    expect((await request(alice, 'POST', path(map.id), input)).json()).toEqual(replies[0].json())
    expect((await request(alice, 'POST', path(map.id), { ...input, notes: 'Changed request' })).json().code).toBe('VERSION_REQUEST_CONFLICT')
    expect((await request(alice, 'POST', path(map.id), { ...input, expectedRevision: 2 })).statusCode).toBe(409)
    for (const name of ['', ' '.repeat(3), 'a'.repeat(81), 'bad\nname']) expect((await request(alice, 'POST', path(map.id), { ...captureInput(2), name })).statusCode).toBe(400)
    expect((await request(alice, 'POST', path(map.id), { ...captureInput(2), notes: 'a'.repeat(1001) })).statusCode).toBe(400)
  })
  it('replays an uncertain restore receipt without restoring twice, even after another save', async () => {
    const map = await draft(); const fixed = await capture(map.id)
    await services.drafts.save(alice.id, map.id, 1, { ...document, title: 'Revision two' })
    const requestId = randomUUID()
    const replies = await Promise.all([restore(map.id, fixed.id, 2, requestId), restore(map.id, fixed.id, 2, requestId)])
    expect(replies.map(reply => reply.statusCode)).toEqual([200, 200]); expect(replies[0].json().draft).toEqual(replies[1].json().draft)
    expect(replies.map(reply => reply.json().replayed).sort()).toEqual([false, true])
    await services.drafts.save(alice.id, map.id, 3, { ...document, title: 'After restored revision' })
    const retry = await restore(map.id, fixed.id, 2, requestId)
    expect(retry.json()).toEqual({ draft: replies[0].json().draft, replayed: true })
    expect((await services.drafts.get(alice.id, map.id)).revision).toBe(4)
    expect((await restore(map.id, fixed.id, 4, requestId)).json().code).toBe('RESTORE_REQUEST_CONFLICT')
  })
  it('serializes save/restore and archive/restore races with compare-and-swap', async () => {
    for (const archive of [false, true]) {
      const map = await draft(); const fixed = await capture(map.id)
      const [restored, changed] = await Promise.allSettled([services.versions.restore(alice.id, map.id, fixed.id, { requestId: randomUUID(), expectedRevision: 1 }), archive ? services.drafts.archive(alice.id, map.id, 1, true) : services.drafts.save(alice.id, map.id, 1, { ...document, title: 'Concurrent edit' })])
      expect([restored, changed].filter(result => result.status === 'fulfilled')).toHaveLength(1)
      const rejected = [restored, changed].find(result => result.status === 'rejected') as PromiseRejectedResult
      expect([404, 409]).toContain(rejected.reason.status)
      expect((await services.drafts.get(alice.id, map.id)).revision).toBe(2)
      expect(await services.database.savedVersion.count({ where: { draftId: map.id } })).toBe(1)
    }
  })
  it('serializes capture and fixed snapshot creation against an ordinary draft save', async () => {
    const map = await draft()
    const [captured, snapshot, saved] = await Promise.allSettled([
      services.versions.capture(alice.id, map.id, captureInput()),
      services.playtests.create(alice.id, map.id, 1, randomUUID()),
      services.drafts.save(alice.id, map.id, 1, { ...document, title: 'Concurrent saved draft' }),
    ])
    expect(saved.status).toBe('fulfilled')
    if (captured.status === 'fulfilled') expect(captured.value.version).toMatchObject({ sourceRevision: 1, contentHash: map.contentHash })
    else expect(captured.reason.code).toBe('DRAFT_CONFLICT')
    if (snapshot.status === 'fulfilled') expect(snapshot.value.session.snapshot).toMatchObject({ draftRevision: 1, contentHash: map.contentHash })
    else expect(snapshot.reason.code).toBe('DRAFT_CONFLICT')
    expect((await services.drafts.get(alice.id, map.id)).revision).toBe(2)
  })
  it('leaves fixed phone snapshots and approved publication versions unchanged after restoration', async () => {
    const map = await draft(); const first = await capture(map.id)
    const phone = await services.playtests.create(alice.id, map.id, 1, randomUUID())
    const resolved = await services.playtests.resolve({ token: phone.access!.token })
    // Synthetic protocol receipt; this is not evidence of a phone playthrough.
    const report = { clientResultId: randomUUID(), snapshotId: resolved.snapshot.id, contentHash: resolved.snapshot.contentHash, rulesVersion: resolved.snapshot.rulesVersion, outcome: 'passed', attempts: 2, durationMs: 16800, inputUsage: { movement: ['tapHold'], world: [{ source: 'tiltX', origins: ['equivalent'] }] } }
    await services.playtests.report(resolved.sessionId, resolved.resultGrant.token, report)
    const results = (await services.playtests.get(alice.id, phone.session.id)).results
    await services.publishing.saveProfile(alice.id, { expectedRevision: 0, displayName: 'Saved version author', bio: '' })
    const pending = await services.publishing.submit(alice.id, map.id, { requestId: randomUUID(), expectedRevision: 1, description: 'A fixed island.', difficulty: 'gentle' })
    await services.publishing.decide(bob.id, pending.submission.id, { decision: 'approved', reason: 'Independent fixture review.' })
    const snapshot = await services.database.playtestSnapshot.findUniqueOrThrow({ where: { id: phone.session.snapshot.id } })
    const publication = await services.database.publicationVersion.findUniqueOrThrow({ where: { id: pending.submission.id } })
    await services.drafts.save(alice.id, map.id, 1, { ...document, title: 'Changed after publication' })
    expect((await restore(map.id, first.id, 2)).statusCode).toBe(200)
    expect(await services.database.playtestSnapshot.findUniqueOrThrow({ where: { id: snapshot.id } })).toEqual(snapshot)
    expect(await services.database.publicationVersion.findUniqueOrThrow({ where: { id: publication.id } })).toEqual(publication)
    expect((await services.playtests.get(alice.id, phone.session.id)).session.snapshot.contentHash).toBe(first.contentHash)
    expect((await services.playtests.get(alice.id, phone.session.id)).results).toEqual(results)
  })
  it('freezes database checkpoint rows and rejects a corrupted draft hash before capture', async () => {
    const map = await draft(); const fixed = await capture(map.id)
    await expect(services.database.savedVersion.update({ where: { id: fixed.id }, data: { name: 'Overwrite' } })).rejects.toThrow()
    await services.database.draft.update({ where: { id: map.id }, data: { contentHash: '0'.repeat(64) } })
    expect((await request(alice, 'POST', path(map.id), captureInput())).json().code).toBe('DRAFT_HASH_MISMATCH')
    expect((await request(alice, 'GET', path(map.id, fixed.id))).json()).toEqual(fixed)
  })
})
