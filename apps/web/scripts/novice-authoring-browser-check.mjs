// Requires the pinned Node 24 toolchain, built contracts and desktop runtime.
// SWAYBOUND_QA_ENV_PATH=/absolute/ignored/.env.local \
// SWAYBOUND_QA_API_ENTRY=/absolute/apps/api/dist/server.js \
// node apps/web/scripts/novice-authoring-browser-check.mjs
// The environment is loaded only in child processes. Every DB operation refuses
// anything except the dedicated loopback swaybound_test database.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer as createNetServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { canonicalHash } from '@journalocracy/contracts'
import { createTiltRailExample, TILT_RAIL_EXAMPLE_ID } from '../src/learn/tilt-rail-example.ts'
import { canvas, clickCell, exportMap, fitView, inspector, redo, twoFrames, undo, viewState, writeJson } from './map-browser-utils.mjs'
import { finalizeResources, manageChild, runBrowserSession } from './novice-authoring-lifecycle.mjs'

const webRoot = fileURLToPath(new URL('..', import.meta.url))
const evidence = fileURLToPath(new URL('../../../docs/evidence/2026-10-01-issue87/first-level/', import.meta.url))
const envPath = process.env.SWAYBOUND_QA_ENV_PATH
const apiEntry = process.env.SWAYBOUND_QA_API_ENTRY
for (const [key, value] of [['SWAYBOUND_QA_ENV_PATH', envPath], ['SWAYBOUND_QA_API_ENTRY', apiEntry]]) {
  assert.ok(value && isAbsolute(value), `${key} must explicitly identify an existing absolute path`)
  await access(value)
}
const requested = (process.env.SWAYBOUND_QA_BROWSERS ?? 'chromium,webkit').split(',')
assert.ok(requested.length && requested.every(name => ['chromium', 'webkit'].includes(name)))
const run = randomBytes(8).toString('hex')
const qaName = `Issue 87 browser QA ${run}`
const accounts = []
const report = { startedAt: new Date().toISOString(), scope: 'Real Chromium/WebKit, production React/Dart runtime and real Fastify/PostgreSQL; no HTTP fixtures, no clock or physics changes, no phone sensor claim', database: 'swaybound_test on 127.0.0.1 only', completeBrowserMatrix: requested.includes('chromium') && requested.includes('webkit'), browsers: [], cleanup: {} }
report.qaIdentities = { name: qaName, accounts }
const hash = value => createHash('sha256').update(value).digest('hex')
const checkpoint = () => writeJson(join(evidence, 'browser-results.json'), report)
report.runtimeSha256 = hash(await readFile(join(webRoot, 'public/desktop-playtest/runtime.js')))
report.sourceSha256 = Object.fromEntries(await Promise.all(['src/editor/Workshop.tsx', 'src/editor/view/Inspector.tsx', 'src/learn/FirstLevelChecklist.tsx', 'src/learn/first-level-progress.ts', 'src/learn/tilt-rail-example.ts', 'src/desktop-playtest/index.tsx', 'src/desktop-playtest/PlaytestDialog.tsx', 'src/projects/ProjectEditor.tsx', 'scripts/novice-authoring-browser-check.mjs', 'scripts/novice-authoring-lifecycle.mjs'].map(async path => [path, hash(await readFile(join(webRoot, path)))])))

const environmentGuard = `
import { loadEnvFile } from 'node:process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
loadEnvFile(process.env.SWAYBOUND_QA_ENV_PATH);
const testDatabase = process.env.TEST_DATABASE_URL;
if (!testDatabase) throw new Error('TEST_DATABASE_URL is required');
let databaseUrl;
try { databaseUrl = new URL(testDatabase); } catch { throw new Error('Invalid TEST_DATABASE_URL'); }
if (!['postgres:', 'postgresql:'].includes(databaseUrl.protocol) || databaseUrl.hostname !== '127.0.0.1' || databaseUrl.pathname !== '/swaybound_test' || databaseUrl.hash || [...databaseUrl.searchParams].some(([key, value]) => key !== 'schema' || value !== 'public')) throw new Error('Only the dedicated loopback swaybound_test database is permitted');
process.env.DATABASE_URL = testDatabase;
`

