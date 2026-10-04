import { selectPaperOption, paperOptionValues } from './paper-select-helper.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { retainedFixtureDocument } from './retained-browser-fixture.mjs'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'
import { canonicalJson, COMPONENTS, SHARED_THEME_COMPONENTS, parseLevelV2 } from '../../../packages/contracts/dist/index.js'
import { waitForPlayableRuntime } from './issue50-browser-utils.mjs'
import { runPreviewScenarios } from './theme-preview-browser-checks.mjs'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const webRoot = fileURLToPath(new URL('..', import.meta.url))
const previewsOnly = process.env.THEME_AUTHORING_PREVIEWS_ONLY === '1'
const evidence = process.env.THEME_AUTHORING_EVIDENCE_DIRECTORY ?? join(root, previewsOnly ? 'docs/evidence/2026-10-04-web-authoring-usability/previews' : 'docs/evidence/2026-10-03-theme-editor')
const resultsPath = join(evidence, 'browser-results.json')
const resumePath = process.env.THEME_AUTHORING_RESUME_REPORT
const prior = resumePath ? JSON.parse(await readFile(resumePath, 'utf8')) : null
const alreadyPassed = (browser, scenario) => prior?.results.some(result => result.browser === browser && result.scenario === scenario && result.status === 'passed') ?? false
const apiOrigin = 'http://127.0.0.1:39997'
const templatePath = join(root, 'docs/evidence/2026-09-08-editor/authored-map.v2.json')
const mutableMovingKinds = ['railPlatform', 'tiltElevator']
const sourcePaths = [
  'apps/web/scripts/theme-authoring-browser-check.mjs',
  'apps/web/scripts/account-browser-fixture.mjs',
  'apps/web/scripts/retained-browser-fixture.mjs',
  'apps/web/scripts/paper-select-helper.mjs',
  'apps/web/scripts/theme-preview-browser-checks.mjs',
  'apps/web/scripts/preview-browser-fixture.mjs',
  'apps/web/src/editor/Workshop.tsx',
  'apps/web/src/editor/authoring-policy.ts',
  'apps/web/src/editor/core/editor-model.ts',
  'apps/web/src/editor/view/browser-draft.ts',
  'apps/web/src/editor/view/ThemeChangeDialog.tsx',
  'apps/web/src/editor/view/ThemeFields.tsx',
  'apps/web/src/editor/view/MapThumbnail.tsx',
  'apps/web/src/editor/view/static-map-preview.ts',
  'apps/web/src/editor/view/static-alpine-preview.ts',
  'apps/web/src/editor/view/map-preview.css',
  'apps/web/src/editor/palette-usability.css',
  'apps/web/src/projects/ProjectLibrary.tsx',
  'apps/web/src/projects/StageCard.tsx',
  'apps/web/src/projects/saved-preview-cache.ts',
  'apps/web/src/projects/library-previews.css',
  'apps/web/src/editor/view/MapCanvas.tsx',
  'apps/web/src/editor/view/map-renderer.ts',
  'apps/web/src/editor/view/material-icons.tsx',
  'apps/web/src/art/themed-mechanisms.ts',
  'apps/web/src/art/themed-mechanism-assets.ts',
  'apps/web/src/art/gouache-pack.ts',
  'apps/web/src/art/alpine-pack.ts',
  'apps/web/src/art/round-door-pack.ts',
  'apps/web/src/desktop-playtest/gouache-renderer.ts',
  'apps/web/src/desktop-playtest/alpine-renderer.ts',
  'apps/web/src/desktop-playtest/round-door-renderer.ts',
  'apps/web/src/desktop-playtest/desktop-playtest.css',
  'apps/web/public/desktop-playtest/runtime.js',
  'apps/web/public/art/glowworm/shared-mechanisms-v1.png',
  'apps/web/public/art/glowworm/manifest.json',
  'apps/web/public/art/alpine/shared-mechanisms-v1.png',
  'apps/web/public/art/alpine/manifest.json',
  'apps/web/public/art/round-door/shared-mechanisms-v1.png',
  'apps/web/public/art/round-door/manifest.json',
  'packages/contracts/fixtures/v2/theme-shared-mechanisms.json',
  'apps/web/src/art/alpine-modules.ts',
  'apps/web/src/art/cave-scene.ts',
  'packages/contracts/src/level-v2.ts',
  'packages/contracts/src/catalogue.ts',
  'packages/contracts/src/themes.ts',
  'packages/contracts/src/alpine-background.ts',
  'packages/contracts/dist/level-v2.js',
  'packages/contracts/dist/catalogue.js',
  'packages/contracts/dist/themes.js',
  'packages/contracts/dist/alpine-background.js',
  'docs/evidence/2026-09-08-editor/authored-map.v2.json',
]
const expectedScenes = {
  'glowworm-gouache-v1': ['glowworm-outdoor', 'glowworm-cave'],
  'alpine-gouache-v1': ['alpine-rain', 'alpine-snow', 'alpine-storm', 'alpine-cliff'],
  'round-door-gouache-v1': ['round-door-pastoral', 'round-door-volcanic'],
}
const scenes = [
  { id: 'glowworm-cave', pack: 'glowworm-gouache-v1' },
  { id: 'glowworm-outdoor', pack: 'glowworm-gouache-v1' },
  { id: 'alpine-rain', pack: 'alpine-gouache-v1' },
  { id: 'alpine-snow', pack: 'alpine-gouache-v1' },
  { id: 'alpine-storm', pack: 'alpine-gouache-v1' },
  { id: 'alpine-cliff', pack: 'alpine-gouache-v1' },
  { id: 'round-door-pastoral', pack: 'round-door-gouache-v1' },
  { id: 'round-door-volcanic', pack: 'round-door-gouache-v1' },
]
const selectedScenes = process.env.THEME_AUTHORING_SCENE
  ? scenes.filter(scene => scene.id === process.env.THEME_AUTHORING_SCENE) : scenes
assert.ok(selectedScenes.length, 'THEME_AUTHORING_SCENE must name a registered scene.')
const sharedOnly = process.env.THEME_AUTHORING_SHARED_ONLY === '1'
const expectedPaletteCounts = {
  'glowworm-gouache-v1': 28,
  'alpine-gouache-v1': 29,
  'round-door-gouache-v1': 23,
}
const report = {
  suite: 'theme-authoring-browser-check',
  startedAt: new Date().toISOString(),
  status: 'running',
  sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  sourceState: 'Vite served the current working tree at runtime; sourceCommit identifies HEAD and does not include any uncommitted editor/art changes.',
  boundary: {
    app: 'Actual Vite-served Web source, actual browser editor, and actual canvas rendering.',
    accountTransport: 'account-browser-fixture.mjs and preview-browser-fixture.mjs intercept fictional verified authors and in-memory draft APIs. No local API listener, account, database, mail, publication, or deployment is used.',
    externalTraffic: 'Only the ephemeral loopback Vite origin and intercepted fixture API origin are allowed. Other network requests are recorded and blocked.',
    nativeAcceptance: 'This records Chromium/WebKit browser evidence only; it does not claim compiled native Mobile, QR/PIN service acceptance, physical-device behavior, or deployment.',
    alpineArtwork: 'Module draws are observed from real 2050-pixel source images loaded by the editor; canvas calls are observed without changing arguments, results, or application state.',
    oldImport: previewsOnly ? 'Not exercised in previews-only mode; compatibility inputs are retained for the regular theme harness.' : 'Two synthetic retained-theme V2 compatibility files are derived from the unchanged checked-in authored-map fixture; Paper-exclusive synthetic entities are omitted, without modifying any production map and imported through the actual file input. Each covers both retained v1 moving kinds, legacy v1 wind, a signal link, and nonempty decoration layers. Their exact source and DOM-exported history states are archived.',
    mutableImport: previewsOnly ? 'Not exercised in previews-only mode.' : 'Import first preserves the original V2 document, then applies one undoable Working Draft edit: only railPlatform and tiltElevator v1 become v2 with activation:null. Undo must restore the exact raw import; Redo must restore the exact editable copy. This browser fixture makes no assertion about real API Saved Versions or snapshot persistence.',
    savedPreviews: 'Owner-bound summaries and GETs use separate fictional transport data. Failures and newer revisions are injected only at the fixture HTTP boundary; no browser recovery or application state is altered.',
  },
  requestedBrowsers: ['chromium', 'webkit'],
  expectedScenes,
  expectedPaletteCounts,
  selectedScenes: selectedScenes.map(scene => scene.id),
  includesLegacyScenarios: !sharedOnly && !previewsOnly,
  includesPreviewScenarios: previewsOnly || !sharedOnly,
  results: prior?.results.filter(result => result.status === 'passed') ?? [],
  resumedFrom: resumePath ? relative(root, resumePath) : undefined,
  priorPassedCount: prior?.results.filter(result => result.status === 'passed').length ?? 0,
}

