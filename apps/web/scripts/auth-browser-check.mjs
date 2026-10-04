import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes, randomUUID } from 'node:crypto'
import { request as httpRequest } from 'node:http'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const webRoot = fileURLToPath(new URL('..', import.meta.url))
const screenshots = process.env.AUTH_EVIDENCE_DIRECTORY ?? process.env.EVIDENCE_DIR ?? join(root, 'docs/evidence/2026-09-29-issue48')
function testPort(key, fallback) {
  const value = Number(process.env[key] ?? fallback)
  assert.ok(Number.isInteger(value) && value >= 1024 && value <= 65535, `${key} must be a valid port`)
  return value
}
const apiPort = testPort('AUTH_TEST_API_PORT', 3000)
const webPort = testPort('AUTH_TEST_WEB_PORT', 5173)
const mailPort = testPort('AUTH_TEST_MAIL_PORT', 8025)
assert.equal(new Set([apiPort, webPort, mailPort]).size, 3, 'Authentication fixtures need separate service ports')
const webOrigin = `http://127.0.0.1:${webPort}`
const apiOrigin = `http://127.0.0.1:${apiPort}`
const inboxOrigin = `http://127.0.0.1:${mailPort}`
const database = new URL(process.env.TEST_DATABASE_URL ?? '')
assert.equal(database.hostname, '127.0.0.1', 'Use a loopback test database')
assert.equal(database.pathname, '/swaybound_test', 'Use the dedicated test database')
const results = []

async function ready(url) {
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(url)).ok) return } catch { /* Server is starting. */ }
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  throw new Error(`Local service did not become ready: ${url}`)
}

function mailboxStatus(headers) {
  return new Promise((resolve, reject) => {
    // Use a raw HTTP request: fetch replaces a supplied Host header.
    const request = httpRequest(inboxOrigin, { headers }, response => {
      response.resume()
      resolve(response.statusCode)
    })
    request.once('error', reject)
    request.end()
  })
}

async function resetFixtureAuthCounters() {
  // Two full journeys need more than the per-IP sign-in budget. Like the
  // identity harness, reset only these named local test counters; rate-limit
  // policy stays enabled and is verified by the independent API suite.
  const source = `
    import { createRateLimitKey } from '@better-auth/core/utils/ip'
    import { createDatabase } from './apps/api/src/database.ts'
    const database = createDatabase(process.env.DATABASE_URL)
    // routes.ts maps the public recovery URLs to these scoped auth endpoints.
    const paths = ['/sign-up/identity', '/sign-in/identity', '/request-identity-password-reset', '/reset-identity-password']
    try { await database.rateLimit.deleteMany({ where: { key: { in: paths.map(path => createRateLimitKey('127.0.0.1', path)) } } }) }
    finally { await database.$disconnect() }
  `
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', '--input-type=module', '--eval', source], { cwd: root, env: environment, stdio: 'inherit' })
    child.once('error', reject)
    child.once('exit', code => code === 0 ? resolve() : reject(new Error('Auth fixture counter reset failed')))
  })
}

