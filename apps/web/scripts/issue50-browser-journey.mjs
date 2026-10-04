import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { loadLocalEnvironment, readConfig } from '../../api/dist/config.js'
import { buildApp } from '../../api/dist/app.js'
import { createServices } from '../../api/dist/services.js'
import { preparePlayAction, waitForPlayableRuntime } from './issue50-browser-utils.mjs'
import { retainedFixtureDocument } from './retained-browser-fixture.mjs'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const webRoot = fileURLToPath(new URL('..', import.meta.url))
const document = retainedFixtureDocument(JSON.parse(await readFile(new URL('../../../docs/evidence/2026-09-08-editor/authored-map.v2.json', import.meta.url), 'utf8')))
const importFile = { name: 'retained-authored-map.v2.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(document)) }
const evidence = process.env.ISSUE50_EVIDENCE_DIRECTORY ?? join(root, 'docs/evidence/2026-09-29-issue50')
loadLocalEnvironment()
const databaseUrl = new URL(process.env.TEST_DATABASE_URL ?? '')
assert.equal(databaseUrl.hostname, '127.0.0.1')
assert.equal(databaseUrl.pathname, '/swaybound_test', 'Use only the dedicated test database')
const mailDirectory = await mkdtemp(join(tmpdir(), 'swaybound-issue50-'))
const apiPort = process.env.ISSUE50_API_PORT ?? '3001'
const config = readConfig({ ...process.env, DATABASE_URL: databaseUrl.href, PORT: apiPort, BETTER_AUTH_URL: `http://127.0.0.1:${apiPort}`, BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'), PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'), LOCAL_MAIL_DIRECTORY: mailDirectory, ADMIN_USER_IDS: '' })
const administrators = new Set()
const services = createServices({ ...config, adminUserIds: administrators })
const app = buildApp({}, services)
const run = randomUUID()
const emails = []
let vite

