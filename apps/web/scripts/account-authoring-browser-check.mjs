import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { canonicalJson, parseLevelV2 } from '../../../packages/contracts/dist/index.js'
import { loadLocalEnvironment, readConfig } from '../../api/dist/config.js'
import { buildApp } from '../../api/dist/app.js'
import { createServices } from '../../api/dist/services.js'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const webRoot = fileURLToPath(new URL('..', import.meta.url))
const evidence = process.env.EVIDENCE_DIR ?? join(root, 'docs/evidence/2026-10-01-flexible-identity/account-authoring')
const legacyPrefix = 'swaybound:recovery:local:workshop:'
loadLocalEnvironment()
const databaseUrl = new URL(process.env.TEST_DATABASE_URL ?? '')
assert.equal(databaseUrl.hostname, '127.0.0.1')
assert.equal(databaseUrl.pathname, '/swaybound_test', 'Use only the dedicated test database')
const mailDirectory = await mkdtemp(join(tmpdir(), 'swaybound-account-authoring-'))
const apiPort = '3005', webPort = 5188
const config = readConfig({ ...process.env, DATABASE_URL: databaseUrl.href, PORT: apiPort, BETTER_AUTH_URL: `http://127.0.0.1:${apiPort}`, WEB_ORIGIN: `http://127.0.0.1:${webPort}`, BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'), PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'), LOCAL_MAIL_DIRECTORY: mailDirectory, ADMIN_USER_IDS: '' })
const services = createServices(config)
const app = buildApp({}, services)
const emails = []
let vite
const document = parseLevelV2(JSON.parse(await readFile(join(root, 'docs/evidence/2026-09-08-editor/authored-map.v2.json'), 'utf8')))
document.title = 'Previous browser idea'
const copies = [0, 1].map(generation => canonicalJson({ version: 1, owner: 'local', project: 'workshop', generation, savedAt: 100 + generation, baseRevision: null, document: { ...document, title: generation ? document.title : 'Earlier browser idea' } }))

