import { createHmac, randomBytes, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { InjectOptions } from 'fastify'
import { buildApp } from '../../src/app.js'
import { readConfig } from '../../src/config.js'
import { createServices } from '../../src/services.js'

const password = 'Fictional-local-account-734!'
const weakPasswords = [
  ['too short', 'Abcdef1'],
  ['no uppercase letter', 'abcdefg1'],
  ['no lowercase letter', 'ABCDEFG1'],
  ['no number', 'Abcdefgh'],
  ['non-ASCII uppercase only', 'Äbcdefg1'],
  ['non-ASCII lowercase only', 'Aääääää1'],
  ['non-ASCII number only', 'Abcdefg١'],
  ['too long', `A1${'a'.repeat(127)}`],
] as const
const run = randomUUID()
const ipPrefix = `127.${randomBytes(1)[0]}.${randomBytes(1)[0]}`
let address = 1
let app: ReturnType<typeof buildApp>
let services: ReturnType<typeof createServices>
let directory: string
let document: Record<string, unknown>
const createdUsers: string[] = []
interface Client { email: string; id: string; ip: string; cookie?: string }

function request(client: Client, method: InjectOptions['method'], url: string, payload?: unknown, extraHeaders: Record<string, string> = {}) {
  return app.inject({ method, url, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }), remoteAddress: client.ip, headers: {
    host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json', ...(client.cookie ? { cookie: client.cookie } : {}), ...extraHeaders,
  } })
}

async function signIn(client: Client, value = password) {
  const response = await request(client, 'POST', '/api/auth/sign-in/email', { email: client.email, password: value })
  if (response.statusCode === 200) {
    const cookies = response.headers['set-cookie']
    client.cookie = (Array.isArray(cookies) ? cookies : [cookies ?? '']).map((cookie) => cookie.split(';')[0]).join('; ')
  }
  return response
}

async function register(name: string, verify = true, accountPassword = password): Promise<Client> {
  const client = { email: `${name}-${run}@swaybound.test`, id: '', ip: `${ipPrefix}.${address++}` }
  const signup = await request(client, 'POST', '/api/auth/sign-up/email', { name, email: client.email, password: accountPassword, callbackURL: services.config.webOrigin })
  expect(signup.statusCode).toBe(200)
  client.id = signup.json().user.id
  createdUsers.push(client.id)
  expect(signup.json().token).toBeNull()
  await services.mail.flush()
  if (verify) {
    const mail = (await services.mail.list()).find((mail) => mail.to === client.email && mail.subject.startsWith('Verify'))!
    expect(mail).toBeDefined()
    const url = new URL(mail.url)
    const verified = await request(client, 'GET', url.pathname + url.search)
    expect([200, 302]).toContain(verified.statusCode)
    expect((await signIn(client, accountPassword)).statusCode).toBe(200)
  }
  return client
}

beforeAll(async () => {
  const config = readConfig()
  if (new URL(config.databaseUrl).pathname !== '/swaybound_test') throw new Error('Use npm run test:integration with the dedicated test database')
  directory = await mkdtemp(join(tmpdir(), 'swaybound-api-integration-'))
  services = createServices({ ...config, mailDirectory: directory })
  app = buildApp({}, services)
  await app.ready()
  document = JSON.parse(await readFile('../../docs/evidence/2026-09-08-editor/authored-map.v2.json', 'utf8'))
})

afterAll(async () => {
  if (services) await services.database.user.deleteMany({ where: { id: { in: createdUsers }, email: { endsWith: `-${run}@swaybound.test` } } })
  if (app) await app.close()
  if (directory) await rm(directory, { recursive: true, force: true })
})

