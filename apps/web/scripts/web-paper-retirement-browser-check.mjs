import { paperOptionValues } from './paper-select-helper.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { COMPONENTS, LEVEL_THEMES, THEME_AUTHORING_COMPONENTS, canonicalHash, createLevelV2 } from '../../../packages/contracts/dist/index.js'
import { installUiBrowserFixture, uiFixture } from './ui-browser-fixture.mjs'
import { waitForPlayableRuntime } from './issue50-browser-utils.mjs'

const root = fileURLToPath(new URL('../../..', import.meta.url)), webRoot = join(root, 'apps/web')
const evidence = process.env.WEB_PAPER_RETIREMENT_EVIDENCE_DIRECTORY ?? join(root, 'docs/evidence/2026-10-04-web-paper-retirement/browser')
const resumePath = process.env.WEB_PAPER_RETIREMENT_RESUME_REPORT
const prior = resumePath ? JSON.parse(await readFile(resumePath, 'utf8')) : null
const apiOrigin = 'http://127.0.0.1:39995'
const paper = createLevelV2('Historical Mobile-only Paper')
const v1 = JSON.parse(await readFile(join(root, 'packages/contracts/fixtures/public-play/v1.json'), 'utf8')).stage.document
const universal = JSON.parse(await readFile(join(root, 'packages/contracts/fixtures/v2/theme-universal-components.json'), 'utf8')).filter(entry => entry.document.assetPackId !== 'paper-theatre-v1')
const sha = value => createHash('sha256').update(value).digest('hex')
const sourcePaths = ['apps/web/scripts/web-paper-retirement-browser-check.mjs', 'apps/web/scripts/paper-select-helper.mjs', 'apps/web/scripts/ui-browser-fixture.mjs', 'apps/web/scripts/retained-browser-fixture.mjs', 'apps/web/src/editor/web-availability.ts', 'apps/web/src/editor/Workshop.tsx', 'apps/web/src/editor/view/MapCanvas.tsx', 'apps/web/src/editor/view/map-renderer.ts', 'apps/web/src/editor/view/material-icons.tsx', 'apps/web/src/projects/ProjectEditor.tsx', 'apps/web/src/projects/ProjectLibrary.tsx', 'apps/web/src/projects/StageCard.tsx', 'apps/web/src/projects/remote-draft.ts', 'apps/web/src/projects/LegacyDraftRecovery.tsx', 'apps/web/src/projects/legacy-draft.ts', 'apps/web/src/editor/view/browser-draft.ts', 'apps/web/src/community/ui.tsx', 'apps/web/src/community/PublicPages.tsx', 'apps/web/src/community/ModerationPages.tsx', 'apps/web/src/versions/SavedVersionsPanel.tsx', 'apps/web/src/desktop-playtest/renderer.ts', 'apps/web/src/desktop-playtest/alpine-renderer.ts', 'apps/web/src/desktop-playtest/gouache-renderer.ts', 'apps/web/src/desktop-playtest/round-door-renderer.ts', 'apps/web/src/art/unavailable-art.ts', 'apps/web/src/art/compass-pose.ts', 'apps/web/src/art/spike-backing.ts', 'apps/web/src/art/themed-traversal.ts', 'apps/web/src/art/themed-mechanisms.ts', 'apps/web/src/art/themed-mechanism-assets.ts', 'apps/web/src/art/alpine-pack.ts', 'apps/web/src/art/gouache-pack.ts', 'apps/web/src/art/round-door-pack.ts', 'apps/web/public/desktop-playtest/runtime.js']
const report = { suite: 'web-paper-retirement', status: 'running', startedAt: new Date().toISOString(), boundary: 'Real Vite Web editor, Canvas and compiled shared Dart desktop runtime. Fictional intercepted account/draft/public/admin/version APIs only. No real database, account, publication, phone, deployment or device claim. Local storage seeds are explicitly fictional recovery inputs; Canvas observations forward original calls unchanged.', results: prior?.results.filter(result => result.status === 'passed') ?? [], resumedFrom: resumePath ? relative(root, resumePath) : undefined, priorPassedCount: prior?.results.filter(result => result.status === 'passed').length ?? 0 }
let server, temporary, origin, activeSession
const hashes = async () => {
  const artwork = []
  for (const folder of ['glowworm', 'alpine', 'round-door']) {
    const manifestPath = `apps/web/public/art/${folder}/manifest.json`
    const manifest = JSON.parse(await readFile(join(root, manifestPath), 'utf8'))
    artwork.push(manifestPath, ...Object.values(manifest.files).map(asset => `apps/web/public/art/${folder}/${asset.file}`))
  }
  return Object.fromEntries(await Promise.all([...new Set([...sourcePaths, ...artwork])].map(async path => [path, sha(await readFile(join(root, path)))])))
}
const save = async () => { await mkdir(evidence, { recursive: true }); await writeFile(join(evidence, 'browser-results.json'), JSON.stringify(report, null, 2) + '\n') }
async function frames(page, n = 3) { await page.evaluate(async n => { while (n--) await new Promise(resolve => requestAnimationFrame(resolve)) }, n) }
async function screenshot(page, name) { const path = join(evidence, name + '.png'); await page.screenshot({ path, fullPage: true }); return relative(root, path) }
async function exportMap(page) {
  const file = page.getByText('File', { selector: 'summary', exact: true })
  if (!await page.getByRole('button', { name: /^Export JSON/ }).isVisible()) await file.click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Export JSON/ }).click()])
  const value = JSON.parse(await readFile(await download.path(), 'utf8'))
  await file.click(); return value
}
async function newPage(browser, document = uiFixture.document, role = 'admin') {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, serviceWorkers: 'block' })
  const page = await context.newPage(), errors = [], requests = [], writes = []
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) { requests.push(request.url()); if (!['GET', 'OPTIONS'].includes(request.method())) writes.push(request.method() + ' ' + new URL(request.url()).pathname) } })
  await page.route('**/*', async route => { const url = new URL(route.request().url()); if (url.origin === origin || url.origin === apiOrigin) await route.continue(); else await route.abort() })
  await installUiBrowserFixture(page, origin, { document, role })
  return activeSession = { context, page, errors, requests, writes }
}
async function run(browserName, browser, name, action) {
  if (report.results.some(result => result.browser === browserName && result.scenario === name && result.status === 'passed')) return
  let session
  activeSession = null
  const result = { browser: browserName, scenario: name, status: 'running' }
  try { session = await action(result); assert.deepEqual(session.errors.filter(error => !/^ResizeObserver loop/.test(error)), []); result.status = 'passed' }
  catch (error) { session ??= activeSession; result.status = 'failed'; result.error = error.message; if (session?.page) { result.body = (await session.page.locator('body').innerText()).slice(0, 5000); result.pageErrors = session.errors; result.failureScreenshot = await screenshot(session.page, browserName + '-' + name + '-failed') } }
  finally { await session?.context.close(); report.results.push(result); await save(); console.log(`${browserName} ${name}: ${result.status}${result.error ? ' · ' + result.error : ''}`) }
}
async function direct(browserName, browser, kind, document) {
  let session = await newPage(browser, paper)
  const { page } = session
  if (document?.schemaVersion === 1) {
    const hash = await canonicalHash(document)
    await page.route('**/api/v1/drafts/' + uiFixture.draftId, route => route.fulfill({ json: { id: uiFixture.draftId, title: 'Legacy room', document, schemaVersion: 1, revision: 3, contentHash: hash, archivedAt: null, createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-01T00:00:00Z' } }))
  }
  const path = kind === 'editor' ? `/projects/${uiFixture.draftId}` : kind === 'public' ? `/community/stages/${uiFixture.publicationId}` : `/community/review/${uiFixture.submissionId}`
  await page.goto(origin + path)
  await page.getByText(/This theme is available only on Mobile/).waitFor()
  assert.equal(await page.getByLabel('Level map canvas', { exact: true }).count(), 0)
  assert.equal(await page.getByRole('button', { name: /^On this computer$|^Open in Workshop|^Approve/ }).count(), 0)
  assert.equal(session.writes.length, 0)
  return session
}
async function checkBrowser(name, engine) {
  const browser = await engine.launch({ headless: true })
  try {
    for (const kind of ['editor', 'public', 'admin']) await run(name, browser, 'paper-direct-' + kind, async result => {
      const session = await direct(name, browser, kind); result.screenshot = await screenshot(session.page, `${name}-paper-${kind}`); result.noWrites = true; return session
    })
    await run(name, browser, 'implicit-v1-editor', async result => { const session = await direct(name, browser, 'editor', v1); result.noCanvas = true; return session })
    await run(name, browser, 'paper-hidden-lists', async result => {
      const session = await newPage(browser, paper), { page } = session
      for (const path of ['/projects', '/community', '/community/moderation']) { await page.goto(origin + path); await page.waitForLoadState('networkidle'); assert.equal(await page.getByText(paper.title, { exact: true }).count(), 0); assert.equal(await page.locator('.stage-card, .community-card').count(), 0) }
      assert.ok(session.requests.some(url => new URL(url).searchParams.get('excludeAssetPack') === 'paper-theatre-v1'))
      assert.equal(session.writes.length, 0); result.filteredRequests = session.requests.filter(url => new URL(url).searchParams.has('excludeAssetPack')); return session
    })
    await run(name, browser, 'paper-import-and-recovery', async result => {
      const session = await newPage(browser), { page } = session
      const slot = 'swaybound:recovery:local:workshop:0', raw = JSON.stringify({ version: 1, owner: 'local', project: 'workshop', generation: 0, savedAt: Date.now(), baseRevision: null, document: paper })
      await page.addInitScript(({ slot, raw }) => localStorage.setItem(slot, raw), { slot, raw })
      await page.goto(origin + '/projects')
      await page.getByRole('button', { name: 'Show recovery options' }).click()
      await page.getByText(/original browser recovery is retained for export/).waitFor()
      assert.equal(await page.getByRole('button', { name: 'Import into this account' }).count(), 0)
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export previous draft JSON' }).click()])
      assert.deepEqual(JSON.parse(await readFile(await download.path(), 'utf8')), paper)
      await page.goto(`${origin}/projects/${uiFixture.draftId}`); await page.getByLabel('Level title').waitFor()
      const before = await exportMap(page), fixturePath = join(temporary, 'paper-import.json'); await writeFile(fixturePath, JSON.stringify(paper))
      await page.getByLabel('Import level JSON').setInputFiles(fixturePath); await page.getByText('This theme is available only on Mobile.', { exact: false }).waitFor()
      assert.deepEqual(await exportMap(page), before)
      assert.equal(await page.evaluate(slot => localStorage.getItem(slot), slot), raw)
      result.screenshot = await screenshot(page, `${name}-paper-import-rejected`); result.exactRecoveryExport = true; result.documentUnchanged = true; return session
    })
    await run(name, browser, 'paper-preview-cache', async result => {
      const session = await newPage(browser, paper), { page } = session, hash = await canonicalHash(paper)
      const row = { id: uiFixture.draftId, title: paper.title, schemaVersion: 2, revision: 3, contentHash: hash, archivedAt: null, createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-01T00:00:00Z' }
      // Simulate a stale/misbehaving list despite the requested exclusion; the actual GET still supplies canonical Paper data.
      await page.route('**/api/v1/drafts?*', route => route.fulfill({ json: { drafts: [row], nextCursor: null } }))
      await page.goto(origin + '/projects')
      await page.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/drafts/' + uiFixture.draftId)
      await page.waitForFunction(() => !document.querySelector('.stage-card'))
      assert.equal(await page.getByText(paper.title, { exact: true }).count(), 0)
      assert.equal(session.writes.length, 0); result.staleListDefended = true; return session
    })
    await run(name, browser, 'saved-paper-preview-restore-block', async result => {
      const session = await newPage(browser), { page } = session, hash = await canonicalHash(paper)
      const saved = { id: '9e2d5e0c-59ba-4d59-a56f-73593810d992', draftId: uiFixture.draftId, name: 'Mobile-only archived version', notes: '', draftTitle: paper.title, schemaVersion: 2, sourceRevision: 3, contentHash: hash, createdAt: '2026-10-01T00:00:00Z', document: paper }
      await page.route('**/api/v1/drafts/*/saved-versions?*', route => { const { document: _document, ...summary } = saved; return route.fulfill({ json: { versions: [summary], nextCursor: null } }) })
      await page.route('**/api/v1/drafts/*/saved-versions/' + saved.id, route => route.fulfill({ json: saved }))
      await page.goto(`${origin}/projects/${uiFixture.draftId}`); await page.getByLabel('Level title').waitFor()
      const before = await exportMap(page)
      await page.locator('.editor-action-file > summary').click(); await page.getByRole('button', { name: 'Saved Versions', exact: true }).click()
      await page.getByText(/No Saved Versions yet/).waitFor()
      assert.equal(await page.getByRole('button').filter({ hasText: saved.name }).count(), 0)
      assert.equal(await page.getByRole('button', { name: /Restore to draft|Confirm restore|Play fixed/ }).count(), 0)
      await page.getByRole('button', { name: 'Close Saved Versions' }).click()
      assert.deepEqual(await exportMap(page), before); assert.equal(session.writes.length, 0)
      result.restoreRequestAbsent = true; return session
    })
    await run(name, browser, 'missing-art-retry', async result => {
      const session = await newPage(browser), { page } = session; let attempts = 0
      await page.route('**/art/glowworm/manifest.json', async route => { attempts++; if (attempts === 1) await route.fulfill({ status: 503, body: 'fixture missing artwork' }); else await route.continue() })
      await page.goto(`${origin}/projects/${uiFixture.draftId}`); await page.getByLabel('Level title').waitFor()
      const before = await exportMap(page)
      await page.getByRole('button', { name: 'Retry artwork', exact: true }).click()
      await page.getByRole('button', { name: 'Retry artwork', exact: true }).waitFor({ state: 'detached' })
      assert.ok(attempts >= 2); assert.deepEqual(await exportMap(page), before)
      result.screenshot = await screenshot(page, `${name}-artwork-retried`); result.attempts = attempts; result.documentUnchanged = true; return session
    })
    for (const entry of universal) await run(name, browser, entry.document.themeId, async result => {
      const session = await newPage(browser, entry.document), { page } = session
      await page.addInitScript(() => { const setTransform = CanvasRenderingContext2D.prototype.setTransform; CanvasRenderingContext2D.prototype.setTransform = function (...args) { if (this.canvas.getAttribute('aria-label') === 'Level map canvas') window.__retirementView = null; return setTransform.apply(this, args) }; const original = CanvasRenderingContext2D.prototype.translate; window.__retirementView = null; const scale = CanvasRenderingContext2D.prototype.scale; CanvasRenderingContext2D.prototype.translate = function (...args) { if (this.canvas.getAttribute('aria-label') === 'Level map canvas' && !window.__retirementView) window.__retirementView = { x: args[0], y: args[1], scale: null }; return original.apply(this, args) }; CanvasRenderingContext2D.prototype.scale = function (...args) { if (this.canvas.getAttribute('aria-label') === 'Level map canvas' && window.__retirementView?.scale === null) window.__retirementView.scale = args[0]; return scale.apply(this, args) } })
      await page.goto(`${origin}/projects/${uiFixture.draftId}`); await page.getByLabel('Level title').waitFor()
      const palette = page.locator('.palette')
      const ids = new Set()
      const tabs = palette.getByRole('tab')
      for (let i = 0; i < await tabs.count(); i++) { await tabs.nth(i).click(); for (const id of await palette.locator('[data-material-icon^="component:"]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-material-icon')))) ids.add(id) }
      assert.equal(ids.size, THEME_AUTHORING_COMPONENTS[entry.document.assetPackId].length)
      const toggle = page.getByRole('button', { name: /^Theme and scene/ }); if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click()
      assert.equal((await paperOptionValues(palette.getByLabel('Theme', { exact: true }))).includes('paper-theatre-v1'), false)
      await toggle.click()
      const before = await exportMap(page)
      await page.getByLabel('Level title').fill(before.title + ' · edited'); await page.getByLabel('Level title').press('Enter')
      assert.equal((await exportMap(page)).title, before.title + ' · edited')
      await page.locator('.history-tools').getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportMap(page), before)
      await page.getByRole('searchbox', { name: 'Search palette' }).fill(COMPONENTS.compassBridge.label)
      assert.equal(await palette.locator('[data-material-icon="component:compassBridge"]').count(), 1)
      await page.getByRole('searchbox', { name: 'Search palette' }).fill('')
      const search = page.getByRole('searchbox', { name: 'Search palette' })
      await search.fill(COMPONENTS.checkpoint.label)
      await palette.getByRole('button', { name: new RegExp('^' + COMPONENTS.checkpoint.label) }).first().click()
      await frames(page)
      const box = await page.getByLabel('Level map canvas', { exact: true }).boundingBox(), camera = await page.evaluate(() => window.__retirementView)
      assert.ok(camera?.scale && box)
      await page.mouse.click(box.x + camera.x + 2.5 * 32 * camera.scale, box.y + camera.y + 2.5 * 32 * camera.scale)
      const placed = await exportMap(page), marker = placed.entities.find(entity => entity.kind === 'checkpoint' && entity.x === 2 && entity.y === 2)
      assert.ok(marker, 'Actual palette placement creates a retained checkpoint')
      await page.locator('.history-tools').getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportMap(page), before)
      await search.fill('')
      await frames(page, 6); result.editorScreenshot = await screenshot(page, `${name}-${entry.document.themeId}-editor`)
      const play = page.getByRole('button', { name: 'On this computer', exact: true }); if (!await play.isVisible()) await page.locator('.editor-action-play > summary').click(); await play.click()
      await waitForPlayableRuntime(page); await frames(page, 12)
      result.playScreenshot = await screenshot(page, `${name}-${entry.document.themeId}-play`)
      await page.getByRole('button', { name: /^Return to editor/ }).click()
      assert.deepEqual(await exportMap(page), before)
      result.paletteCount = THEME_AUTHORING_COMPONENTS[entry.document.assetPackId].length; result.sceneLabel = LEVEL_THEMES[entry.document.themeId].label; result.titleUndo = true; result.palettePlacementUndo = true; result.desktopRendered = true
      return session
    })
  } finally { await browser.close() }
}
try {
  await mkdir(evidence, { recursive: true }); temporary = await mkdtemp(join(tmpdir(), 'web-paper-retirement-'))
  process.env.VITE_API_ORIGIN = apiOrigin
  server = await createServer({ root: webRoot, configLoader: 'runner', envDir: false, cacheDir: join(temporary, '.vite'), logLevel: 'error', define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) }, server: { host: '127.0.0.1', port: 0, watch: null } })
  await server.listen(); origin = 'http://127.0.0.1:' + server.httpServer.address().port
  report.origin = origin; report.sourceSha256Before = await hashes()
  if (prior) {
    const harnessPath = 'apps/web/scripts/web-paper-retirement-browser-check.mjs'
    const differences = Object.keys(prior.sourceSha256Before).filter(path => path !== harnessPath && prior.sourceSha256Before[path] !== report.sourceSha256Before[path])
    assert.deepEqual(differences, [], 'Original interrupted evidence matches all current production, artwork, runtime and fixture bytes')
    report.priorSourceIntegrity = { comparedPaths: Object.keys(prior.sourceSha256Before).length - 1, changedPaths: differences, harnessOnlyChange: harnessPath }
  }
  await save()
  for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]]) await checkBrowser(name, engine)
  report.sourceSha256After = await hashes(); assert.deepEqual(report.sourceSha256After, report.sourceSha256Before, 'Tested source and runtime bytes stayed unchanged')
  report.status = report.results.every(result => result.status === 'passed') ? 'passed' : 'failed'; report.finishedAt = new Date().toISOString(); await save()
  if (report.status !== 'passed') process.exitCode = 1
} finally { await server?.close(); if (temporary) await rm(temporary, { recursive: true, force: true }) }