const originalApiOrigin = process.env.VITE_API_ORIGIN
let server, temporaryDirectory

async function saveReport() {
  report.updatedAt = new Date().toISOString()
  await mkdir(evidence, { recursive: true })
  await writeFile(resultsPath, JSON.stringify(report, null, 2) + '\n')
}

function sha256(value) { return createHash('sha256').update(value).digest('hex') }
function documentHash(value) { return sha256(canonicalJson(value)) }
async function sourceHashes() {
  const artwork = (await Promise.all(['glowworm', 'alpine', 'round-door'].map(async pack => {
    const manifest = JSON.parse(await readFile(join(root, `apps/web/public/art/${pack}/manifest.json`), 'utf8'))
    return Object.values(manifest.files).map(asset => `apps/web/public/art/${pack}/${asset.file}`)
  }))).flat()
  return Object.fromEntries(await Promise.all([...new Set([...sourcePaths, ...artwork])].map(async path => [path, sha256(await readFile(join(root, path)))])))
}

async function archiveDocument(browserName, scenario, state, document) {
  const path = join(evidence, 'compatibility', browserName, scenario, state + '.v2.json')
  await mkdir(join(evidence, 'compatibility', browserName, scenario), { recursive: true })
  const text = JSON.stringify(document, null, 2) + '\n'
  await writeFile(path, text)
  return { path: relative(root, path), sha256: sha256(text), canonicalSha256: documentHash(document) }
}

async function removePriorBrowserOutputs() {
  await mkdir(evidence, { recursive: true })
  for (const name of await readdir(evidence)) {
    if (/^(chromium|webkit)-.*\.png$/.test(name)) await unlink(join(evidence, name))
  }
}

async function frames(page, count = 2) {
  await page.evaluate(async n => { while (n-- > 0) await new Promise(resolve => requestAnimationFrame(resolve)) }, count)
}

async function exportDocument(page) {
  const button = page.getByRole('button', { name: /^Export JSON/ })
  if (!await button.isVisible()) await page.getByText('File', { selector: 'summary', exact: true }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button.click(),
  ])
  const document = JSON.parse(await readFile(await download.path(), 'utf8'))
  await page.getByText('File', { selector: 'summary', exact: true }).click()
  return document
}

async function observeEditor(page) {
  await page.addInitScript(() => {
    const result = window.__themeEditorObservation = { camera: null, mountainDraws: 0, mountainSourceHeights: {}, gouacheImageDraws: 0, roundDoorImageDraws: 0, editorSharedDraws: 0, playerSharedDraws: 0, drawnImagePaths: [] }
    const state = new WeakMap()
    for (const method of ['setTransform', 'translate', 'scale', 'drawImage']) {
      const original = CanvasRenderingContext2D.prototype[method]
      CanvasRenderingContext2D.prototype[method] = function (...args) {
        if (method === 'drawImage' && args[0] instanceof HTMLImageElement && args[0].src.includes('/shared-mechanisms-v1.png')) {
          const label = this.canvas?.getAttribute('aria-label') ?? ''
          if (label === 'Level map canvas') result.editorSharedDraws++
          if (label.startsWith('Playable level.')) result.playerSharedDraws++
        }
        if (this.canvas?.getAttribute('aria-label') === 'Level map canvas') {
          if (method === 'setTransform') state.set(this, { translated: false, scaled: false })
          const transform = state.get(this)
          if (method === 'translate' && transform && !transform.translated) {
            transform.translated = true
            result.camera = { x: args[0], y: args[1], scale: null }
          }
          if (method === 'scale' && transform?.translated && !transform.scaled) {
            transform.scaled = true
            if (result.camera) result.camera.scale = args[0]
          }
          if (method === 'drawImage') {
            const source = args[0]
            if (source?.width === 2050 && source?.height >= 66 && source?.height <= 514) {
              result.mountainDraws++
              result.mountainSourceHeights[source.height] = (result.mountainSourceHeights[source.height] || 0) + 1
            }
            if (source instanceof HTMLImageElement) {
              const path = new URL(source.src, location.href).pathname
              if (result.drawnImagePaths.length < 100) result.drawnImagePaths.push(path)
              if (path.startsWith('/art/glowworm/')) result.gouacheImageDraws++
              if (path.startsWith('/art/round-door/')) result.roundDoorImageDraws++
            }
          }
        }
        return original.apply(this, args)
      }
    }
  })
}

async function openLibrary(browser) {
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1100 },
    acceptDownloads: true,
    serviceWorkers: 'block',
  })
  const page = await context.newPage()
  const pageErrors = [], blockedRequests = [], assetResponses = []
  page.setDefaultTimeout(15000)
  page.on('pageerror', error => pageErrors.push(error.message))
  page.on('response', response => {
    const url = new URL(response.url())
    if (url.origin === origin && url.pathname.startsWith('/art/')) assetResponses.push({ path: url.pathname, status: response.status() })
  })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === origin || url.origin === apiOrigin || url.protocol === 'blob:' || url.protocol === 'data:') await route.continue()
    else { blockedRequests.push(url.origin + url.pathname); await route.abort() }
  })
  await installAccountBrowserFixture(page, origin, { signedIn: true })
  await observeEditor(page)
  await page.goto(origin + '/projects')
  await page.getByLabel('Name a new stage', { exact: true }).waitFor()
  await page.waitForFunction(() => {
    const button = document.querySelector('.new-stage button[type="submit"]')
    return !!button && !button.disabled
  })
  return { context, page, pageErrors, blockedRequests, assetResponses }
}

// One ephemeral origin is shared across fresh fixture contexts.
let origin

async function waitForLibrary(page) {
  await page.getByLabel('Name a new stage', { exact: true }).waitFor()
  await page.waitForFunction(() => {
    const button = document.querySelector('.new-stage button[type="submit"]')
    return !!button && !button.disabled
  })
}

async function expandThemeSettings(page) {
  const toggle = page.getByRole('button', { name: /^Theme and scene/ })
  if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click()
}

async function createStage(page, scene, title) {
  await page.getByLabel('Name a new stage', { exact: true }).fill(title)
  await selectPaperOption(page.getByLabel('Theme', { exact: true }), scene.pack)
  if (scene.id) {
    const options = await paperOptionValues(page.getByLabel('Scene', { exact: true }))
    assert.deepEqual(options.sort(), [...expectedScenes[scene.pack]].sort(), 'The project form exposes exactly this pack’s reviewed scene choices.')
    await selectPaperOption(page.getByLabel('Scene', { exact: true }), scene.id)
  }
  await page.locator('.new-stage').getByRole('button', { name: /Create stage/ }).click()
  await page.waitForURL(url => /^\/projects\/[^/]+$/.test(url.pathname), { waitUntil: 'domcontentloaded' })
  await page.waitForLoadState('domcontentloaded')
  await page.getByLabel('Level map canvas', { exact: true }).waitFor()
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas[aria-label="Level map canvas"]')
    const tabs = document.querySelectorAll('[role="tablist"][aria-label="Palette categories"] [role="tab"]')
    return !!canvas && canvas.getBoundingClientRect().width > 0 && tabs.length > 0 && window.__themeEditorObservation?.camera?.scale > 0
  })
  return exportDocument(page)
}