function childEnvironment(extra = {}) {
  return { ...process.env, SWAYBOUND_QA_ENV_PATH: envPath, SWAYBOUND_QA_API_ENTRY: apiEntry, ...extra }
}

async function databaseOperation(operation, payload = {}) {
  const program = `${environmentGuard}
const { Client } = createRequire(process.env.SWAYBOUND_QA_API_ENTRY)('pg');
const client = new Client({ connectionString: testDatabase });
await client.connect();
try {
  const payload = JSON.parse(process.env.SWAYBOUND_QA_PAYLOAD);
  const operation = process.env.SWAYBOUND_QA_DB_OPERATION;
  let result;
  if (operation === 'preflight') {
    const current = await client.query('SELECT current_database() AS name');
    if (current.rows[0].name !== 'swaybound_test') throw new Error('Connected database mismatch');
    result = { database: current.rows[0].name, loopback: true };
  } else if (operation === 'draft') {
    const rows = await client.query('SELECT id, owner_id AS "ownerId", revision, content_hash AS "contentHash", document FROM draft WHERE id = $1::uuid AND owner_id = $2', [payload.id, payload.ownerId]);
    if (rows.rowCount !== 1) throw new Error('The newly created QA draft was not found');
    result = rows.rows[0];
  } else if (operation === 'cleanup') {
    if (!/^Issue 87 browser QA [a-f0-9]{16}$/.test(payload.name) || !payload.accounts.every(account => /^qa87[cw][a-f0-9]{16}$/.test(account.username))) throw new Error('Invalid exact QA cleanup identity');
    let deletedUsers = 0, deletedDrafts = 0;
    const cleaned = [];
    await client.query('BEGIN');
    for (const account of payload.accounts) {
      const users = await client.query('SELECT id FROM "user" WHERE username = $1 AND name = $2 AND email_enabled = false FOR UPDATE', [account.username, payload.name]);
      if (users.rowCount > 1 || (account.id && users.rowCount === 1 && account.id !== users.rows[0].id)) throw new Error('QA owner identity mismatch');
      if (!users.rowCount) continue;
      const id = users.rows[0].id;
      const drafts = await client.query('SELECT count(*)::int AS count FROM draft WHERE owner_id = $1', [id]);
      const removed = await client.query('DELETE FROM "user" WHERE id = $1 AND username = $2 AND name = $3 AND email_enabled = false RETURNING id', [id, account.username, payload.name]);
      deletedUsers += removed.rowCount; deletedDrafts += drafts.rows[0].count;
      cleaned.push(id);
    }
    await client.query('COMMIT');
    const remaining = await client.query('SELECT (SELECT count(*)::int FROM "user" WHERE id = ANY($1::text[])) AS users, (SELECT count(*)::int FROM draft WHERE owner_id = ANY($1::text[])) AS drafts, (SELECT count(*)::int FROM session WHERE user_id = ANY($1::text[])) AS sessions', [cleaned]);
    result = { deletedUsers, deletedDrafts, remaining: remaining.rows[0], selection: 'Exact run username, name, email-disabled state and observed owner ID; cascade only this run owners' };
  } else throw new Error('Unsupported QA DB operation');
  console.log(JSON.stringify(result));
} finally { await client.end(); }
`
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--input-type=module', '-e', program], { env: childEnvironment({ SWAYBOUND_QA_DB_OPERATION: operation, SWAYBOUND_QA_PAYLOAD: JSON.stringify(payload) }), stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    // Do not print environment, connection strings or provider exception dumps.
    child.stdout.on('data', data => { output += data })
    child.stderr.on('data', () => {})
    child.on('error', () => reject(new Error(`QA database ${operation} child failed to start`)))
    child.on('exit', code => {
      if (code !== 0) { reject(new Error(`QA database ${operation} failed; check the explicit local test environment and schema (exit ${code})`)); return }
      try { resolve(JSON.parse(output)) } catch { reject(new Error(`QA database ${operation} returned no valid result`)) }
    })
  })
}

