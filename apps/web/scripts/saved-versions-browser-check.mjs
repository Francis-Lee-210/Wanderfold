// Real W05 acceptance against a migrated, compiled feature checkout.
// Run only after applying W05 and migrating the dedicated loopback test database.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(process.env.SWAYBOUND_PROJECT_ROOT ?? process.cwd())
const require = createRequire(join(root, 'package.json'))
const { chromium, webkit } = require('playwright')
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const fromRoot = path => import(pathToFileURL(join(root, path)).href)
const { canonicalJson, parseLevelV2 } = await fromRoot('packages/contracts/dist/index.js')
const { loadLocalEnvironment, readConfig } = await fromRoot('apps/api/dist/config.js')
const { buildApp } = await fromRoot('apps/api/dist/app.js')
const { createServices } = await fromRoot('apps/api/dist/services.js')
const { waitForPlayableRuntime } = await fromRoot('apps/web/scripts/issue50-browser-utils.mjs')
const evidence = resolve(process.env.SAVED_VERSIONS_EVIDENCE_DIRECTORY ?? join(root, 'docs/evidence/2026-10-01-saved-versions'))
const fixture = parseLevelV2(JSON.parse(await readFile(join(root,
  'docs/evidence/2026-09-08-editor/authored-map.v2.json'), 'utf8')), 'playable')

loadLocalEnvironment()
let databaseUrl
try { databaseUrl = new URL(process.env.TEST_DATABASE_URL ?? '') }
catch { throw new Error('Set TEST_DATABASE_URL to the dedicated loopback swaybound_test database') }
assert.ok(['postgresql:', 'postgres:'].includes(databaseUrl.protocol), 'Use PostgreSQL')
assert.equal(databaseUrl.hostname, '127.0.0.1', 'Database must use the explicit loopback host')
assert.equal(databaseUrl.pathname, '/swaybound_test', 'Use only the dedicated test database')
const mailDirectory = await mkdtemp(join(tmpdir(), 'swaybound-saved-versions-'))
const config = readConfig({
  ...process.env, HOST: '127.0.0.1', DATABASE_URL: databaseUrl.href,
  PORT: '3006', BETTER_AUTH_URL: 'http://127.0.0.1:3006', WEB_ORIGIN: 'http://127.0.0.1:5190',
  BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'),
  PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'),
  LOCAL_MAIL_DIRECTORY: mailDirectory, ADMIN_USER_IDS: '',
})
const services = createServices(config)
const app = buildApp({ logger: false }, services)
const emails = []
const results = []
let vite
let runFailure
const cleanupFailures = []

