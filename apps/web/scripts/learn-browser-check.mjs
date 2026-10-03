import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { COMPONENTS, componentDefaults, createLevelV2, parseLevelV2 } from '../../../packages/contracts/dist/index.js'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const repository = fileURLToPath(new URL('../../..', import.meta.url))
const evidence = process.env.LEARN_EVIDENCE_DIRECTORY ?? fileURLToPath(new URL('../../../docs/evidence/2026-10-01-learning/', import.meta.url))
const categories = ['Editor Guide', 'Gameplay Basics', 'Mechanism Guide']
const report = { date: new Date().toISOString(), sourceState: 'Working-tree content; source hashes identify any changes not yet committed.', commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repository }).toString().trim(), runtimeSha256: createHash('sha256').update(await readFile(`${root}/public/desktop-playtest/runtime.js`)).digest('hex'), fixtureBoundary: 'Fictional verified owner transport fixtures; no real authentication, database, external API or physical sensor.', browsers: [] }
report.guideSourceSha256 = Object.fromEntries(await Promise.all(['src/learn/HelpButton.tsx', 'src/learn/GuideSidebar.tsx', 'src/learn/topics.ts', 'src/learn/learn.css', 'src/desktop-playtest/PlaytestDialog.tsx'].map(async path => [path, createHash('sha256').update(await readFile(`${root}/${path}`)).digest('hex')])))

function entity(kind, x, y, patch = {}) {
  const definition = COMPONENTS[kind]
  return { id: `guide-${kind}`, kind, x, y, width: definition.width[2], height: definition.height[2], definitionVersion: definition.version, rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [], ...patch }
}
const fixture = parseLevelV2({
  ...createLevelV2('Guide browser acceptance'), dimensions: { width: 64, height: 18, tileSize: 32 },
  terrain: Array.from({ length: 1152 }, (_, i) => i >= 1088 ? 'solid' : 'empty'),
  decorations: { back: Array(1152).fill('none'), front: Array(1152).fill('none') },
  channels: [{ id: 'guide-heading', source: 'heading', fallback: 'dial' }],
  entities: [entity('playerSpawn', 4, 16), entity('goal', 60, 16), entity('compassBeacon', 6, 15, { binding: 'guide-heading', activation: { x: 2, y: 15, width: 8, height: 2 } })],
}, 'playable')

// Observation only: each bridge command still executes the compiled Dart
// simulation. Canvas observation records its real editor view transform;
// neither hook changes game state, rendering arguments, timing or physics.
async function observe(page) {
  await page.addInitScript(() => {
    window.__guideBridge = { last: null, commands: [] }
    let factory
    Object.defineProperty(window, 'swayboundDesktopCreate', { configurable: true, get: () => factory, set: original => {
      factory = document => {
        const invoke = original(document)
        return commandJson => {
          const result = invoke(commandJson)
          const state = JSON.parse(result)
          if (!state.error) {
            const selected = { paused: state.paused, station: state.station, inputs: state.inputs, player: state.player, tick: state.tick, phase: state.phase }
            window.__guideBridge.last = selected
            window.__guideBridge.commands.push({ command: JSON.parse(commandJson), state: selected })
            if (window.__guideBridge.commands.length > 400) window.__guideBridge.commands.shift()
          }
          return result
        }
      }
    } })
    const contexts = new WeakMap()
    for (const method of ['setTransform', 'translate', 'scale']) {
      const original = CanvasRenderingContext2D.prototype[method]
      CanvasRenderingContext2D.prototype[method] = function (...args) {
        if (this.canvas.getAttribute('aria-label') === 'Level map canvas') {
          if (method === 'setTransform') contexts.set(this, { translated: false, scaled: false })
          const flags = contexts.get(this)
          if (method === 'translate' && flags && !flags.translated) { flags.translated = true; window.__guideEditorView = { x: args[0], y: args[1], scale: window.__guideEditorView?.scale } }
          if (method === 'scale' && flags?.translated && !flags.scaled) { flags.scaled = true; window.__guideEditorView.scale = args[0] }
        }
        return original.apply(this, args)
      }
    }
  })
}

