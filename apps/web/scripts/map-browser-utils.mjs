import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const sha256 = value => createHash('sha256').update(value).digest('hex')
export const isMain = url => !!process.argv[1] && fileURLToPath(url) === resolve(process.argv[1])
export const twoFrames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
export const inspector = page => page.getByRole('complementary', { name: 'Map inspector', exact: true })
export const canvas = page => page.getByLabel('Level map canvas', { exact: true })
export const undo = page => page.locator('.history-tools').getByRole('button', { name: /Undo$/ })
export const redo = page => page.locator('.history-tools').getByRole('button', { name: /Redo$/ })

export async function writeJson(path, value) { await mkdir(dirname(path), { recursive: true }); await writeFile(path, JSON.stringify(value, null, 2) + '\n') }
async function withFileMenu(page, action) {
  const menu = page.locator('.editor-action-file')
  const count = await menu.count()
  if (!count) return action(page)
  assert.equal(count, 1, 'Unique File action group')
  const wasOpen = await menu.evaluate(element => element.open)
  if (!wasOpen) {
    await menu.locator('summary').click(); await twoFrames(page)
    assert.equal(await menu.evaluate(element => element.open), true, 'Real File summary opens the action menu')
  }
  try { return await action(menu) }
  finally {
    if (!wasOpen) {
      await menu.locator('summary').click(); await twoFrames(page)
      assert.equal(await menu.evaluate(element => element.open), false, 'File menu returns to its original collapsed state')
    }
  }
}
export async function exportMap(page, path) {
  const download = await withFileMenu(page, async scope => {
    const [download] = await Promise.all([page.waitForEvent('download'), scope.getByRole('button', { name: /^Export JSON(?:\s|$)/ }).click()])
    return download
  })
  const body = await readFile(await download.path(), 'utf8'), value = JSON.parse(body)
  const message = page.locator('[role="alert"], [role="status"]').filter({ hasText: 'JSON export requested.' })
  if (await message.count()) await message.getByRole('button', { name: 'Dismiss message', exact: true }).click()
  if (path) await writeFile(path, body)
  return value
}
export async function importMap(page, document, name = 'fictional-map.v2.json') {
  await page.getByLabel('Import level JSON', { exact: true }).setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(document)) })
}
export async function waitRecovery(page) { await page.locator('.recovery-status.is-saved').waitFor({ timeout: 10000 }); await twoFrames(page) }
export async function historyState(page) {
  await waitRecovery(page)
  return page.evaluate(() => {
    const buttons = [...document.querySelectorAll('.history-tools button')]
    const recovery = Object.keys(localStorage).filter(key => key.startsWith('swaybound:recovery:')).map(key => { try { const record = JSON.parse(localStorage.getItem(key)); return { generation: record.generation, baseRevision: record.baseRevision } } catch { return null } }).filter(Boolean).sort((a, b) => a.generation - b.generation)
    return { undo: { disabled: buttons[0].disabled, title: buttons[0].title }, redo: { disabled: buttons[1].disabled, title: buttons[1].title }, sync: document.querySelector('.workshop-status > span:last-child')?.textContent, recovery, selected: [...document.querySelectorAll('.entity-list button[aria-pressed="true"]')].map(node => node.textContent) }
  })
}
export async function assertUnchanged(page, source, before, message) {
  assert.deepEqual(await exportMap(page), source, `${message}: exact JSON`)
  assert.deepEqual(await historyState(page), before, `${message}: history, selection, dirty status and recovery generations`)
}
export async function viewState(page) {
  await page.waitForFunction(() => window.__mapCamera?.scale > 0)
  return page.evaluate(() => ({ x: window.__mapCamera.x, y: window.__mapCamera.y, scale: window.__mapCamera.scale }))
}
export async function fitView(page, document) {
  await page.getByRole('button', { name: 'Fit map', exact: true }).click(); await twoFrames(page)
  const view = await viewState(page), box = await canvas(page).boundingBox()
  assert.ok(box && box.width > 0 && box.height > 0)
  assert.ok(view.x >= -1 && view.y >= -1, 'Fit includes map origin')
  assert.ok(view.x + document.dimensions.width * 32 * view.scale <= box.width + 1, 'Fit includes far-right edge')
  assert.ok(view.y + document.dimensions.height * 32 * view.scale <= box.height + 1, 'Fit includes bottom edge')
  return { view, box }
}
export async function focusCell(page, x, y, scale = .8) {
  // Real wheel zoom/pan, calculated from observation-only canvas transforms.
  await page.getByRole('button', { name: 'Fit map', exact: true }).click(); await twoFrames(page)
  let view = await viewState(page), box = await canvas(page).boundingBox()
  await page.mouse.move(box.x + view.x + (x + .5) * 32 * view.scale, box.y + view.y + (y + .5) * 32 * view.scale)
  await page.keyboard.down('Control')
  try { await page.mouse.wheel(0, -Math.log(scale / view.scale) / .003) } finally { await page.keyboard.up('Control') }
  // WebKit rounds wheel deltas. Require the intended detail scale within 2%,
  // then use the observed transform for every subsequent pointer coordinate.
  await page.waitForFunction(expected => Math.abs(window.__mapCamera.scale - expected) < expected * .02, scale)
  view = await viewState(page); box = await canvas(page).boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.wheel(view.x + (x + .5) * 32 * view.scale - box.width / 2, view.y + (y + .5) * 32 * view.scale - box.height / 2)
  await twoFrames(page)
  return viewState(page)
}
export async function clickCell(page, x, y) {
  const view = await viewState(page), box = await canvas(page).boundingBox()
  const localX = view.x + (x + .5) * 32 * view.scale, localY = view.y + (y + .5) * 32 * view.scale
  assert.ok(localX > 0 && localY > 0 && localX < box.width && localY < box.height, 'Cell is within the real canvas viewport')
  await page.mouse.click(box.x + localX, box.y + localY); await twoFrames(page)
}
export async function paintCell(page, layer, material, x, y) {
  const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
  await palette.getByRole('searchbox', { name: 'Search palette', exact: true }).fill('')
  await palette.getByRole('tab', { name: 'Building blocks / decor', exact: true }).click()
  await palette.getByRole('button', { name: { terrain: 'Terrain', back: 'Behind', front: 'In front' }[layer], exact: true }).click()
  // Selection buttons carry aria-pressed. Contextual Help siblings do not.
  const choice = palette.locator('.tile-options button[aria-pressed]').filter({ has: page.getByText(material, { exact: true }) })
  assert.equal(await choice.count(), 1, `Unique anchored palette material ${material}`)
  await choice.click(); await clickCell(page, x, y)
}
export async function stageWindow(page, target) {
  const settings = page.locator('.map-settings')
  if (!await settings.evaluate(node => node.open)) await settings.locator('summary').click()
  for (const [key, label] of [['originX', 'Boundary left'], ['originY', 'Boundary top'], ['width', 'Map columns'], ['height', 'Map rows']]) if (target[key] !== undefined) await page.getByLabel(label, { exact: true }).fill(String(target[key]))
  await page.getByRole('button', { name: 'Preview size', exact: true }).click(); await twoFrames(page)
}
export async function applyWindow(page) { await page.getByRole('button', { name: 'Apply resize', exact: true }).click(); await twoFrames(page) }
export async function cancelWindow(page) { await page.getByRole('button', { name: 'Cancel resize', exact: true }).click(); await twoFrames(page) }
export async function dragHandle(page, edge, dx, dy, { cancel = false } = {}) {
  const handle = page.getByRole('button', { name: `Resize ${edge} boundary`, exact: true }), view = await viewState(page)
  await handle.scrollIntoViewIfNeeded()
  const box = await handle.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y); await page.mouse.down()
  try {
    await page.mouse.move(x + dx * 32 * view.scale, y + dy * 32 * view.scale, { steps: 4 })
    if (cancel) await page.keyboard.press('Escape')
  } finally { await page.mouse.up() }
  await twoFrames(page)
}