async function verifyPalette(page, pack) {
  const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
  const tablist = palette.getByRole('tablist', { name: 'Palette categories', exact: true })
  const search = palette.getByRole('searchbox', { name: 'Search palette', exact: true })
  await search.fill('')
  await tablist.getByRole('tab', { name: 'Building blocks / decor', exact: true }).click()
  await page.getByRole('button', { name: /^Select/ }).click()
  const labels = (await tablist.getByRole('tab').evaluateAll(nodes => nodes.map(node => node.textContent.trim())))
    .filter(label => label !== 'Building blocks / decor')
  const names = []
  for (const label of labels) {
    await tablist.getByRole('tab', { name: label, exact: true }).click()
    await page.locator('.component-options').waitFor()
    await frames(page)
    names.push(...await page.locator('.component-options > .guide-component-option > button').evaluateAll(nodes => nodes.map(node => node.querySelector('span:nth-child(2)').childNodes[0].textContent.trim())))
  }
  assert.equal(names.length, expectedPaletteCounts[pack], pack + ' palette count')
  assert.equal(new Set(names).size, expectedPaletteCounts[pack], pack + ' palette contains no duplicate entries')
  for (const marker of ['Traveller start', 'Exit light', 'Rest lantern']) assert.ok(names.includes(marker), pack + ' includes ' + marker)

  for (const excluded of ['Compass windmill', 'Quiet crystal']) {
    await search.fill(excluded)
    await page.getByText(/No palette items match/).waitFor()
    assert.equal(await page.locator('.component-options').count(), 0, pack + ' search must not expose excluded ' + excluded)
  }
  await search.fill('')
  await tablist.getByRole('tab', { name: 'Building blocks / decor', exact: true }).click()
  await page.getByRole('button', { name: /^Select/ }).click()
  return { count: names.length, markers: ['Traveller start', 'Exit light', 'Rest lantern'], excludedSearches: ['Compass windmill', 'Quiet crystal'], names }
}

async function waitForArtwork(page, type) {
  const expression = type === 'alpine'
    ? () => window.__themeEditorObservation.mountainDraws > 0
    : type === 'glowworm'
      ? () => window.__themeEditorObservation.gouacheImageDraws > 0
      : () => window.__themeEditorObservation.roundDoorImageDraws > 0
  await page.waitForFunction(expression, null, { timeout: 30000 })
  await frames(page)
}

async function screenshot(page, name) {
  const path = join(evidence, name)
  await page.screenshot({ path, fullPage: true })
  return relative(root, path)
}

async function canvasSamples(page, points) {
  return page.getByLabel('Level map canvas', { exact: true }).evaluate((canvas, positions) => {
    const observation = window.__themeEditorObservation
    const camera = observation.camera
    const context = canvas.getContext('2d')
    const ratio = canvas.width / canvas.getBoundingClientRect().width
    if (!camera || !camera.scale || !context) return { camera, ratio, samples: [] }
    const samples = positions.map(([x, y]) => {
      const px = Math.floor((camera.x + (x + 0.5) * 32 * camera.scale) * ratio)
      const py = Math.floor((camera.y + (y + 0.5) * 32 * camera.scale) * ratio)
      if (px < 0 || py < 0 || px >= canvas.width || py >= canvas.height) return null
      return Array.from(context.getImageData(px, py, 1, 1).data.slice(0, 3))
    })
    return { camera, ratio, samples }
  }, points)
}

async function fitAndHideGrid(page) {
  const grid = page.getByRole('checkbox', { name: 'Grid', exact: true })
  if (await grid.isChecked()) await grid.uncheck()
  await page.getByRole('button', { name: 'Fit map', exact: true }).click()
  await frames(page)
  return page.evaluate(() => window.__themeEditorObservation.camera)
}

async function clickMapCell(page, x, y) {
  await frames(page)
  const view = await page.evaluate(() => window.__themeEditorObservation.camera)
  const box = await page.getByLabel('Level map canvas', { exact: true }).boundingBox()
  assert.ok(box && view?.scale, 'Canvas and observed renderer transform are ready.')
  const localX = view.x + (x + 0.5) * 32 * view.scale
  const localY = view.y + (y + 0.5) * 32 * view.scale
  assert.ok(localX >= 0 && localY >= 0 && localX < box.width && localY < box.height, 'Chosen cell is inside the visible canvas.')
  await page.mouse.click(box.x + localX, box.y + localY)
  await frames(page)
}

async function paintMapRow(page, firstX, lastX, y) {
  const geometry = await page.locator('.map-canvas').evaluate(canvas => {
    const rect = canvas.getBoundingClientRect()
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height, camera: window.__themeEditorObservation.camera }
  })
  assert.ok(geometry.width > 0 && geometry.height > 0 && geometry.camera?.scale, 'Canvas and observed renderer transform are ready for the stroke.')
  const point = x => ({
    x: geometry.left + geometry.camera.x + (x + 0.5) * 32 * geometry.camera.scale,
    y: geometry.top + geometry.camera.y + (y + 0.5) * 32 * geometry.camera.scale,
  })
  const start = point(firstX), end = point(lastX)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(end.x, end.y, { steps: Math.max(16, (lastX - firstX) * 2) })
  await page.mouse.up()
  await frames(page, 4)
}