async function overflow(page, strict = true) {
  const result = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, internalOverflow: [...document.querySelectorAll('body *')].filter(node => node.scrollWidth > node.clientWidth + 10 && ['INPUT','LABEL','SPAN','H2','P','DIV','MAIN'].includes(node.tagName)).map(node => ({ tag: node.tagName, className: typeof node.className === 'string' ? node.className : '', text: node.textContent?.trim().slice(0, 60), clientWidth: node.clientWidth, scrollWidth: node.scrollWidth, left: node.getBoundingClientRect().left, right: node.getBoundingClientRect().right })).slice(0, 20), overflowing: [...document.querySelectorAll('body *')].map(node => ({ tag: node.tagName, className: typeof node.className === 'string' ? node.className : '', visibility: getComputedStyle(node).visibility, position: getComputedStyle(node).position, text: node.textContent?.trim().slice(0, 90), left: node.getBoundingClientRect().left, right: node.getBoundingClientRect().right })).filter(item => item.right > innerWidth + 1).slice(0, 15) }))
  if (strict) assert.equal(result.document > result.viewport + 1, false, `Page must fit horizontally: ${JSON.stringify(result)}`)
  return result
}
async function exportMap(page) {
  const group = page.locator('.editor-action-file')
  if (await group.count() && !await group.evaluate(node => node.open)) await group.locator('summary').click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export JSON/ }).first().click()])
  const map = JSON.parse(await readFile(await download.path(), 'utf8'))
  if (await group.count() && await group.evaluate(node => node.open)) await group.locator('summary').click()
  return map
}
async function guide(page, title) {
  const sidebar = page.getByRole('complementary', { name: 'Contextual guide' })
  await sidebar.waitFor()
  await sidebar.getByRole('heading', { name: title, exact: true }).waitFor()
  assert.equal(await sidebar.getAttribute('aria-modal'), null, 'Contextual help remains nonmodal')
  return sidebar
}
async function closeGuide(page, keyboard = false) {
  if (keyboard) await page.keyboard.press('Escape')
  else await page.getByRole('button', { name: 'Close guide' }).click()
  await page.getByRole('complementary', { name: 'Contextual guide' }).waitFor({ state: 'detached', timeout: 5000 })
}

