import { randomBytes, randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import type { InjectOptions } from 'fastify'
import { readConfig } from '../../src/config.js'
import { createServices } from '../../src/services.js'
import { createAuth } from '../../src/auth/auth.js'
import { buildApp } from '../../src/app.js'
import { openMail, ResendMail, sealMail } from '../../src/mail/resend.js'

const run = randomUUID(), password = 'Deployment-fixture-734!'
const provider = { apiKey: 're_fictional', from: 'accounts@example.test', encryptionKey: randomBytes(32).toString('base64url') }
const transport = vi.fn<typeof fetch>().mockImplementation(async () => new Response('{"id":"fixture"}', { status: 200 }))
let services: ReturnType<typeof createServices>, mail: ResendMail, app: ReturnType<typeof buildApp>
let ip = 1
let observedIp = ''
const userIds: string[] = [], jobIds: string[] = []
const began = new Date()
function request(method: InjectOptions['method'], url: string, payload?: unknown, cookie = '', extra: Record<string, string> = {}) {
  return app.inject({ method, url, remoteAddress: `127.77.8.${ip++}`, headers: { host: 'workshop.example.test', origin: 'https://workshop.example.test', 'content-type': 'application/json', cookie, ...extra }, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }) })
}
function cookieFrom(response: Awaited<ReturnType<typeof request>>) {
  const values = response.headers['set-cookie']
  return (Array.isArray(values) ? values : [values ?? '']).map(value => value.split(';')[0]).join('; ')
}
async function pending() {
  const job = await services.database.mailOutbox.findFirstOrThrow({ where: { state: 'pending', createdAt: { gte: began } }, orderBy: { createdAt: 'desc' } })
  jobIds.push(job.id)
  return job
}
async function deliveredLink() {
  const job = await pending()
  expect(job.payload).not.toContain('@example.test')
  const message = openMail(job.payload!, provider.encryptionKey, job.id)
  const link = message.text.split('\n\n')[1]
  expect(message.subject).toContain('Wanderfold')
  expect(message.html).toBeDefined()
  const button = message.html!.match(/<a href="([^"]+)"[^>]*>(Verify email|Confirm email change|Reset password)<\/a>/)
  expect(button).not.toBeNull()
  expect(button![1].replaceAll('&amp;', '&')).toBe(link)
  await mail.dispatch()
  expect(JSON.parse(transport.mock.lastCall![1]!.body as string)).toEqual(message)
  expect(await services.database.mailOutbox.findUniqueOrThrow({ where: { id: job.id } })).toMatchObject({ state: 'sent', payload: null })
  return new URL(button![1].replaceAll('&amp;', '&'))
}

beforeAll(async () => {
  const local = readConfig()
  if (new URL(local.databaseUrl).pathname !== '/swaybound_test') throw new Error('Dedicated test database required')
  const config = { ...local, production: true, authUrl: 'https://workshop.example.test', webOrigin: 'https://workshop.example.test', trustedProxies: ['10.20.0.0/16'], staticDirectory: undefined, mailProvider: provider }
  const base = createServices(local)
  mail = new ResendMail(base.database, provider, [config.authUrl], transport)
  vi.spyOn(mail, 'start').mockImplementation(() => undefined)
  services = { ...base, config, mail, auth: createAuth(config, base.database, mail) }
  app = buildApp({}, services)
  app.addHook('onRequest', async request => { observedIp = request.ip })
  await app.ready()
})
afterAll(async () => {
  if (services) {
    await services.database.user.deleteMany({ where: { id: { in: userIds } } })
    await services.database.mailOutbox.deleteMany({ where: { id: { in: jobIds } } })
  }
  await app?.close()
})