const hash = document => createHash('sha256').update(canonicalJson(document)).digest('hex')
function assertDraft(actual, expected, revision, id) {
  assert.equal(actual.id, id)
  assert.equal(actual.revision, revision)
  assert.equal(actual.schemaVersion, expected.schemaVersion)
  assert.equal(actual.title, expected.title)
  assert.deepEqual(actual.document, expected)
  assert.equal(actual.contentHash, hash(expected))
}
function assertVersion(actual, expected, { draftId, name, notes, revision }) {
  assert.equal(actual.draftId, draftId)
  assert.equal(actual.name, name)
  assert.equal(actual.notes, notes)
  assert.equal(actual.draftTitle, expected.title)
  assert.equal(actual.schemaVersion, expected.schemaVersion)
  assert.equal(actual.sourceRevision, revision)
  assert.deepEqual(actual.document, expected)
  assert.equal(actual.contentHash, hash(expected))
  assert.ok(Number.isFinite(Date.parse(actual.createdAt)), 'A fixed version needs an honest timestamp')
}
function changedDocument(document, title, tile) {
  const result = structuredClone(document)
  result.title = title
  // A remote upper corner changes geometry without obstructing spawn or exit.
  result.terrain[tile] = result.terrain[tile] === 'solid' ? 'empty' : 'solid'
  return parseLevelV2(result, 'playable')
}
async function journey(browserType, name) {
  const browser = await browserType.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 },
    acceptDownloads: true, locale: 'en-NZ', timezoneId: 'Pacific/Auckland' })
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
  // This local exercise must not visit or submit anything to an external host.
  await context.route(/^https?:\/\//, route => {
    if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue()
    return route.abort('blockedbyclient')
  })
  const email = `versions-${name}-${randomUUID()}@swaybound.test`
  const password = 'Fictional-versions-734!'
  emails.push(email)
  let account
  let restoreRequests = 0
  page.on('request', request => {
    if (request.method() === 'POST' && /\/saved-versions\/[^/]+\/restore$/.test(new URL(request.url()).pathname)) restoreRequests++
  })
  const headers = () => ({ origin: config.webOrigin, 'x-swaybound-account': account.id })
  async function get(path) {
    const response = await context.request.get(`${config.authUrl}${path}`, { headers: headers() })
    assert.equal(response.status(), 200, `GET ${path}`)
    return response.json()
  }
  const draft = id => get(`/api/v1/drafts/${id}`)
  const version = (id, versionId) => get(`/api/v1/drafts/${id}/saved-versions/${versionId}`)
  const history = id => get(`/api/v1/drafts/${id}/saved-versions?limit=20`)
  const responseFor = (method, path) => page.waitForResponse(response =>
    response.request().method() === method && new URL(response.url()).pathname === path)
  async function screenshot(label) {
    await page.screenshot({ path: join(evidence, `${name}-${label}.png`), fullPage: true })
  }
  const titleInput = () => page.getByRole('textbox', { name: 'Level title' })
  async function titleIs(title) {
    await titleInput().waitFor()
    await page.waitForFunction(expected =>
      document.querySelector('.document-heading input')?.value === expected, title)
  }
  async function importMap(document) {
    await page.getByLabel('Import level JSON').setInputFiles({
      name: 'fictional-map.v2.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(document)),
    })
    await titleIs(document.title)
    await page.getByRole('status').filter({ hasText: 'Imported as an editable V2 document.' }).waitFor()
    await retainLegacyDocument(document)
  }
  async function retainLegacyDocument(document) {
    // Keep these historical fixtures byte-exact. The current editor upgrades
    // moving mechanisms as a separate undoable edit after import; undo only
    // that edit before testing immutable Saved Versions of the original map.
    if (document.entities.some(entity => entity.definitionVersion === 1 &&
      ['railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator'].includes(entity.kind))) {
      const undoUpgrade = page.getByRole('button', { name: /Undo/ })
      assert.equal(await undoUpgrade.getAttribute('title'), 'Update moving mechanisms')
      await undoUpgrade.click()
    }
  }
  async function exportMap() {
    if (!await page.getByRole('button', { name: 'Export JSON', exact: true }).isVisible()) {
      await page.locator('.editor-action-file > summary').click()
    }
    const downloading = page.waitForEvent('download')
    await page.getByRole('button', { name: /^Export JSON/ }).click()
    const download = await downloading
    const document = parseLevelV2(JSON.parse(await readFile(await download.path(), 'utf8')))
    const fileMenu = page.locator('.editor-action-file')
    if (await fileMenu.count() && await fileMenu.getAttribute('open') !== null) await fileMenu.locator('summary').click()
    return document
  }
  async function createStage(title) {
    await page.getByLabel('Name a new stage').fill(title)
    const creating = responseFor('POST', '/api/v1/drafts')
    await page.getByRole('button', { name: /^Create stage/ }).click()
    const response = await creating
    assert.equal(response.status(), 201)
    const created = await response.json()
    assert.equal(created.revision, 1)
    await titleIs(title)
    return created
  }
  async function saveDraft(id, document, revision) {
    const saving = responseFor('PUT', `/api/v1/drafts/${id}`)
    await page.getByRole('button', { name: 'Save draft', exact: true }).click()
    const response = await saving
    assert.equal(response.status(), 200)
    assertDraft(await response.json(), document, revision, id)
    assertDraft(await draft(id), document, revision, id)
    await page.waitForFunction(expected => {
      const status = document.querySelector('.project-bar .sync-message')
      return status?.classList.contains('is-ready') && status.textContent?.includes(String(expected))
    }, revision)
  }
  const panel = () => page.getByRole('dialog', { name: 'Saved Versions', exact: true })
  const preview = () => panel().locator('section[aria-label="Saved Version preview"]')
  const actions = () => panel().getByRole('region', { name: 'Saved Version actions', exact: true })
  const row = saved => panel().locator('section[aria-label="Version history"] li')
    .filter({ has: page.getByText(saved.name, { exact: true }) })
  async function openVersions() {
    await page.getByRole('button', { name: 'Saved Versions', exact: true }).click()
    await panel().waitFor()
    await panel().getByRole('button', { name: 'Refresh history', exact: true }).waitFor({ state: 'visible' })
    await page.waitForFunction(() => {
      const dialog = document.querySelector('[role="dialog"][aria-label="Saved Versions"]')
      return dialog && !dialog.querySelector('button[aria-label="Close Saved Versions"]')?.disabled
        && !Array.from(dialog.querySelectorAll('button')).find(button => button.textContent === 'Refresh history')?.disabled
    })
  }
  async function closeVersions() {
    await panel().getByRole('button', { name: 'Close Saved Versions', exact: true }).click()
    await panel().waitFor({ state: 'hidden' })
  }
  async function capture(id, document, revision, versionName, notes) {
    if (!await panel().getByLabel('Version name', { exact: true }).count()) {
      await panel().getByRole('button', { name: 'Save a named version', exact: true }).click()
    }
    await panel().getByLabel('Version name', { exact: true }).fill(versionName)
    await panel().getByLabel('Notes (optional)', { exact: true }).fill(notes)
    const saving = responseFor('POST', `/api/v1/drafts/${id}/saved-versions`)
    await panel().getByRole('button', { name: 'Save version', exact: true }).click()
    const response = await saving
    assert.equal(response.status(), 201)
    const saved = await response.json()
    assertVersion(saved, document, { draftId: id, name: versionName, notes, revision })
    await panel().getByText(`Saved “${saved.name}” from revision ${revision}. Later edits cannot change it.`, { exact: true }).waitFor()
    assert.deepEqual(await version(id, saved.id), saved)
    return saved
  }
  async function select(saved) {
    await row(saved).getByRole('button').click()
    await preview().getByRole('heading', { name: saved.name, exact: true }).waitFor()
    await preview().getByText(`From saved revision ${saved.sourceRevision} ·`, { exact: false }).waitFor()
    await preview().locator('.saved-version-identity code').first().evaluate((node, expected) => {
      if (node.textContent !== expected) throw new Error('Selected Saved Version identity changed')
    }, saved.id)
    const canvas = preview().getByRole('img', { name: `Fixed map preview: ${saved.draftTitle}. Drag or use arrow keys to pan.`, exact: true })
    await canvas.waitFor()
    await page.waitForFunction(label => {
      const canvas = Array.from(document.querySelectorAll('canvas')).find(element => element.getAttribute('aria-label') === label)
      if (!canvas?.width || !canvas.height) return false
      const pixels = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data
      return pixels && pixels.some((value, index) => index % 4 === 3 && value !== 0)
    }, await canvas.getAttribute('aria-label'))
  }
  async function thumbnail(saved) {
    const svg = row(saved).getByRole('img', { name: `Tile thumbnail: ${saved.name}`, exact: true })
    const geometry = await svg.evaluate(element => ({ viewBox: element.getAttribute('viewBox'),
      paths: Array.from(element.querySelectorAll('path')).map(path => path.getAttribute('d')),
      entities: Array.from(element.querySelectorAll('rect')).slice(1).map(rect =>
        ['x', 'y', 'width', 'height', 'fill'].map(key => rect.getAttribute(key))),
    }))
    const document = saved.document
    const width = document.dimensions.width
    assert.equal(geometry.viewBox, `0 0 ${width} ${document.dimensions.height}`)
    assert.deepEqual(geometry.paths, ['solid', 'oneWay'].map(kind => document.terrain.map((cell, index) =>
      cell === kind ? `M${index % width},${Math.floor(index / width)}h1v${kind === 'oneWay' ? '.3' : '1'}h-1z` : '').join('')))
    assert.deepEqual(geometry.entities, document.entities.map(entity => [
      String(entity.x), String(entity.y), String(entity.width ?? 1), String(entity.height ?? 1),
      entity.kind === 'playerSpawn' ? '#376cc6' : entity.kind === 'goal' ? '#d0a124'
        : entity.kind.startsWith('spike') ? '#a94c45' : '#786582',
    ]))
    const time = row(saved).locator('time')
    assert.equal(await time.getAttribute('datetime'), saved.createdAt)
    const timeText = (await time.innerText()).trim()
    assert.ok(timeText && !timeText.includes('Invalid Date'))
    await row(saved).getByText(`From revision ${saved.sourceRevision}`, { exact: true }).waitFor()
    if (saved.notes) await row(saved).getByText(saved.notes, { exact: true }).waitFor()
    return { geometry, timeText }
  }
  async function immutable(id, copies) {
    for (const saved of copies) assert.deepEqual(await version(id, saved.id), saved,
      'Fixed version document and every immutable metadata field must remain exact')
    const listed = await history(id)
    for (const saved of copies) {
      const metadata = listed.versions.find(item => item.id === saved.id)
      assert.ok(metadata)
      const { document: ignored, ...expected } = saved
      assert.ok(ignored)
      assert.deepEqual(metadata, expected)
    }
    return listed
  }
  async function restoreVersion(id, saved, expectedDocument, expectedRevision, buttonName) {
    const restoring = responseFor('POST', `/api/v1/drafts/${id}/saved-versions/${saved.id}/restore`)
    await actions().getByRole('button', { name: buttonName, exact: true }).click()
    const response = await restoring
    assert.equal(response.status(), 200)
    const result = await response.json()
    assert.equal(result.replayed, false)
    assertDraft(result.draft, expectedDocument, expectedRevision, id)
    await panel().waitFor({ state: 'hidden' })
    await titleIs(expectedDocument.title)
    assertDraft(await draft(id), expectedDocument, expectedRevision, id)
    await retainLegacyDocument(expectedDocument)
    assert.deepEqual(await exportMap(), expectedDocument)
    return result.draft
  }
  try {
    await page.goto(config.webOrigin)
    await page.getByRole('button', { name: 'Create an account', exact: true }).click()
    await page.getByLabel('Your name', { exact: true }).fill(`${name} version author`)
    await page.getByLabel('Email address', { exact: true }).fill(email)
    await page.locator('input[name="password"]').fill(password)
    const confirmation = page.locator('input[name="confirmPassword"]')
    if (await confirmation.count()) await confirmation.fill(password)
    const registering = responseFor('POST', '/api/auth/sign-up/identity')
    await page.getByRole('button', { name: /^Create account/ }).click()
    const registration = await registering
    assert.equal(registration.status(), 200)
    assert.equal((await registration.json()).status, true)
    account = await services.database.user.findUnique({ where: { email } })
    assert.ok(account, 'The fictional test registration must persist an account')
    await page.getByRole('heading', { name: 'Check your local inbox.', exact: true }).waitFor()
    await services.mail.flush()
    const verification = (await services.mail.list()).find(mail => mail.to === email)
    assert.ok(verification, 'Registration must produce a local captured message')
    // Never print or persist verification URLs, session cookies, passwords or secrets.
    assert.equal(new URL(verification.url).origin, config.authUrl)
    let verified
    try { verified = await context.request.get(verification.url, { maxRedirects: 0 }) }
    catch { throw new Error('The local verification request failed; token URL withheld') }
    assert.ok([200, 302].includes(verified.status()))
    await page.getByRole('button', { name: 'Back to sign in', exact: true }).click()
    await page.getByLabel('Username or email', { exact: true }).fill(email)
    await page.locator('input[name="password"]').fill(password)
    await page.getByRole('button', { name: /^Sign in/ }).click()
    await page.getByRole('link', { name: 'My stages', exact: true }).click()
    await page.getByRole('button', { name: /^Create stage/ }).waitFor()

    const initial = await createStage(`${name} version workshop`)
    const id = initial.id
    const documentV1 = structuredClone(fixture)
    documentV1.title = `${name} fixed map V1`
    await importMap(documentV1)
    await saveDraft(id, documentV1, 2)
    await openVersions()
    const v1 = await capture(id, documentV1, 2, `V1 playable ${name}`, 'Original route; keep this exact geometry.')
    await select(v1)
    const firstThumbnail = await thumbnail(v1)
    await screenshot('named-v1')
    await panel().getByRole('button', { name: 'Save a named version', exact: true }).click()
    await panel().getByLabel('Version name', { exact: true }).fill('Still composing')
    const versionHelp = panel().getByRole('button', { name: 'Help: Saved Versions', exact: true })
    await versionHelp.click()
    const guide = panel().getByRole('complementary', { name: 'Contextual guide' })
    await guide.getByRole('heading', { name: 'Keep your Working Draft', exact: true }).waitFor()
    await guide.getByRole('link', { name: /Open this chapter/ }).focus()
    await page.keyboard.press('Tab')
    assert.equal(await panel().evaluate(node => node.contains(document.activeElement)), true, 'Guide Tab stays inside the enclosing version dialog')
    await page.keyboard.press('Escape')
    await guide.waitFor({ state: 'detached' })
    assert.equal(await versionHelp.evaluate(node => node === document.activeElement), true)
    assert.equal(await panel().getByLabel('Version name', { exact: true }).inputValue(), 'Still composing')
    await select(v1)
    assert.deepEqual(await thumbnail(v1), firstThumbnail)
    await panel().getByLabel('Version name', { exact: true }).fill('')
    await closeVersions()

    const documentV2 = changedDocument(documentV1, `${name} fixed map V2`, 0)
    await importMap(documentV2)
    await saveDraft(id, documentV2, 3)
    await openVersions()
    const v2 = await capture(id, documentV2, 3, `V2 playable ${name}`, 'Second route; includes the changed upper corner.')
    assert.notDeepEqual((await thumbnail(v2)).geometry, firstThumbnail.geometry)
    assert.deepEqual(await thumbnail(v1), firstThumbnail)
    await immutable(id, [v1, v2])
    await screenshot('named-v2')

    await select(v1)
    await screenshot('fixed-v1-preview')
    // Load the actual generated Dart runtime, then observe and forward its factory.
    // This records the document boundary without replacing the native renderer/session.
    await page.addScriptTag({ url: `${config.webOrigin}/desktop-playtest/runtime.js` })
    await page.evaluate(() => {
      const actualCreate = window.swayboundDesktopCreate
      if (typeof actualCreate !== 'function') throw new Error('Compiled desktop runtime is unavailable')
      window.__savedVersionsRuntimeInputs = []
      window.swayboundDesktopCreate = documentJson => {
        window.__savedVersionsRuntimeInputs.push(JSON.parse(documentJson))
        return actualCreate(documentJson)
      }
    })
    await actions().getByRole('button', { name: 'Play here', exact: true }).click()
    await waitForPlayableRuntime(page)
    const runtimeInputs = await page.evaluate(() => window.__savedVersionsRuntimeInputs)
    assert.ok(runtimeInputs.length > 0, 'The compiled runtime must receive a document')
    for (const input of runtimeInputs) assert.deepEqual(input, documentV1,
      'Playing selected V1 must pass its fixed document, although Working Draft is V2')
    await page.locator('dialog.desktop-playtest-dialog[open]').getByRole('heading', { name: documentV1.title, exact: true }).waitFor()
    await screenshot('fixed-v1-play-here')
    await page.getByRole('button', { name: /^Return to editor/ }).click()
    await page.locator('dialog.desktop-playtest-dialog[open]').waitFor({ state: 'hidden' })
    assertDraft(await draft(id), documentV2, 3, id)

    const beforeCancel = restoreRequests
    await actions().getByRole('button', { name: 'Restore to draft…', exact: true }).click()
    await panel().getByRole('button', { name: 'Cancel restore', exact: true }).waitFor()
    await screenshot('cancel-restore')
    await panel().getByRole('button', { name: 'Cancel restore', exact: true }).click()
    assert.equal(restoreRequests, beforeCancel)
    await closeVersions()
    assert.deepEqual(await exportMap(), documentV2)
    assertDraft(await draft(id), documentV2, 3, id)

    await openVersions()
    await select(v1)
    await actions().getByRole('button', { name: 'Restore to draft…', exact: true }).click()
    await restoreVersion(id, v1, documentV1, 4, 'Confirm restore')
    await immutable(id, [v1, v2])
    await screenshot('restored-v1')

    const unsaved = changedDocument(documentV1, `${name} unsaved backup route`, 1)
    await importMap(unsaved)
    const undo = page.getByRole('button', { name: /Undo/ })
    assert.equal(await undo.isEnabled(), true)
    const undoLabel = await undo.getAttribute('title')
    const beforeDirtyCancel = restoreRequests
    await openVersions()
    await select(v1)
    await actions().getByRole('button', { name: 'Restore to draft…', exact: true }).click()
    await panel().getByRole('button', { name: 'Save backup version, then restore', exact: true }).waitFor()
    await screenshot('unsaved-restore-choice')
    await panel().getByRole('button', { name: 'Cancel restore', exact: true }).click()
    await closeVersions()
    assert.equal(restoreRequests, beforeDirtyCancel)
    assert.deepEqual(await exportMap(), unsaved)
    assert.equal(await undo.isEnabled(), true)
    assert.equal(await undo.getAttribute('title'), undoLabel, 'Cancellation must retain undo history')
    await undo.click()
    await titleIs(documentV1.title)
    assert.deepEqual(await exportMap(), documentV1)
    await page.getByRole('button', { name: /Redo/ }).click()
    await titleIs(unsaved.title)
    assert.deepEqual(await exportMap(), unsaved, 'The original unsaved edit must remain redoable')
    assertDraft(await draft(id), documentV1, 4, id)

    await openVersions()
    await select(v1)
    await actions().getByRole('button', { name: 'Restore to draft…', exact: true }).click()
    const savingBackupDraft = responseFor('PUT', `/api/v1/drafts/${id}`)
    const capturingBackup = responseFor('POST', `/api/v1/drafts/${id}/saved-versions`)
    await restoreVersion(id, v1, documentV1, 6, 'Save backup version, then restore')
    const backupSave = await savingBackupDraft
    assert.equal(backupSave.status(), 200)
    assertDraft(await backupSave.json(), unsaved, 5, id)
    const backupResponse = await capturingBackup
    assert.equal(backupResponse.status(), 201)
    const backup = await backupResponse.json()
    assertVersion(backup, unsaved, { draftId: id, name: `Before restoring ${v1.name}`,
      notes: `Preserved the open edits before restoring Saved Version ${v1.id}.`, revision: 5 })
    const allVersions = [v1, v2, backup]
    assert.equal((await immutable(id, allVersions)).versions.length, 3)
    await openVersions()
    await select(backup)
    await thumbnail(backup)
    await screenshot('named-backup-history')

    await select(v2)
    const copying = responseFor('POST', '/api/v1/drafts')
    await actions().getByRole('button', { name: 'Duplicate level', exact: true }).click()
    const copyResponse = await copying
    assert.equal(copyResponse.status(), 201)
    const copy = await copyResponse.json()
    assert.notEqual(copy.id, id)
    assertDraft(copy, documentV2, 1, copy.id)
    await panel().getByText(`Duplicated “${documentV2.title}” as an independent level. Find it in My stages; your editor stays open.`, { exact: true }).waitFor()
    assert.equal((await history(copy.id)).versions.length, 0, 'A duplicate is independent of the original version collection')
    await closeVersions()
    assert.deepEqual(await exportMap(), documentV1, 'Duplicating a fixed V2 keeps the current editor open at V1')
    await page.getByRole('button', { name: /My stages/ }).click()
    const card = page.locator('article.stage-card').filter({ has: page.getByRole('heading', { name: documentV2.title, exact: true }) })
    await card.getByRole('button', { name: /^Open stage/ }).click()
    await titleIs(documentV2.title)
    await retainLegacyDocument(documentV2)
    const editedCopy = { ...documentV2, title: `${name} independent duplicate edited` }
    await titleInput().fill(editedCopy.title)
    await titleInput().press('Enter')
    await saveDraft(copy.id, editedCopy, 2)
    assertDraft(await draft(id), documentV1, 6, id)
    await immutable(id, allVersions)
    await screenshot('independent-duplicate')

    await page.getByRole('button', { name: /My stages/ }).click()
    const incompleteDraft = await createStage(`${name} incomplete map`)
    const incomplete = parseLevelV2(incompleteDraft.document)
    assert.throws(() => parseLevelV2(incomplete, 'playable'), 'This authored map must honestly be incomplete')
    await openVersions()
    const incompleteVersion = await capture(incompleteDraft.id, incomplete, 1,
      `Incomplete ${name}`, 'Work in progress: traveller and exit have not been placed.')
    await select(incompleteVersion)
    await thumbnail(incompleteVersion)
    const runtimeCalls = await page.evaluate(() => window.__savedVersionsRuntimeInputs.length)
    await actions().getByRole('button', { name: 'Play here', exact: true }).click()
    const launchError = actions().locator('.desktop-playtest-launch-error[role="alert"]')
    await launchError.waitFor()
    assert.match(await launchError.innerText(), /spawn|goal|start|exit|player/i)
    assert.equal(await page.locator('dialog.desktop-playtest-dialog[open]').count(), 0)
    assert.equal(await page.evaluate(() => window.__savedVersionsRuntimeInputs.length), runtimeCalls,
      'An incomplete fixed map must not invoke the runtime with invalid gameplay')
    assertDraft(await draft(incompleteDraft.id), incomplete, 1, incompleteDraft.id)
    await immutable(incompleteDraft.id, [incompleteVersion])
    await screenshot('incomplete-play-blocked')
    assert.deepEqual(pageErrors, [], 'The browser journey must not produce uncaught page errors')
    results.push({ browser: name, draftId: id, draftRevision: 6,
      fixedVersions: allVersions.map(saved => ({ id: saved.id, name: saved.name,
        sourceRevision: saved.sourceRevision, contentHash: saved.contentHash, createdAt: saved.createdAt })),
      duplicateId: copy.id, duplicateRevision: 2, incompleteVersionId: incompleteVersion.id,
      compiledRuntimeFixedInputVerified: true, restoreRequests,
    })
    console.log(`${name}: fixed versions/preview/runtime, cancellation, restore, named backup, independent duplicate and incomplete feedback passed`)
  } finally {
    // Closing the browser first can reject the still-running context close.
    // Finish the context before shutting down its owning browser process.
    try { await context.close() } finally { await browser.close() }
  }
}