async function publicLearn(browser, name, results) {
  for (const viewport of [{ width: 1440, height: 960 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport, hasTouch: viewport.width === 390 })
    const errors = [], api = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/api/**', async route => { api.push(route.request().url()); await route.abort() })
    try {
      await page.goto(`${results.origin}/learn`)
      await page.getByRole('heading', { name: 'Create your first level', exact: true }).waitFor()
      if (viewport.width === 390) await page.getByRole('button', { name: 'Browse chapters', exact: true }).click()
      for (const category of categories) assert.equal(await page.getByRole('navigation', { name: category, exact: true }).count(), 1)
      await page.getByRole('searchbox', { name: 'Search guides' }).fill('compass')
      await page.getByRole('link', { name: 'Compass bridge', exact: true }).waitFor()
      assert.equal(await page.getByRole('link', { name: 'Create your first level', exact: true }).count(), 0)
      const compassLink = page.getByRole('link', { name: 'Compass bridge', exact: true })
      if (viewport.width === 390) await compassLink.tap(); else await compassLink.click()
      await page.getByRole('heading', { name: 'Compass bridge', exact: true }).waitFor()
      assert.equal(new URL(page.url()).hash, '#mechanism-compassBridge')
      const art = page.getByRole('img', { name: 'Compass bridge illustration on a 32 pixel tile grid' })
      assert.ok(await art.locator('g[transform] > rect, g[transform] > polygon, g[transform] > ellipse, g[transform] > line').count() > 20, 'Rendered illustration contains shared sprite commands')
      await overflow(page)
      if (viewport.width === 390) await page.screenshot({ path: `${evidence}/${name}-learn-mobile.png`, fullPage: true })
      await page.reload()
      await page.getByRole('heading', { name: 'Compass bridge', exact: true }).waitFor()
      if (viewport.width === 390) await page.getByRole('button', { name: 'Browse chapters', exact: true }).click()
      await page.getByRole('combobox', { name: 'Guide category' }).selectOption('Gameplay Basics')
      assert.equal(await page.getByRole('navigation', { name: 'Gameplay Basics', exact: true }).count(), 1)
      assert.equal(await page.getByRole('navigation', { name: 'Mechanism Guide', exact: true }).count(), 0)
      await page.getByRole('searchbox', { name: 'Search guides' }).fill('no chapter with this term')
      await page.getByText('No chapters match. Try another word or category.').waitFor()
      assert.deepEqual(api, [], 'Public Learn must not depend on an API or account request')
      assert.deepEqual(errors, [])
      results.publicLearn.push({ width: viewport.width, categories: 3, search: 'passed', deepLinkReload: 'passed', sharedSpriteSvg: 'passed', apiRequests: api.length, horizontalOverflow: false, touchEnabled: viewport.width === 390 })
    } finally { await page.close() }
  }
}

async function editorAndRuntime(browser, name, results) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 }, acceptDownloads: true, hasTouch: true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await observe(page)
  await installAccountBrowserFixture(page, results.origin, { document: fixture })
  try {
    await page.goto(results.origin)
    await page.getByRole('button', { name: /Open stage/ }).click()
    const canvas = page.getByLabel('Level map canvas')
    await canvas.waitFor()
    await page.waitForFunction(() => !!window.__guideEditorView?.scale)
    await page.getByLabel('Level title').fill('Guide retention one')
    await page.getByLabel('Level title').press('Tab')
    await page.getByLabel('Level title').fill('Guide retention two')
    await page.getByLabel('Level title').press('Tab')
    await page.getByRole('button', { name: /Undo/ }).click()
    const original = await exportMap(page)
    assert.equal(original.title, 'Guide retention one')
    await page.getByRole('button', { name: 'Select tool' }).click()
    const box = await canvas.boundingBox(), view = await page.evaluate(() => window.__guideEditorView)
    await page.mouse.click(box.x + view.x + 6.5 * 32 * view.scale, box.y + view.y + 15.5 * 32 * view.scale)
    const inspector = page.getByRole('complementary', { name: 'Map inspector' })
    await inspector.getByRole('heading', { name: 'Compass windmill', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Zoom in' }).click()
    await page.getByRole('button', { name: 'Pan tool' }).click()
    const panBox = await canvas.boundingBox()
    await page.mouse.move(panBox.x + panBox.width / 2, panBox.y + panBox.height / 2)
    await page.mouse.down(); await page.mouse.move(panBox.x + panBox.width / 2 + 27, panBox.y + panBox.height / 2 - 19, { steps: 3 }); await page.mouse.up()
    await page.getByRole('button', { name: 'Select tool' }).click()
    await page.getByRole('searchbox', { name: 'Search palette' }).fill('compass')
    await page.locator('.resize-panel > summary').click()
    await page.locator('.resize-advanced > summary').click()
    await page.getByLabel('Map columns').fill('72')
    await page.getByLabel('Map rows').fill('20')
    await canvas.evaluate(node => { window.__guideOriginalCanvas = node })
    const before = await page.evaluate(() => ({ view: window.__guideEditorView, undo: document.querySelector('.history-tools button:nth-child(1)').getAttribute('title'), redo: document.querySelector('.history-tools button:nth-child(2)').getAttribute('title') }))
    const mapHelp = page.getByRole('button', { name: 'Help: Map size and the grid', exact: true })
    const hint = page.locator(`#${await mapHelp.getAttribute('aria-describedby')}`)
    await mapHelp.hover(); assert.equal(await hint.isVisible(), true)
    await mapHelp.focus(); assert.equal(await hint.isVisible(), true)
    await page.keyboard.press('Enter')
    let sidebar = await guide(page, 'Map size and the grid')
    await sidebar.getByRole('button', { name: 'Undo, checkpoints and saved revisions', exact: true }).click()
    await sidebar.getByRole('heading', { name: 'Undo, checkpoints and saved revisions', exact: true }).waitFor()
    await page.screenshot({ path: `${evidence}/${name}-editor-guide.png` })
    await closeGuide(page, true)
    assert.equal(await mapHelp.evaluate(node => node === document.activeElement), true)
    assert.equal(await canvas.evaluate(node => node === window.__guideOriginalCanvas), true)
    assert.equal(await page.getByLabel('Map columns').inputValue(), '72')
    assert.equal(await page.getByLabel('Map rows').inputValue(), '20')
    assert.equal(await page.getByRole('searchbox', { name: 'Search palette' }).inputValue(), 'compass')
    await inspector.getByRole('heading', { name: 'Compass windmill', exact: true }).waitFor()
    const after = await page.evaluate(() => ({ view: window.__guideEditorView, undo: document.querySelector('.history-tools button:nth-child(1)').getAttribute('title'), redo: document.querySelector('.history-tools button:nth-child(2)').getAttribute('title') }))
    assert.deepEqual(after, before, 'Opening/navigating/closing help retains camera and both history branches')
    assert.deepEqual(await exportMap(page), original, 'Help retains exact authored JSON')
    await mapHelp.tap(); await guide(page, 'Map size and the grid'); await closeGuide(page)
    assert.equal(await mapHelp.evaluate(node => node === document.activeElement), true, 'Touch help restores the focused opener')
    for (const [trigger, title] of [[page.getByRole('button', { name: 'Help: palette', exact: true }), 'Tools, palette and selection'], [inspector.getByRole('button', { name: 'Help: Compass windmill', exact: true }), 'Compass windmill'], [page.getByRole('button', { name: 'Help: save and versions', exact: true }), 'Keep your Working Draft']]) {
      if (title === 'Keep your Working Draft') await page.locator('.editor-action-help > summary').click()
      await trigger.click(); await guide(page, title); await closeGuide(page)
    }
    await page.locator('.editor-action-help > summary').click()
    await page.getByRole('button', { name: /^Create your first level · \d of 5 steps$/ }).click()
    const checklist = page.getByRole('region', { name: 'Create your first level checklist' })
    const ground = checklist.getByRole('listitem').filter({ hasText: 'Paint ground' })
    assert.equal(await ground.getAttribute('data-complete'), 'true')
    await checklist.getByRole('button', { name: 'Read the full first-level guide' }).click()
    await guide(page, 'Create your first level'); await closeGuide(page)
    const route = checklist.getByRole('listitem').filter({ hasText: 'Try the route' })
    assert.equal(await route.getAttribute('data-complete'), 'false', 'Opening a guide cannot complete a route')
    await route.getByText('Route not tested yet', { exact: true }).waitFor()
    assert.equal(await checklist.getByRole('checkbox').count(), 0, 'Progress comes from the document and actual play/save evidence')
    await page.getByRole('button', { name: 'Dismiss first level checklist' }).click()
    await page.getByRole('button', { name: /^Create your first level · \d of 5 steps$/ }).click()
    assert.equal(await ground.getAttribute('data-complete'), 'true', 'Reopened guidance derives ground from the retained map')
    assert.equal(await route.getAttribute('data-complete'), 'false', 'Reopening guidance does not invent a completion')
    await page.locator('.editor-action-help > summary').focus()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /Redo/ }).click()
    assert.equal((await exportMap(page)).title, 'Guide retention two')
    await page.getByRole('button', { name: /Undo/ }).click()
    assert.deepEqual(await exportMap(page), original)
    results.editor = { correctTopics: ['map-size', 'tools', 'mechanism-compassBeacon', 'save', 'first-level', 'playtest'], tooltipHoverAndFocus: 'passed', keyboardOpenAndEscapeFocusRestore: 'passed', touchOpenAndFocusRestore: 'passed', nonmodal: true, retained: ['pending dimensions', 'palette search', 'selected entity', 'canvas DOM', 'zoom and pan', 'exact authored JSON', 'Undo and Redo'], checklistDismissReopen: 'passed' }

    await page.getByRole('button', { name: 'Play here', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: original.title })
    const playCanvas = dialog.locator('canvas')
    await playCanvas.waitFor()
    await page.bringToFront()
    await page.waitForFunction(() => window.__guideBridge.last != null)
    if ((await page.evaluate(() => window.__guideBridge.last)).paused) await dialog.getByRole('button', { name: 'Resume from pause', exact: true }).click()
    await page.waitForFunction(() => window.__guideBridge.last?.player.grounded && !window.__guideBridge.last.paused)
    await dialog.getByRole('button', { name: 'East', exact: true }).click()
    await playCanvas.focus()
    await page.keyboard.down('KeyD'); await page.keyboard.down('Space')
    await page.waitForFunction(() => window.__guideBridge.commands.some(({ command }) => command.type === 'advance' && command.movement.horizontal === 1 && command.movement.jumpHeld))
    const liveHelp = dialog.getByRole('button', { name: 'Help: Gold Marked shores and sensor input', exact: true })
    await liveHelp.click()
    sidebar = await guide(page, 'Gold Marked shores and sensor input')
    const pausedState = await page.evaluate(() => window.__guideBridge.last)
    assert.equal(pausedState.paused, true)
    assert.equal(pausedState.station, null)
    assert.ok(pausedState.inputs.every(input => !input.enabled))
    assert.equal(await dialog.getByRole('button', { name: 'Resume', exact: true }).isDisabled(), true)
    assert.equal(await dialog.getByRole('button', { name: 'Restart', exact: true }).isDisabled(), true)
    assert.equal(await dialog.getByRole('button', { name: 'Resume from pause', exact: true }).isDisabled(), true)
    const tick = pausedState.tick
    await page.keyboard.press('r')
    assert.equal((await page.evaluate(() => window.__guideBridge.last)).tick, tick)
    await page.screenshot({ path: `${evidence}/${name}-paused-playtest-guide.png` })
    await closeGuide(page, true)
    assert.equal(await liveHelp.evaluate(node => node === document.activeElement), true)
    assert.equal((await page.evaluate(() => window.__guideBridge.last)).paused, true)
    // Keep physical keys held through Resume: releasing before this assertion
    // would mask a leaked editor/player intent.
    await dialog.getByRole('button', { name: 'Resume', exact: true }).click()
    await page.waitForFunction(previousTick => window.__guideBridge.last.tick > previousTick, tick)
    const resumed = await page.evaluate(() => window.__guideBridge.commands.filter(({ command }) => command.type === 'advance').at(-1))
    assert.deepEqual(resumed.command.movement, { horizontal: 0, jumpPressed: false, jumpHeld: false, jumpReleased: false })
    assert.ok(resumed.state.inputs.every(input => !input.enabled))
    await page.keyboard.up('KeyD'); await page.keyboard.up('Space')

    await dialog.getByRole('button', { name: 'Restart', exact: true }).click()
    await page.waitForFunction(() => window.__guideBridge.last.player.grounded && !window.__guideBridge.last.paused)
    await dialog.getByText('Advanced tools', { exact: true }).click()
    await dialog.getByRole('button', { name: 'Inspect Compass windmill (6, 15)', exact: true }).click()
    await page.waitForFunction(() => window.__guideBridge.last.station?.id === 'guide-compassBeacon')
    const mechanismHelp = dialog.locator('.guide-heading').getByRole('button', { name: 'Help: Compass windmill', exact: true })
    await mechanismHelp.tap()
    await guide(page, 'Compass windmill')
    const cancelled = await page.evaluate(() => window.__guideBridge.commands.slice(-10))
    assert.ok(cancelled.some(({ command }) => command.type === 'cancel'))
    assert.equal((await page.evaluate(() => window.__guideBridge.last)).station, null)
    assert.equal((await page.evaluate(() => window.__guideBridge.last)).paused, true)
    assert.ok((await page.evaluate(() => window.__guideBridge.last)).inputs.every(input => !input.enabled))
    await closeGuide(page, true)
    assert.equal(await dialog.isVisible(), true, 'Escape closes help while retaining the native playtest dialog')
    assert.equal(await liveHelp.evaluate(node => node === document.activeElement), true, 'The surviving station-help opener regains focus after cancellation')
    assert.equal((await page.evaluate(() => window.__guideBridge.last)).paused, true)
    results.playtest = { compiledDartRuntime: true, heldMovementAndJumpBeforeHelp: 'passed', equivalentHeadingBeforeHelp: 'passed', helpPausesAndReleasesInput: 'passed', cancelUnconfirmedStation: 'passed', guardResumeRestartContinue: 'passed', escapeOnlyClosesGuide: 'passed', staysPausedUntilExplicitResume: 'passed', noHeldKeyLeakAfterResume: 'passed', pausedState, resumedCommand: resumed.command, cancelledStationCommands: cancelled.map(({ command }) => command) }
    await dialog.getByRole('button', { name: /Return to editor/ }).click()
    assert.equal(await canvas.evaluate(node => node === window.__guideOriginalCanvas), true)
    assert.deepEqual(await exportMap(page), original)
    assert.deepEqual(errors, [])
    results.editor.overflowMeasurement = await overflow(page)
    if (results.editor.overflowMeasurement.document > results.editor.overflowMeasurement.viewport + 1) await page.screenshot({ path: `${evidence}/${name}-editor-overflow-diagnostic.png`, fullPage: true })
  } catch (error) {
    await page.screenshot({ path: `${evidence}/${name}-failure.png`, fullPage: true })
    await writeFile(`${evidence}/${name}-failure.json`, JSON.stringify({ message: error.message, active: await page.evaluate(() => ({ tag: document.activeElement?.tagName, label: document.activeElement?.getAttribute('aria-label'), insideGuide: !!document.activeElement?.closest('.guide-sidebar') })), overflow: await overflow(page, false) }, null, 2) + '\n')
    throw error
  } finally { await page.close() }
}

await mkdir(evidence, { recursive: true })
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, browserType] of [['chromium', chromium], ['webkit', webkit]].filter(([name]) => !process.env.LEARN_BROWSERS || process.env.LEARN_BROWSERS.split(',').includes(name))) {
    const browser = await browserType.launch({ headless: true })
    const results = { name, origin, publicLearn: [] }
    try {
      await publicLearn(browser, name, results)
      await editorAndRuntime(browser, name, results)
      delete results.origin
      report.browsers.push(results)
      await writeFile(`${evidence}/browser-results.json`, JSON.stringify(report, null, 2) + '\n')
      console.log(`${name}: public Learn desktop/mobile, editor retention, and compiled-runtime help lifecycle passed`)
    } finally { await browser.close() }
  }
  await writeFile(`${evidence}/browser-results.json`, JSON.stringify(report, null, 2) + '\n')
} finally { await server.close() }