async function unusedPort() {
  const listener = createNetServer()
  await new Promise((resolve, reject) => { listener.once('error', reject); listener.listen(0, '127.0.0.1', resolve) })
  const port = listener.address().port
  await new Promise(resolve => listener.close(resolve))
  return port
}

async function waitApi(origin, managed) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (managed.error) throw new Error(`Isolated QA API process failed${managed.error.code ? ` (${managed.error.code})` : ''}`)
    if (managed.exited) throw new Error(`Isolated QA API exited before readiness (${managed.child.exitCode ?? managed.child.signalCode})`)
    try { const response = await fetch(`${origin}/api/v1/ready`, { signal: AbortSignal.timeout(1000) }); if (response.ok) return } catch { /* Wait for this newly launched listener only. */ }
    await delay(100)
  }
  throw new Error('Isolated QA API did not become ready')
}

async function observe(page) {
  await page.addInitScript(() => {
    window.__noviceBridge = { last: null, runs: [], commands: [] }
    let factory
    Object.defineProperty(window, 'swayboundDesktopCreate', { configurable: true, get: () => factory, set: original => {
      factory = documentJson => {
        const document = JSON.parse(documentJson), invoke = original(documentJson)
        window.__noviceBridge.last = null
        window.__noviceBridge.runs.push({ title: document.title, document, keyboardAdvances: 0, inputCommands: [] })
        return commandJson => {
          const raw = invoke(commandJson), state = JSON.parse(raw), command = JSON.parse(commandJson)
          // Read-only observation: same command, return value and production clock.
          window.__noviceBridge.last = state
          const run = window.__noviceBridge.runs.at(-1)
          if (command.type === 'advance' && command.movement?.horizontal) run.keyboardAdvances++
          if (command.type === 'input') run.inputCommands.push(command)
          window.__noviceBridge.commands.push({ command, tick: state.tick, phase: state.phase })
          if (window.__noviceBridge.commands.length > 400) window.__noviceBridge.commands.shift()
          return raw
        }
      }
    } })
    const flags = new WeakMap()
    for (const method of ['setTransform', 'translate', 'scale']) {
      const original = CanvasRenderingContext2D.prototype[method]
      CanvasRenderingContext2D.prototype[method] = function (...args) {
        if (this.canvas.getAttribute('aria-label') === 'Level map canvas') {
          if (method === 'setTransform') flags.set(this, {})
          const state = flags.get(this)
          if (method === 'translate' && state && !state.translated) { state.translated = true; window.__mapCamera = { x: args[0], y: args[1], scale: window.__mapCamera?.scale } }
          if (method === 'scale' && state?.translated && !state.scaled) { state.scaled = true; window.__mapCamera.scale = args[0] }
        }
        return original.apply(this, args)
      }
    }
  })
}

const checklist = page => page.getByRole('region', { name: 'Create your first level checklist', exact: true })
const step = (page, text) => checklist(page).locator('.first-level-steps > li').filter({ hasText: text })
async function openChecklist(page) {
  if (!await checklist(page).isVisible()) await page.getByRole('button', { name: /^Create your first level ·/ }).click()
}

async function play(page, document) {
  await page.getByRole('button', { name: 'Play here', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: document.title, exact: true })
  await dialog.locator('canvas').waitFor(); await page.bringToFront()
  await page.waitForFunction(() => window.__noviceBridge?.last?.phase === 'playing')
  if ((await page.evaluate(() => window.__noviceBridge.last)).paused) await dialog.getByRole('button', { name: 'Resume', exact: true }).click()
  await page.waitForFunction(() => window.__noviceBridge.last?.player?.grounded && !window.__noviceBridge.last.paused)
  return dialog
}

