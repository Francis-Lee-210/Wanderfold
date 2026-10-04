import { AVATARS, avatarPath } from '@journalocracy/contracts'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { InjectOptions } from 'fastify'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { buildApp } from '../../src/app.js'
import { readConfig } from '../../src/config.js'
import { createServices } from '../../src/services.js'
import { INTERNAL_EMAIL_DOMAIN } from '../../src/auth/identity.js'

const password = 'Identity-fixture-734!'
const run = randomUUID().slice(0, 8)
const prefix = `127.${randomBytes(1)[0]}.${randomBytes(1)[0]}`
let address = 1
let counter = 0
let directory: string
let services: ReturnType<typeof createServices>
let app: ReturnType<typeof buildApp>
let document: unknown
const users = new Set<string>()
interface Client { id: string; username: string | null; email: string | null; cookie?: string }

function request(client: Partial<Client>, method: InjectOptions['method'], url: string, payload?: unknown, headers: Record<string, string> = {}, target = app) {
  return target.inject({ method, url, remoteAddress: `${prefix}.${address++}`, headers: {
    host: new URL(services.config.authUrl).host, origin: services.config.webOrigin,
    'content-type': 'application/json', ...(client.cookie ? { cookie: client.cookie } : {}), ...headers,
  }, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }) })
}

async function login(client: Client, identifier = client.username ?? client.email!, supplied = password) {
  const response = await request(client, 'POST', '/api/auth/sign-in/identity', { identifier, password: supplied })
  if (response.statusCode === 200) {
    const values = response.headers['set-cookie']
    client.cookie = (Array.isArray(values) ? values : [values ?? '']).map(value => value.split(';')[0]).join('; ')
  }
  return response
}

async function confirmRegistration(email: string) {
  const captured = (await services.mail.list()).find(item => item.to === email && item.subject.startsWith('Verify'))
  expect(captured).toBeDefined()
  const url = new URL(captured!.url)
  const response = await request({}, 'GET', url.pathname + url.search)
  expect([200, 302]).toContain(response.statusCode)
}

async function register(mode: 'username' | 'email' | 'both', verified = true): Promise<Client> {
  const identifier = `identity_${++counter}_${run}`
  const client: Client = { id: '', username: mode === 'email' ? null : identifier, email: mode === 'username' ? null : `${identifier}@swaybound.test` }
  const response = await request({}, 'POST', '/api/auth/sign-up/identity', {
    name: 'Fictional identity fixture', password,
    ...(client.username ? { username: client.username } : {}), ...(client.email ? { email: client.email } : {}),
    callbackURL: services.config.webOrigin,
  })
  expect(response.statusCode).toBe(200)
  expect(response.json()).toMatchObject({ status: true })
  expect(response.json()).not.toHaveProperty('user')
  expect(response.headers['set-cookie']).toBeUndefined()
  const current = await services.database.user.findFirstOrThrow({ where: client.username ? { username: client.username } : { email: client.email! } })
  client.id = current.id
  users.add(current.id)
  if (client.email && verified) await confirmRegistration(client.email)
  return client
}

async function pendingLink(email: string) {
  const captured = (await services.mail.list()).find(item => item.to === email && item.subject.startsWith('Confirm'))
  expect(captured).toBeDefined()
  const url = new URL(captured!.url)
  return url.pathname + url.search
}

beforeAll(async () => {
  const config = readConfig()
  if (new URL(config.databaseUrl).pathname !== '/swaybound_test') throw new Error('Dedicated test database required')
  directory = await mkdtemp(join(tmpdir(), 'swaybound-identity-'))
  services = createServices({ ...config, mailDirectory: join(directory, 'mail') })
  app = buildApp({}, services)
  await app.ready()
  document = JSON.parse(await readFile('../../docs/evidence/2026-09-08-editor/authored-map.v2.json', 'utf8'))
})

afterAll(async () => {
  if (services) await services.database.user.deleteMany({ where: { id: { in: [...users] } } })
  if (app) await app.close()
  if (directory) await rm(directory, { recursive: true, force: true })
})