async function observe(page) {
  await page.addInitScript(() => {
    window.__mapBridge = { last: null, starts: [], commands: [] }
    let factory
    Object.defineProperty(window, 'swayboundDesktopCreate', { configurable: true, get: () => factory, set: original => {
      factory = documentJson => {
        const document = JSON.parse(documentJson), invoke = original(documentJson)
        window.__mapBridge.starts.push({ dimensions: document.dimensions, entityCount: document.entities.length })
        return commandJson => {
          const result = invoke(commandJson), state = JSON.parse(result)
          // Observation only: invoke/result/commands, clocks and world are untouched.
          const selected = { error: state.error, phase: state.phase, paused: state.paused, player: state.player, tick: state.tick, deaths: state.deaths, attempts: state.attempts, mechanismCount: state.mechanisms?.length }
          window.__mapBridge.last = selected
          window.__mapBridge.commands.push({ command: JSON.parse(commandJson), state: selected })
          if (window.__mapBridge.commands.length > 600) window.__mapBridge.commands.shift()
          return result
        }
      }
    } })
    const flags = new WeakMap()
    for (const method of ['setTransform', 'translate', 'scale', 'drawImage']) {
      const original = CanvasRenderingContext2D.prototype[method]
      CanvasRenderingContext2D.prototype[method] = function (...args) {
        if (this.canvas.getAttribute('aria-label') === 'Level map canvas') {
          if (method === 'setTransform') { flags.set(this, {}); window.__mapOverviewDraws = [] }
          const state = flags.get(this)
          if (method === 'translate' && state && !state.translated) { state.translated = true; window.__mapCamera = { x: args[0], y: args[1], scale: window.__mapCamera?.scale } }
          if (method === 'scale' && state?.translated && !state.scaled) { state.scaled = true; window.__mapCamera.scale = args[0] }
          if (method === 'drawImage' && args[0] instanceof HTMLCanvasElement) window.__mapOverviewDraws.push({ width: args[0].width, height: args[0].height })
        }
        return original.apply(this, args)
      }
    }
  })
}

