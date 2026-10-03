import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { createRateLimitKey } from '@better-auth/core/utils/ip'
import { parseLevelV2 } from '../../../packages/contracts/dist/index.js'
import { loadLocalEnvironment, readConfig } from '../../api/dist/config.js'
import { createServices } from '../../api/dist/services.js'
import { buildApp } from '../../api/dist/app.js'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const webRoot = fileURLToPath(new URL('..', import.meta.url))
const evidence = process.env.IDENTITY_EVIDENCE_DIRECTORY ?? process.env.EVIDENCE_DIR ?? join(root, 'docs/evidence/2026-10-01-flexible-identity')
loadLocalEnvironment()
const database = new URL(process.env.TEST_DATABASE_URL ?? '')
assert.equal(database.hostname, '127.0.0.1')
assert.equal(database.pathname, '/swaybound_test', 'Browser fixtures use only the dedicated test database')
const mailbox = await mkdtemp(join(tmpdir(), 'swaybound-identity-browser-'))
const config = readConfig({ ...process.env, DATABASE_URL: database.href, PORT: '3034', BETTER_AUTH_URL: 'http://127.0.0.1:3034', WEB_ORIGIN: 'http://127.0.0.1:5194', LOCAL_MAIL_DIRECTORY: mailbox, BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'), PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'), ADMIN_USER_IDS: '' })
const services = createServices(config)
const app = buildApp({}, services)
const owners = []
const results = []
const document = parseLevelV2(JSON.parse(await readFile(join(root, 'docs/evidence/2026-09-08-editor/authored-map.v2.json'), 'utf8')))
const authPaths = ['/sign-up/identity', '/sign-in/identity', '/account/username', '/account/email', '/account/password', '/request-password-reset', '/request-identity-password-reset', '/reset-password']
const counterKeys = authPaths.map(path => createRateLimitKey('127.0.0.1', path))
let vite