async function request(client, path, body, method = body === undefined ? 'GET' : 'POST', expected = 200) {
  const response = await fetch(new URL(path, config.authUrl), { method, redirect: 'manual', headers: { origin: config.webOrigin, 'content-type': 'application/json', ...(client?.cookie ? { cookie: client.cookie, 'x-swaybound-account': client.id } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
  if (response.status !== expected) throw new Error(`${method} ${path}: expected ${expected}, received ${response.status}: ${await response.text()}`)
  return response
}
async function register(name) {
  const email = `${name}-${run}@swaybound.test`; emails.push(email)
  const password = `Ab1!${randomBytes(24).toString('base64url')}`
  const signup = await request(null, '/api/auth/sign-up/email', { name, email, password })
  const client = { id: (await signup.json()).user.id, email, password, cookie: '' }
  await services.mail.flush()
  const mail = (await services.mail.list()).find(item => item.to === email)
  assert.ok(mail, 'A real captured verification message is required')
  const verified = await fetch(mail.url, { redirect: 'manual' })
  assert.ok([200, 302].includes(verified.status))
  const login = await request(null, '/api/auth/sign-in/email', { email, password })
  client.cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  return client
}
async function signIn(page, client) {
  let status = 'no response observed'
  let requests = 0, navigations = 0
  const isSignIn = request => request.url().endsWith('/api/auth/sign-in/identity') && request.method() === 'POST'
  const recordRequest = request => { if (isSignIn(request)) requests++ }
  const recordNavigation = frame => { if (frame === page.mainFrame()) navigations++ }
  const recordSignIn = response => {
    if (isSignIn(response.request())) status = response.status()
  }
  page.on('request', recordRequest)
  page.on('framenavigated', recordNavigation)
  page.on('response', recordSignIn)
  try {
    await page.goto(config.webOrigin)
    await page.getByLabel('Username or email').fill(client.email)
    await page.locator('input[name="password"]').fill(client.password)
    await page.getByRole('button', { name: /Sign in/ }).click()
    await page.getByRole('heading', { name: 'A little wander. A world of your own.', exact: true }).waitFor()
    await page.getByRole('link', { name: 'My stages', exact: true }).click()
    await page.getByRole('button', { name: /Create stage/ }).waitFor({ timeout: 10000 })
    assert.equal(status, 200, 'The stage collection must follow a successful identity sign-in')
  } catch (cause) {
    const formState = await page.locator('form').evaluateAll(forms => forms.map(form => ({
      valid: form.checkValidity(),
      fields: [...form.elements].filter(element => element.tagName === 'INPUT').map(element => ({ name: element.name, empty: element.value.length === 0, valid: element.validity.valid })),
    })))
    throw new Error(`Sign-in did not open the stage collection (HTTP ${status}; requests=${requests}; navigations=${navigations}; forms=${JSON.stringify(formState)}): ${(await page.locator('body').innerText()).slice(0, 1000)}`, { cause })
  } finally {
    page.off('request', recordRequest)
    page.off('framenavigated', recordNavigation)
    page.off('response', recordSignIn)
  }
}
async function rejectBlockedRuntime(browser, client) {
  // Isolate this negative check so a cached runtime cannot conceal a failed load.
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  try {
    const page = await context.newPage()
    let blocked = false
    await page.route('**/desktop-playtest/runtime.js', route => { blocked = true; return route.abort() })
    await signIn(page, client)
    await page.getByLabel('Name a new stage').fill('Blocked runtime fixture')
    await page.getByRole('button', { name: /Create stage/ }).click()
    await page.getByRole('button', { name: 'Save draft' }).waitFor()
    await page.getByLabel('Import level JSON').setInputFiles(importFile)
    await page.getByText('Imported as an editable V2 document.').waitFor()
    await (await preparePlayAction(page)).click()
    await assert.rejects(waitForPlayableRuntime(page), /Desktop playtest failed:.*could not load/)
    assert.equal(blocked, true, 'The runtime request must actually have been blocked')
  } finally { await context.close() }
}
async function journey(browserType, name) {
  const browser = await browserType.launch({ headless: true })
  const authorContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
  const moderatorContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const authorPage = await authorContext.newPage()
  const moderatorPage = await moderatorContext.newPage()
  const errors = []
  for (const page of [authorPage, moderatorPage]) page.on('pageerror', error => errors.push(error.message))
  try {
    const author = await register(`issue50-${name}-author`)
    await rejectBlockedRuntime(browser, author)
    console.log(`${name}: blocked desktop runtime correctly rejected`)
    const moderator = await register(`issue50-${name}-moderator`)
    administrators.add(moderator.id)
    await request(author, '/api/v1/author-profile', { expectedRevision: 0, displayName: `${name} journey author`, bio: 'Disposable integration fixture.' }, 'PUT')
    await signIn(authorPage, author)
    await authorPage.getByLabel('Name a new stage').fill(`${name} fixed journey`)
    const createdResponse = authorPage.waitForResponse(response => response.url().endsWith('/api/v1/drafts') && response.request().method() === 'POST')
    await authorPage.getByRole('button', { name: /Create stage/ }).click()
    const draft = await (await createdResponse).json()
    await authorPage.getByRole('button', { name: 'Save draft' }).waitFor()

    // Import a known playable map through the editor, then make a visible component edit.
    await authorPage.getByLabel('Import level JSON').setInputFiles(importFile)
    await authorPage.getByText('Imported as an editable V2 document.').waitFor()
    await authorPage.getByPlaceholder('Search palette…').fill('Folded wind')
    await authorPage.getByRole('button', { name: /^Folded wind/ }).click()
    const canvas = authorPage.locator('.stage-column canvas').first()
    await canvas.click({ position: { x: 500, y: 125 } })
    await authorPage.getByPlaceholder('Search palette…').fill('')
    await authorPage.locator('.resize-panel > summary').click()
    await authorPage.locator('.resize-advanced > summary').click()
    await authorPage.getByLabel('Map columns').fill('34')
    await authorPage.getByRole('button', { name: 'Preview size' }).click()
    await authorPage.locator('.resize-analysis').getByText(/^Proposed boundary:.*34 × 18 cells\.$/).waitFor()
    await authorPage.getByRole('button', { name: 'Apply resize' }).click()
    await authorPage.getByText('Current map: 34 × 18.').waitFor()
    await authorPage.getByRole('button', { name: 'Save draft' }).click()
    await authorPage.getByText('Saved · revision 2', { exact: true }).waitFor()
    const saved = await (await request(author, `/api/v1/drafts/${draft.id}`)).json()
    assert.equal(saved.revision, 2)
    assert.equal(saved.document.dimensions.width, 34)
    assert.ok(saved.document.entities.length >= 3, 'Palette placement must persist with the playable map')
    await authorPage.screenshot({ path: join(evidence, `${name}-working-draft.png`), fullPage: true })

    await (await preparePlayAction(authorPage)).click()
    await waitForPlayableRuntime(authorPage)
    await authorPage.screenshot({ path: join(evidence, `${name}-browser-playtest.png`), fullPage: true })
    await authorPage.getByRole('button', { name: 'Return to editor', exact: true }).click()
    await (await preparePlayAction(authorPage, 'phone')).click()
    const playtestResponse = authorPage.waitForResponse(response => response.url().endsWith('/api/v1/playtest-sessions') && response.request().method() === 'POST')
    await authorPage.getByRole('button', { name: 'Create playtest' }).click()
    await authorPage.getByRole('button', { name: 'Create phone playtest', exact: true }).click()
    const createdPlaytest = await (await playtestResponse).json()
    await authorPage.getByLabel('Playtest PIN').waitFor()
    await authorPage.getByText('Tested saved revision 2').waitFor()
    const sessions = await (await request(author, `/api/v1/drafts/${draft.id}/playtest-sessions`)).json()
    const snapshot = sessions.sessions[0].snapshot
    assert.equal(snapshot.draftRevision, 2)
    const resolved = await (await request(null, '/api/v1/playtest-sessions/resolve', { pin: createdPlaytest.access.pin })).json()
    const report = { clientResultId: randomUUID(), snapshotId: snapshot.id, contentHash: snapshot.contentHash, rulesVersion: snapshot.rulesVersion, outcome: 'passed', attempts: 1, durationMs: 16800, inputUsage: { movement: ['tapHold'], world: [{ source: 'tiltX', origins: ['synthetic'] }] } }
    const reported = await fetch(`${config.authUrl}/api/v1/playtest-sessions/${sessions.sessions[0].id}/results`, { method: 'POST', headers: { origin: config.webOrigin, 'content-type': 'application/json', authorization: `Bearer ${resolved.resultGrant.token}` }, body: JSON.stringify(report) })
    assert.equal(reported.status, 201, 'The deliberately synthetic protocol report must be accepted for the exact snapshot')
    await authorPage.getByRole('button', { name: 'Refresh results' }).click()
    await authorPage.getByText('Client-reported pass').waitFor()
    // Keep disposable access credentials out of committed screenshots.
    await authorPage.addStyleTag({ content: '.playtest-code { visibility: hidden !important }' })
    await authorPage.screenshot({ path: join(evidence, `${name}-fixed-phone-snapshot.png`), fullPage: true })
    await authorPage.getByRole('button', { name: 'Close playtest' }).click()

    await authorPage.getByRole('button', { name: 'Publish' }).click()
    await authorPage.getByLabel('Stage description').fill('A fixed journey reviewed from another account.')
    await authorPage.getByRole('button', { name: 'Submit saved revision 2' }).click()
    await authorPage.getByText('Submission version 1 is pending.').waitFor()
    const history = await (await request(author, `/api/v1/author/publications/${(await (await request(author, `/api/v1/drafts/${draft.id}/publication`)).json()).publication.id}/submissions`)).json()
    const submission = history.items[0]
    assert.equal(submission.snapshot.draftRevision, 2)
    await authorPage.screenshot({ path: join(evidence, `${name}-fixed-submission.png`), fullPage: true })

    await signIn(moderatorPage, moderator)
    await moderatorPage.goto(`${config.webOrigin}/community/review/${submission.id}`)
    await moderatorPage.getByRole('heading', { name: saved.document.title }).waitFor()
    await moderatorPage.getByRole('button', { name: 'Approve version 1' }).click()
    await moderatorPage.getByRole('link', { name: /Open approved version/ }).waitFor()
    await moderatorPage.getByRole('link', { name: /Open approved version/ }).click()
    await moderatorPage.getByText('Approved version 1 ·', { exact: false }).waitFor()
    const publicBefore = await (await request(null, `/api/v1/community/publications/${history.publication.id}/versions/1`)).json()
    await moderatorPage.screenshot({ path: join(evidence, `${name}-approved-version.png`), fullPage: true })

    await authorPage.getByRole('button', { name: 'Close Publish your stage' }).click()
    await authorPage.getByLabel('Level title').fill(`${name} later draft edit`)
    await authorPage.getByLabel('Level title').press('Tab')
    await authorPage.getByRole('button', { name: 'Save draft' }).click()
    await authorPage.getByText('Saved · revision 3', { exact: true }).waitFor()
    const detail = await (await request(author, `/api/v1/playtest-sessions/${sessions.sessions[0].id}`)).json()
    assert.equal(detail.currentDraftRevision, 3)
    assert.equal(detail.session.snapshot.contentHash, snapshot.contentHash)
    assert.equal(detail.results.length, 1)
    assert.equal(detail.results[0].snapshotId, snapshot.id)
    assert.equal(detail.results[0].clientClaimed, true)
    await (await preparePlayAction(authorPage, 'phone')).click()
    await authorPage.getByText('A newer saved draft exists (revision 3).').waitFor()
    await authorPage.getByText('Client-reported pass').waitFor()
    await authorPage.screenshot({ path: join(evidence, `${name}-result-after-draft-edit.png`), fullPage: true })
    await authorPage.getByRole('button', { name: 'Close playtest' }).click()
    assert.deepEqual(await (await request(author, `/api/v1/community/publications/${history.publication.id}/versions/1`)).json(), publicBefore)
    assert.deepEqual(errors, [], `${name}: browser errors`)
    console.log(`${name}: real browser authoring, rendered desktop runtime, fixed snapshot with synthetic client report, independent review and immutable public version passed`)
  } finally {
    await authorContext.close(); await moderatorContext.close(); await browser.close()
  }
}

try {
  await mkdir(evidence, { recursive: true })
  await app.listen({ host: config.host, port: config.port })
  vite = await createServer({ root: webRoot, logLevel: 'error', define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(config.authUrl) }, server: { host: '127.0.0.1', port: Number(new URL(config.webOrigin).port || '80'), strictPort: true } })
  await vite.listen()
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    // This database is dedicated to test runs; previous runs can leave auth throttling rows.
    await services.database.rateLimit.deleteMany()
    await journey(type, name)
  }
} finally {
  await vite?.close()
  try { await services.database.user.deleteMany({ where: { email: { in: emails } } }) }
  finally { await app.close(); await rm(mailDirectory, { recursive: true, force: true }) }
}
