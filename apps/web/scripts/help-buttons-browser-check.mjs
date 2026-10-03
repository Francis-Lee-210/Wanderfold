import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { COMPONENTS, CHANNELS, parseLevelV2 } from '../../../packages/contracts/dist/index.js'
import { installUiBrowserFixture, uiFixture } from './ui-browser-fixture.mjs'
import { blankMap, component } from './map-browser-fixtures.mjs'
import * as contracts from '../../../packages/contracts/dist/index.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const evidence = process.env.HELP_BUTTON_EVIDENCE_DIRECTORY ?? fileURLToPath(new URL('../../../docs/evidence/2026-10-02-ui-material-integration/all-help-buttons-review/browser/', import.meta.url))
const reproduce = process.env.HELP_BUTTON_AUDIT_REPRODUCE === '1'
const sizes = [{ width: 1370, height: 1056 }, { width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 900, height: 600 }]
const mobile = { width: 390, height: 844 }
const categories = ['Building blocks / decor', 'Journey', 'Hazards', 'Moving mechanisms', 'Sensor stations', 'Device experiments']
const contexts = ['palette-header', 'palette-component', 'inspector-map-size', 'inspector-component', 'inspector-sensor-input', 'saved-versions-header', 'playtest-runbar', 'playtest-controls', 'playtest-responder', 'playtest-inspected-component']
const report = { date: new Date().toISOString(), mode: reproduce ? 'red-reproducer' : 'acceptance', fixtureBoundary: 'Own ephemeral Vite server and intercepted fictional account/API data; no running user services, real accounts, database or physical sensors.', renderContexts: contexts, browsers: [] }
report.sourceSha256 = Object.fromEntries(await Promise.all(['src/learn/HelpButton.tsx', 'src/learn/learn.css', 'src/ui/dialog-layout.css', 'src/editor/authoring-policy.ts', 'src/editor/editor-layout.css', 'src/desktop-playtest/desktop-playtest.css', '../../packages/contracts/src/catalogue.ts', '../../packages/contracts/src/level-v2.ts'].map(async path => [path, createHash('sha256').update(await readFile(`${root}/${path}`)).digest('hex')])))

function sensorMap() {
  const value = blankMap(contracts, 64, 18, 'All contextual help browser fixture')
  value.terrain.fill('solid', 64 * 17)
  value.channels = ['heading', 'tiltX'].map(source => ({ id: `help-${source}`, source, fallback: CHANNELS[source].fallback }))
  value.entities = [
    component(contracts, 'playerSpawn', 'help-start', 4, 16), component(contracts, 'goal', 'help-goal', 60, 16),
    component(contracts, 'compassBeacon', 'help-compass', 6, 15, { binding: 'help-heading', activation: { x: 2, y: 15, width: 8, height: 2 } }),
    component(contracts, 'railPlatform', 'help-rail', 20, 10, { binding: 'help-tiltX', activation: null, track: [{ x: 20, y: 10 }, { x: 25, y: 10 }] }),
  ]
  return parseLevelV2(value, 'playable')
}
const fixtureDocument = sensorMap()