describe('optional email and stable account identity with real PostgreSQL', () => {
  it('registers username-only accounts without a verified-email claim or captured mail and authorizes owner drafts', async () => {
    const before = (await services.mail.list()).length
    const owner = await register('username')
    expect((await services.mail.list()).length).toBe(before)
    const stored = await services.database.user.findUniqueOrThrow({ where: { id: owner.id } })
    expect(stored.emailEnabled).toBe(false)
    expect(stored.emailVerified).toBe(false)
    expect(stored.email).toMatch(/^[a-f0-9]{64}@identity\.swaybound\.invalid$/)
    expect((await login(owner, owner.username!.toUpperCase())).statusCode).toBe(200)
    const me = await request(owner, 'GET', '/api/v1/me')
    expect(me.statusCode).toBe(200)
    expect(me.json()).toEqual({ id: owner.id, name: 'Fictional identity fixture', username: owner.username, email: null, emailVerified: false, pendingEmail: null, role: 'author', avatarId: 'app-icon' })
    expect(me.body).not.toContain(INTERNAL_EMAIL_DOMAIN)
    const draft = await request(owner, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document })
    expect(draft.statusCode).toBe(201)
    const other = await register('username')
    expect((await login(other)).statusCode).toBe(200)
    expect((await request(other, 'GET', `/api/v1/drafts/${draft.json().id}`)).statusCode).toBe(404)
    expect((await request(owner, 'POST', '/api/auth/account/username', { username: `other_${run}`, currentPassword: password }, { 'x-swaybound-account': other.id })).statusCode).toBe(409)
    for (const path of ['/get-session', '/update-user', '/change-email', '/change-password']) {
      expect((await request(owner, path === '/get-session' ? 'GET' : 'POST', `/api/auth${path}`, path === '/get-session' ? undefined : { username: 'bypass', emailEnabled: true, email: 'bypass@swaybound.test', password })).statusCode).toBe(404)
    }
  })

  it.each(['email', 'both'] as const)('requires real email verification for %s registration and supports both applicable identifiers', async mode => {
    const client = await register(mode, false)
    expect((await login(client)).statusCode).toBe(403)
    expect((await request(client, 'GET', '/api/v1/me')).statusCode).toBe(401)
    await confirmRegistration(client.email!)
    expect((await login(client, client.email!.toUpperCase())).statusCode).toBe(200)
    if (client.username) expect((await login(client, client.username)).statusCode).toBe(200)
    expect((await request(client, 'GET', '/api/v1/me')).json()).toMatchObject({ id: client.id, email: client.email, emailVerified: true, username: client.username })
  })

  it('returns identical signup replies for existing usernames, existing emails and concurrent normalized registrations', async () => {
    const client = await register('both')
    const duplicate = { name: 'Another display name', password, username: client.username!.toUpperCase(), email: `unknown_${run}@swaybound.test` }
    const responses = await Promise.all([
      request({}, 'POST', '/api/auth/sign-up/identity', duplicate),
      request({}, 'POST', '/api/auth/sign-up/identity', { name: 'Only email', email: client.email, password }),
    ])
    const username = `race_${run}`
    const races = await Promise.all(['lower', 'upper'].map((_v, index) => request({}, 'POST', '/api/auth/sign-up/identity', { name: 'Race fixture', username: index ? username.toUpperCase() : username, password })))
    const created = await services.database.user.findUniqueOrThrow({ where: { username } }); users.add(created.id)
    for (const response of [...responses, ...races]) { expect(response.statusCode).toBe(200); expect(response.body).toBe(responses[0].body); expect(response.headers['set-cookie']).toBeUndefined() }
    expect(await services.database.user.count({ where: { username } })).toBe(1)
  })

  it('validates identifiers and creation passwords server-side, including reserved provider addresses and field injection', async () => {
    for (const input of [
      { username: 'ab' }, { username: '_invalid' }, { username: 'a'.repeat(31) }, { username: 'not an id' },
      { email: 'bad-address' }, { email: `claimed@${INTERNAL_EMAIL_DOMAIN}` }, {},
      { username: `weak_${run}`, password: 'weak' }, { username: `inject_${run}`, emailEnabled: false },
    ]) {
      const response = await request({}, 'POST', '/api/auth/sign-up/identity', { name: 'Rejected fixture', password, ...input })
      expect(response.statusCode).toBe(400)
      expect(response.body).not.toContain(password)
    }
    expect((await request({}, 'POST', '/api/auth/sign-up/email', { name: 'Rejected', email: `claimed@${INTERNAL_EMAIL_DOMAIN}`, password })).statusCode).toBe(400)
  })

  it('keeps unavailable, unverified and username-only recovery neutral and never sends them reset mail', async () => {
    const username = await register('username')
    const unverified = await register('email', false)
    const stored = await services.database.user.findUniqueOrThrow({ where: { id: username.id } })
    const before = (await services.mail.list()).filter(item => item.subject.startsWith('Reset')).length
    const responses = await Promise.all([`absent_${run}@swaybound.test`, unverified.email!, stored.email].map(email => request({}, 'POST', '/api/auth/request-password-reset', { email, redirectTo: `${services.config.webOrigin}/reset-password` })))
    for (const response of responses) { expect(response.statusCode).toBe(200); expect(response.body).toBe(responses[0].body) }
    expect((await services.mail.list()).filter(item => item.subject.startsWith('Reset')).length).toBe(before)
    expect(await services.database.verification.count({ where: { value: { in: [username.id, unverified.id] }, identifier: { startsWith: 'reset-password:' } } })).toBe(0)
    expect((await request({}, 'POST', '/api/auth/sign-in/email', { email: stored.email, password })).statusCode).toBe(401)
    expect((await login(username, stored.email)).statusCode).toBe(401)
  })

  it('requires current password for each login edit and preserves account, draft and session on failure', async () => {
    const owner = await register('username'); await login(owner)
    const draft = await request(owner, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document })
    const before = (await request(owner, 'GET', '/api/v1/me')).body
    for (const [path, payload] of [
      ['/username', { username: `wrong_${run}` }], ['/email', { email: `wrong_${run}@swaybound.test` }], ['/password', { newPassword: 'Another-identity-734!' }],
    ] as const) {
      const response = await request(owner, 'POST', `/api/auth/account${path}`, { ...payload, currentPassword: 'Wrong-password-734!' })
      expect(response.statusCode).toBe(400)
      expect(response.json().code).toBe('INVALID_CURRENT_PASSWORD')
    }
    expect((await request(owner, 'GET', '/api/v1/me')).body).toBe(before)
    expect((await request(owner, 'GET', `/api/v1/drafts/${draft.json().id}`)).json()).toMatchObject({ id: draft.json().id, revision: 1 })
  })

  it('changes a username without changing ownership, revokes other sessions and rejects concurrent duplicate usernames', async () => {
    const owner = await register('username'); await login(owner)
    const otherSession = { ...owner }; await login(otherSession)
    const draft = await request(owner, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document })
    const next = `renamed_${run}`
    const response = await request(owner, 'POST', '/api/auth/account/username', { username: next.toUpperCase(), currentPassword: password })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({ id: owner.id, username: next })
    expect((await request(otherSession, 'GET', '/api/v1/me')).statusCode).toBe(401)
    expect((await request(owner, 'GET', `/api/v1/drafts/${draft.json().id}`)).statusCode).toBe(200)
    expect((await login(owner, owner.username!)).statusCode).toBe(401)
    owner.username = next
    expect((await login(owner)).statusCode).toBe(200)
    const other = await register('username'); await login(other)
    const contested = `contested_${run}`
    const races = await Promise.all([owner, other].map(client => request(client, 'POST', '/api/auth/account/username', { username: contested, currentPassword: password })))
    expect(races.map(item => item.statusCode).sort()).toEqual([200, 409])
    expect(await services.database.user.count({ where: { username: contested } })).toBe(1)
    expect((await request(owner, 'POST', '/api/auth/account/username', { username: '', currentPassword: password })).statusCode).toBe(400)
  })

  it('adds a real email only after confirmation and enables recovery with the same owner ID', async () => {
    const owner = await register('username'); await login(owner)
    const draft = await request(owner, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document })
    const email = `added_${run}@swaybound.test`
    const response = await request(owner, 'POST', '/api/auth/account/email', { email, currentPassword: password })
    expect(response.statusCode).toBe(200)
    expect((await request(owner, 'GET', '/api/v1/me')).json()).toMatchObject({ email: null, emailVerified: false, pendingEmail: email })
    expect((await login({ ...owner }, email)).statusCode).toBe(401)
    const link = await pendingLink(email)
    const verified = await request({}, 'GET', link)
    expect(verified.statusCode).toBe(302)
    expect(verified.headers.location).toBe(`${services.config.webOrigin}/account?accountEmail=verified`)
    expect((await request(owner, 'GET', '/api/v1/me')).statusCode).toBe(401)
    expect((await request({}, 'GET', link)).statusCode).toBe(400)
    expect((await login(owner, email)).statusCode).toBe(200)
    expect((await request(owner, 'GET', '/api/v1/me')).json()).toMatchObject({ id: owner.id, email, emailVerified: true, pendingEmail: null })
    expect((await request(owner, 'GET', `/api/v1/drafts/${draft.json().id}`)).statusCode).toBe(200)
    expect((await request({}, 'POST', '/api/auth/request-password-reset', { email, redirectTo: `${services.config.webOrigin}/reset-password` })).statusCode).toBe(200)
    expect((await services.mail.list()).some(item => item.to === email && item.subject.startsWith('Reset'))).toBe(true)
  })

  it('keeps the prior email until verification, invalidates prior reset links and prevents expired or superseded confirmations', async () => {
    const owner = await register('both'); await login(owner)
    await request({}, 'POST', '/api/auth/request-password-reset', { email: owner.email, redirectTo: `${services.config.webOrigin}/reset-password` })
    const resetMail = (await services.mail.list()).find(item => item.to === owner.email && item.subject.startsWith('Reset'))!
    const oldReset = new URL(resetMail.url).pathname.split('/').at(-1)!
    const first = `first_change_${run}@swaybound.test`
    const second = `second_change_${run}@swaybound.test`
    await request(owner, 'POST', '/api/auth/account/email', { email: first, currentPassword: password })
    const superseded = await pendingLink(first)
    await request(owner, 'POST', '/api/auth/account/email', { email: second, currentPassword: password })
    expect((await request({}, 'GET', superseded)).statusCode).toBe(400)
    const expired = await pendingLink(second)
    await services.database.emailChange.update({ where: { userId: owner.id }, data: { expiresAt: new Date(0) } })
    expect((await request({}, 'GET', expired)).statusCode).toBe(400)
    expect((await request(owner, 'GET', '/api/v1/me')).json().pendingEmail).toBeNull()
    expect((await login(owner, owner.email!)).statusCode).toBe(200)
    await request(owner, 'POST', '/api/auth/account/email', { email: second, currentPassword: password })
    expect((await login({ ...owner }, second)).statusCode).toBe(401)
    expect((await request({}, 'GET', await pendingLink(second))).statusCode).toBe(302)
    expect((await request({}, 'POST', '/api/auth/reset-password', { token: oldReset, newPassword: 'Another-password-734!' })).statusCode).toBe(400)
    expect((await login(owner, owner.email!)).statusCode).toBe(401)
    expect((await login(owner, second)).statusCode).toBe(200)
  })

  it('allows exactly one concurrent claimant to confirm an email and preserves the loser identity', async () => {
    const first = await register('username'); await login(first)
    const second = await register('username'); await login(second)
    const email = `contested_email_${run}@swaybound.test`
    await request(first, 'POST', '/api/auth/account/email', { email, currentPassword: password })
    const link1 = await pendingLink(email)
    await request(second, 'POST', '/api/auth/account/email', { email, currentPassword: password })
    const link2 = await pendingLink(email)
    expect(link1).not.toBe(link2)
    const results = await Promise.all([request({}, 'GET', link1), request({}, 'GET', link2)])
    expect(results.map(value => value.statusCode).sort()).toEqual([302, 409])
    expect(await services.database.user.count({ where: { email } })).toBe(1)
    for (const client of [first, second]) expect((await login(client)).statusCode).toBe(200)
  })

  it('changes passwords with shared policy, keeps current session and invalidates other sessions and pending links', async () => {
    const owner = await register('both'); await login(owner)
    const otherSession = { ...owner }; await login(otherSession)
    const email = `password_pending_${run}@swaybound.test`
    await request(owner, 'POST', '/api/auth/account/email', { email, currentPassword: password })
    const pending = await pendingLink(email)
    const weak = await request(owner, 'POST', '/api/auth/account/password', { currentPassword: password, newPassword: 'weak' })
    expect(weak.statusCode).toBe(400); expect(weak.json().code).toBe('INVALID_PASSWORD_POLICY')
    const nextPassword = 'Changed-identity-734!'
    expect((await request(owner, 'POST', '/api/auth/account/password', { currentPassword: password, newPassword: nextPassword })).statusCode).toBe(200)
    expect((await request(owner, 'GET', '/api/v1/me')).statusCode).toBe(200)
    expect((await request(otherSession, 'GET', '/api/v1/me')).statusCode).toBe(401)
    expect((await request({}, 'GET', pending)).statusCode).toBe(400)
    expect((await login(owner)).statusCode).toBe(401)
    expect((await login(owner, owner.username!, nextPassword)).statusCode).toBe(200)
  })

  it.each(['password', 'email', 'username'] as const)('rejects an in-flight old-identity login when a %s change commits before session issuance', async change => {
    const owner = await register('both'); await login(owner)
    let confirmation = ''
    if (change === 'email') {
      const email = `concurrent_${++counter}_${run}@swaybound.test`
      await request(owner, 'POST', '/api/auth/account/email', { email, currentPassword: password })
      confirmation = await pendingLink(email)
    }
    const context = await services.auth.$context
    const original = context.internalAdapter.createSession.bind(context.internalAdapter)
    let reached!: () => void
    let release!: () => void
    const atIssuance = new Promise<void>(resolve => { reached = resolve })
    const resume = new Promise<void>(resolve => { release = resolve })
    const paused = vi.spyOn(context.internalAdapter, 'createSession').mockImplementation(async (...args) => {
      if (args[0] === owner.id) { reached(); await resume }
      return original(...args)
    })
    const attempt = (change === 'password'
      ? request({}, 'POST', '/api/auth/sign-in/email', { email: owner.email, password })
      : request({}, 'POST', '/api/auth/sign-in/identity', { identifier: owner.username, password })).then(value => value)
    try {
      await atIssuance
      const changed = change === 'password'
        ? await request(owner, 'POST', '/api/auth/account/password', { currentPassword: password, newPassword: 'Changed-concurrently-734!' })
        : change === 'username'
          ? await request(owner, 'POST', '/api/auth/account/username', { currentPassword: password, username: `concurrent_${++counter}_${run}` })
          : await request({}, 'GET', confirmation)
      expect(changed.statusCode).toBe(change === 'email' ? 302 : 200)
      release()
      const rejected = await attempt
      expect(rejected.statusCode).toBe(401)
      expect(rejected.headers['set-cookie']).toBeUndefined()
      expect(await services.database.session.count({ where: { userId: owner.id } })).toBe(change === 'email' ? 0 : 1)
    } finally { release(); await attempt; paused.mockRestore() }
  })

  it.each(['password', 'email'] as const)('rejects an in-flight password reset after a %s change revokes its token', async change => {
    const owner = await register('both'); await login(owner)
    await request({}, 'POST', '/api/auth/request-password-reset', { email: owner.email, redirectTo: `${services.config.webOrigin}/reset-password` })
    const captured = (await services.mail.list()).find(item => item.to === owner.email && item.subject.startsWith('Reset'))!
    const token = new URL(captured.url).pathname.split('/').at(-1)!
    let confirmation = ''
    if (change === 'email') {
      const email = `reset_race_${++counter}_${run}@swaybound.test`
      await request(owner, 'POST', '/api/auth/account/email', { email, currentPassword: password })
      confirmation = await pendingLink(email)
    }
    const context = await services.auth.$context
    const original = context.password.hash.bind(context.password)
    const attemptedPassword = 'Attempted-old-link-734!'
    let reached!: () => void
    let release!: () => void
    const beforeCommit = new Promise<void>(resolve => { reached = resolve })
    const resume = new Promise<void>(resolve => { release = resolve })
    const paused = vi.spyOn(context.password, 'hash').mockImplementation(async supplied => {
      if (supplied === attemptedPassword) { reached(); await resume }
      return original(supplied)
    })
    const attempt = request({}, 'POST', '/api/auth/reset-password', { token, newPassword: attemptedPassword }).then(value => value)
    const changedPassword = 'Current-after-change-734!'
    try {
      await beforeCommit
      const changed = change === 'email' ? await request({}, 'GET', confirmation) : await request(owner, 'POST', '/api/auth/account/password', { currentPassword: password, newPassword: changedPassword })
      expect(changed.statusCode).toBe(change === 'email' ? 302 : 200)
      release()
      const rejected = await attempt
      expect(rejected.statusCode).toBe(400)
      expect(rejected.json().code).toBe('INVALID_TOKEN')
      expect((await login(owner, owner.username!, attemptedPassword)).statusCode).toBe(401)
      expect((await login(owner, owner.username!, change === 'email' ? password : changedPassword)).statusCode).toBe(200)
    } finally { release(); await attempt; paused.mockRestore() }
  })

  it.each(['email', 'password', 'recovery'] as const)('does not issue a delayed recovery token after a %s change', async change => {
    const owner = await register('both'); await login(owner)
    let confirmation = ''
    let resetToken = ''
    if (change === 'email') {
      const email = `issuance_race_${++counter}_${run}@swaybound.test`
      await request(owner, 'POST', '/api/auth/account/email', { email, currentPassword: password })
      confirmation = await pendingLink(email)
    } else if (change === 'recovery') {
      await request({}, 'POST', '/api/auth/request-password-reset', { email: owner.email })
      const captured = (await services.mail.list()).find(item => item.to === owner.email && item.subject.startsWith('Reset'))!
      resetToken = new URL(captured.url).pathname.split('/').at(-1)!
    }
    const before = (await services.mail.list()).filter(item => item.to === owner.email && item.subject.startsWith('Reset')).length
    const original = services.database.user.findUnique.bind(services.database.user)
    let reached!: () => void
    let release!: () => void
    const atLookup = new Promise<void>(resolve => { reached = resolve })
    const resume = new Promise<void>(resolve => { release = resolve })
    const intercept = async (args: Parameters<typeof original>[0]) => {
      const found = await original(args)
      if (args.where.email === owner.email && args.include?.accounts) { reached(); await resume }
      return found
    }
    const paused = vi.spyOn(services.database.user, 'findUnique').mockImplementation(intercept as unknown as typeof original)
    const attempt = request({}, 'POST', '/api/auth/request-password-reset', { email: owner.email }).then(value => value)
    const changedPassword = 'After-recovery-issuance-734!'
    try {
      await Promise.race([atLookup, attempt.then(() => { throw new Error('Recovery request did not reach its identity snapshot') })])
      const changed = change === 'email'
        ? await request({}, 'GET', confirmation)
        : change === 'password'
          ? await request(owner, 'POST', '/api/auth/account/password', { currentPassword: password, newPassword: changedPassword })
          : await request({}, 'POST', '/api/auth/reset-password', { token: resetToken, newPassword: changedPassword })
      expect(changed.statusCode).toBe(change === 'email' ? 302 : 200)
      release()
      const response = await attempt
      expect(response.statusCode).toBe(200)
      expect(response.json().status).toBe(true)
      expect((await services.mail.list()).filter(item => item.to === owner.email && item.subject.startsWith('Reset')).length).toBe(before)
      expect(await services.database.verification.count({ where: { value: owner.id, identifier: { startsWith: 'reset-password:' } } })).toBe(0)
      expect((await login(owner, owner.username!, change === 'email' ? password : changedPassword)).statusCode).toBe(200)
    } finally { release(); await attempt; paused.mockRestore() }
  })

  it('uses neutral replies during failed mail capture and exposes failure through readiness', async () => {
    const known = await register('email'); const unverified = await register('email', false)
    const blocked = join(directory, 'blocked'); await writeFile(blocked, '')
    const isolated = createServices({ ...services.config, mailDirectory: blocked })
    const broken = buildApp({}, isolated); await broken.ready()
    try {
      const responses = []
      for (const email of [`unavailable_${run}@swaybound.test`, unverified.email!, known.email!]) {
        responses.push(await request({}, 'POST', '/api/auth/request-password-reset', { email, redirectTo: `${services.config.webOrigin}/reset-password` }, {}, broken))
      }
      for (const response of responses) { expect(response.statusCode).toBe(200); expect(response.body).toBe(responses[0].body) }
      expect((await request({}, 'GET', '/api/v1/ready', undefined, {}, broken)).statusCode).toBe(503)
      const username = `failed_mail_${run}`
      const created = await request({}, 'POST', '/api/auth/sign-up/identity', { name: 'Mail failure fixture', username, email: `${username}@swaybound.test`, password }, {}, broken)
      const duplicate = await request({}, 'POST', '/api/auth/sign-up/identity', { name: 'Mail failure fixture', username, email: `${username}@swaybound.test`, password }, {}, broken)
      users.add((await isolated.database.user.findUniqueOrThrow({ where: { username } })).id)
      expect(created.statusCode).toBe(200); expect(duplicate.body).toBe(created.body)
    } finally { await broken.close().catch(() => {}) }
  })

  it('enforces database last-identifier and no-false-verification invariants', async () => {
    const owner = await register('username')
    await expect(services.database.user.update({ where: { id: owner.id }, data: { username: null } })).rejects.toThrow()
    await expect(services.database.user.update({ where: { id: owner.id }, data: { emailVerified: true } })).rejects.toThrow()
    await expect(services.database.user.update({ where: { id: owner.id }, data: { email: 'derived@swaybound.test' } })).rejects.toThrow()
    await expect(services.database.user.update({ where: { id: owner.id }, data: { username: 'NONNORMALIZED' } })).rejects.toThrow()
  })

  it('throttles unified login by socket address even when client headers are spoofed', async () => {
    const ip = `${prefix}.251`
    let status = 0
    for (let attempt = 0; attempt < 7; attempt++) {
      status = (await app.inject({ method: 'POST', url: '/api/auth/sign-in/identity', remoteAddress: ip,
        headers: { host: new URL(services.config.authUrl).host, origin: services.config.webOrigin, 'content-type': 'application/json', 'x-swaybound-client-ip': `127.0.9.${attempt}`, 'x-forwarded-for': `127.0.10.${attempt}` },
        payload: JSON.stringify({ identifier: `absent_${run}`, password }),
      })).statusCode
    }
    expect(status).toBe(429)
  })
})