async function accountFlow(name, browserType) {
  await resetFixtureAuthCounters()
  const browser = await browserType.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  const oldSession = await browser.newContext()
  const email = `auth-${name.toLowerCase()}-${randomUUID()}@swaybound.test`
  const password = 'Fictional-auth-browser-734!'
  const newPassword = 'Fictional-reset-browser-734!'
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    await page.goto(webOrigin)
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
    assert.equal(await page.getByRole('link', { name: /local inbox/i }).count(), 0)
    await page.getByRole('button', { name: 'Create an account' }).click()
    await page.getByRole('radio', { name: 'Email', exact: true }).check()
    await page.getByLabel('Your name').fill(`${name} author`)
    await page.getByLabel('Email address').fill(email)
    await page.locator('input[name="password"]').fill(password)
    await page.locator('input[name="confirmPassword"]').fill(password)
    await page.getByRole('button', { name: /Create account/ }).click()
    await page.getByRole('heading', { name: 'Check your email inbox.' }).waitFor()
    assert.equal(await page.getByRole('link', { name: /local inbox/i }).count(), 0)
    assert.equal((await page.evaluate(async url => (await fetch(`${url}/api/v1/me`, { credentials: 'include' })).status, apiOrigin)), 401)
    await page.screenshot({ path: join(screenshots, `${name.toLowerCase()}-verification-pending.png`), fullPage: true })
    await page.getByRole('button', { name: 'Back to sign in' }).click()
    await page.getByLabel('Username or email', { exact: true }).fill(email)
    await page.locator('input[name="password"]').fill(password)
    const unverified = page.waitForResponse(response => new URL(response.url()).pathname === '/api/auth/sign-in/identity')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    assert.equal((await unverified).status(), 403, 'Email-bearing accounts cannot sign in before verification')
    await page.getByRole('alert').filter({ hasText: 'Email verification is still pending.' }).waitFor()
    assert.equal((await context.request.get(`${apiOrigin}/api/v1/me`, { headers: { origin: webOrigin } })).status(), 401)

    const inbox = await context.newPage()
    inbox.on('pageerror', error => errors.push(error.message))
    await inbox.goto(inboxOrigin)
    // A rejected unverified sign-in also sends a verification message. Follow
    // the registration message, whose callback returns the verification banner.
    const verification = inbox.locator('article').filter({ hasText: email }).filter({ hasText: 'Verify your Wanderfold email' }).filter({ has: inbox.locator(`a[href$="${encodeURIComponent(`${webOrigin}/?verified=1`)}"]`) })
    await verification.getByRole('link', { name: /Open local verification/ }).click()
    await inbox.getByText('Verification link returned. Sign in to let the server confirm your email and session.').waitFor()
    await page.locator('input[name="password"]').fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('heading', { name: 'A little wander. A world of your own.', exact: true }).waitFor()
    await page.getByRole('link', { name: 'My stages', exact: true }).click()
    await page.getByRole('heading', { name: 'Every journey begins with a blank stage.', exact: true }).waitFor()
    await page.getByText(`${email} · Verified email · Signed in · Author`, { exact: true }).waitFor()
    assert.equal(await page.getByRole('link', { name: /local inbox/i }).count(), 0)
    await page.screenshot({ path: join(screenshots, `${name.toLowerCase()}-verified-session.png`), fullPage: true })

    assert.equal((await oldSession.request.post(`${apiOrigin}/api/auth/sign-in/identity`, { headers: { origin: webOrigin }, data: { identifier: email, password } })).status(), 200)
    assert.equal((await oldSession.request.get(`${apiOrigin}/api/v1/me`, { headers: { origin: webOrigin } })).status(), 200, 'A separate old session exists before recovery')

    await page.getByRole('button', { name: 'Sign out' }).click()
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Forgot password?' }).click()
    await page.getByLabel('Email address').fill(email)
    await page.getByRole('button', { name: 'Send recovery link' }).click()
    await page.getByRole('status').getByText(/If this address has an account/).waitFor()
    await inbox.goto(inboxOrigin)
    const recovery = inbox.locator('article').filter({ hasText: email }).filter({ hasText: 'Reset your Wanderfold password' })
    await recovery.getByRole('link', { name: /Open local verification or recovery link/ }).click()
    await inbox.getByRole('heading', { name: 'Set a new password', exact: true }).waitFor()
    await inbox.locator('input[name="password"]').fill(newPassword)
    await inbox.locator('input[name="confirmPassword"]').fill(newPassword)
    await inbox.getByRole('button', { name: 'Update password' }).click()
    await inbox.getByRole('status').getByText(/Existing sessions were revoked/).waitFor()
    await inbox.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
    assert.equal(new URL(inbox.url()).search, '', 'The router consumes the reset token')
    assert.equal((await oldSession.request.get(`${apiOrigin}/api/v1/me`, { headers: { origin: webOrigin } })).status(), 401, 'Password recovery revokes the separate old session')
    await inbox.screenshot({ path: join(screenshots, `${name.toLowerCase()}-password-reset.png`), fullPage: true })
    await inbox.getByLabel('Username or email').fill(email)
    await inbox.locator('input[name="password"]').fill(newPassword)
    assert.equal(await inbox.getByRole('status').getByText(/Existing sessions were revoked/).isVisible(), true, `${name}: reset confirmation survives sign-in form interaction`)
    await inbox.getByRole('button', { name: 'Sign in', exact: true }).click()
    await inbox.getByText(`${email} · Verified email · Signed in · Author`, { exact: true }).waitFor()
    assert.deepEqual(errors, [], `${name}: uncaught browser errors`)
    results.push({ browser: name, realLocalApi: true, registration: true, capturedMailVerification: true, preVerificationDenied: true, verifiedSession: true, passwordRecovery: true, oldSessionRevoked: true, resetTokenConsumed: true, resetConfirmationRetained: true, browserErrors: 0 })
    console.log(`${name}: real registration, captured mail, pre-verification denial, verified session, password recovery, old-session revocation and retained reset confirmation passed`)
  } finally {
    await oldSession.close()
    await context.close()
    await browser.close()
  }
}