async function runScene(browserName, browser, scene, paletteCounts, visualSamples) {
  if (alreadyPassed(browserName, 'create-' + scene.id)) return
  const result = { browser: browserName, scenario: 'create-' + scene.id, status: 'running', checks: [] }
  let session
  try {
    session = await openLibrary(browser)
    const { page } = session
    const document = await createStage(page, scene, 'Theme check · ' + scene.id)
    assert.equal(document.assetPackId, scene.pack)
    assert.equal(document.themeId, scene.id)
    result.exportedDocument = { title: document.title, assetPackId: document.assetPackId, themeId: document.themeId, dimensions: document.dimensions, alpineBackground: document.alpineBackground ?? null }
    result.checks.push('Exact project-form Theme and Scene selections persisted in an actual JSON export.')

    if (!paletteCounts[scene.pack]) {
      paletteCounts[scene.pack] = await verifyPalette(page, scene.pack)
      result.checks.push('Rendered palette union, required markers and excluded-mechanism searches passed.')
    }

    if (scene.id === 'glowworm-cave') {
      assert.ok(!document.entities.some(entity => entity.kind === 'headlamp'), 'New cave scene begins without a headlamp.')
      await waitForArtwork(page, 'glowworm')
      await fitAndHideGrid(page)
      visualSamples.cave = await canvasSamples(page, [[3, 2], [8, 3], [14, 2], [20, 4], [27, 2]])
      assert.equal(visualSamples.cave.samples.length, 5)
      result.artwork = await page.evaluate(() => ({ gouacheImageDraws: window.__themeEditorObservation.gouacheImageDraws, drawnImagePaths: window.__themeEditorObservation.drawnImagePaths.filter(path => path.startsWith('/art/glowworm/')).slice(0, 8) }))
      result.screenshots = [await screenshot(page, browserName + '-cave-no-headlamp.png')]
      result.checks.push('Explicit cave scene rendered actual artwork with no headlamp entity.')
    }

    if (scene.id === 'glowworm-outdoor') {
      const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
      await palette.getByRole('searchbox', { name: 'Search palette', exact: true }).fill('Sound headlamp reach')
      await palette.getByRole('button', { name: /^Sound headlamp reach/ }).click()
      await fitAndHideGrid(page)
      await clickMapCell(page, 0, 0)
      const outdoor = await exportDocument(page)
      assert.equal(outdoor.themeId, 'glowworm-outdoor')
      assert.equal(outdoor.entities.filter(entity => entity.kind === 'headlamp').length, 1, 'Outdoor map has one explicitly authored headlamp.')
      await waitForArtwork(page, 'glowworm')
      await fitAndHideGrid(page)
      visualSamples.outdoor = await canvasSamples(page, [[3, 2], [8, 3], [14, 2], [20, 4], [27, 2]])
      assert.ok(visualSamples.cave?.samples?.length === 5, 'Cave comparison was captured before outdoor comparison.')
      const differences = visualSamples.cave.samples.map((colour, index) => {
        const other = visualSamples.outdoor.samples[index]
        return colour && other && colour.reduce((sum, channel, i) => sum + Math.abs(channel - other[i]), 0) > 36
      })
      assert.ok(differences.filter(Boolean).length >= 3, 'Explicit cave and outdoor scenes produce different rendered background pixels despite the outdoor headlamp.')
      result.scenePixelDifferences = differences.filter(Boolean).length
      result.artwork = await page.evaluate(() => ({ gouacheImageDraws: window.__themeEditorObservation.gouacheImageDraws, drawnImagePaths: window.__themeEditorObservation.drawnImagePaths.filter(path => path.startsWith('/art/glowworm/')).slice(0, 8) }))
      result.screenshots = [await screenshot(page, browserName + '-outdoor-with-headlamp.png')]
      result.checks.push('Outdoor theme remains explicit with a placed headlamp and renders differently from the cave scene.')
    }

    if (scene.id === 'alpine-snow') {
      assert.deepEqual(document.dimensions, { width: 32, height: 64, tileSize: 32 })
      assert.equal(document.alpineBackground, 'mountain-modules-v1')
      const resizePanel = page.locator('details.resize-panel')
      if (!(await resizePanel.evaluate(panel => panel.open))) await resizePanel.locator(':scope > summary').click()
      const advanced = resizePanel.locator('details.resize-advanced')
      if (!(await advanced.evaluate(panel => panel.open))) await advanced.locator('summary').click()
      const columns = page.getByLabel('Map columns', { exact: true })
      const rows = page.getByLabel('Map rows', { exact: true })
      assert.equal(await columns.isDisabled(), true, 'New modular Alpine width is fixed at 32.')
      assert.equal(await rows.isDisabled(), false, 'New modular Alpine height remains editable.')
      assert.equal(Number(await rows.getAttribute('min')), 12, 'New modular Alpine height permits the documented 12-row minimum.')
      assert.equal(Number(await rows.getAttribute('max')), 512, 'New modular Alpine height permits the documented 512-row maximum.')
      await rows.fill('80')
      await page.getByRole('button', { name: 'Preview size', exact: true }).click()
      await page.getByRole('button', { name: 'Apply resize', exact: true }).click()
      const taller = await exportDocument(page)
      assert.deepEqual(taller.dimensions, { width: 32, height: 80, tileSize: 32 }, 'Height resize retains the fixed 32-column width.')
      await page.locator('.history-tools').getByRole('button', { name: /Undo/ }).click()
      const restored = await exportDocument(page)
      assert.deepEqual(restored.dimensions, { width: 32, height: 64, tileSize: 32 }, 'Undo returns the new sheet to the 32×64 default.')
      await waitForArtwork(page, 'alpine')
      await fitAndHideGrid(page)
      const lowZoom = await page.evaluate(() => window.__themeEditorObservation.camera)
      assert.ok(lowZoom.scale > 0.125, 'Fit view stays above the structural overview threshold, so modular scenery remains visible.')
      const lowDraws = await page.evaluate(() => window.__themeEditorObservation.mountainDraws)
      assert.ok(lowDraws > 0, 'Real mountain module images render at fit zoom.')
      const lowPixels = await canvasSamples(page, [[16, 4], [16, 16], [16, 32], [16, 48], [16, 60]])
      const lowScreenshot = await screenshot(page, browserName + '-alpine-low-zoom.png')
      await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
      await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
      await frames(page)
      const normalZoom = await page.evaluate(() => window.__themeEditorObservation.camera)
      assert.ok(normalZoom.scale > lowZoom.scale, 'Normal detail zoom is greater than the fit/low zoom.')
      const normalDraws = await page.evaluate(() => window.__themeEditorObservation.mountainDraws)
      assert.ok(normalDraws > lowDraws, 'Real mountain modules render again at normal detail zoom.')
      const normalPixels = await canvasSamples(page, [[16, 4], [16, 16], [16, 32], [16, 48], [16, 60]])
      const normalScreenshot = await screenshot(page, browserName + '-alpine-normal-zoom.png')
      result.alpineBackground = {
        identifier: document.alpineBackground,
        defaultDimensions: document.dimensions,
        heightResize: taller.dimensions,
        afterUndo: restored.dimensions,
        widthDisabled: await columns.isDisabled(),
        rowsEnabled: !(await rows.isDisabled()),
        heightLimits: { min: Number(await rows.getAttribute('min')), max: Number(await rows.getAttribute('max')) },
        lowZoom: { scale: lowZoom.scale, mountainDraws: lowDraws, pixels: lowPixels.samples },
        normalZoom: { scale: normalZoom.scale, mountainDraws: normalDraws, pixels: normalPixels.samples },
      }
      result.artwork = await page.evaluate(() => ({ mountainDraws: window.__themeEditorObservation.mountainDraws, sourceHeights: window.__themeEditorObservation.mountainSourceHeights, moduleImagePaths: performance.getEntriesByType('resource').map(item => new URL(item.name).pathname).filter(path => path.startsWith('/art/alpine-mountain-modules/')).slice(0, 12) }))
      result.screenshots = [lowScreenshot, normalScreenshot]
      result.checks.push('New Alpine snow sheet defaults to 32×64, keeps width fixed, permits height 12–512, and rendered modular mountain images at low and normal zoom.')
    }

    if (scene.id === 'round-door-pastoral') {
      const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
      await palette.getByRole('tab', { name: 'Building blocks / decor', exact: true }).click()
      await palette.getByRole('button', { name: 'Earth', exact: true }).click()
      await paintMapRow(page, 0, 31, 16)
      const painted = await exportDocument(page)
      assert.equal(painted.terrain.filter(kind => kind === 'solid').length, 32, 'A continuous row of terrain was painted through the actual canvas UI.')
      await waitForArtwork(page, 'round-door')
      await fitAndHideGrid(page)
      result.artwork = await page.evaluate(() => ({ roundDoorImageDraws: window.__themeEditorObservation.roundDoorImageDraws, drawnImagePaths: window.__themeEditorObservation.drawnImagePaths.filter(path => path.startsWith('/art/round-door/')).slice(0, 8) }))
      result.screenshots = [await screenshot(page, browserName + '-round-door-pastoral.png')]
      result.checks.push('Round Door terrain was painted through the canvas UI and its scene art loaded and rendered in the actual editor canvas.')
    }

    assert.deepEqual(session.blockedRequests, [], 'No external request escaped the loopback fixture boundary.')
    assert.deepEqual(session.pageErrors, [], 'No unhandled page errors.')
    result.assetResponses = session.assetResponses.filter(response => response.status < 400).length
    result.status = 'passed'
  } catch (error) {
    result.status = 'failed'
    result.error = error instanceof Error ? error.message : String(error)
    if (session) {
      result.pageErrors = session.pageErrors
      result.blockedRequests = session.blockedRequests
      await pageFailureScreenshot(session.page, browserName + '-' + scene.id + '-failure.png', result)
    }
  } finally {
    await session?.context.close()
    report.results.push(result)
    await saveReport()
    console.log(browserName + ' ' + result.scenario + ': ' + result.status + (result.error ? ' · ' + result.error : ''))
  }
}

async function pageFailureScreenshot(page, filename, result) {
  try { result.failureScreenshot = await screenshot(page, filename) } catch {}
  try { result.failureObservation = await page.evaluate(() => ({ camera: window.__themeEditorObservation?.camera, canvasCaption: document.querySelector('.canvas-caption')?.textContent, alerts: [...document.querySelectorAll('[role="alert"]')].map(node => node.textContent.trim()) })) } catch {}
}