async function completeRoute(page, dialog, { jump = false } = {}) {
  await dialog.locator('canvas').focus()
  await page.keyboard.down('KeyD')
  try {
    if (jump) {
      await page.waitForFunction(() => window.__noviceBridge.last?.player?.x >= 270, undefined, { timeout: 10000 })
      await page.keyboard.down('Space')
    }
    await page.waitForFunction(() => window.__noviceBridge.last?.phase === 'completed', undefined, { timeout: 20000 })
  } finally { await page.keyboard.up('KeyD'); await page.keyboard.up('Space') }
  await dialog.getByRole('heading', { name: 'Light restored', exact: true }).waitFor()
  const observed = await page.evaluate(() => ({ state: window.__noviceBridge.last, run: window.__noviceBridge.runs.at(-1) }))
  assert.equal(observed.state.phase, 'completed'); assert.equal(observed.state.deaths, 0)
  assert.ok(observed.run.keyboardAdvances > 0, 'Actual keyboard movement reached the compiled engine')
  return { phase: observed.state.phase, tick: observed.state.tick, deaths: observed.state.deaths, attempts: observed.state.attempts, elapsedSeconds: observed.state.elapsedSeconds, keyboardAdvances: observed.run.keyboardAdvances, inputCommands: observed.run.inputCommands }
}

async function saveAndReopen(page, context, apiOrigin, account, projectId, expected, directory, label) {
  await openChecklist(page)
  const pending = page.waitForResponse(response => response.url() === `${apiOrigin}/api/v1/drafts/${projectId}` && response.request().method() === 'PUT')
  await checklist(page).getByRole('button', { name: 'Save this draft', exact: true }).click()
  const response = await pending; assert.equal(response.status(), 200, 'Real Save draft HTTP acknowledgement')
  const acknowledged = await response.json()
  assert.deepEqual(acknowledged.document, expected)
  assert.equal(acknowledged.contentHash, await canonicalHash(expected))
  await checklist(page).getByText(`Current draft saved · revision ${acknowledged.revision}`, { exact: true }).waitFor()
  const stored = await databaseOperation('draft', { id: projectId, ownerId: account.id })
  assert.deepEqual(stored.document, expected); assert.equal(stored.revision, acknowledged.revision); assert.equal(stored.contentHash, acknowledged.contentHash)
  await page.getByRole('button', { name: '← My stages', exact: true }).click()
  await page.getByRole('button', { name: /^Open stage/ }).click()
  await canvas(page).waitFor()
  assert.equal(new URL(page.url()).pathname, `/projects/${projectId}`)
  await page.reload(); await canvas(page).waitFor()
  assert.deepEqual(await exportMap(page, join(directory, `${label}-reopened.v2.json`)), expected, 'Collection reopen and refresh preserve exact document')
  const fetched = await context.request.get(`${apiOrigin}/api/v1/drafts/${projectId}`, { headers: { 'X-Swaybound-Account': account.id } })
  assert.equal(fetched.status(), 200)
  const fresh = await fetched.json()
  assert.equal(fresh.revision, acknowledged.revision); assert.equal(fresh.contentHash, acknowledged.contentHash); assert.deepEqual(fresh.document, expected)
  await openChecklist(page)
  await checklist(page).getByText(`Current draft saved · revision ${acknowledged.revision}`, { exact: true }).waitFor()
  assert.equal(await step(page, 'Try the route').getAttribute('data-complete'), 'false', 'Reopening does not invent a persisted desktop completion')
  await page.screenshot({ path: join(directory, `${label}-saved-reopened.png`), fullPage: true })
  return { projectId, revision: acknowledged.revision, contentHash: acknowledged.contentHash, exactDatabaseDocument: true, collectionReopen: true, refreshedExactDocument: true }
}