describe('persisted curated account avatars', () => {
  it('stores every allowed choice on the authenticated account and restores the default across sessions', async () => {
    const owner = await register('username'); await login(owner)
    const other = await register('username'); await login(other)
    expect((await request(owner, 'GET', '/api/v1/me')).json().avatarId).toBe('app-icon')
    for (const { id } of AVATARS) {
      const response = await request(owner, 'PATCH', '/api/v1/me/avatar', { avatarId: id }, { 'x-swaybound-account': owner.id })
      expect(response.statusCode).toBe(200)
      expect(response.json().avatarId).toBe(id)
      expect((await services.database.user.findUniqueOrThrow({ where: { id: owner.id } })).image).toBe(id === 'app-icon' ? null : avatarPath(id))
    }
    expect((await request(other, 'GET', '/api/v1/me')).json().avatarId).toBe('app-icon')
    await login(owner)
    expect((await request(owner, 'GET', '/api/v1/me')).json().avatarId).toBe('54-home')
    expect((await request(owner, 'PATCH', '/api/v1/me/avatar', { avatarId: 'app-icon' })).statusCode).toBe(200)
    await login(owner)
    expect((await request(owner, 'GET', '/api/v1/me')).json().avatarId).toBe('app-icon')
    await services.database.user.update({ where: { id: owner.id }, data: { image: 'https://legacy.invalid/portrait.jpg' } })
    expect((await request(owner, 'GET', '/api/v1/me')).json().avatarId).toBe('app-icon')
  })
  it('rejects unsigned, cross-origin, wrong-account and arbitrary image writes', async () => {
    const owner = await register('username'); await login(owner)
    expect((await request({}, 'PATCH', '/api/v1/me/avatar', { avatarId: '54-home' })).statusCode).toBe(401)
    expect((await request(owner, 'PATCH', '/api/v1/me/avatar', { avatarId: '54-home' }, { origin: 'https://attacker.invalid' })).statusCode).toBe(403)
    expect((await request(owner, 'PATCH', '/api/v1/me/avatar', { avatarId: '54-home' }, { 'x-swaybound-account': 'another-account' })).statusCode).toBe(409)
    for (const body of [{ avatarId: 'https://example.com/a.png' }, { avatarId: '../private' }, { avatarId: null }, { avatarId: '54-home', userId: 'other' }, { image: '/avatars/v1/54-home.webp' }]) {
      expect((await request(owner, 'PATCH', '/api/v1/me/avatar', body)).statusCode).toBe(400)
    }
    expect((await services.database.user.findUniqueOrThrow({ where: { id: owner.id } })).image).toBeNull()
  })
})