// These are UI journeys, not rate-limit acceptance. Only their named local
// auth counters in the dedicated test DB are reset; production rules remain
// enabled, and independent API tests cover abuse resistance.
async function resetCounters() { await services.database.rateLimit.deleteMany({ where: { key: { in: counterKeys } } }) }
async function me(context) {
  const response = await context.request.get(`${config.authUrl}/api/v1/me`, { headers: { origin: config.webOrigin } })
  assert.equal(response.status(), 200)
  return response.json()
}
async function signIn(page, identifier, password, expected = 200) {
  await resetCounters()
  await page.getByRole('textbox', { name: 'Username or email', exact: true }).fill(identifier)
  await page.locator('input[name="password"]').fill(password)
  const response = page.waitForResponse(value => new URL(value.url()).pathname === '/api/auth/sign-in/identity')
  await page.getByRole('button', { name: /^Sign in/ }).click()
  assert.equal((await response).status(), expected)
  if (expected === 200) await page.getByRole('button', { name: 'Sign out', exact: true }).waitFor()
  else await page.getByRole('alert').waitFor()
}
async function openSettings(page) {
  await page.getByRole('link', { name: 'Account settings', exact: true }).click()
  await page.getByRole('heading', { name: 'Account settings', exact: true }).waitFor()
}
async function signOut(page) {
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await page.getByRole('heading', { name: 'Welcome back.', exact: true }).waitFor()
}
async function latestMail(email, subject) {
  await services.mail.flush()
  const found = (await services.mail.list()).find(message => message.to === email && message.subject === subject)
  assert.ok(found, 'Expected a real captured message')
  return found
}
async function registration(page, method, name, username, email, password) {
  await resetCounters()
  await page.goto(config.webOrigin)
  await page.getByRole('heading', { name: 'Welcome back.', exact: true }).waitFor()
  assert.equal(await page.getByRole('link', { name: /Browse published stages/ }).count(), 0)
  assert.equal(await page.getByRole('heading', { name: 'Keep your previous browser draft.' }).count(), 0)
  await page.getByRole('button', { name: 'Create an account', exact: true }).click()
  await page.getByRole('radio', { name: method === 'both' ? 'Username + email' : method === 'username' ? 'Username' : 'Email', exact: true }).check()
  await page.getByRole('textbox', { name: 'Your name', exact: true }).fill(name)
  if (method !== 'email') await page.getByRole('textbox', { name: 'Username', exact: true }).fill(username)
  if (method !== 'username') await page.getByRole('textbox', { name: 'Email address', exact: true }).fill(email)
  await page.locator('input[name="password"]').fill(password)
  await page.locator('input[name="confirmPassword"]').fill(password)
  const response = page.waitForResponse(value => new URL(value.url()).pathname === '/api/auth/sign-up/identity')
  await page.getByRole('button', { name: /^Create account/ }).click()
  const registered = await response
  assert.equal(registered.status(), 200)
  assert.equal((await registered.json()).user, undefined, 'Signup must not expose an account or create a session')
  const owner = await services.database.user.findFirstOrThrow({ where: method === 'username' ? { username } : { email } })
  owners.push(owner.id)
  await page.getByRole('button', { name: 'Back to sign in', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Back to sign in', exact: true }).click()
  return owner.id
}

async function journey(name, browserType) {
  const browser = await browserType.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 980 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const run = randomUUID().slice(0, 8)
  const username = `ui-${name}-${run}`
  const email = `identity-${name}-${run}@swaybound.test`
  const original = 'Fictional-Identity-734!'
  const changed = 'Fictional-Changed-734!'
  const recovered = 'Fictional-Recovered-734!'
  try {
    await page.goto(config.webOrigin)
    await page.getByRole('heading', { name: 'Welcome back.', exact: true }).waitFor()
    await page.screenshot({ path: join(evidence, `${name}-simplified-login.png`), fullPage: true })
    const mailBefore = (await services.mail.list()).length
    const ownerId = await registration(page, 'username', `${name} username author`, username, null, original)
    assert.equal((await services.mail.list()).length, mailBefore, 'Username-only signup must not capture synthetic email')
    await signIn(page, username.toUpperCase(), original)
    const usernameAccount = await me(context)
    assert.equal(usernameAccount.id, ownerId)
    assert.equal(usernameAccount.email, null)
    assert.equal(usernameAccount.emailVerified, false)
    const saved = await context.request.post(`${config.authUrl}/api/v1/drafts`, { headers: { origin: config.webOrigin, 'x-swaybound-account': ownerId }, data: { requestId: randomUUID(), document: { ...document, title: 'Identity changes retain this stage' } } })
    assert.equal(saved.status(), 201)
    const draftId = (await saved.json()).id
    await openSettings(page)
    await page.getByText('Password recovery needs a verified email. You can add one below.', { exact: true }).waitFor()
    await page.screenshot({ path: join(evidence, `${name}-username-only-settings.png`), fullPage: true })
    const usernameForm = page.getByRole('form', { name: 'Update username', exact: true })
    await usernameForm.getByRole('textbox', { name: 'Username', exact: true }).fill(`${username}-new`)
    await usernameForm.getByLabel('Current password', { exact: true }).fill('Wrong-current-734!')
    await resetCounters()
    await usernameForm.getByRole('button', { name: 'Save username', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: 'The current password is incorrect' }).waitFor()
    assert.equal((await me(context)).username, username)
    await usernameForm.getByLabel('Current password', { exact: true }).fill(original)
    await usernameForm.getByRole('button', { name: 'Save username', exact: true }).click()
    await page.getByRole('status').filter({ hasText: 'Username updated.' }).waitFor()
    assert.equal((await me(context)).id, ownerId)
    const emailForm = page.getByRole('form', { name: 'Update email', exact: true })
    await emailForm.getByRole('textbox', { name: 'New email address', exact: true }).fill(email)
    await emailForm.getByLabel('Current password', { exact: true }).fill(original)
    await resetCounters()
    await emailForm.getByRole('button', { name: 'Send verification link', exact: true }).click()
    await page.getByRole('status').filter({ hasText: 'Waiting for verification:' }).waitFor()
    const pending = await me(context)
    assert.equal(pending.email, null)
    assert.equal(pending.pendingEmail, email)
    const confirmation = await latestMail(email, 'Confirm your Swaybound email change')
    await page.goto(confirmation.url)
    await page.getByRole('heading', { name: 'Welcome back.', exact: true }).waitFor()
    await signIn(page, `${username}-new`, original)
    const linked = await me(context)
    assert.equal(linked.id, ownerId)
    assert.equal(linked.email, email)
    assert.equal(linked.emailVerified, true)
    assert.equal(linked.pendingEmail, null)
    const kept = await context.request.get(`${config.authUrl}/api/v1/drafts/${draftId}`, { headers: { origin: config.webOrigin, 'x-swaybound-account': ownerId } })
    assert.equal(kept.status(), 200)
    assert.equal((await kept.json()).document.title, 'Identity changes retain this stage')
    const passwordForm = page.getByRole('form', { name: 'Update password', exact: true })
    await passwordForm.getByLabel('Current password', { exact: true }).fill(original)
    await passwordForm.getByLabel('New password', { exact: true }).fill(changed)
    await passwordForm.getByLabel('Confirm password', { exact: true }).fill(changed)
    await passwordForm.getByRole('button', { name: 'Update password', exact: true }).click()
    await page.getByRole('status').filter({ hasText: 'Password updated.' }).waitFor()
    await signOut(page)
    await signIn(page, `${username}-new`, original, 401)
    await signIn(page, `${username}-new`, changed)
    await signOut(page)
    await signIn(page, email, changed)
    assert.equal((await me(context)).id, ownerId)
    await signOut(page)
    await page.getByRole('button', { name: 'Forgot password?', exact: true }).click()
    await page.getByRole('textbox', { name: 'Email address', exact: true }).fill(email)
    await resetCounters()
    await page.getByRole('button', { name: /^Send recovery link/ }).click()
    await page.getByRole('status').filter({ hasText: 'Request accepted.' }).waitFor()
    const recovery = await latestMail(email, 'Reset your Swaybound password')
    await page.goto(recovery.url)
    await page.getByRole('heading', { name: 'A fresh beginning.', exact: true }).waitFor()
    await page.locator('input[name="password"]').fill(recovered)
    await page.locator('input[name="confirmPassword"]').fill(recovered)
    await page.getByRole('button', { name: /^Update password/ }).click()
    await page.getByRole('heading', { name: 'Welcome back.', exact: true }).waitFor()
    await signIn(page, email, recovered)
    await openSettings(page)
    assert.equal((await me(context)).id, ownerId)
    await page.screenshot({ path: join(evidence, `${name}-verified-recovered-settings.png`), fullPage: true })
    await page.setViewportSize({ width: 390, height: 844 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.screenshot({ path: join(evidence, `${name}-settings-390.png`), fullPage: true })
    await page.setViewportSize({ width: 1440, height: 980 })
    await signOut(page)

    for (const method of ['email', 'both']) {
      const caseEmail = `${method}-${name}-${run}@swaybound.test`
      const caseUsername = `${method}-${name}-${run}`
      const id = await registration(page, method, `${name} ${method} author`, caseUsername, caseEmail, original)
      await signIn(page, method === 'email' ? caseEmail : caseUsername, original, 403)
      const verification = await latestMail(caseEmail, 'Verify your Swaybound email')
      const verified = await context.request.get(verification.url, { maxRedirects: 0 })
      assert.ok([200, 302].includes(verified.status()))
      await signIn(page, method === 'email' ? caseEmail : caseUsername, original)
      assert.equal((await me(context)).id, id)
      await openSettings(page)
      if (method === 'email') {
        const form = page.getByRole('form', { name: 'Update username', exact: true })
        await form.getByRole('textbox', { name: 'Username', exact: true }).fill(caseUsername)
        await form.getByLabel('Current password', { exact: true }).fill(original)
        await resetCounters()
        await form.getByRole('button', { name: 'Save username', exact: true }).click()
        await page.getByRole('status').filter({ hasText: 'Username updated.' }).waitFor()
        await signOut(page)
        await signIn(page, caseUsername, original)
        assert.equal((await me(context)).id, id)
      }
      await signOut(page)
      await signIn(page, caseEmail, original)
      assert.equal((await me(context)).id, id)
      await signOut(page)
    }
    assert.deepEqual(errors, [], 'No uncaught browser errors')
    results.push({ browser: name, threeRegistrationMethods: true, usernameAndEmailLogin: true, usernameOnlyPrivateDraft: true, wrongCurrentPasswordRejected: true, addAndVerifyEmail: true, stableOwnerAndDraft: true, changeUsername: true, changePassword: true, capturedEmailRecovery: true, settings390NoOverflow: true, uncaughtErrors: 0 })
    console.log(`${name}: three registrations, both login identifiers, account edits, private draft retention and captured-mail recovery passed`)
  } finally { await context.close(); await browser.close() }
}

try {
  await mkdir(evidence, { recursive: true })
  await app.listen({ host: config.host, port: config.port })
  process.env.VITE_API_ORIGIN = config.authUrl
  vite = await createServer({ root: webRoot, logLevel: 'error', server: { host: '127.0.0.1', port: 5194, strictPort: true } })
  await vite.listen()
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) await journey(name, type)
  await writeFile(join(evidence, 'browser-results.json'), JSON.stringify({ capturedAt: new Date().toISOString(), database: 'dedicated swaybound_test', rateCounters: 'only named local auth paths reset between UI steps; rate limiting tested independently', results }, null, 2) + '\n')
} finally {
  await vite?.close()
  await app.close()
  try { if (owners.length) await services.database.user.deleteMany({ where: { id: { in: owners } } }); await resetCounters() }
  finally { await services.database.$disconnect(); await rm(mailbox, { recursive: true, force: true }) }
}