async function installOwnerFixture(page, origin, apiOrigin, source, contracts) {
  const account = { id: 'b017f5a9-fac1-41b2-b344-74c8222e95e1', name: 'Map browser fixture', email: 'map-fixture@swaybound.test', emailVerified: true, role: 'author' }
  const requests = [], violations = [], records = new Map(), attempts = new Map()
  const makeRecord = (document, id = '36be5fda-02eb-4d76-a8c3-77c938bb10cd', revision = 1) => {
    const parsed = contracts.parseLevelV2(document)
    return { id, title: parsed.title, document: parsed, schemaVersion: 2, revision, contentHash: sha256(contracts.canonicalJson(parsed)), archivedAt: null, createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-01T00:00:00Z' }
  }
  const initial = makeRecord(source); records.set(initial.id, initial)
  await page.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method()
    if (url.origin !== apiOrigin && !url.pathname.startsWith('/api/')) {
      if (url.origin === origin || !['http:', 'https:'].includes(url.protocol)) { await route.continue(); return }
      violations.push(`External request blocked: ${url.origin}${url.pathname}`); await route.abort(); return
    }
    const path = url.pathname, headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-swaybound-account', 'access-control-allow-methods': 'GET,POST,PUT,OPTIONS' }
    if (method === 'OPTIONS') { await route.fulfill({ status: 204, headers }); return }
    let status = 200, value
    try {
      if (path === '/api/v1/me' && method === 'GET') value = account
      else if (path === '/api/v1/community/publications' && method === 'GET') value = { items: [], nextCursor: null }
      else if (path.startsWith('/api/v1/drafts')) {
        assert.equal(request.headers()['x-swaybound-account'], account.id, 'Owner precondition required even for fictional transport')
        if (path === '/api/v1/drafts' && method === 'GET') value = { drafts: [...records.values()], nextCursor: null }
        else if (path === '/api/v1/drafts' && method === 'POST') {
          const body = request.postDataJSON(); assert.equal(typeof body.requestId, 'string')
          if (attempts.has(body.requestId)) value = records.get(attempts.get(body.requestId))
          else { value = makeRecord(body.document, randomUUID()); records.set(value.id, value); attempts.set(body.requestId, value.id) }
          status = 201
        } else if (/^\/api\/v1\/drafts\/[0-9a-f-]{36}$/.test(path)) {
          const id = path.split('/').at(-1), saved = records.get(id); assert.ok(saved, 'Fixture record exists')
          if (method === 'GET') value = saved
          else if (method === 'PUT') {
            const body = request.postDataJSON(); assert.equal(body.expectedRevision, saved.revision, 'Optimistic fixture revision')
            value = makeRecord(body.document, id, saved.revision + 1); records.set(id, value)
          } else throw new Error(`Unexpected fixture method ${method}`)
        } else throw new Error(`Unexpected fixture path ${path}`)
      } else throw new Error(`Unimplemented fixture request ${method} ${path}`)
    } catch (error) { violations.push(error.message); status = 500; value = { code: 'FIXTURE_FAILURE', message: error.message } }
    requests.push({ method, path, status, ...(value?.contentHash ? { revision: value.revision, contentHash: value.contentHash } : {}) })
    await route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(value) })
  })
  return { account, requests, violations, id: initial.id, current: () => structuredClone(records.get(initial.id)) }
}