describe('real Better Auth / PostgreSQL / authoring transactions', () => {
  let alice: Client
  let bob: Client
  let draftId: string

  it.each(weakPasswords)('rejects direct weak signup (%s) without creating an account or returning the password', async (_reason, weakPassword) => {
    const client = { email: `weak-signup-${address}-${run}@swaybound.test`, id: '', ip: `${ipPrefix}.${address++}` }
    const response = await request(client, 'POST', '/api/auth/sign-up/email', { name: 'Password policy fixture', email: client.email, password: weakPassword })
    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({ code: 'INVALID_PASSWORD_POLICY' })
    expect(response.body).not.toContain(weakPassword)
    expect(await services.database.user.count({ where: { email: client.email } })).toBe(0)
    await services.mail.flush()
    expect((await services.mail.list()).some(mail => mail.to === client.email)).toBe(false)
  })

  it.each(['Abcdefg1', 'Abcdef1!'])('registers and verifies an 8-character password through the actual auth API', async validPassword => {
    const client = await register(`valid-eight-${address}`, true, validPassword)
    expect((await request(client, 'GET', '/api/v1/me')).json().id).toBe(client.id)
    const credential = await services.database.account.findFirstOrThrow({ where: { userId: client.id, providerId: 'credential' } })
    expect(credential.password).not.toBe(validPassword)
  })

  it('continues signing in an existing account whose password predates the creation policy', async () => {
    const client = await register('legacy-password')
    const legacyPassword = 'oldpass'
    // Seed the historical credential with Better Auth's own hash function;
    // the application still never implements hashing or compares plaintext.
    const context = await services.auth.$context
    await services.database.account.updateMany({ where: { userId: client.id, providerId: 'credential' }, data: { password: await context.password.hash(legacyPassword) } })
    expect((await signIn(client, legacyPassword)).statusCode).toBe(200)
    expect((await request(client, 'GET', '/api/v1/me')).json().id).toBe(client.id)
  })

  it('rejects a stale account precondition before creating, reading or modifying any project', async () => {
    const owner = await register('tab-owner')
    const switched = await register('tab-switched')
    const created = await request(owner, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document }, { 'x-swaybound-account': owner.id })
    expect(created.statusCode).toBe(201)
    const header = { 'x-swaybound-account': owner.id }
    for (const response of [
      await request(switched, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document }, header),
      await request(switched, 'GET', '/api/v1/drafts', undefined, header),
      await request(switched, 'GET', `/api/v1/drafts/${created.json().id}`, undefined, header),
      await request(switched, 'PUT', `/api/v1/drafts/${created.json().id}`, { expectedRevision: 1, document }, header),
    ]) { expect(response.statusCode).toBe(409); expect(response.json().code).toBe('SESSION_CHANGED') }
    expect(await services.database.draft.count({ where: { ownerId: switched.id } })).toBe(0)
    expect((await request(owner, 'GET', `/api/v1/drafts/${created.json().id}`, undefined, header)).json().revision).toBe(1)
  })

  it('requires captured email verification before login and never exposes session credentials through me', async () => {
    alice = await register('alice', false)
    expect((await signIn(alice)).statusCode).toBe(403)
    expect((await request(alice, 'GET', '/api/v1/me')).statusCode).toBe(401)
    await services.mail.flush()
    const url = new URL((await services.mail.list()).find((mail) => mail.to === alice.email)!.url)
    const token = url.searchParams.get('token')!
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')) as { email: string; iat: number; exp: number }
    expect(payload.exp - payload.iat).toBe(3600)
    const [header] = token.split('.')
    const expiredPayload = Buffer.from(JSON.stringify({ ...payload, exp: payload.iat - 1 })).toString('base64url')
    const signed = `${header}.${expiredPayload}`
    const expiredToken = `${signed}.${createHmac('sha256', services.config.authSecret).update(signed).digest('base64url')}`
    const expired = new URL(url); expired.searchParams.set('token', expiredToken)
    expect([400, 302]).toContain((await request(alice, 'GET', expired.pathname + expired.search)).statusCode)
    expect((await services.database.user.findUniqueOrThrow({ where: { id: alice.id } })).emailVerified).toBe(false)
    const bad = new URL(url); bad.searchParams.set('token', 'tampered')
    const rejected = await request(alice, 'GET', bad.pathname + bad.search)
    expect(rejected.statusCode === 400 || rejected.statusCode === 302).toBe(true)
    expect((await services.database.user.findUniqueOrThrow({ where: { id: alice.id } })).emailVerified).toBe(false)
    expect([200, 302]).toContain((await request(alice, 'GET', url.pathname + url.search)).statusCode)
    const signedIn = await signIn(alice)
    expect(signedIn.statusCode).toBe(200)
    expect(String(signedIn.headers['set-cookie'])).toMatch(/httponly/i)
    expect(String(signedIn.headers['set-cookie'])).toMatch(/samesite=lax/i)
    const me = await request(alice, 'GET', '/api/v1/me')
    expect(me.statusCode).toBe(200)
    expect(Object.keys(me.json()).sort()).toEqual(['avatarId', 'email', 'emailVerified', 'id', 'name', 'pendingEmail', 'role', 'username'])
    expect(me.json().role).toBe('author')
    const credential = await services.database.account.findFirstOrThrow({ where: { userId: alice.id } })
    expect(credential.password).not.toBe(password)
    bob = await register('bob')
  })

  it('creates multiple drafts, deduplicates creation retry and preserves the editor hash', async () => {
    const requestId = randomUUID()
    const responses = await Promise.all([request(alice, 'POST', '/api/v1/drafts', { requestId, document }), request(alice, 'POST', '/api/v1/drafts', { requestId, document })])
    expect(responses.map((response) => response.statusCode).sort()).toEqual([200, 201])
    draftId = responses[0].json().id
    expect(responses[1].json().id).toBe(draftId)
    expect(responses[0].json().contentHash).toBe('552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645')
    const second = await request(alice, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document: { ...document, title: 'Second working map' } })
    expect(second.statusCode).toBe(201)
    const page = (await request(alice, 'GET', '/api/v1/drafts?limit=1')).json()
    expect(page.drafts).toHaveLength(1)
    expect(page.drafts[0]).not.toHaveProperty('document')
    expect(page.nextCursor).toBeTruthy()
    expect((await request(alice, 'GET', `/api/v1/drafts?limit=1&cursor=${page.nextCursor}`)).json().drafts).toHaveLength(1)
    expect((await request(alice, 'POST', '/api/v1/drafts', { requestId, document: { ...document, title: 'Different request' } })).statusCode).toBe(409)
  })

  it('keeps ownership server-side and rejects cross-account read/write/archive and cursors', async () => {
    expect((await request(bob, 'GET', '/api/v1/drafts')).json().drafts).toHaveLength(0)
    expect((await request(bob, 'GET', `/api/v1/drafts/${draftId}`)).statusCode).toBe(404)
    expect((await request(bob, 'PUT', `/api/v1/drafts/${draftId}`, { expectedRevision: 1, document })).statusCode).toBe(404)
    expect((await request(bob, 'PATCH', `/api/v1/drafts/${draftId}/archive`, { expectedRevision: 1, archived: true })).statusCode).toBe(404)
    expect((await request(bob, 'GET', `/api/v1/drafts?cursor=${draftId}`)).statusCode).toBe(400)
    expect((await request(bob, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document, ownerId: alice.id })).statusCode).toBe(400)
  })

  it('commits exactly one concurrent revision and reports authoritative conflict metadata', async () => {
    const responses = await Promise.all(['First race', 'Second race'].map((title) => request(alice, 'PUT', `/api/v1/drafts/${draftId}`, { expectedRevision: 1, document: { ...document, title } })))
    expect(responses.map((response) => response.statusCode).sort()).toEqual([200, 409])
    const winner = responses.find((response) => response.statusCode === 200)!.json()
    const conflict = responses.find((response) => response.statusCode === 409)!.json()
    expect(winner.revision).toBe(2)
    expect(conflict.details.revision).toBe(2)
    const saved = (await request(alice, 'GET', `/api/v1/drafts/${draftId}`)).json()
    expect(saved.document).toEqual(winner.document)
    expect(saved.contentHash).toBe(winner.contentHash)
  })

  it('stores valid incomplete V2 authoring and rejects invalid data without changing the revision', async () => {
    expect((await request(alice, 'PUT', `/api/v1/drafts/${draftId}`, { expectedRevision: 2, document: { ...document, dimensions: { width: 100000 } } })).statusCode).toBe(422)
    expect((await request(alice, 'GET', `/api/v1/drafts/${draftId}`)).json().revision).toBe(2)
    const blank = { ...document, title: '', channels: [], entities: [], links: [] }
    const saved = await request(alice, 'PUT', `/api/v1/drafts/${draftId}`, { expectedRevision: 2, document: blank })
    expect(saved.statusCode).toBe(200)
    expect(saved.json().revision).toBe(3)
    expect(saved.json().document.entities).toEqual([])
    const legacy = JSON.parse(await readFile('../mobile/assets/levels/first-fold.v1.json', 'utf8'))
    expect((await request(alice, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document: legacy })).statusCode).toBe(201)
  })

  it('archives and restores with revision checks without deleting content', async () => {
    expect((await request(alice, 'PATCH', `/api/v1/drafts/${draftId}/archive`, { expectedRevision: 3, archived: true })).json().revision).toBe(4)
    expect((await request(alice, 'PUT', `/api/v1/drafts/${draftId}`, { expectedRevision: 4, document })).statusCode).toBe(409)
    expect((await request(alice, 'GET', '/api/v1/drafts?state=archived')).json().drafts.map((draft: { id: string }) => draft.id)).toContain(draftId)
    expect((await request(alice, 'PATCH', `/api/v1/drafts/${draftId}/archive`, { expectedRevision: 4, archived: false })).json().revision).toBe(5)
  })

  it('rejects hostile and absent mutation origins, oversized bodies and spoofed IP bypasses', async () => {
    expect((await request(alice, 'PUT', `/api/v1/drafts/${draftId}`, { expectedRevision: 5, document }, { origin: 'http://evil.test' })).statusCode).toBe(403)
    expect((await request(alice, 'PUT', `/api/v1/drafts/${draftId}`, { expectedRevision: 5, document }, { origin: '' })).statusCode).toBe(403)
    expect((await request(alice, 'GET', '/api/v1/me', undefined, { host: 'evil.test' })).statusCode).toBe(403)
    expect((await request(alice, 'POST', '/api/v1/drafts', { payload: 'x'.repeat(2 * 1024 * 1024) })).statusCode).toBe(413)
    const attacker = { email: `absent-${run}@swaybound.test`, id: '', ip: `${ipPrefix}.${address++}` }
    let status = 0
    for (let attempt = 0; attempt < 7; attempt++) status = (await request(attacker, 'POST', '/api/auth/sign-in/email', { email: attacker.email, password }, { 'x-swaybound-client-ip': `127.0.1.${attempt}`, 'x-forwarded-for': `127.0.2.${attempt}` })).statusCode
    expect(status).toBe(429)
  })

  it('resets through captured recovery mail, invalidates old sessions and rejects expired sessions', async () => {
    const oldCookie = bob.cookie
    expect((await request(bob, 'POST', '/api/auth/request-password-reset', { email: bob.email, redirectTo: `${services.config.webOrigin}/reset-password` })).statusCode).toBe(200)
    const unknown = await request(bob, 'POST', '/api/auth/request-password-reset', { email: `absent-${run}@swaybound.test`, redirectTo: `${services.config.webOrigin}/reset-password` })
    expect(unknown.statusCode).toBe(200)
    expect(unknown.json().message).toBe('If this email exists in our system, check your email for the reset link')
    await services.mail.flush()
    const mail = (await services.mail.list()).find((mail) => mail.to === bob.email && mail.subject.startsWith('Reset'))!
    expect(mail).toBeDefined()
    const token = new URL(mail.url).pathname.split('/').at(-1)!
    const credential = await services.database.account.findFirstOrThrow({ where: { userId: bob.id, providerId: 'credential' } })
    for (const [, weakPassword] of weakPasswords) {
      const rejected = await request(bob, 'POST', '/api/auth/reset-password', { token, newPassword: weakPassword })
      expect(rejected.statusCode).toBe(400)
      expect(rejected.json()).toMatchObject({ code: 'INVALID_PASSWORD_POLICY' })
      expect(rejected.body).not.toContain(weakPassword)
      expect(await services.database.account.findFirstOrThrow({ where: { id: credential.id } })).toMatchObject({ password: credential.password })
      expect(await services.database.verification.count({ where: { identifier: `reset-password:${token}` } })).toBe(1)
      expect((await request({ ...bob, cookie: oldCookie }, 'GET', '/api/v1/me')).statusCode).toBe(200)
    }
    const nextPassword = 'Abcdef1!'
    expect((await request(bob, 'POST', '/api/auth/reset-password', { token, newPassword: nextPassword })).statusCode).toBe(200)
    expect((await request({ ...bob, cookie: oldCookie }, 'GET', '/api/v1/me')).statusCode).toBe(401)
    expect((await signIn(bob, password)).statusCode).toBe(401)
    expect((await signIn(bob, nextPassword)).statusCode).toBe(200)
    await services.database.session.updateMany({ where: { userId: bob.id }, data: { expiresAt: new Date(0) } })
    expect((await request(bob, 'GET', '/api/v1/me')).statusCode).toBe(401)
    expect((await request(bob, 'POST', '/api/auth/reset-password', { token, newPassword: nextPassword })).statusCode).toBe(400)
    expect((await request(bob, 'POST', '/api/auth/request-password-reset', { email: bob.email, redirectTo: `${services.config.webOrigin}/reset-password` })).statusCode).toBe(200)
    await services.mail.flush()
    const newest = (await services.mail.list()).find((item) => item.to === bob.email && item.subject.startsWith('Reset') && item.url !== mail.url)!
    const expiredToken = new URL(newest.url).pathname.split('/').at(-1)!
    expect(await services.database.verification.updateMany({ where: { identifier: `reset-password:${expiredToken}` }, data: { expiresAt: new Date(0) } })).toMatchObject({ count: 1 })
    expect((await request(bob, 'POST', '/api/auth/reset-password', { token: expiredToken, newPassword: nextPassword })).statusCode).toBe(400)
  })
  it('keeps the accepted local reply neutral when capture storage fails and reports the failure on the health surface', async () => {
    const blocked = join(directory, 'blocked-mail-directory')
    await writeFile(blocked, '')
    const isolated = createServices({ ...services.config, mailDirectory: blocked })
    const broken = buildApp({}, isolated)
    const email = `capture-failure-${run}@swaybound.test`
    const signup = () => broken.inject({ method: 'POST', url: '/api/auth/sign-up/email', remoteAddress: `${ipPrefix}.${address++}`, headers: { host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json' }, payload: JSON.stringify({ name: 'Mail failure', email, password, callbackURL: services.config.webOrigin }) })
    try {
      await broken.ready()
      // A registration that needed a captured message and a repeat
      // registration that needed none must not answer differently, or the
      // reply itself reports whether the account already existed.
      const created = await signup()
      const duplicate = await signup()
      expect(created.statusCode).toBe(200)
      expect(duplicate.statusCode).toBe(created.statusCode)
      expect(created.json().code).toBeUndefined()
      expect(duplicate.json().code).toBeUndefined()
      // The verified capture failure stays truthful where it is not a reply.
      expect(isolated.mail.healthy).toBe(false)
      const readiness = await broken.inject({ method: 'GET', url: '/api/v1/ready', headers: { host: '127.0.0.1:3000' } })
      expect(readiness.statusCode).toBe(503)
      expect(readiness.json()).toEqual({ status: 'mail_unavailable' })
      await unlink(blocked)
      await mkdir(blocked)
      const retry = await broken.inject({ method: 'POST', url: '/api/auth/send-verification-email', remoteAddress: `${ipPrefix}.${address++}`, headers: { host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json' }, payload: JSON.stringify({ email, callbackURL: services.config.webOrigin }) })
      expect(retry.statusCode).toBe(200)
      expect(await isolated.mail.list()).toHaveLength(1)
      expect(isolated.mail.healthy).toBe(true)
    } finally {
      const created = await isolated.database.user.findUnique({ where: { email } })
      if (created) await isolated.database.user.delete({ where: { id: created.id } })
      await broken.close().catch(() => {})
    }
  })

  it('answers recovery and verification requests identically for known and unknown addresses through capture failure and recovery', async () => {
    const resetTarget = await register('neutral-reset-target')
    const verifyTarget = await register('neutral-verify-target', false)
    const unknownEmail = `neutral-absent-${run}@swaybound.test`
    const blocked = join(directory, 'blocked-neutral-mail-directory')
    await writeFile(blocked, '')
    const isolated = createServices({ ...services.config, mailDirectory: blocked })
    const broken = buildApp({}, isolated)
    const post = (url: string, payload: Record<string, unknown>) => broken.inject({
      method: 'POST', url, remoteAddress: `${ipPrefix}.${address++}`,
      headers: { host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json' },
      payload: JSON.stringify(payload),
    })
    const reset = (email: string) => post('/api/auth/request-password-reset', { email, redirectTo: `${services.config.webOrigin}/reset-password` })
    const resend = (email: string) => post('/api/auth/send-verification-email', { email, callbackURL: services.config.webOrigin })
    try {
      await broken.ready()
      // A known address must not answer differently from an unknown one just
      // because only the known one produced a mail write that then failed.
      const unknownReset = await reset(unknownEmail)
      const knownReset = await reset(resetTarget.email)
      const unknownResend = await resend(unknownEmail)
      const knownResend = await resend(verifyTarget.email)
      expect({ known: knownReset.statusCode, unknown: unknownReset.statusCode }).toEqual({ known: 200, unknown: 200 })
      expect({ known: knownResend.statusCode, unknown: unknownResend.statusCode }).toEqual({ known: 200, unknown: 200 })
      expect(knownReset.body).toBe(unknownReset.body)
      expect(knownResend.body).toBe(unknownResend.body)
      expect(knownReset.json().code).toBeUndefined()
      expect(knownResend.json().code).toBeUndefined()
      // The verified write failure stays truthful on the service surface.
      expect(isolated.mail.healthy).toBe(false)
      const readiness = await broken.inject({ method: 'GET', url: '/api/v1/ready', headers: { host: '127.0.0.1:3000' } })
      expect(readiness.statusCode).toBe(503)
      expect(readiness.json()).toEqual({ status: 'mail_unavailable' })
      // Recovery publishes captured mail again without changing either reply.
      await unlink(blocked)
      await mkdir(blocked)
      const recoveredUnknownReset = await reset(unknownEmail)
      const recoveredKnownReset = await reset(resetTarget.email)
      const recoveredUnknownResend = await resend(unknownEmail)
      const recoveredKnownResend = await resend(verifyTarget.email)
      expect({ known: recoveredKnownReset.statusCode, unknown: recoveredUnknownReset.statusCode }).toEqual({ known: 200, unknown: 200 })
      expect({ known: recoveredKnownResend.statusCode, unknown: recoveredUnknownResend.statusCode }).toEqual({ known: 200, unknown: 200 })
      expect(recoveredKnownReset.body).toBe(recoveredUnknownReset.body)
      expect(recoveredKnownResend.body).toBe(recoveredUnknownResend.body)
      expect(isolated.mail.healthy).toBe(true)
      expect((await isolated.mail.list()).filter((mail) => mail.to === resetTarget.email && mail.subject.startsWith('Reset')).length).toBeGreaterThan(0)
      expect((await isolated.mail.list()).filter((mail) => mail.to === verifyTarget.email && mail.subject.startsWith('Verify')).length).toBeGreaterThan(0)
    } finally {
      await broken.close().catch(() => {})
    }
  })
  it('enforces stored invariants in PostgreSQL and revokes logout sessions', async () => {
    await expect(services.database.$executeRaw`UPDATE draft SET revision = 0 WHERE id = ${draftId}::uuid`).rejects.toThrow()
    expect((await request(alice, 'GET', `/api/v1/drafts/${draftId}`)).json().revision).toBe(5)
    expect((await request(alice, 'POST', '/api/auth/sign-out', {})).statusCode).toBe(200)
    expect((await request(alice, 'GET', '/api/v1/me')).statusCode).toBe(401)
  })
})
