import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { InjectOptions } from 'fastify'
import { PLAYTEST_LIMITS, parseResolvedPlaytest, createEmptyLevelV1 } from '@journalocracy/contracts'
import { buildApp } from '../../src/app.js'
import { readConfig } from '../../src/config.js'
import { createServices } from '../../src/services.js'
import { PlaytestStore } from '../../src/playtests/store.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../../src/playtests/runtime.js'
import { credentialHash, pinLookup } from '../../src/playtests/credentials.js'

const run = randomUUID(); const password = 'Fictional-playtest-account-734!'
const ipPrefix = `127.${randomBytes(1)[0]}.${randomBytes(1)[0]}`; let address = 1
let app: ReturnType<typeof buildApp>; let services: ReturnType<typeof createServices>; let directory: string
let document: Record<string, unknown>; let base = Math.floor(Date.now() / 60000) * 60000; let now = base
interface Client { id: string; email: string; ip: string; cookie?: string }
let alice: Client; let bob: Client; let mobile: Client
const users: Client[] = []
const guest = (): Client => ({ id: '', email: '', ip: `${ipPrefix}.${address++}` })
function request(client: Client, method: InjectOptions['method'], url: string, payload?: unknown, extra: Record<string, string> = {}, target = app) {
  return target.inject({ method, url, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }), remoteAddress: client.ip, headers: { host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json', ...(client.cookie ? { cookie: client.cookie } : {}), ...extra } })
}
async function register(name: string) {
  const client: Client = { ...guest(), email: `${name}-${run}@swaybound.test` }
  const signup = await request(client, 'POST', '/api/auth/sign-up/email', { name, email: client.email, password })
  expect(signup.statusCode).toBe(200); client.id = signup.json().user.id; users.push(client)
  await services.mail.flush()
  const url = new URL((await services.mail.list()).find(mail => mail.to === client.email)!.url)
  expect([200, 302]).toContain((await request(client, 'GET', url.pathname + url.search)).statusCode)
  const signedIn = await request(client, 'POST', '/api/auth/sign-in/email', { email: client.email, password })
  expect(signedIn.statusCode).toBe(200)
  const cookies = signedIn.headers['set-cookie']; client.cookie = (Array.isArray(cookies) ? cookies : [cookies ?? '']).map(cookie => cookie.split(';')[0]).join('; ')
  return client
}
const draft = async (owner = alice, value = document) => (await services.drafts.create(owner.id, randomUUID(), value)).draft
const create = async (id: string, expectedRevision = 1, owner = alice, requestId = randomUUID()) => services.playtests.create(owner.id, id, expectedRevision, requestId)
const reportFor = (resolved: Awaited<ReturnType<PlaytestStore['resolve']>>) => ({ clientResultId: randomUUID(), snapshotId: resolved.snapshot.id, contentHash: resolved.snapshot.contentHash, rulesVersion: resolved.snapshot.rulesVersion, outcome: 'passed', attempts: 2, durationMs: 16800, inputUsage: { movement: ['tapHold'], world: [{ source: 'tiltX', origins: ['equivalent'] }] } })
const postResult = (resolved: Awaited<ReturnType<PlaytestStore['resolve']>>, report = reportFor(resolved), client = mobile) => request(client, 'POST', `/api/v1/playtest-sessions/${resolved.sessionId}/results`, report, { authorization: `Bearer ${resolved.resultGrant.token}` })

beforeAll(async () => {
  const config = readConfig(); if (new URL(config.databaseUrl).pathname !== '/swaybound_test') throw new Error('Use the dedicated test database')
  directory = await mkdtemp(join(tmpdir(), 'swaybound-playtest-integration-'))
  services = createServices({ ...config, mailDirectory: directory }, { clock: () => new Date(now) })
  app = buildApp({}, services); await app.ready()
  document = JSON.parse(await readFile('../../docs/evidence/2026-09-08-editor/authored-map.v2.json', 'utf8'))
  alice = await register('playtest-alice'); bob = await register('playtest-bob')
})
beforeEach(() => { base += 120000; now = base; mobile = guest() })
afterEach(async () => { if (services) await services.database.draft.deleteMany({ where: { ownerId: { in: users.map(user => user.id) } } }) })
afterAll(async () => {
  try { if (services) await services.database.user.deleteMany({ where: { id: { in: users.map(user => user.id) }, email: { endsWith: `-${run}@swaybound.test` } } }) }
  finally { if (app) await app.close(); if (directory) await rm(directory, { recursive: true, force: true }) }
})

describe('real immutable snapshots, temporary capabilities and client reports', () => {
  it('creates a saved snapshot through HTTP, preserves it after edits and never exposes stored credentials to owner reads', async () => {
    const map = await draft()
    const created = await request(alice, 'POST', '/api/v1/playtest-sessions', { draftId: map.id, expectedRevision: 1, requestId: randomUUID() }, { 'x-swaybound-account': alice.id })
    expect(created.statusCode).toBe(201); const value = created.json()
    expect(value.access.pin).toMatch(/^\d{6}$/); expect(value.access.token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(Date.parse(value.session.expiresAt) - Date.parse(value.session.createdAt)).toBe(PLAYTEST_LIMITS.lifetimeMs)
    const stored = await services.database.playtestSession.findUniqueOrThrow({ where: { id: value.session.id } })
    expect(stored.tokenHash === credentialHash(value.access.token)).toBe(true)
    expect(stored.pinLookup === pinLookup(value.access.pin, services.config.pinSecret)).toBe(true)
    expect(Object.keys(stored)).not.toContain('pin'); expect(Object.keys(stored)).not.toContain('token')
    await services.drafts.save(alice.id, map.id, 1, { ...document, title: 'Newer draft' })
    const opened = await request(mobile, 'POST', '/api/v1/playtest-sessions/resolve', { pin: value.access.pin })
    expect(opened.statusCode).toBe(200)
    const resolved = await parseResolvedPlaytest(opened.json(), LOCAL_PLAYTEST_RUNTIME, now)
    expect(resolved.snapshot.contentHash).toBe(map.contentHash); expect(resolved.snapshot.draftRevision).toBe(1)
    expect(resolved.snapshot.title).toBe(map.title)
    const state = await request(alice, 'GET', `/api/v1/playtest-sessions/${value.session.id}`)
    expect(state.json().currentDraftRevision).toBe(2); expect(state.json().session.snapshot.draftRevision).toBe(1)
    expect(state.body.includes(value.access.token)).toBe(false); expect(state.body).not.toContain('tokenHash'); expect(state.body).not.toContain('pinLookup')
    await expect(services.database.playtestSnapshot.update({ where: { id: value.session.snapshot.id }, data: { title: 'Attempted rewrite' } })).rejects.toThrow()
    expect((await services.database.playtestSnapshot.findUniqueOrThrow({ where: { id: value.session.snapshot.id } })).title).toBe(map.title)
  })

  it('rejects stale, incomplete, archived and unsupported drafts without replacing the earlier working playtest', async () => {
    const map = await draft(); const original = await create(map.id)
    await services.drafts.save(alice.id, map.id, 1, { ...document, entities: [] })
    await expect(create(map.id, 1)).rejects.toMatchObject({ status: 409, code: 'DRAFT_CONFLICT' })
    await expect(create(map.id, 2)).rejects.toMatchObject({ status: 422, code: 'SNAPSHOT_INVALID' })
    await services.drafts.save(alice.id, map.id, 2, { ...document, assetPackId: 'pixel-ruins-v1' })
    await expect(create(map.id, 3)).rejects.toMatchObject({ status: 422, code: 'RUNTIME_UNSUPPORTED' })
    await services.drafts.archive(alice.id, map.id, 3, true)
    await expect(create(map.id, 4)).rejects.toMatchObject({ status: 409 })
    expect((await services.playtests.resolve({ token: original.access!.token })).snapshot.contentHash).toBe(map.contentHash)
    expect(await services.database.playtestSnapshot.count({ where: { draftId: map.id } })).toBe(1)
    const legacy = await draft(alice, createEmptyLevelV1() as unknown as Record<string, unknown>)
    const legacySession = await create(legacy.id)
    expect((await services.playtests.resolve({ pin: legacySession.access!.pin })).snapshot.rulesVersion).toBe('legacy-1')
  })

  it('serializes concurrent creates, retries a request without reconstructing raw credentials, and isolates replacement per map', async () => {
    const map = await draft(); const otherMap = await draft(); const independent = await create(otherMap.id)
    const requestId = randomUUID(); const same = await Promise.all([create(map.id, 1, alice, requestId), create(map.id, 1, alice, requestId)])
    expect(same.filter(value => value.created)).toHaveLength(1); expect(same.filter(value => value.access === null)).toHaveLength(1)
    expect(new Set(same.map(value => value.session.id)).size).toBe(1)
    const next = await Promise.all([create(map.id), create(map.id)])
    const rows = await services.database.playtestSession.findMany({ where: { draftId: map.id } })
    expect(rows.filter(row => row.revokedAt === null)).toHaveLength(1)
    expect(await services.database.playtestSnapshot.count({ where: { draftId: map.id } })).toBe(1)
    for (const value of next) {
      const active = rows.find(row => row.id === value.session.id)!.revokedAt === null
      if (active) expect((await services.playtests.resolve({ token: value.access!.token })).sessionId).toBe(value.session.id)
      else await expect(services.playtests.resolve({ token: value.access!.token })).rejects.toMatchObject({ status: 404 })
    }
    expect((await services.playtests.resolve({ pin: independent.access!.pin })).sessionId).toBe(independent.session.id)
    await expect(create(map.id, 2, alice, requestId)).rejects.toMatchObject({ code: 'PLAYTEST_CREATE_KEY_CONFLICT' })
  })

  it('binds concurrent save/snapshot races to one exact saved version or rejects the stale request', async () => {
    for (let trial = 0; trial < 5; trial++) {
      const map = await draft()
      const [saved, captured] = await Promise.allSettled([services.drafts.save(alice.id, map.id, 1, { ...document, title: `Concurrent edit ${trial}` }), create(map.id)])
      expect(saved.status).toBe('fulfilled')
      if (captured.status === 'fulfilled') {
        const resolved = await services.playtests.resolve({ token: captured.value.access!.token })
        expect(resolved.snapshot.draftRevision).toBe(1); expect(resolved.snapshot.contentHash).toBe(map.contentHash); expect(resolved.snapshot.title).toBe(map.title)
      } else expect(captured.reason).toMatchObject({ status: 409, code: 'DRAFT_CONFLICT' })
      expect((await services.drafts.get(alice.id, map.id)).revision).toBe(2)
    }
  })

  it('keeps owner inspection/revocation private while allowing deliberate anonymous capability access', async () => {
    const map = await draft(); const value = await create(map.id)
    expect((await request(mobile, 'GET', `/api/v1/playtest-sessions/${value.session.id}`)).statusCode).toBe(401)
    expect((await request(bob, 'GET', `/api/v1/playtest-sessions/${value.session.id}`)).statusCode).toBe(404)
    expect((await request(bob, 'GET', `/api/v1/drafts/${map.id}/playtest-sessions`)).statusCode).toBe(404)
    expect((await request(bob, 'POST', `/api/v1/playtest-sessions/${value.session.id}/revoke`, {})).statusCode).toBe(404)
    expect((await request(bob, 'POST', '/api/v1/playtest-sessions', { draftId: map.id, expectedRevision: 1, requestId: randomUUID() }, { 'x-swaybound-account': alice.id })).statusCode).toBe(409)
    expect((await request(mobile, 'POST', '/api/v1/playtest-sessions/resolve', { token: value.access!.token })).statusCode).toBe(200)
    const listed = await request(alice, 'GET', `/api/v1/drafts/${map.id}/playtest-sessions`)
    expect(listed.json().sessions).toHaveLength(1); expect(listed.body).not.toContain('tokenHash'); expect(listed.body).not.toContain('pinLookup')
  })

  it('retries PIN collisions transactionally and preserves an old session if allocation cannot succeed', async () => {
    const first = await draft(); const second = await draft(bob)
    const options = { pinSecret: services.config.pinSecret, clock: () => new Date(now) }
    const fixed = new PlaytestStore(services.database, { ...options, newPin: () => '001234' })
    const held = await fixed.create(alice.id, first.id, 1, randomUUID())
    let calls = 0
    const retry = new PlaytestStore(services.database, { ...options, newPin: () => ++calls === 1 ? '001234' : '005678' })
    const allocated = await retry.create(bob.id, second.id, 1, randomUUID())
    expect(calls).toBe(2); expect(allocated.access!.pin).toBe('005678')
    await expect(fixed.create(bob.id, second.id, 1, randomUUID())).rejects.toMatchObject({ status: 503, code: 'PLAYTEST_ALLOCATION_FAILED' })
    expect((await services.playtests.resolve({ pin: '005678' })).sessionId).toBe(allocated.session.id)
    now += PLAYTEST_LIMITS.lifetimeMs
    const reused = await fixed.create(bob.id, second.id, 1, randomUUID())
    expect((await services.playtests.resolve({ pin: '001234' })).sessionId).toBe(reused.session.id)
    await expect(services.playtests.resolve({ token: held.access!.token })).rejects.toMatchObject({ status: 404 })
  })

  it('issues independent result grants and makes concurrent duplicate completions idempotent', async () => {
    const map = await draft(); const value = await create(map.id)
    const [first, second] = await Promise.all([services.playtests.resolve({ pin: value.access!.pin }), services.playtests.resolve({ token: value.access!.token })])
    expect(first.resultGrant.id).not.toBe(second.resultGrant.id); expect(first.resultGrant.token === second.resultGrant.token).toBe(false)
    const report = reportFor(first)
    const replies = await Promise.all([postResult(first, report), postResult(first, report)])
    expect(replies.map(reply => reply.statusCode).sort()).toEqual([200, 201]); expect(new Set(replies.map(reply => reply.json().result.id)).size).toBe(1)
    expect((await postResult(first, { ...report, attempts: 8 })).statusCode).toBe(409)
    expect((await postResult(second, report)).statusCode).toBe(201)
    const result = (await services.playtests.get(alice.id, value.session.id)).results
    expect(result).toHaveLength(2); expect(result.every(row => row.clientClaimed && row.snapshotId === first.snapshot.id)).toBe(true)
    expect(result[0].inputUsage.world[0].origins).toEqual(['equivalent'])
    await expect(services.database.playtestResult.update({ where: { id: result[0].id }, data: { reportHash: 'a'.repeat(64) } })).rejects.toThrow()
  })

  it('preserves a completion with no movement input and retries its exact empty provenance', async () => {
    const map = await draft(); const value = await create(map.id); const resolved = await services.playtests.resolve({ pin: value.access!.pin })
    const report = { ...reportFor(resolved), inputUsage: { movement: [], world: [] } }
    const first = await postResult(resolved, report); expect(first.statusCode).toBe(201)
    expect(first.json().result.inputUsage).toEqual({ movement: [], world: [] })
    const retry = await postResult(resolved, report); expect(retry.statusCode).toBe(200)
    expect(retry.json().result.id).toBe(first.json().result.id)
    expect((await services.playtests.get(alice.id, value.session.id)).results).toHaveLength(1)
  })

  it('rejects forged, mismatched, revoked and expired report credentials without changing accepted results', async () => {
    const map = await draft(); const value = await create(map.id); const resolved = await services.playtests.resolve({ pin: value.access!.pin })
    const report = reportFor(resolved)
    expect((await request(mobile, 'POST', `/api/v1/playtest-sessions/${value.session.id}/results`, report)).statusCode).toBe(401)
    expect((await postResult(resolved, { ...report, contentHash: 'a'.repeat(64) })).statusCode).toBe(409)
    expect((await postResult(resolved, { ...report, snapshotId: randomUUID() })).statusCode).toBe(409)
    expect((await postResult({ ...resolved, sessionId: randomUUID() }, report)).statusCode).toBe(404)
    expect((await postResult(resolved, { ...report, inputUsage: { movement: ['unknown'], world: [] } })).statusCode).toBe(422)
    expect((await postResult(resolved, { ...report, inputUsage: { movement: ['touch'], world: [{ source: 'cameraHue', origins: ['native'] }] } })).statusCode).toBe(422)
    expect((await postResult(resolved, report)).statusCode).toBe(201)
    expect((await request(alice, 'POST', `/api/v1/playtest-sessions/${value.session.id}/revoke`, {})).statusCode).toBe(200)
    expect((await postResult(resolved, report)).statusCode).toBe(404)
    expect((await services.playtests.get(alice.id, value.session.id)).results).toHaveLength(1)
    const next = await create(map.id); const device = await services.playtests.resolve({ token: next.access!.token })
    now = device.expiresAt.getTime()
    await expect(services.playtests.resolve({ pin: next.access!.pin })).rejects.toMatchObject({ status: 404 })
    expect((await postResult(device)).statusCode).toBe(404)
    expect((await services.playtests.get(alice.id, next.session.id)).session.state).toBe('expired')
  })

  it('bounds public bodies and enforces persisted socket-IP limits despite spoofed forwarding headers or an API restart', async () => {
    expect((await request(mobile, 'POST', '/api/v1/playtest-sessions/resolve', { pin: '123456', token: 'A'.repeat(43) })).statusCode).toBe(400)
    expect((await request(mobile, 'POST', '/api/v1/playtest-sessions/resolve', { pin: 123456 })).statusCode).toBe(400)
    expect((await request(mobile, 'POST', '/api/v1/playtest-sessions/resolve', { token: 'A'.repeat(500) })).statusCode).toBe(413)
    const attacker = guest()
    const attempts = await Promise.all(Array.from({ length: 15 }, (_, index) => request(attacker, 'POST', '/api/v1/playtest-sessions/resolve', { pin: '999999' }, { 'x-forwarded-for': `192.0.2.${index}`, 'x-real-ip': `192.0.2.${index}`, 'x-swaybound-client-ip': `192.0.2.${index}` })))
    expect(attempts.filter(reply => reply.statusCode === 404)).toHaveLength(services.config.playtestResolveLimit)
    expect(attempts.filter(reply => reply.statusCode === 429)).toHaveLength(15 - services.config.playtestResolveLimit)
    expect(Number(attempts.find(reply => reply.statusCode === 429)!.headers['retry-after'])).toBeGreaterThan(0)
    const restartedServices = createServices(services.config, { clock: () => new Date(now) }); const restarted = buildApp({}, restartedServices)
    try { await restarted.ready(); expect((await request(attacker, 'POST', '/api/v1/playtest-sessions/resolve', { pin: '999999' }, {}, restarted)).statusCode).toBe(429) }
    finally { await restarted.close() }
    now += 60000
    expect((await request(attacker, 'POST', '/api/v1/playtest-sessions/resolve', { pin: '999999' })).statusCode).toBe(404)
    const stored = await services.database.playtestThrottle.findMany({ take: 1 })
    expect(stored[0].key).toMatch(/^[a-f0-9]{64}$/)
    expect((await request(guest(), 'POST', '/api/v1/playtest-sessions/resolve', { pin: '999999' }, { origin: 'http://evil.test' })).statusCode).toBe(403)
  })

  it('enforces account, device-entry and report capacity under concurrent requests', async () => {
    const maps = await Promise.all(Array.from({ length: PLAYTEST_LIMITS.activePerOwner + 1 }, () => draft()))
    const created = await Promise.allSettled(maps.map(map => create(map.id)))
    expect(created.filter(value => value.status === 'fulfilled')).toHaveLength(PLAYTEST_LIMITS.activePerOwner)
    expect(created.filter(value => value.status === 'rejected')).toHaveLength(1)
    const selected = created.find(value => value.status === 'fulfilled')!
    if (selected.status !== 'fulfilled') throw new Error('No active fixture')
    const access = selected.value.access!
    const entries = await Promise.allSettled(Array.from({ length: PLAYTEST_LIMITS.grantsPerSession + 1 }, () => services.playtests.resolve({ token: access.token })))
    expect(entries.filter(value => value.status === 'fulfilled')).toHaveLength(PLAYTEST_LIMITS.grantsPerSession)
    expect(entries.filter(value => value.status === 'rejected')).toHaveLength(1)
    const first = entries.find(value => value.status === 'fulfilled')!
    if (first.status !== 'fulfilled') throw new Error('No result grant fixture')
    const completed = await Promise.allSettled(Array.from({ length: PLAYTEST_LIMITS.resultsPerSession + 1 }, () => services.playtests.report(first.value.sessionId, first.value.resultGrant.token, reportFor(first.value))))
    for (const value of completed) if (value.status === 'rejected') expect(value.reason).toMatchObject({ status: 409, code: 'PLAYTEST_RESULT_LIMIT' })
    expect(completed.filter(value => value.status === 'fulfilled')).toHaveLength(PLAYTEST_LIMITS.resultsPerSession)
    expect(completed.filter(value => value.status === 'rejected')).toHaveLength(1)
    expect((await services.playtests.get(alice.id, first.value.sessionId)).results).toHaveLength(PLAYTEST_LIMITS.resultsPerSession)
  }, 15000)

  it('retains the longer PIN-guess window across minute resets and clears it only after its own expiry', async () => {
    const attacker = guest()
    now = Math.floor(base / 3600000) * 3600000 + 60000
    for (let minute = 0; minute < 6; minute++) {
      const attempts = await Promise.all(Array.from({ length: services.config.playtestResolveLimit }, () => request(attacker, 'POST', '/api/v1/playtest-sessions/resolve', { pin: '999999' })))
      expect(attempts.every(reply => reply.statusCode === 404)).toBe(true)
      now += 60000
    }
    const rejected = await request(attacker, 'POST', '/api/v1/playtest-sessions/resolve', { pin: '999999' })
    expect(rejected.statusCode).toBe(429); expect(Number(rejected.headers['retry-after'])).toBeGreaterThan(60)
    now += 3600000
    expect((await request(attacker, 'POST', '/api/v1/playtest-sessions/resolve', { pin: '999999' })).statusCode).toBe(404)
  })
})