export async function openEditor(page, origin, { reload = false } = {}) {
  if (reload) await page.reload()
  else { await page.goto(origin + '/projects'); await page.getByRole('button', { name: /^Open (?:stage|level)(?:\s|$)/ }).first().click() }
  await canvas(page).waitFor(); await viewState(page); await waitRecovery(page)
  await page.getByRole('button', { name: process.env.MAP_SAVE_LABEL ?? 'Save draft', exact: true }).waitFor()
  await withFileMenu(page, scope => scope.getByRole('button', { name: process.env.MAP_DUPLICATE_LABEL ?? 'Duplicate level', exact: true }).waitFor())
}
/** Historical boundary/capacity fixtures deliberately exercise the supported
 * v1 authored rectangles. Undo only the explicit authoring upgrade; parsing,
 * server records and fixed identities are untouched by this fixture seam. */
async function preserveLegacyFixture(page, source) {
  if (!source.entities.some(entity => entity.definitionVersion === 1 && ['railPlatform', 'tiltElevator'].includes(entity.kind))) return
  assert.equal(await undo(page).getAttribute('title'), 'Update moving mechanisms', 'Legacy fixture opens with one separate upgrade command')
  await undo(page).click(); await twoFrames(page); await waitRecovery(page)
}
export async function saveAndReload(ctx, expected) {
  const { page, fixture, origin, result } = ctx
  const pending = page.waitForResponse(response => response.url().endsWith(`/api/v1/drafts/${fixture.id}`) && response.request().method() === 'PUT')
  await page.getByRole('button', { name: process.env.MAP_SAVE_LABEL ?? 'Save draft', exact: true }).click()
  const response = await pending; assert.equal(response.status(), 200)
  await page.waitForFunction(() => !/unsaved (?:edits|changes)/i.test(document.querySelector('.workshop-status > span:last-child')?.textContent ?? ''))
  await waitRecovery(page)
  assert.deepEqual(fixture.current().document, expected, 'Fictional owner transport received exact edited document')
  await openEditor(page, origin, { reload: true })
  if (ctx.preserveLegacyMovingShore) await preserveLegacyFixture(page, expected)
  const actual = await exportMap(page, ctx.path('reload.v2.json'))
  assert.deepEqual(actual, expected, 'Reload from same fictional owner record/recovery preserves all arrays and geometry')
  result.transport = { scope: 'In-memory owner-bound UI fixture, not a database or auth acceptance', revision: fixture.current().revision, contentHash: fixture.current().contentHash }
}
export async function playToGoal(ctx, expected) {
  const { page, result } = ctx
  const play = page.getByRole('button', { name: 'On this computer', exact: true })
  if (!await play.isVisible()) await page.getByText('Play', { selector: 'summary', exact: true }).click()
  await play.click()
  const dialog = page.getByRole('dialog', { name: expected.title, exact: true })
  await dialog.locator('canvas[aria-label^="Playable level."]').waitFor()
  await page.bringToFront(); await page.waitForFunction(() => window.__mapBridge?.last != null)
  if ((await page.evaluate(() => window.__mapBridge.last)).paused) await dialog.getByRole('button', { name: 'Resume', exact: true }).click()
  await page.waitForFunction(() => window.__mapBridge.last?.player?.grounded && !window.__mapBridge.last.paused, undefined, { timeout: 15000 })
  await dialog.locator('canvas[aria-label^="Playable level."]').focus()
  const initial = await page.evaluate(() => window.__mapBridge.last)
  await page.keyboard.down('ArrowRight')
  try { await page.waitForFunction(() => window.__mapBridge.last?.phase === 'completed', undefined, { timeout: 15000 }) }
  finally { await page.keyboard.up('ArrowRight') }
  const runtime = await page.evaluate(() => ({ starts: window.__mapBridge.starts, initialCommands: window.__mapBridge.commands.slice(0, 3), last: window.__mapBridge.last, advances: window.__mapBridge.commands.filter(item => item.command.type === 'advance' && item.command.movement?.horizontal === 1).length }))
  assert.equal(runtime.last.deaths, 0); assert.ok(runtime.advances > 0, 'Real keyboard input reached the compiled Dart bridge')
  assert.deepEqual(runtime.starts.at(-1).dimensions, expected.dimensions)
  assert.equal(runtime.starts.at(-1).entityCount, expected.entities.length)
  await dialog.getByRole('heading', { name: 'Light restored', exact: true }).waitFor()
  await page.screenshot({ path: ctx.path('runtime-completed.png'), fullPage: true })
  await writeJson(ctx.path('runtime.json'), { mode: 'Real browser keyboard through production session and compiled Dart runtime', initial, ...runtime })
  await dialog.getByRole('button', { name: /^Return to editor/ }).click()
  assert.deepEqual(await exportMap(page), expected, 'Runtime leaves editor document intact')
  result.runtime = { phase: runtime.last.phase, deaths: runtime.last.deaths, tick: runtime.last.tick, keyboardAdvances: runtime.advances }
}
export async function timed(result, name, action) {
  const start = performance.now(); const value = await action()
  result.timingsMs ??= {}; result.timingsMs[name] = Math.round((performance.now() - start) * 10) / 10
  return value
}