async function journey(browserName, browserType, origin, apiOrigin) {
  const directory = join(evidence, browserName); await mkdir(directory, { recursive: true })
  const result = { browser: browserName, status: 'running', scope: 'New random username-only QA owner; real HTTP and dedicated test database', api: [] }
  report.browsers.push(result)
  const errors = [], runtimeHashes = []
  const runJourney = async ({ page, context }) => {
    page.setDefaultTimeout(10000)
    page.on('pageerror', error => errors.push(error.message))
    page.on('dialog', dialog => { void (dialog.type() === 'beforeunload' ? dialog.accept() : dialog.dismiss()).catch(() => {}) })
    page.on('response', response => {
      const url = new URL(response.url())
      if (url.origin === apiOrigin) result.api.push({ method: response.request().method(), path: url.pathname, status: response.status() })
      if (url.pathname === '/desktop-playtest/runtime.js' && response.status() === 200) runtimeHashes.push(response.body().then(hash).catch(() => null))
    })
    await observe(page)
    const account = { username: `qa87${browserName[0]}${run}` }; accounts.push(account)
    await checkpoint()
    const password = `Qa87-${randomBytes(18).toString('base64url')}!`
    const registered = await context.request.post(`${apiOrigin}/api/auth/sign-up/identity`, { headers: { origin }, data: { name: qaName, username: account.username, password, callbackURL: origin } })
    assert.equal(registered.status(), 200, 'Real username-only QA registration')
    const signedIn = await context.request.post(`${apiOrigin}/api/auth/sign-in/identity`, { headers: { origin }, data: { identifier: account.username, password } })
    assert.equal(signedIn.status(), 200, 'Real QA sign-in')
    const meResponse = await context.request.get(`${apiOrigin}/api/v1/me`)
    assert.equal(meResponse.status(), 200)
    const me = await meResponse.json(); account.id = me.id
    await checkpoint()
    assert.equal(me.email, null); assert.equal(me.emailVerified, false); assert.equal(me.username, account.username)
    await page.goto(origin + '/projects')
    await page.getByLabel('Name a new stage', { exact: true }).fill(`Issue 87 · ${browserName} first route`)
    const created = page.waitForResponse(response => response.url() === `${apiOrigin}/api/v1/drafts` && response.request().method() === 'POST')
    await page.getByRole('button', { name: /^Create stage/ }).click()
    const createResponse = await created; assert.equal(createResponse.status(), 201)
    const seed = await createResponse.json(); result.projectId = seed.id
    await checkpoint()
    assert.notEqual(seed.id, '625c5c90-5fa3-4c90-9742-8af32dea3646')
    await canvas(page).waitFor(); await viewState(page)
    const blank = await exportMap(page)
    assert.equal(blank.entities.length, 0); assert.ok(blank.terrain.every(tile => tile === 'empty'))
    await checklist(page).waitFor(); assert.match(await checklist(page).getByRole('status').innerText(), /Next: Paint ground/)
    await page.screenshot({ path: join(directory, '01-blank-next-step.png'), fullPage: true })

    await checklist(page).getByRole('button', { name: 'Choose Earth brush', exact: true }).click()
    await fitView(page, blank)
    const view = await viewState(page), box = await canvas(page).boundingBox()
    await page.mouse.move(box.x + view.x + .5 * 32 * view.scale, box.y + view.y + 17.5 * 32 * view.scale)
    await page.mouse.down()
    try { await page.mouse.move(box.x + view.x + 31.5 * 32 * view.scale, box.y + view.y + 17.5 * 32 * view.scale, { steps: 31 }) } finally { await page.mouse.up() }
    await twoFrames(page)
    assert.equal(await step(page, 'Paint ground').getAttribute('data-complete'), 'true')
    await checklist(page).getByRole('button', { name: 'Choose traveller start', exact: true }).click(); await clickCell(page, 2, 16)
    assert.equal(await step(page, 'Place traveller start').getAttribute('data-complete'), 'true')
    await checklist(page).getByRole('button', { name: 'Choose exit light', exact: true }).click(); await clickCell(page, 29, 16)
    assert.equal(await step(page, 'Place exit light').getAttribute('data-complete'), 'true')
    const base = await exportMap(page)
    assert.equal(base.terrain.filter(tile => tile === 'solid').length, 32)
    assert.deepEqual(base.entities.map(entity => ({ kind: entity.kind, x: entity.x, y: entity.y })).sort((a, b) => a.kind.localeCompare(b.kind)), [{ kind: 'goal', x: 29, y: 16 }, { kind: 'playerSpawn', x: 2, y: 16 }])
    result.blankJourney = { initialEntities: blank.entities.length, paintedGroundCells: 32, automaticDocumentSteps: 3, controlActions: ['ground', 'start', 'exit'] }

    const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
    await palette.getByRole('tab', { name: 'Journey', exact: true }).click()
    await palette.getByRole('searchbox', { name: 'Search palette', exact: true }).fill('Limestone slope')
    await palette.locator('.component-options .guide-component-option > button').filter({ hasText: 'Limestone slope' }).click()
    await clickCell(page, 14, 14)
    await page.getByRole('button', { name: 'Select tool', exact: true }).click(); await clickCell(page, 15, 15)
    const details = inspector(page)
    await details.getByRole('heading', { name: 'Limestone slope', exact: true }).waitFor()
    const directions = details.getByRole('group', { name: 'Slope direction', exact: true })
    await directions.getByRole('button', { name: /Left high/ }).click()
    assert.equal((await exportMap(page)).entities.find(entity => entity.kind === 'slope').parameters.risesRight, false)
    await page.screenshot({ path: join(directory, '02-slope-left-high.png'), fullPage: true })
    await directions.getByRole('button', { name: /Right high/ }).click()
    const authored = await exportMap(page, join(directory, 'authored.v2.json'))
    assert.equal(authored.entities.find(entity => entity.kind === 'slope').parameters.risesRight, true)
    result.inspector = await details.evaluate(node => ({ mapSettingsCollapsed: !node.querySelector('.map-settings').open, selectedBeforeMapSettings: Boolean(node.querySelector('.inspector-title').compareDocumentPosition(node.querySelector('.map-settings')) & Node.DOCUMENT_POSITION_FOLLOWING), direction: node.querySelector('.slope-direction button[aria-pressed="true"]').textContent.trim() }))
    assert.equal(result.inspector.mapSettingsCollapsed, true); assert.equal(result.inspector.selectedBeforeMapSettings, true)
    await page.screenshot({ path: join(directory, '03-slope-right-high.png'), fullPage: true })

    let dialog = await play(page, authored)
    await page.waitForFunction(() => document.querySelector('.first-level-steps > li:nth-child(4) p')?.textContent === 'Preview loaded · exit not reached yet')
    assert.equal(await step(page, 'Try the route').getAttribute('data-complete'), 'false')
    await dialog.getByRole('button', { name: /^Return to editor/ }).click()
    await checklist(page).getByText('Preview loaded · exit not reached yet', { exact: true }).waitFor()
    await page.screenshot({ path: join(directory, '04-loaded-not-completed.png'), fullPage: true })
    dialog = await play(page, authored)
    result.firstRoute = await completeRoute(page, dialog)
    await page.screenshot({ path: join(directory, '05-first-route-completed.png'), fullPage: true })
    await dialog.getByRole('button', { name: /^Return to editor/ }).click()
    await checklist(page).getByText('Exit reached in this document', { exact: true }).waitFor()
    assert.equal(await step(page, 'Try the route').getAttribute('data-complete'), 'true')
    result.firstSave = await saveAndReopen(page, context, apiOrigin, account, seed.id, authored, directory, '06-first-route')

    await checklist(page).getByText('Then try one mechanism: Tilt rail', { exact: true }).click()
    await checklist(page).getByRole('button', { name: 'Open Tilt rail example · undoable', exact: true }).click()
    await page.getByRole('button', { name: 'Close guide', exact: true }).click()
    const example = createTiltRailExample()
    assert.deepEqual(await exportMap(page), example)
    await undo(page).click(); assert.deepEqual(await exportMap(page), authored, 'Undo restores the whole authored map')
    await redo(page).click(); assert.deepEqual(await exportMap(page), example, 'Redo reopens the same practice map')
    // Undo can clear selection; choose the visible rail using the ordinary Select tool.
    await page.getByRole('button', { name: 'Select tool', exact: true }).click(); await fitView(page, example); await clickCell(page, 11, 16)
    const speed = inspector(page).getByRole('spinbutton', { name: /^Maximum speed/ })
    await speed.fill('64'); await speed.press('Enter')
    const editedExample = await exportMap(page, join(directory, 'edited-example.v2.json'))
    assert.equal(editedExample.entities.find(entity => entity.id === TILT_RAIL_EXAMPLE_ID).parameters.speed, 64)
    await page.screenshot({ path: join(directory, '07-example-settings.png'), fullPage: true })
    dialog = await play(page, editedExample)
    await dialog.getByText('Marked shore reached', { exact: true }).waitFor()
    const railPosition = () => page.evaluate(id => window.__noviceBridge.last.mechanisms.find(item => item.id === id).x, TILT_RAIL_EXAMPLE_ID)
    const startX = await railPosition()
    const right = dialog.getByRole('button', { name: 'Tilt right →', exact: true })
    await right.focus(); await page.keyboard.down('Enter')
    try { await page.waitForFunction(({ id, start }) => window.__noviceBridge.last.mechanisms.find(item => item.id === id).x > start + 40, { id: TILT_RAIL_EXAMPLE_ID, start: startX }) } finally { await page.keyboard.up('Enter') }
    await page.waitForFunction(() => window.__noviceBridge.last.inputs.find(item => item.source === 'tiltX')?.value === 0)
    const neutral = await page.evaluate(id => ({ x: window.__noviceBridge.last.mechanisms.find(item => item.id === id).x, tick: window.__noviceBridge.last.tick }), TILT_RAIL_EXAMPLE_ID)
    await page.waitForFunction(tick => window.__noviceBridge.last.tick >= tick + 60, neutral.tick)
    assert.ok(Math.abs(await railPosition() - neutral.x) < 1e-7, 'Release returns to neutral and actually stops the rail')
    await page.screenshot({ path: join(directory, '08-equivalent-input-neutral.png'), fullPage: true })
    const left = dialog.getByRole('button', { name: '← Tilt left', exact: true })
    await left.focus(); await page.keyboard.down('Enter')
    try { await page.waitForFunction(({ id, start }) => window.__noviceBridge.last.mechanisms.find(item => item.id === id).x <= start + .01, { id: TILT_RAIL_EXAMPLE_ID, start: startX }) } finally { await page.keyboard.up('Enter') }
    result.mechanism = { speed: 64, stationaryShoreReached: true, startX, afterRightX: neutral.x, afterLeftX: await railPosition(), releaseNeutralStableForTicks: 60, undoExactOriginal: true, redoExactExample: true }
    result.exampleRoute = await completeRoute(page, dialog, { jump: true })
    await page.screenshot({ path: join(directory, '09-example-completed.png'), fullPage: true })
    await dialog.getByRole('button', { name: /^Return to editor/ }).click()
    await checklist(page).getByText('Exit reached in this document', { exact: true }).waitFor()
    assert.deepEqual(await exportMap(page), editedExample, 'Playing keeps exact edited example')
    result.exampleSave = await saveAndReopen(page, context, apiOrigin, account, seed.id, editedExample, directory, '10-example')
    result.servedRuntimeHashes = (await Promise.all(runtimeHashes)).filter(Boolean)
    assert.ok(result.servedRuntimeHashes.length > 0, 'At least one actual runtime response body was read and hashed')
    for (const served of result.servedRuntimeHashes) assert.equal(served, report.runtimeSha256)
    assert.deepEqual(errors, [])
    result.pageErrors = errors; result.status = 'passed'
    await rm(join(directory, 'failure.png'), { force: true })
  }
  await runBrowserSession({
    browserType,
    launchOptions: { headless: process.env.SWAYBOUND_QA_HEADED !== '1' },
    contextOptions: { viewport: { width: 1440, height: 1000 }, acceptDownloads: true, serviceWorkers: 'block' },
    result,
    run: runJourney,
    onFailure: async page => {
      await page.screenshot({ path: join(directory, 'failure.png'), fullPage: true, timeout: 5000 }).catch(() => {})
      result.failureObservation = await page.evaluate(() => ({ url: location.pathname, body: document.body.innerText, camera: window.__mapCamera, runtime: window.__noviceBridge?.last, alerts: [...document.querySelectorAll('[role="alert"]')].map(node => node.textContent) })).catch(() => null)
      result.pageErrors = errors
    },
    reports: { browser: () => writeJson(join(directory, 'browser-result.json'), result), checkpoint },
  })
  console.log(`novice-authoring ${browserName}: ${result.status}${result.error ? ` (${result.error.split('\n')[0]})` : ''}`)
}