function compatibilityFixture(source) {
  const value = retainedFixtureDocument(structuredClone(source))
  value.title = 'Legacy mechanisms · theme compatibility'
  const rail = value.entities.find(entity => entity.kind === 'railPlatform')
  assert.equal(rail?.definitionVersion, 1, 'The unchanged historical fixture contains a legacy rail.')
  const tiltX = value.channels.find(channel => channel.source === 'tiltX').id
  value.channels.push(
    { id: 'compat-tilt-y', source: 'tiltY', fallback: 'slider' },
    { id: 'compat-pressure', source: 'pressure', fallback: 'slider' },
    { id: 'compat-stability', source: 'stability', fallback: 'hold' },
  )
  const entity = (kind, x, y, width, height, parameters, binding, activation, track = []) => ({
    id: 'compat-' + kind, kind, definitionVersion: 1, x, y, width, height,
    rotation: 0, parameters, binding, activation, track,
  })
  value.entities.push(
    entity('tiltElevator', 27, 14, 3, 1, { speed: 96 }, 'compat-tilt-y', { x: 27, y: 13, width: 3, height: 1 }, [{ x: 27, y: 14 }, { x: 27, y: 8 }]),
    entity('windField', 2, 4, 4, 3, { force: 625, axis: 'horizontal' }, 'compat-tilt-y', { x: 2, y: 14, width: 3, height: 2 }),
    entity('stabilityBridge', 8, 4, 4, 1, { threshold: 700, chargeMs: 1600, graceMs: 250, holdMs: 7000 }, 'compat-stability', { x: 8, y: 14, width: 3, height: 2 }),
  )
  value.links.push({ id: 'compat-enable-rail', from: 'compat-stabilityBridge', output: 'active', to: rail.id, input: 'enabled' })
  value.decorations.back[1 * value.dimensions.width + 1] = 'star'
  value.decorations.front[2 * value.dimensions.width + 30] = 'gear'
  return parseLevelV2(value)
}

// This is the test's explicit compatibility contract, not the production upgrader.
function expectedEditableCopy(source) {
  const expected = structuredClone(source)
  for (const entity of expected.entities) {
    if (entity.definitionVersion === 1 && mutableMovingKinds.includes(entity.kind)) {
      entity.definitionVersion = 2
      entity.activation = null
    }
  }
  return expected
}

async function importAndVerifyHistory(page, browserName, result, path, source) {
  const expected = expectedEditableCopy(source)
  assert.deepEqual(source.entities.filter(entity => mutableMovingKinds.includes(entity.kind)).map(entity => entity.kind).sort(), [...mutableMovingKinds].sort(), 'The fixture exercises each retained moving kind exactly once.')
  assert.equal(source.entities.find(entity => entity.kind === 'windField').definitionVersion, 1, 'Legacy wind proves unrelated v1 components remain v1.')
  assert.ok(source.links.length > 0, 'The fixture includes an actual signal link.')
  await page.getByLabel('Import level JSON', { exact: true }).setInputFiles(path)
  await page.getByText(/Imported as an editable V2 document/).waitFor()
  const editable = await exportDocument(page)
  result.exports = { editableCopy: await archiveDocument(browserName, result.scenario, 'editable-copy', editable) }
  assert.deepEqual(editable, expected, 'Actual DOM export changes only the two retained moving kinds from v1 to v2 with activation:null; every other field is preserved.')
  await page.locator('.history-tools').getByRole('button', { name: /Undo/ }).click()
  const undone = await exportDocument(page)
  result.exports.importUndo = await archiveDocument(browserName, result.scenario, 'import-upgrade-undo', undone)
  assert.deepEqual(undone, source, 'One Undo must restore the exact raw imported V2, including legacy versions, activation regions, geometry, parameters, terrain, decoration, channels and links.')
  await page.locator('.history-tools').getByRole('button', { name: /Redo/ }).click()
  const redone = await exportDocument(page)
  result.exports.importRedo = await archiveDocument(browserName, result.scenario, 'import-upgrade-redo', redone)
  assert.deepEqual(redone, expected, 'One Redo restores the exact editable copy.')
  assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), source, 'UI import and history edits never rewrite the source file.')
  result.importHistory = {
    sourceCanonicalSha256: documentHash(source),
    editableCanonicalSha256: documentHash(editable),
    undoCanonicalSha256: documentHash(undone),
    redoCanonicalSha256: documentHash(redone),
    upgradedKinds: [...mutableMovingKinds],
    untouchedLegacyKinds: ['windField', 'stabilityBridge'],
    preservedLinkCount: source.links.length,
  }
  result.checks.push('Actual import changes only two retained moving kinds to v2/activation:null; one Undo recovers the exact raw V2 and one Redo recovers the exact editable copy. Legacy wind, geometry, parameters, layers, channels and nonempty links are preserved.')
  return editable
}

async function runRetainedConversion(browserName, browser, importPath, imported) {
  if (alreadyPassed(browserName, 'retained-theme-conversion-cancel-apply-undo')) return
  const result = { browser: browserName, scenario: 'retained-theme-conversion-cancel-apply-undo', status: 'running', checks: [] }
  let session
  try {
    session = await openLibrary(browser)
    const { page } = session
    await createStage(page, { id: 'glowworm-outdoor', pack: 'glowworm-gouache-v1' }, 'Theme conversion base')
    const editable = await importAndVerifyHistory(page, browserName, result, importPath, imported)
    await expandThemeSettings(page)
    await selectPaperOption(page.getByLabel('Theme', { exact: true }), 'alpine-gouache-v1')
    const firstDialog = page.getByRole('dialog', { name: 'Change theme?', exact: true })
    await firstDialog.waitFor()
    result.screenshots = [await screenshot(page, browserName + '-theme-conversion-preview.png')]
    await firstDialog.getByRole('button', { name: 'Keep map', exact: true }).click()
    await firstDialog.waitFor({ state: 'detached' })
    const cancelled = await exportDocument(page)
    result.exports.themeCancel = await archiveDocument(browserName, result.scenario, 'theme-cancel', cancelled)
    assert.deepEqual(cancelled, editable, 'Cancel leaves the exact editable copy and theme metadata unchanged.')
    result.checks.push('Theme conversion cancel preserves the exact current editable copy.')

    await selectPaperOption(page.getByLabel('Theme', { exact: true }), 'alpine-gouache-v1')
    const secondDialog = page.getByRole('dialog', { name: 'Change theme?', exact: true })
    await secondDialog.waitFor()
    await secondDialog.getByRole('button', { name: 'Apply theme change', exact: true }).click()
    await secondDialog.waitFor({ state: 'detached' })
    const converted = await exportDocument(page)
    result.exports.themeApply = await archiveDocument(browserName, result.scenario, 'theme-apply', converted)
    assert.deepEqual(converted, { ...editable, assetPackId: 'alpine-gouache-v1', themeId: 'alpine-rain', alpineBackground: 'mountain-modules-v1' }, 'Theme apply changes only scene metadata; all entities, parameters, geometry, terrain, decorations, channels and links survive.')
    await page.locator('.history-tools').getByRole('button', { name: /Undo/ }).click()
    const themeUndone = await exportDocument(page)
    result.exports.themeUndo = await archiveDocument(browserName, result.scenario, 'theme-undo', themeUndone)
    assert.deepEqual(themeUndone, editable, 'One Undo restores the exact editable copy immediately before theme conversion.')
    result.checks.push('Apply changes only theme metadata in one undoable edit; one Undo restores the exact current editable copy.')
    assert.deepEqual(session.blockedRequests, [])
    assert.deepEqual(session.pageErrors, [])
    result.status = 'passed'
  } catch (error) {
    result.status = 'failed'
    result.error = error instanceof Error ? error.message : String(error)
    if (session) { result.pageErrors = session.pageErrors; result.blockedRequests = session.blockedRequests; await pageFailureScreenshot(session.page, browserName + '-conversion-failure.png', result) }
  } finally {
    await session?.context.close()
    report.results.push(result)
    await saveReport()
    console.log(browserName + ' ' + result.scenario + ': ' + result.status + (result.error ? ' · ' + result.error : ''))
  }
}