it('retains signup, email replacement and password recovery using a durable production delivery adapter', async () => {
  const email = `before-${run}@example.test`, replacement = `after-${run}@example.test`
  expect((await request('POST', '/api/auth/sign-up/identity', { name: 'Deployment fixture', email, password })).statusCode).toBe(200)
  const user = await services.database.user.findUniqueOrThrow({ where: { email } }); userIds.push(user.id)
  const verification = await deliveredLink()
  expect((await request('GET', verification.pathname + verification.search)).statusCode).toBe(302)
  const login = await request('POST', '/api/auth/sign-in/identity', { identifier: email, password })
  expect(login.statusCode).toBe(200)
  expect(String(login.headers['set-cookie'])).toMatch(/Secure/i)
  expect(String(login.headers['set-cookie'])).toMatch(/HttpOnly/i)
  expect(String(login.headers['set-cookie'])).toMatch(/SameSite=Lax/i)
  const cookie = cookieFrom(login)
  expect((await request('POST', '/api/auth/account/email', { email: replacement, currentPassword: password }, cookie)).statusCode).toBe(200)
  expect((await services.database.user.findUniqueOrThrow({ where: { id: user.id } })).email).toBe(email)
  const confirmation = await deliveredLink()
  expect((await request('GET', confirmation.pathname + confirmation.search)).statusCode).toBe(302)
  expect((await request('GET', '/api/v1/me', undefined, cookie)).statusCode).toBe(401)
  const newLogin = await request('POST', '/api/auth/sign-in/identity', { identifier: replacement, password })
  expect(newLogin.statusCode).toBe(200)
  const accepted = await request('POST', '/api/auth/request-password-reset', { email: replacement, redirectTo: 'https://workshop.example.test/reset-password' })
  const reset = await deliveredLink()
  const unknown = await request('POST', '/api/auth/request-password-reset', { email: `missing-${run}@example.test`, redirectTo: 'https://workshop.example.test/reset-password' })
  expect(unknown.json()).toEqual(accepted.json())
  const token = reset.pathname.split('/').at(-1)
  const updated = `${password}Updated`
  expect((await request('POST', '/api/auth/reset-password', { token, newPassword: updated })).statusCode).toBe(200)
  expect((await request('POST', '/api/auth/reset-password', { token, newPassword: password })).statusCode).toBe(400)
  expect((await request('GET', '/api/v1/me', undefined, cookieFrom(newLogin))).statusCode).toBe(401)
  expect((await request('POST', '/api/auth/sign-in/identity', { identifier: replacement, password })).statusCode).toBe(401)
  expect((await request('POST', '/api/auth/sign-in/identity', { identifier: replacement, password: updated })).statusCode).toBe(200)
})

it('retries outages across restarts with one idempotency key and does not trust direct-client forwarded IPs', async () => {
  transport.mockClear()
  transport.mockRejectedValueOnce(new Error('simulated lost provider acknowledgement'))
  const persisted = await mail.withRequest(async () => mail.enqueue({ to: 'fixture@example.test', subject: 'Verify', url: 'https://workshop.example.test/?token=fixture' }))
  await persisted.flush()
  const job = await pending()
  await mail.dispatch()
  expect(await services.database.mailOutbox.findUniqueOrThrow({ where: { id: job.id } })).toMatchObject({ state: 'pending', attempts: 1, lastCode: 'PROVIDER_UNREACHABLE' })
  expect((await request('GET', '/api/v1/ready')).json()).toMatchObject({ status: 'ready', mail: 'degraded' })
  expect((await request('GET', '/api/v1/health')).statusCode).toBe(200)
  await services.database.mailOutbox.update({ where: { id: job.id }, data: { nextAttempt: new Date(0) } })
  const restarted = new ResendMail(services.database, provider, [services.config.authUrl], transport)
  await Promise.all([restarted.dispatch(), mail.dispatch()])
  expect(transport).toHaveBeenCalledTimes(2)
  expect(transport.mock.calls[0][1]?.headers).toEqual(transport.mock.calls[1][1]?.headers)
  expect(transport.mock.calls[0][1]?.body).toEqual(transport.mock.calls[1][1]?.body)
  expect(await services.database.mailOutbox.findUniqueOrThrow({ where: { id: job.id } })).toMatchObject({ state: 'sent', payload: null, attempts: 2 })
  expect((await request('POST', '/api/auth/sign-in/identity', {}, '', { origin: 'https://evil.example.test' })).statusCode).toBe(403)
  expect((await request('POST', '/api/auth/sign-in/identity', {}, '', { host: 'evil.example.test' })).statusCode).toBe(403)
  await app.inject({ url: '/api/v1/health', remoteAddress: '198.51.100.7', headers: { 'x-forwarded-for': '203.0.113.9' } })
  expect(observedIp).toBe('198.51.100.7')
  await app.inject({ url: '/api/v1/health', remoteAddress: '10.20.1.8', headers: { 'x-forwarded-for': '203.0.113.9, 198.51.100.7' } })
  expect(observedIp).toBe('198.51.100.7')
  await app.inject({ url: '/api/v1/health', remoteAddress: '10.20.1.8', headers: { 'x-forwarded-for': '203.0.113.9, 198.51.100.8' } })
  expect(observedIp).toBe('198.51.100.8')
})