const children = []
const mailDirectory = await mkdtemp(join(tmpdir(), 'swaybound-auth-browser-'))
const environment = {
  ...process.env, HOST: '127.0.0.1', PORT: String(apiPort), DATABASE_URL: database.href,
  BETTER_AUTH_URL: apiOrigin, WEB_ORIGIN: webOrigin, VITE_API_ORIGIN: apiOrigin,
  BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'), PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'),
  MAIL_TRANSPORT: 'capture', LOCAL_MAIL_DIRECTORY: mailDirectory, LOCAL_MAIL_VIEWER_PORT: String(mailPort),
}
let vite
try {
  await mkdir(screenshots, { recursive: true })
  for (const source of ['apps/api/src/server.ts', 'apps/api/src/mail/server.ts']) {
    children.push(spawn(process.execPath, ['--import', 'tsx', source], { cwd: root, env: environment, stdio: 'inherit' }))
  }
  vite = await createServer({ root: webRoot, logLevel: 'error', define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) }, server: { host: '127.0.0.1', port: webPort, strictPort: true } })
  await vite.listen()
  await Promise.all([ready(`${apiOrigin}/api/v1/ready`), ready(inboxOrigin)])
  assert.equal(await mailboxStatus({ origin: inboxOrigin }), 200, 'Configured mailbox origin is accepted')
  assert.equal(await mailboxStatus({ host: `localhost:${mailPort}` }), 403, 'Mailbox still rejects a different Host')
  assert.equal(await mailboxStatus({ origin: webOrigin }), 403, 'Mailbox still rejects a different Origin')
  for (const [name, type] of [['Chromium', chromium], ['WebKit', webkit]]) await accountFlow(name, type)
  await writeFile(join(screenshots, 'results.json'), JSON.stringify({ node: process.version, ports: { api: apiPort, web: webPort, mail: mailPort }, mailHostOriginGuards: true, dedicatedTestDatabase: true, captureOnly: true, realEmail: false, physicalPhone: false, results }, null, 2))
} catch (failure) {
  // Playwright locator diagnostics can include captured capability links.
  console.error(String(failure?.stack ?? failure).replace(/([?&]token=)[^&\s"'<>]+/g, '$1[redacted]').replace(/(\/api\/auth\/reset-password\/)[^?/\s"'<>]+/g, '$1[redacted]'))
  process.exitCode = 1
} finally {
  await vite?.close()
  for (const child of children) child.kill('SIGTERM')
  await rm(mailDirectory, { recursive: true, force: true })
}