// Observe the compiled Dart bridge without changing its inputs or timing.
async function observeRuntime(page) {
  await page.addInitScript(() => {
    window.__helpButtonBridge = { last: null }
    let factory
    Object.defineProperty(window, 'swayboundDesktopCreate', { configurable: true, get: () => factory, set: original => {
      factory = document => {
        const invoke = original(document)
        return command => {
          const result = invoke(command), state = JSON.parse(result)
          if (!state.error) window.__helpButtonBridge.last = { paused: state.paused, station: state.station, tick: state.tick, phase: state.phase }
          return result
        }
      }
    } })
  })
}
async function settle(page) { await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))) }
async function geometry(locator, context, results, viewport) {
  const records = await locator.evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect(), css = getComputedStyle(node), range = document.createRange()
    range.selectNodeContents(node)
    const text = range.getBoundingClientRect()
    return { label: node.getAttribute('aria-label'), text: node.textContent, width: rect.width, height: rect.height, minHeight: css.minHeight, padding: css.padding, fontSize: css.fontSize, lineHeight: css.lineHeight, borderRadius: css.borderRadius, borderWidths: [css.borderTopWidth, css.borderRightWidth, css.borderBottomWidth, css.borderLeftWidth], centerOffset: { x: (text.left + text.width / 2) - (rect.left + rect.width / 2), y: (text.top + text.height / 2) - (rect.top + rect.height / 2) }, display: css.display, placeItems: css.placeItems, nativeDialog: !!node.closest('dialog[open]') }
  }))
  assert.ok(records.length, `No help buttons found in ${context}`)
  for (const record of records) {
    const failures = []
    if (Math.abs(record.width - 24) > .05 || Math.abs(record.height - 24) > .05) failures.push('outer box must be 24 × 24 CSS px')
    if (record.padding !== '0px') failures.push('padding must be zero')
    if (record.fontSize !== '14px' || record.lineHeight !== '14px') failures.push('question mark must use 14px font and line-height 1')
    if (record.borderRadius !== '50%' || record.borderWidths.some(width => width !== '1px')) failures.push('circle must have 50% radius and 1px border')
    if (Math.abs(record.centerOffset.x) > 1 || Math.abs(record.centerOffset.y) > 2) failures.push('question mark must be visually centered')
    const item = { context, viewport, ...record, failures }
    results.geometry.push(item)
    if (failures.length) results.failures.push(item)
  }
  return records
}
async function screenshot(page, name, results) {
  await settle(page)
  const path = `${evidence}/${results.name}-${name}.png`
  await page.screenshot({ path })
  results.screenshots.push(path)
}
async function tooltipAndKeyboard(page, trigger, context, results, nativeDialog = false) {
  await trigger.scrollIntoViewIfNeeded()
  await trigger.hover()
  const id = await trigger.getAttribute('aria-describedby')
  const hint = page.locator(`[id="${id}"]`)
  await hint.waitFor({ state: 'visible' })
  assert.equal(await hint.evaluate(node => !!node.closest('dialog[open]')), nativeDialog, `${context}: tooltip must share native dialog's top layer`)
  const hintBox = await hint.boundingBox(), viewport = page.viewportSize()
  assert.ok(hintBox.x >= 0 && hintBox.y >= 0 && hintBox.x + hintBox.width <= viewport.width + 1 && hintBox.y + hintBox.height <= viewport.height + 1, `${context}: tooltip clipped by viewport`)
  await trigger.focus()
  await page.keyboard.press('Enter')
  const guide = page.getByRole('complementary', { name: 'Contextual guide' })
  await guide.waitFor({ state: 'visible' })
  await page.keyboard.press('Escape')
  await guide.waitFor({ state: 'detached' })
  assert.equal(await trigger.evaluate(node => node === document.activeElement), true, `${context}: Escape must restore opener focus`)
  results.interactions.push({ context, viewport, tooltipPortal: nativeDialog ? 'native-dialog' : 'body', hoverAndFocus: 'passed', EnterOpenEscapeCloseFocusReturn: 'passed' })
}
async function sidePanel(page, name) {
  const tab = page.getByRole('tab', { name, exact: true })
  if (await tab.isVisible()) await tab.click()
}
async function editorGeometry(page, size, results, paperPaletteComponents) {
  await sidePanel(page, 'Palette')
  await geometry(page.locator('.palette .panel-heading .guide-help-button'), 'palette-header', results, size)
  await tooltipAndKeyboard(page, page.locator('.palette .panel-heading .guide-help-button'), 'palette-header', results)
  const labels = []
  for (const category of categories) {
    await page.getByRole('tab', { name: category, exact: true }).click()
    const buttons = page.locator('.component-options .guide-help-button')
    if (await buttons.count()) labels.push(...(await geometry(buttons, `palette-component:${category}`, results, size)).map(item => item.label))
    if (await buttons.count()) await tooltipAndKeyboard(page, buttons.first(), `palette-component:${category}`, results)
  }
  assert.equal(labels.length, paperPaletteComponents.length, 'Every curated Paper palette component has one help button; three excluded legacy devices have none')
  assert.equal(new Set(labels).size, labels.length)
  assert.deepEqual(labels.sort(), paperPaletteComponents.map(kind => `Help: ${COMPONENTS[kind].label}`).sort(), 'Help buttons exactly follow the curated Paper placement policy')
  await sidePanel(page, 'Details')
  const inspector = page.getByRole('complementary', { name: 'Map inspector' })
  const resize = inspector.locator('.resize-panel')
  if (!await resize.evaluate(node => node.open)) await resize.locator(':scope > summary').click()
  await geometry(resize.locator('.guide-help-button'), 'inspector-map-size', results, size)
  await tooltipAndKeyboard(page, resize.locator('.guide-help-button'), 'inspector-map-size', results)
  const contents = inspector.locator('.entity-list')
  if (!await contents.evaluate(node => node.open)) await contents.locator('summary').click()
  await contents.locator('button').filter({ hasText: COMPONENTS.compassBeacon.label }).click()
  await geometry(inspector.locator('.inspector-title .guide-help-button'), 'inspector-component', results, size)
  await geometry(inspector.locator('.selected-properties .inspector-section .guide-help-button'), 'inspector-sensor-input', results, size)
}
async function versionsGeometry(page, size, results) {
  await page.getByRole('button', { name: 'Saved Versions', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Saved Versions', exact: true })
  await dialog.waitFor()
  await geometry(dialog.locator('.guide-help-button'), 'saved-versions-header', results, size)
  await tooltipAndKeyboard(page, dialog.getByRole('button', { name: 'Help: Saved Versions', exact: true }), 'saved-versions-header', results)
  assert.ok((await dialog.getByRole('button', { name: 'Close Saved Versions' }).boundingBox()).height >= 34, 'Ordinary dialog controls retain their normal minimum height')
  await screenshot(page, `saved-versions-${size.width}x${size.height}`, results)
  await dialog.getByRole('button', { name: 'Close Saved Versions' }).click()
}
async function playtestGeometry(page, size, results, lifecycle = true) {
  await page.getByRole('button', { name: 'Play here', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: fixtureDocument.title, exact: true })
  await dialog.locator('canvas').waitFor()
  await page.bringToFront()
  await page.waitForFunction(() => window.__helpButtonBridge.last != null)
  if ((await page.evaluate(() => window.__helpButtonBridge.last)).paused) await dialog.getByRole('button', { name: 'Resume from pause', exact: true }).click()
  await page.waitForFunction(() => !window.__helpButtonBridge.last.paused)
  await geometry(dialog.locator('.desktop-playtest-runbar .guide-help-button'), 'playtest-runbar', results, size)
  await geometry(dialog.locator('.desktop-playtest-controls > .guide-heading .guide-help-button'), 'playtest-controls', results, size)
  await geometry(dialog.locator('.sensor-responder .guide-help-button'), 'playtest-responder', results, size)
  const liveHelp = dialog.locator('.desktop-playtest-controls > .guide-heading .guide-help-button')
  if (reproduce) {
    await liveHelp.hover()
    await screenshot(page, `sensor-controls-red-${size.width}x${size.height}`, results)
    return
  }
  assert.ok((await dialog.getByRole('button', { name: 'Return to editor', exact: true }).boundingBox()).height >= 34)
  assert.ok((await dialog.locator('.sensor-tilt-buttons button').first().boundingBox()).height >= 45, 'Tilt controls retain their intended target size')
  if (lifecycle) {
    await tooltipAndKeyboard(page, liveHelp, 'playtest-controls', results, true)
    assert.equal((await page.evaluate(() => window.__helpButtonBridge.last)).paused, true, 'Help pauses the compiled runtime')
    const tick = (await page.evaluate(() => window.__helpButtonBridge.last)).tick
    await settle(page)
    assert.equal((await page.evaluate(() => window.__helpButtonBridge.last)).tick, tick, 'Closing help stays paused until explicit Resume')
    await dialog.getByRole('button', { name: 'Resume', exact: true }).click()
    await page.waitForFunction(previous => window.__helpButtonBridge.last.tick > previous, tick)
    results.interactions.push({ context: 'playtest-runtime', viewport: size, helpPauses: true, EscapeLeavesPaused: true, explicitResumeRestartsTicks: true })
    await dialog.locator('.desktop-playtest-inspect > summary').click()
    await dialog.getByRole('button', { name: 'Inspect Compass windmill (6, 15)', exact: true }).click()
    await page.waitForFunction(() => window.__helpButtonBridge.last.station?.id === 'help-compass')
    await geometry(dialog.locator('.desktop-playtest-controls > .guide-heading .guide-help-button'), 'playtest-inspected-component', results, size)
    await tooltipAndKeyboard(page, dialog.locator('.desktop-playtest-controls > .guide-heading .guide-help-button'), 'playtest-inspected-component', results, true)
    assert.equal((await page.evaluate(() => window.__helpButtonBridge.last)).station, null, 'Opening help discards an unconfirmed isolated preview')
    assert.equal((await page.evaluate(() => window.__helpButtonBridge.last)).paused, true)
  }
  await liveHelp.hover()
  await screenshot(page, `sensor-controls-${size.width}x${size.height}`, results)
  await dialog.getByRole('button', { name: 'Return to editor', exact: true }).click()
}
async function checkBrowser(name, browserType, origin) {
  const browser = await browserType.launch({ headless: true })
  const results = { name, geometry: [], failures: [], interactions: [], screenshots: [], errors: [] }
  report.browsers.push(results)
  const page = await browser.newPage({ viewport: sizes[0] })
  page.on('pageerror', error => results.errors.push(error.message))
  try {
    await observeRuntime(page)
    await installUiBrowserFixture(page, origin, { document: fixtureDocument })
    await page.goto(`${origin}/projects/${uiFixture.draftId}`)
    await page.getByLabel('Level title').waitFor({ state: 'attached' })
    const paperPaletteComponents = await page.evaluate(async () => {
      const { authoringComponents } = await import('/src/editor/authoring-policy.ts')
      return [...authoringComponents('paper-theatre-v1')]
    })
    if (reproduce) await playtestGeometry(page, sizes[0], results, false)
    else {
      for (const size of sizes) {
        await page.setViewportSize(size); await settle(page)
        await editorGeometry(page, size, results, paperPaletteComponents)
        await versionsGeometry(page, size, results)
        await playtestGeometry(page, size, results)
      }
      // Editing intentionally falls back below 900px. Keep each independent
      // dialog open across resize to verify its supported mobile layout.
      for (const type of ['versions', 'playtest']) {
        await page.setViewportSize(sizes[0])
        await page.getByRole('button', { name: type === 'versions' ? 'Saved Versions' : 'Play here', exact: true }).click()
        const dialog = page.getByRole('dialog', { name: type === 'versions' ? 'Saved Versions' : fixtureDocument.title, exact: true })
        if (type === 'playtest') await dialog.locator('canvas').waitFor()
        await page.setViewportSize(mobile); await settle(page)
        await geometry(dialog.locator('.guide-help-button'), `mobile-${type}`, results, mobile)
        const trigger = type === 'versions' ? dialog.getByRole('button', { name: 'Help: Saved Versions' }) : dialog.locator('.desktop-playtest-controls > .guide-heading .guide-help-button')
        await tooltipAndKeyboard(page, trigger, `mobile-${type}`, results, type === 'playtest')
        await screenshot(page, `${type}-mobile-${mobile.width}x${mobile.height}`, results)
        await dialog.getByRole('button', { name: type === 'versions' ? 'Close Saved Versions' : 'Return to editor', exact: true }).click()
      }
    }
    assert.deepEqual(results.errors, [], `${name}: uncaught page errors`)
    assert.equal(results.failures.length, 0, `${name}: ${results.failures.length} help-button geometry regressions; see JSON measurements`)
    console.log(`${name}: ${results.geometry.length} help-button geometry checks and ${results.interactions.length} interaction checks passed`)
  } catch (error) {
    results.error = error.message
    await screenshot(page, 'failure', results)
    throw error
  } finally { await browser.close() }
}

await mkdir(evidence, { recursive: true })
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, browserType] of [['chromium', chromium], ['webkit', webkit]].filter(([name]) => !process.env.HELP_BUTTON_BROWSERS || process.env.HELP_BUTTON_BROWSERS.split(',').includes(name))) await checkBrowser(name, browserType, origin)
} finally {
  await writeFile(`${evidence}/${reproduce ? 'red' : 'browser'}-results.json`, JSON.stringify(report, null, 2) + '\n')
  await server.close()
}