it('delivers a pre-template encrypted verification job without rewriting its retry body', async () => {
  const email = `legacy-${run}@example.test`
  expect((await request('POST', '/api/auth/sign-up/identity', { name: 'Legacy mail fixture', email, password })).statusCode).toBe(200)
  const user = await services.database.user.findUniqueOrThrow({ where: { email } }); userIds.push(user.id)
  const job = await pending()
  const current = openMail(job.payload!, provider.encryptionKey, job.id)
  const url = current.text.split('\n\n')[1]
  const subject = 'Verify your Swaybound email'
  const legacy = { from: current.from, to: current.to, subject, text: `${subject}\n\n${url}\n\nThis link expires within one hour. If you did not request it, ignore this email.` }
  await services.database.mailOutbox.update({ where: { id: job.id }, data: { payload: sealMail(legacy, provider.encryptionKey, job.id) } })
  await mail.dispatch()
  expect(JSON.parse(transport.mock.lastCall![1]!.body as string)).toEqual(legacy)
  expect(await services.database.mailOutbox.findUniqueOrThrow({ where: { id: job.id } })).toMatchObject({ state: 'sent', payload: null })
  const action = new URL(url)
  expect((await request('GET', action.pathname + action.search)).statusCode).toBe(302)
  expect((await services.database.user.findUniqueOrThrow({ where: { id: user.id } })).emailVerified).toBe(true)
})

it('purges permanent failures and expired queue payloads without sending expired links', async () => {
  transport.mockClear(); transport.mockResolvedValueOnce(new Response(null, { status: 403 }))
  mail.enqueue({ to: 'fixture@example.test', subject: 'Verify', url: 'https://workshop.example.test/?token=fixture' })
  await mail.flush(); const rejected = await pending(); await mail.dispatch()
  expect(await services.database.mailOutbox.findUniqueOrThrow({ where: { id: rejected.id } })).toMatchObject({ state: 'failed', payload: null, lastCode: 'PROVIDER_HTTP_403' })
  mail.enqueue({ to: 'fixture@example.test', subject: 'Verify', url: 'https://workshop.example.test/?token=expired' })
  await mail.flush(); const expired = await pending()
  await services.database.mailOutbox.update({ where: { id: expired.id }, data: { expiresAt: new Date(0) } })
  await mail.dispatch()
  expect(transport).toHaveBeenCalledTimes(1)
  expect(await services.database.mailOutbox.findUniqueOrThrow({ where: { id: expired.id } })).toMatchObject({ state: 'expired', payload: null })
  mail.enqueue({ to: 'fixture@example.test', subject: 'Confirm', url: `https://workshop.example.test/api/auth/confirm-email?token=${'A'.repeat(43)}` })
  await mail.flush(); const obsolete = await pending(); await mail.dispatch()
  expect(transport).toHaveBeenCalledTimes(1)
  expect(await services.database.mailOutbox.findUniqueOrThrow({ where: { id: obsolete.id } })).toMatchObject({ state: 'expired', payload: null, lastCode: 'LINK_OBSOLETE' })
})