try {
  assert.ok(services.versions, 'Compile the applied W05 API before running browser acceptance')
  await app.listen({ host: config.host, port: config.port })
  vite = await createServer({ root: join(root, 'apps/web'), logLevel: 'error',
    define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(config.authUrl) },
    server: { host: '127.0.0.1', port: 5190, strictPort: true },
  })
  await vite.listen()
  await mkdir(evidence, { recursive: true })
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) await journey(type, name)
  await writeFile(join(evidence, 'browser-results.json'), `${JSON.stringify({
    scope: 'Local Chromium and WebKit browser acceptance; no physical phone or publication claim',
    testedAt: new Date().toISOString(),
    sourceBaseCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    sourceState: 'Current working tree at verification time; uncommitted changes may be present',
    runtimeSha256: createHash('sha256').update(await readFile(join(root, 'apps/web/public/desktop-playtest/runtime.js'))).digest('hex'),
    results,
  }, null, 2)}\n`)
} catch (failure) {
  runFailure = failure
} finally {
  // Remove only this run's fictional accounts; their drafts/versions cascade.
  // Keep all cleanup independent so a failure still releases mail/services/ports.
  try { if (emails.length) await services.database.user.deleteMany({ where: { email: { in: emails } } }) }
  catch { cleanupFailures.push('fictional account cleanup') }
  const closed = await Promise.allSettled([vite?.close(), app.close()])
  for (const [index, result] of closed.entries()) if (result.status === 'rejected') cleanupFailures.push(index ? 'API shutdown' : 'Vite shutdown')
  try { await services.database.$disconnect() } catch { cleanupFailures.push('database disconnect') }
  try { await rm(mailDirectory, { recursive: true, force: true }) } catch { cleanupFailures.push('captured mail cleanup') }
}
if (cleanupFailures.length) console.error(`Cleanup failed: ${cleanupFailures.join(', ')}`)
if (runFailure) throw runFailure
if (cleanupFailures.length) throw new Error('Local acceptance cleanup was incomplete')