function widenLegacyAlpine(source) {
  const oldWidth = source.dimensions.width, height = source.dimensions.height, width = 64
  const widen = (values, empty) => {
    const output = Array(width * height).fill(empty)
    for (let y = 0; y < height; y++) for (let x = 0; x < oldWidth; x++) output[y * width + x] = values[y * oldWidth + x]
    return output
  }
  const value = {
    ...source,
    title: 'Legacy Alpine import',
    assetPackId: 'alpine-gouache-v1',
    themeId: 'alpine-storm',
    dimensions: { width, height, tileSize: 32 },
    terrain: widen(source.terrain, 'empty'),
    decorations: { back: widen(source.decorations.back, 'none'), front: widen(source.decorations.front, 'none') },
  }
  delete value.alpineBackground
  return parseLevelV2(value)
}

async function runLegacyAdoption(browserName, browser, legacyPath, legacyDocument) {
  if (alreadyPassed(browserName, 'legacy-alpine-adoption')) return
  const result = { browser: browserName, scenario: 'legacy-alpine-adoption', status: 'running', checks: [] }
  let session
  try {
    session = await openLibrary(browser)
    const { page } = session
    await createStage(page, { id: 'glowworm-outdoor', pack: 'glowworm-gouache-v1' }, 'Legacy Alpine import host')
    const before = await importAndVerifyHistory(page, browserName, result, legacyPath, legacyDocument)
    assert.equal(before.dimensions.width, 64)
    assert.equal(before.dimensions.height, 18)
    assert.equal(before.alpineBackground, undefined, 'The old document does not adopt background metadata on import.')
    result.imported = { dimensions: before.dimensions, themeId: before.themeId, alpineBackground: null, entityKinds: before.entities.map(entity => entity.kind) }
    await expandThemeSettings(page)
    await page.getByRole('button', { name: 'Adopt extending mountain background', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Change theme?', exact: true })
    await dialog.waitFor()
    assert.match(await dialog.innerText(), /32 columns, 12–512 rows/)
    result.screenshots = [await screenshot(page, browserName + '-legacy-alpine-adoption-preview.png')]
    await dialog.getByRole('button', { name: 'Keep map', exact: true }).click()
    await dialog.waitFor({ state: 'detached' })
    const cancelled = await exportDocument(page)
    result.exports.adoptionCancel = await archiveDocument(browserName, result.scenario, 'adoption-cancel', cancelled)
    assert.deepEqual(cancelled, before, 'Cancelling adoption keeps the exact 64×18 editable copy without background metadata.')
    await page.getByRole('button', { name: 'Adopt extending mountain background', exact: true }).click()
    await dialog.waitFor()
    await dialog.getByRole('button', { name: 'Apply theme change', exact: true }).click()
    await dialog.waitFor({ state: 'detached' })
    const adopted = await exportDocument(page)
    result.exports.adoptionApply = await archiveDocument(browserName, result.scenario, 'adoption-apply', adopted)
    assert.equal(adopted.themeId, 'alpine-storm')
    assert.equal(adopted.alpineBackground, 'mountain-modules-v1')
    assert.deepEqual(adopted.dimensions, { width: 32, height: 18, tileSize: 32 })
    assert.deepEqual(adopted.entities, before.entities)
    for (let y = 0; y < adopted.dimensions.height; y++) {
      assert.deepEqual(adopted.terrain.slice(y * adopted.dimensions.width, (y + 1) * adopted.dimensions.width), before.terrain.slice(y * before.dimensions.width, y * before.dimensions.width + adopted.dimensions.width))
      for (const layer of ['back', 'front']) assert.deepEqual(adopted.decorations[layer].slice(y * adopted.dimensions.width, (y + 1) * adopted.dimensions.width), before.decorations[layer].slice(y * before.dimensions.width, y * before.dimensions.width + adopted.dimensions.width))
    }
    assert.deepEqual({ ...adopted, dimensions: before.dimensions, terrain: before.terrain, decorations: before.decorations, alpineBackground: undefined }, { ...before, alpineBackground: undefined }, 'Adoption changes only the requested dimensions, clipped layers and background; all other metadata, entities, parameters, channels and links survive.')
    assert.equal(await page.getByLabel('Map columns', { exact: true }).isDisabled(), true)
    await page.locator('.history-tools').getByRole('button', { name: /Undo/ }).click()
    const adoptedUndo = await exportDocument(page)
    result.exports.adoptionUndo = await archiveDocument(browserName, result.scenario, 'adoption-undo', adoptedUndo)
    assert.deepEqual(adoptedUndo, before, 'One Undo returns to the exact 64-column no-background editable copy.')
    result.checks.push('Legacy Alpine retains 64×18 dimensions and no background after import, upgrade Undo/Redo and adoption Cancel. Explicit Apply adopts fixed 32×18 modules, preserves all in-bounds content, and one Undo restores the exact pre-adoption editable copy.')
    assert.deepEqual(session.blockedRequests, [])
    assert.deepEqual(session.pageErrors, [])
    result.status = 'passed'
  } catch (error) {
    result.status = 'failed'
    result.error = error instanceof Error ? error.message : String(error)
    if (session) { result.pageErrors = session.pageErrors; result.blockedRequests = session.blockedRequests; await pageFailureScreenshot(session.page, browserName + '-legacy-alpine-failure.png', result) }
  } finally {
    await session?.context.close()
    report.results.push(result)
    await saveReport()
    console.log(browserName + ' ' + result.scenario + ': ' + result.status + (result.error ? ' · ' + result.error : ''))
  }
}

async function mapPoint(page, x, y) {
  await frames(page)
  const view = await page.evaluate(() => window.__themeEditorObservation.camera)
  const box = await page.getByLabel('Level map canvas', { exact: true }).boundingBox()
  assert.ok(box && view?.scale)
  return { x: box.x + view.x + (x + .5) * 32 * view.scale, y: box.y + view.y + (y + .5) * 32 * view.scale }
}

async function zoomAtCell(page, x, y, factor) {
  const point = await mapPoint(page, x, y)
  await page.mouse.move(point.x, point.y)
  await page.keyboard.down('Control')
  try { await page.mouse.wheel(0, -Math.log(factor) / .003) }
  finally { await page.keyboard.up('Control') }
  await frames(page, 4)
}

async function installSharedRuntimeObserver(page) {
  await page.addScriptTag({ url: new URL('/desktop-playtest/runtime.js', origin).href })
  await page.evaluate(() => {
    const realCreate = window.swayboundDesktopCreate
    if (typeof realCreate !== 'function') throw new Error('Compiled shared Dart runtime is missing')
    window.__sharedThemeRuntime = { rooms: [] }
    // Forward exact bytes to the real engine. Observation never changes state.
    window.swayboundDesktopCreate = documentJson => {
      const invoke = realCreate(documentJson)
      const room = { document: JSON.parse(documentJson), commands: [], last: null, gateOpenedState: null }
      const gateId = room.document.entities.find(entity => entity.kind === 'gate')?.id
      window.__sharedThemeRuntime.rooms.push(room)
      return commandJson => {
        const responseJson = invoke(commandJson)
        const command = JSON.parse(commandJson), response = JSON.parse(responseJson)
        if (command.type !== 'advance' && command.type !== 'state') room.commands.push({ command, response })
        // Capture the actual first opening without changing frame timing.
        if (!room.gateOpenedState && response.mechanisms?.some(item => item.id === gateId && item.active)) room.gateOpenedState = response
        room.last = response
        return responseJson
      }
    }
  })
}

async function runSharedMechanisms(browserName, browser, scene, fixturePath, fixture) {
  if (alreadyPassed(browserName, 'shared-mechanisms-' + scene.id)) return
  const result = { browser: browserName, scenario: 'shared-mechanisms-' + scene.id, status: 'running', checks: [], components: [] }
  let session
  try {
    session = await openLibrary(browser)
    const { page } = session
    await createStage(page, scene, 'Shared mechanisms · ' + scene.id)
    await fitAndHideGrid(page)
    if (scene.pack === 'alpine-gouache-v1') await zoomAtCell(page, 16, 8, 2)
    const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
    const search = palette.getByRole('searchbox', { name: 'Search palette', exact: true })
    const positions = [[3, 4], [6, 8], [14, 4], [20, 8], [4, 11], [27, 11]]
    const history = page.locator('.history-tools')
    const select = async entity => {
      await page.getByRole('button', { name: /^Select/ }).click()
      await clickMapCell(page, entity.x, entity.y)
      await page.locator('.inspector-title').getByRole('heading', { name: COMPONENTS[entity.kind].label, exact: true }).waitFor()
      const advanced = page.locator('details.inspector-advanced')
      if (!(await advanced.evaluate(panel => panel.open))) await advanced.locator(':scope > summary').click()
    }
    for (const [index, kind] of SHARED_THEME_COMPONENTS.entries()) {
      const label = COMPONENTS[kind].label, [x, y] = positions[index]
      await search.fill(label)
      const option = palette.getByRole('button', { name: new RegExp('^' + label) })
      assert.equal(await option.locator('svg[data-theme-icon]').getAttribute('data-theme-icon'), scene.id, 'Search uses the matching scene icon.')
      await option.click()
      await clickMapCell(page, x, y)
      const placed = await exportDocument(page)
      const entity = placed.entities.find(item => item.kind === kind)
      assert.ok(entity, 'Actual palette placement added ' + kind)
      assert.equal(entity.definitionVersion, COMPONENTS[kind].version, 'New placement uses the existing current definition version.')
      await select(entity)
      assert.equal(await page.locator('.inspector-title svg[data-theme-icon]').getAttribute('data-theme-icon'), scene.id)

      const start = await mapPoint(page, entity.x, entity.y), end = await mapPoint(page, entity.x + 1, entity.y)
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(end.x, end.y, { steps: 8 })
      await page.mouse.up()
      const moved = await exportDocument(page)
      assert.equal(moved.entities.find(item => item.id === entity.id).x, entity.x + 1, 'Canvas drag moves ' + kind)
      await history.getByRole('button', { name: /Undo/ }).click()
      assert.deepEqual(await exportDocument(page), placed, 'Undo exactly restores the drag.')
      await select(entity)

      const behaviour = page.locator('.selected-properties .inspector-section').filter({ has: page.getByRole('heading', { name: 'Behaviour', exact: true }) })
      const number = behaviour.locator('input[type="number"]').first()
      if (await number.count()) {
        const original = Number(await number.inputValue()), maximum = Number(await number.getAttribute('max'))
        await number.fill(String(original < maximum ? original + 1 : original - 1))
        await number.press('Tab')
      } else await behaviour.getByRole('checkbox').first().click()
      const configured = await exportDocument(page)
      assert.notDeepEqual(configured.entities.find(item => item.id === entity.id).parameters, entity.parameters, 'Details edits ' + kind + ' parameters.')
      await history.getByRole('button', { name: /Undo/ }).click()
      assert.deepEqual(await exportDocument(page), placed, 'Undo restores the exact parameters.')
      await select(entity)
      await history.getByRole('button', { name: 'Copy', exact: true }).click()
      await history.getByRole('button', { name: 'Paste', exact: true }).click()
      await clickMapCell(page, entity.x, entity.y + 3)
      const copied = await exportDocument(page)
      assert.equal(copied.entities.filter(item => item.kind === kind).length, 2, 'Copy/paste adds a fresh ' + kind)
      const clone = copied.entities.find(item => item.kind === kind && item.id !== entity.id)
      assert.deepEqual(clone.parameters, entity.parameters)
      assert.equal(clone.definitionVersion, entity.definitionVersion)
      await history.getByRole('button', { name: /Undo/ }).click()
      assert.deepEqual(await exportDocument(page), placed, 'Undo restores the exact document after paste.')
      await page.keyboard.press('Escape')
      result.components.push({ kind, definitionVersion: entity.definitionVersion, searched: true, placed: true, dragged: true, configured: true, copied: true, undone: true })
    }
    await search.fill('')
    const authored = await exportDocument(page)
    const gate = authored.entities.find(entity => entity.kind === 'gate')
    const resonance = authored.entities.find(entity => entity.kind === 'resonanceSwitch')
    const rhythm = authored.entities.find(entity => entity.kind === 'rhythmLock')
    await select(gate)
    await selectPaperOption(page.getByLabel('toggle signal source', { exact: true }), resonance.id + '/pulse')
    await selectPaperOption(page.getByLabel('open signal source', { exact: true }), rhythm.id + '/active')
    const wired = await exportDocument(page)
    assert.ok(wired.links.some(link => link.from === resonance.id && link.to === gate.id && link.input === 'toggle'))
    assert.ok(wired.links.some(link => link.from === rhythm.id && link.to === gate.id && link.input === 'open'))
    result.exports = { authored: await archiveDocument(browserName, result.scenario, 'authored-and-wired', wired) }
    await page.waitForFunction(() => window.__themeEditorObservation.editorSharedDraws > 0)
    result.screenshots = [await screenshot(page, browserName + '-shared-' + scene.id + '-editor.png')]
    result.checks.push('All six components searched with scene icons, placed at current versions, dragged, configured, copied/pasted and undone through actual editor UI; both typed gate links authored.')

    await page.getByLabel('Import level JSON', { exact: true }).setInputFiles(fixturePath)
    await page.getByText(/Imported as an editable V2 document/).waitFor()
    const imported = await exportDocument(page)
    assert.deepEqual(imported, fixture, 'The shared playable fixture round-trips through actual import/export without changing identity.')
    result.exports.playable = await archiveDocument(browserName, result.scenario, 'imported-playable', imported)
    await fitAndHideGrid(page)
    await zoomAtCell(page, 16, 59, 2)
    await frames(page, 4)
    result.screenshots.push(await screenshot(page, browserName + '-shared-' + scene.id + '-playable-editor.png'))
    await installSharedRuntimeObserver(page)
    await page.getByText('Play', { selector: 'summary', exact: true }).click()
    await page.getByRole('button', { name: 'On this computer', exact: true }).click()
    await waitForPlayableRuntime(page)
    const dialog = page.locator('dialog.desktop-playtest-dialog[open]')
    const resume = dialog.getByRole('button', { name: 'Resume', exact: true })
    if (await resume.count()) await resume.click()
    await page.waitForFunction(() => window.__sharedThemeRuntime.rooms.at(-1)?.last?.phase === 'playing')
    await page.waitForFunction(() => window.__themeEditorObservation.playerSharedDraws > 0)
    const initial = await page.evaluate(() => window.__sharedThemeRuntime.rooms.at(-1).last)
    const sharedIds = fixture.entities.filter(entity => SHARED_THEME_COMPONENTS.includes(entity.kind)).map(entity => entity.id)
    assert.equal(initial.mechanisms.filter(mechanism => sharedIds.includes(mechanism.id)).length, 6)
    const canvas = dialog.locator('canvas[aria-label^="Playable level."]')
    await canvas.focus()
    await page.keyboard.down('ArrowRight')
    try {
      await page.waitForFunction(id => window.__sharedThemeRuntime.rooms.at(-1)?.last?.nearbyStations.includes(id), resonanceFixtureId(fixture), { timeout: 5000 })
    } finally { await page.keyboard.up('ArrowRight') }
    await dialog.getByRole('button', { name: 'Send Gentle motion pulse', exact: true }).click()
    await page.waitForFunction(() => !!window.__sharedThemeRuntime.rooms.at(-1).gateOpenedState)
    const operated = await page.evaluate(() => window.__sharedThemeRuntime.rooms.at(-1))
    assert.deepEqual(operated.document, fixture)
    assert.ok(operated.commands.some(({ command }) => command.type === 'input' && command.source === 'motionPulse' && command.pulse === true))
    assert.equal(operated.commands.some(({ response }) => response.error), false)
    result.runtime = { initial, gateOpenedAfterGentleShake: operated.gateOpenedState, latestState: operated.last, commands: operated.commands }
    result.rendering = await page.evaluate(() => ({ editorSharedDraws: window.__themeEditorObservation.editorSharedDraws, playerSharedDraws: window.__themeEditorObservation.playerSharedDraws }))
    const playerBox = await canvas.boundingBox(), dialogBox = await dialog.boundingBox()
    assert.ok(playerBox.y >= dialogBox.y && playerBox.y + playerBox.height <= dialogBox.y + dialogBox.height, 'The desktop game stays visible while scrolling to lower sensor controls.')
    result.screenshots.push(await screenshot(page, browserName + '-shared-' + scene.id + '-desktop.png'))
    result.checks.push('Actual compiled Dart player loaded all six mechanisms and drew supplemental atlas pixels; equivalent gentle-shake input toggled the linked gate using real engine state.')
    await dialog.getByRole('button', { name: /^Return to editor/ }).click()
    assert.deepEqual(session.blockedRequests, [])
    assert.deepEqual(session.pageErrors, [])
    result.status = 'passed'
  } catch (error) {
    result.status = 'failed'
    result.error = error instanceof Error ? error.message : String(error)
    if (session) { result.pageErrors = session.pageErrors; result.blockedRequests = session.blockedRequests; await pageFailureScreenshot(session.page, browserName + '-shared-' + scene.id + '-failure.png', result) }
  } finally {
    await session?.context.close()
    report.results.push(result)
    await saveReport()
    console.log(browserName + ' ' + result.scenario + ': ' + result.status + (result.error ? ' · ' + result.error : ''))
  }
}

function resonanceFixtureId(document) { return document.entities.find(entity => entity.kind === 'resonanceSwitch').id }

async function runBrowser(browserName, browserType, importPath, imported, legacyPath, legacyDocument) {
  let browser
  try {
    browser = await browserType.launch({ headless: true })
    if (previewsOnly || !sharedOnly) await runPreviewScenarios({ browserName, browser, origin, apiOrigin, scenes, source: sharedFixtures[0].document, evidence, root, shouldSkip: scenario => alreadyPassed(browserName, scenario), onResult: async result => {
      report.results.push(result); await saveReport()
      console.log(browserName + ' ' + result.scenario + ': ' + result.status + (result.error ? ' · ' + result.error : ''))
    } })
    if (previewsOnly) return
    const paletteCounts = {}, visualSamples = {}
    if (!sharedOnly) for (const scene of selectedScenes) await runScene(browserName, browser, scene, paletteCounts, visualSamples)
    report.browsers ??= {}
    report.browsers[browserName] = { paletteCounts, caveOutdoorPixelSamples: visualSamples }
    if (!sharedOnly) {
      await runRetainedConversion(browserName, browser, importPath, imported)
      await runLegacyAdoption(browserName, browser, legacyPath, legacyDocument)
    }
    for (const scene of selectedScenes) {
      const entry = sharedFixtures.find(item => item.document.themeId === scene.id)
      await runSharedMechanisms(browserName, browser, scene, join(evidence, 'fixtures', scene.id + '.v2.json'), entry.document)
    }
  } catch (error) {
    report.results.push({ browser: browserName, scenario: 'browser-launch-or-harness', status: 'failed', error: error instanceof Error ? error.message : String(error) })
    await saveReport()
  } finally { await browser?.close() }
}

const sharedFixtures = JSON.parse(await readFile(join(root, 'packages/contracts/fixtures/v2/theme-shared-mechanisms.json'), 'utf8'))

try {
  if (!prior) await removePriorBrowserOutputs()
  temporaryDirectory = await mkdtemp(join(tmpdir(), 'theme-authoring-browser-'))
  report.sourceSha256 = await sourceHashes()
  if (prior) {
    const allowed = ['apps/web/scripts/theme-authoring-browser-check.mjs', 'apps/web/scripts/theme-preview-browser-checks.mjs']
    const differences = Object.keys(prior.sourceSha256).filter(path => !allowed.includes(path) && prior.sourceSha256[path] !== report.sourceSha256[path])
    assert.deepEqual(differences, [], 'Prior theme evidence matches current production, runtime, assets and fixture bytes')
    report.priorSourceIntegrity = { comparedPaths: Object.keys(prior.sourceSha256).filter(path => !allowed.includes(path)).length, changedPaths: differences, harnessOnlyChanges: allowed }
  }
  const source = parseLevelV2(JSON.parse(await readFile(templatePath, 'utf8')))
  const imported = compatibilityFixture(source)
  const legacyAlpine = widenLegacyAlpine(imported)
  const fixtureDirectory = join(evidence, 'fixtures')
  await mkdir(fixtureDirectory, { recursive: true })
  const importPath = join(fixtureDirectory, 'legacy-mechanisms.v2.json')
  const legacyPath = join(fixtureDirectory, 'legacy-alpine.v2.json')
  report.fixtures = {}
  for (const [name, path, document] of [['retained', importPath, imported], ['alpine', legacyPath, legacyAlpine]]) {
    const text = JSON.stringify(document, null, 2) + '\n'
    await writeFile(path, text)
    report.fixtures[name] = { path: relative(root, path), sha256: sha256(text), canonicalSha256: documentHash(document), dimensions: document.dimensions }
  }
  for (const entry of sharedFixtures) {
    const path = join(fixtureDirectory, entry.document.themeId + '.v2.json')
    const text = JSON.stringify(entry.document, null, 2) + '\n'
    await writeFile(path, text)
    report.fixtures[entry.document.themeId] = { path: relative(root, path), sha256: sha256(text), canonicalSha256: entry.sha256, dimensions: entry.document.dimensions }
  }
  process.env.VITE_API_ORIGIN = apiOrigin
  server = await createServer({
    root: webRoot,
    configLoader: 'runner',
    envDir: false,
    logLevel: 'error',
    define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) },
    cacheDir: join(temporaryDirectory, '.vite-cache'),
    server: { host: '127.0.0.1', port: 0, watch: null },
  })
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string', 'Vite opened on its requested ephemeral loopback port.')
  origin = 'http://127.0.0.1:' + address.port
  report.viteOrigin = origin
  await saveReport()
  await runBrowser('chromium', chromium, importPath, imported, legacyPath, legacyAlpine)
  await runBrowser('webkit', webkit, importPath, imported, legacyPath, legacyAlpine)
  report.sourceSha256After = await sourceHashes()
  assert.deepEqual(report.sourceSha256After, report.sourceSha256, 'The checked-in historical fixture, tested source and compiled contracts remained unchanged during the run.')
  for (const fixture of Object.values(report.fixtures)) assert.equal(sha256(await readFile(join(root, fixture.path))), fixture.sha256, 'The imported fixture bytes remain unchanged after both browsers.')
  const failures = report.results.filter(result => result.status !== 'passed')
  report.status = failures.length ? 'failed' : 'passed'
  report.finishedAt = new Date().toISOString()
  report.failureCount = failures.length
  await saveReport()
  console.log('theme-authoring-browser-check: ' + report.status + ' (' + report.results.filter(result => result.status === 'passed').length + '/' + report.results.length + ' scenarios)')
  if (failures.length) process.exitCode = 1
} catch (error) {
  report.status = 'failed'
  report.harnessError = error instanceof Error ? error.message : String(error)
  report.finishedAt = new Date().toISOString()
  await saveReport()
  console.error(report.harnessError)
  process.exitCode = 1
} finally {
  await server?.close()
  await rm(temporaryDirectory, { recursive: true, force: true })
  if (originalApiOrigin === undefined) delete process.env.VITE_API_ORIGIN
  else process.env.VITE_API_ORIGIN = originalApiOrigin
}