let scratch, vite, apiProcess
await mkdir(evidence, { recursive: true })
try {
  report.databasePreflight = await databaseOperation('preflight')
  scratch = await mkdtemp(join(tmpdir(), 'swaybound-issue87-'))
  report.cleanupReceipt = { scratch }
  await checkpoint()
  const apiPort = await unusedPort(), webPort = await unusedPort()
  const apiOrigin = `http://127.0.0.1:${apiPort}`, origin = `http://127.0.0.1:${webPort}`
  const apiProgram = `${environmentGuard}
process.env.PORT = process.env.SWAYBOUND_QA_API_PORT;
process.env.HOST = '127.0.0.1';
process.env.BETTER_AUTH_URL = process.env.SWAYBOUND_QA_API_ORIGIN;
process.env.WEB_ORIGIN = process.env.SWAYBOUND_QA_WEB_ORIGIN;
process.env.LOCAL_MAIL_DIRECTORY = process.env.SWAYBOUND_QA_MAIL;
process.env.ADMIN_USER_IDS = '';
await import(pathToFileURL(process.env.SWAYBOUND_QA_API_ENTRY).href);
`
  apiProcess = manageChild(spawn(process.execPath, ['--input-type=module', '-e', apiProgram], { cwd: dirname(apiEntry), env: childEnvironment({ SWAYBOUND_QA_API_PORT: String(apiPort), SWAYBOUND_QA_API_ORIGIN: apiOrigin, SWAYBOUND_QA_WEB_ORIGIN: origin, SWAYBOUND_QA_MAIL: join(scratch, 'mail') }), stdio: ['ignore', 'ignore', 'ignore'] }))
  report.cleanupReceipt.apiPid = apiProcess.child.pid
  await checkpoint()
  await waitApi(apiOrigin, apiProcess)
  vite = await createServer({ root: webRoot, configLoader: 'runner', envDir: false, cacheDir: join(scratch, 'vite'), logLevel: 'error', define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) }, server: { host: '127.0.0.1', port: webPort, strictPort: true } })
  await vite.listen()
  report.listeners = { origin, apiOrigin, isolatedProcesses: true }
  for (const [name, browserType] of [['chromium', chromium], ['webkit', webkit]].filter(([name]) => requested.includes(name))) await journey(name, browserType, origin, apiOrigin)
  report.status = report.browsers.length === requested.length && report.browsers.every(result => result.status === 'passed') ? 'passed' : 'failed'
} catch (error) { report.status = 'failed'; report.error = error.message }
finally {
  await finalizeResources(report, {
    database: () => databaseOperation('cleanup', { name: qaName, accounts }),
    api: () => apiProcess?.stop() ?? { stopped: true, started: false },
    vite: async () => { if (vite) await vite.close(); return { stopped: true, started: Boolean(vite) } },
    scratch: async () => { if (scratch) await rm(scratch, { recursive: true, force: true }); return { removed: Boolean(scratch) } },
  }, {
    final: async () => {
      report.finishedAt = new Date().toISOString()
      await writeFile(join(evidence, 'browser-results.json'), JSON.stringify(report, null, 2) + '\n')
    },
  })
}
console.log(JSON.stringify({ status: report.status, browsers: report.browsers.map(result => ({ browser: result.browser, status: result.status, ...(result.reportErrors ? { reportErrors: result.reportErrors } : {}) })), cleanup: report.cleanup, ...(report.error ? { error: report.error } : {}), ...(report.reportErrors ? { reportErrors: report.reportErrors } : {}) }, null, 2))
if (report.status !== 'passed') process.exitCode = 1