async function journey(browserType, name) {
  const browser = await browserType.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const email = `authoring-${name}-${randomUUID()}@swaybound.test`
  const password = 'Fictional-authoring-734!'
  emails.push(email)
  async function originals() { return page.evaluate(prefix => [0, 1].map(slot => localStorage.getItem(`${prefix}${slot}`)), legacyPrefix) }
  async function drafts() {
    const response = await context.request.get(`${config.authUrl}/api/v1/drafts`, { headers: { origin: config.webOrigin, 'x-swaybound-account': account.id } })
    assert.equal(response.status(), 200)
    return (await response.json()).drafts
  }
  let account
  try {
    await page.goto(config.webOrigin)
    await page.getByRole('heading', { name: 'Welcome back.' }).waitFor()
    await page.evaluate(({ prefix, copies }) => copies.forEach((copy, slot) => localStorage.setItem(`${prefix}${slot}`, copy)), { prefix: legacyPrefix, copies })
    await page.reload()
    await page.getByRole('heading', { name: 'Welcome back.' }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Export previous draft JSON' }).count(), 0)
    assert.equal(await page.getByRole('button', { name: /sketchbook/i }).count(), 0)
    assert.equal(await page.getByRole('button', { name: 'Import into this account' }).count(), 0)
    assert.deepEqual(await originals(), copies)
    await page.screenshot({ path: join(evidence, `${name}-signed-out-preserved.png`), fullPage: true })

    await page.getByRole('button', { name: 'Create an account' }).click()
    await page.getByLabel('Your name').fill(`${name} author`)
    await page.getByLabel('Email address').fill(email)
    await page.locator('input[name="password"]').fill(password)
    const confirmation = page.locator('input[name="confirmPassword"]')
    if (await confirmation.count()) await confirmation.fill(password)
    const registered = page.waitForResponse(response => new URL(response.url()).pathname === '/api/auth/sign-up/identity')
    await page.getByRole('button', { name: /Create account/ }).click()
    const signup = await registered
    assert.equal(signup.status(), 200)
    assert.equal((await signup.json()).status, true)
    account = await services.database.user.findUnique({ where: { email } })
    assert.ok(account, 'The fictional test registration must persist an account')
    await page.getByRole('heading', { name: 'Check your email inbox.' }).waitFor()
    await services.mail.flush()
    const verification = (await services.mail.list()).find(mail => mail.to === email)
    assert.ok(verification, 'Registration must produce a captured local message')
    // Tokens stay in memory and are never written into evidence or logs.
    const verified = await context.request.get(verification.url, { maxRedirects: 0 })
    assert.ok([200, 302].includes(verified.status()))
    await page.getByRole('button', { name: 'Back to sign in' }).click()
    await page.locator('input[name="password"]').fill(password)
    await page.getByRole('button', { name: /Sign in/ }).click()
    await page.getByRole('button', { name: 'Import into this account' }).waitFor()
    const downloaded = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export previous draft JSON' }).click()
    const download = await downloaded
    assert.deepEqual(parseLevelV2(JSON.parse(await readFile(await download.path(), 'utf8'))), document)
    assert.deepEqual(await originals(), copies)
    assert.equal((await drafts()).length, 0, 'Signing in must not silently assign anonymous work')
    await page.getByRole('button', { name: 'Import into this account' }).click()
    await page.getByRole('button', { name: 'Cancel import' }).click()
    assert.equal((await drafts()).length, 0)
    assert.deepEqual(await originals(), copies)
    await page.getByRole('button', { name: 'Import into this account' }).click()
    await page.screenshot({ path: join(evidence, `${name}-confirm-import.png`), fullPage: true })
    await page.getByRole('button', { name: 'Confirm import' }).click()
    await page.getByRole('textbox', { name: 'Level title' }).waitFor()
    assert.equal(await page.getByRole('textbox', { name: 'Level title' }).inputValue(), document.title)
    assert.deepEqual(await originals(), copies)
    const imported = await drafts()
    assert.equal(imported.length, 1)
    assert.equal(imported[0].revision, 1)
    const get = await context.request.get(`${config.authUrl}/api/v1/drafts/${imported[0].id}`, { headers: { origin: config.webOrigin, 'x-swaybound-account': account.id } })
    assert.deepEqual((await get.json()).document, document)
    await page.getByRole('textbox', { name: 'Level title' }).fill('Account-owned revision')
    const saved = page.waitForResponse(response => new URL(response.url()).pathname === `/api/v1/drafts/${imported[0].id}` && response.request().method() === 'PUT')
    await page.getByRole('button', { name: /^Save (to database|draft)$/ }).click()
    assert.equal((await saved).status(), 200)
    await page.reload()
    // Project deep links (Issue #84) reopen the same map on refresh.
    assert.equal(new URL(page.url()).pathname, `/projects/${imported[0].id}`)
    await page.getByRole('textbox', { name: 'Level title' }).waitFor()
    assert.equal(await page.getByRole('textbox', { name: 'Level title' }).inputValue(), 'Account-owned revision')
    await page.screenshot({ path: join(evidence, `${name}-saved-account-stage.png`), fullPage: true })
    await page.getByRole('button', { name: /My stages/ }).click()
    await page.getByRole('button', { name: 'Open imported stage' }).click()
    await page.getByRole('button', { name: 'Confirm open' }).click()
    await page.getByRole('textbox', { name: 'Level title' }).waitFor()
    assert.equal((await drafts()).length, 1, 'Opening an acknowledged import must not duplicate it')
    assert.deepEqual(await originals(), copies)
    assert.deepEqual(errors, [])
    console.log(`${name}: signed-out preservation, signed-in export, explicit owner import, cancellation, persistence, reload and deduplicated opening passed`)
  } finally { await context.close(); await browser.close() }
}

try {
  await mkdir(evidence, { recursive: true })
  await app.listen({ host: config.host, port: config.port })
  process.env.VITE_API_ORIGIN = config.authUrl
  vite = await createServer({ root: webRoot, logLevel: 'error', server: { host: '127.0.0.1', port: webPort, strictPort: true } })
  await vite.listen()
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) await journey(type, name)
} finally {
  await vite?.close()
  await app.close()
  try { if (emails.length) await services.database.user.deleteMany({ where: { email: { in: emails } } }) }
  finally { await services.database.$disconnect(); await rm(mailDirectory, { recursive: true, force: true }) }
}