export async function runSuite(suite, scenarios, sourceFiles) {
  const repository = resolve(process.env.MAP_REPOSITORY_ROOT ?? fileURLToPath(new URL('../../..', import.meta.url)))
  const webRoot = join(repository, 'apps/web'), require = createRequire(join(webRoot, 'package.json'))
  const contracts = await import(pathToFileURL(join(repository, 'packages/contracts/dist/index.js')).href)
  assert.equal(contracts.V2_LIMITS.cells, 16384, 'Build/apply W06 contracts before browser acceptance')
  const { chromium, webkit } = require('playwright')
  const output = resolve(process.env.MAP_EVIDENCE_DIRECTORY ?? join(repository, 'output/playwright', suite)); await mkdir(output, { recursive: true })
  const runtimeSha256 = sha256(await readFile(join(webRoot, 'public/desktop-playtest/runtime.js')))
  const report = { suite, startedAt: new Date().toISOString(), status: 'running', boundary: { transport: 'Fictional verified owner; intercepted requests and in-memory revision records. No real account, database, external API, email, publication, or physical sensor.', hooks: 'Canvas transforms/drawImage and compiled Dart bridge calls are observed without changing arguments, outputs, state, clock or physics.', runtime: 'Production compiled Dart plus real browser keyboard; no fabricated runtime state.', screenshots: 'Only fictional fixture maps/account details.' }, runtimeSha256, uiLabels: { save: process.env.MAP_SAVE_LABEL ?? 'Save draft', duplicate: process.env.MAP_DUPLICATE_LABEL ?? 'Duplicate level' }, sourceSha256: {}, results: [] }
  for (const relative of sourceFiles) report.sourceSha256[relative] = sha256(await readFile(join(repository, relative)))
  const apiOrigin = 'http://127.0.0.1:39997'
  let server, origin = process.env.MAP_ORIGIN
  if (origin) { const url = new URL(origin); assert.equal(url.protocol, 'http:'); assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)); origin = url.origin }
  else {
    const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
    server = await createServer({ root: webRoot, configLoader: 'runner', envDir: false, cacheDir: join(output, '.vite-cache'), logLevel: 'error', define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) }, server: { host: '127.0.0.1', port: 0 } })
    await server.listen(); const address = server.httpServer.address(); assert.ok(address && typeof address !== 'string'); origin = `http://127.0.0.1:${address.port}`
  }
  const requested = (process.env.MAP_BROWSERS ?? 'chromium,webkit').split(',')
  assert.ok(requested.length && requested.every(name => ['chromium', 'webkit'].includes(name)), 'MAP_BROWSERS supports chromium,webkit')
  report.requestedBrowsers = requested
  report.completeBrowserMatrix = requested.includes('chromium') && requested.includes('webkit')
  try {
    for (const [browserName, type] of [['chromium', chromium], ['webkit', webkit]].filter(([name]) => requested.includes(name))) {
      let browser
      try {
        browser = await type.launch({ headless: process.env.MAP_HEADED !== '1' })
        for (const scenario of scenarios) {
          const result = { browser: browserName, scenario: scenario.name, status: 'running' }; report.results.push(result)
          const directory = join(output, browserName, scenario.name); await mkdir(directory, { recursive: true })
          const context = await browser.newContext({ viewport: { width: 1600, height: 1100 }, acceptDownloads: true, serviceWorkers: 'block' })
          const page = await context.newPage(), errors = [], runtimeResponses = []
          page.setDefaultTimeout(10000)
          page.on('pageerror', error => errors.push(error.message))
          page.on('dialog', dialog => { void (dialog.type() === 'beforeunload' ? dialog.accept() : dialog.dismiss()) })
          page.on('response', response => { if (new URL(response.url()).pathname === '/desktop-playtest/runtime.js') runtimeResponses.push(response.body().then(body => sha256(body))) })
          let fixture
          const path = name => join(directory, name)
          try {
            const source = contracts.parseLevelV2(scenario.fixture(contracts))
            await writeJson(path('source.v2.json'), source); await observe(page)
            fixture = await installOwnerFixture(page, origin, apiOrigin, source, contracts)
            const ctx = { page, contracts, fixture, source, origin, result, path, preserveLegacyMovingShore: !!scenario.preserveLegacyMovingShore }
            await timed(result, 'open', () => openEditor(page, origin))
            if (scenario.preserveLegacyMovingShore) { await preserveLegacyFixture(page, source); result.fixturePolicy = 'Explicit Undo of the authoring upgrade keeps historical v1 geometry in this regression; no parser bypass.' }
            assert.deepEqual(await exportMap(page), source, 'Editor opened exact validated fixture')
            await scenario.run(ctx)
            const servedRuntimeHashes = await Promise.all(runtimeResponses)
            for (const hash of servedRuntimeHashes) assert.equal(hash, runtimeSha256, 'Served runtime matches recorded compiled file')
            assert.deepEqual(fixture.violations, []); assert.deepEqual(errors, [])
            result.servedRuntimeHashes = servedRuntimeHashes; result.status = 'passed'
            await page.screenshot({ path: path('final.png'), fullPage: true })
          } catch (error) {
            result.status = 'failed'; result.error = error.message
            await page.screenshot({ path: path('failure.png'), fullPage: true, timeout: 5000 }).catch(() => {})
            await writeJson(path('failure.json'), { message: error.message, pageErrors: errors, fixtureViolations: fixture?.violations, observation: await page.evaluate(() => ({ camera: window.__mapCamera, bridge: window.__mapBridge?.last, alerts: [...document.querySelectorAll('[role="alert"]')].map(node => node.textContent) })).catch(() => null) })
          } finally {
            if (fixture) await writeJson(path('fixture-requests.json'), fixture.requests)
            await context.close(); await writeJson(join(output, 'browser-results.json'), report)
          }
          console.log(`${suite} ${browserName} ${scenario.name}: ${result.status}`)
        }
      } catch (error) { report.results.push({ browser: browserName, scenario: 'browser-launch-or-harness', status: 'failed', error: error.message }) }
      finally { await browser?.close() }
    }
    report.status = report.results.length === requested.length * scenarios.length && report.results.every(result => result.status === 'passed') ? 'passed' : 'failed'
    report.finishedAt = new Date().toISOString(); await writeJson(join(output, 'browser-results.json'), report)
    return report
  } finally { await server?.close() }
}
