import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import * as contracts from '../../../packages/contracts/dist/index.js'
import { installUiBrowserFixture, uiFixture } from './ui-browser-fixture.mjs'
import { blankMap, component } from './map-browser-fixtures.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const repository = fileURLToPath(new URL('../../..', import.meta.url))
const evidence = process.env.AVALANCHE_HELP_EVIDENCE_DIRECTORY ?? fileURLToPath(new URL('../../../docs/evidence/2026-10-04-avalanche-help-diagram/', import.meta.url))
const phase = process.env.AVALANCHE_HELP_PHASE ?? 'after'
assert.ok(['before', 'after'].includes(phase), 'AVALANCHE_HELP_PHASE must be before or after')
const sizes = [{ width: 1440, height: 960 }, { width: 390, height: 844 }, { width: 360, height: 800 }]
const labels = ['Wait here', 'Source warning', 'Fall path', 'Landing area']
const caption = 'Wait outside the fall path. Watch the source warning, then cross during the clear interval between snowballs.'
const note = 'Schematic: use Inspector values for the authored footprint.'
const sha256 = value => createHash('sha256').update(value).digest('hex')
const report = {
  generatedAt: new Date().toISOString(), phase, status: 'running',
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repository }).toString().trim(),
  sourceState: 'Working-tree source hashes identify the exact diagram and style under test.',
  fixtureBoundary: 'Own ephemeral loopback Vite server and intercepted fictional guest/author account transport; no running user services, real accounts, database, production deployment or physical sensors.',
  runtimeObservation: 'Read-only wrapper observes responses from the compiled Dart bridge; all commands execute unchanged.',
  sourceSha256: Object.fromEntries(await Promise.all(['src/learn/GuideArt.tsx', 'src/learn/learn.css', 'public/desktop-playtest/runtime.js'].map(async path => [path, sha256(await readFile(`${root}/${path}`))]))),
  browsers: [],
}

const document = blankMap(contracts, 32, 24, 'Avalanche help acceptance fixture')
document.assetPackId = 'alpine-gouache-v1'
document.themeId = 'alpine-snow'
document.terrain.fill('solid', 32 * 22)
document.entities = [
  component(contracts, 'playerSpawn', 'avalanche-help-start', 4, 21),
  component(contracts, 'goal', 'avalanche-help-goal', 28, 21),
  component(contracts, 'avalanche', 'avalanche-help-chute', 18, 2, { width: 5, height: 20 }),
]
const fixture = contracts.parseLevelV2(document, 'playable')
report.fixture = { assetPackId: fixture.assetPackId, themeId: fixture.themeId, dimensions: fixture.dimensions, entities: fixture.entities.map(({ kind, x, y, width, height }) => ({ kind, x, y, width, height })) }

async function settle(page) { await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))) }
async function observeRuntime(page) {
  await page.addInitScript(() => {
    window.__avalancheHelpBridge = { last: null, commands: [] }
    let factory
    Object.defineProperty(window, 'swayboundDesktopCreate', { configurable: true, get: () => factory, set: original => {
      factory = document => {
        const invoke = original(document)
        return command => {
          const result = invoke(command), state = JSON.parse(result)
          if (!state.error) {
            const observed = { paused: state.paused, tick: state.tick, phase: state.phase, inputs: state.inputs }
            window.__avalancheHelpBridge.last = observed
            window.__avalancheHelpBridge.commands.push({ command: JSON.parse(command), state: observed })
            if (window.__avalancheHelpBridge.commands.length > 400) window.__avalancheHelpBridge.commands.shift()
          }
          return result
        }
      }
    } })
  })
}
function collectErrors(page, results) {
  page.on('pageerror', error => results.pageErrors.push(error.message))
  page.on('console', message => {
    if (message.type() !== 'error') return
    // A fictional guest's 401 session probe is the intended account boundary.
    if (message.text().includes('401') && message.location().url.includes('/api/v1/me')) results.expectedGuestResponses.push(message.text())
    else results.consoleErrors.push({ text: message.text(), location: message.location() })
  })
}
async function figureMeasurements(figure) {
  return figure.evaluate(node => {
    const svg = node.querySelector('svg'), rect = svg.getBoundingClientRect(), viewBox = svg.viewBox.baseVal
    const box = value => ({ x: value.x, y: value.y, width: value.width, height: value.height })
    const texts = [...svg.querySelectorAll('text')].map(text => {
      const matrix = text.getScreenCTM(), logical = text.getBBox(), screen = text.getBoundingClientRect()
      return { text: text.textContent, logicalBox: box(logical), screenBox: box(screen), logicalFontPx: parseFloat(getComputedStyle(text).fontSize), renderedFontPx: parseFloat(getComputedStyle(text).fontSize) * Math.hypot(matrix.c, matrix.d), clipped: logical.x < -.5 || logical.y < -.5 || logical.x + logical.width > viewBox.width + .5 || logical.y + logical.height > viewBox.height + .5 }
    })
    const overlaps = []
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i].screenBox, b = texts[j].screenBox
      if (Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > .5 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > .5) overlaps.push([texts[i].text, texts[j].text])
    }
    const desc = svg.querySelector('desc')
    return { viewBox: svg.getAttribute('viewBox'), svgBox: box(rect), title: svg.querySelector('title')?.textContent, description: desc?.textContent ?? null, descriptionId: desc?.id ?? null, ariaDescribedBy: svg.getAttribute('aria-describedby'), caption: node.querySelector('figcaption')?.textContent, texts, overlaps, documentWidth: document.documentElement.scrollWidth, viewportWidth: innerWidth, figureOutsideViewport: rect.left < -.5 || rect.right > innerWidth + .5, snowballCircles: svg.querySelectorAll('circle').length }
  })
}
async function captureFigure(page, scope, surface, size, results) {
  const figure = scope.locator('.guide-art')
  await figure.scrollIntoViewIfNeeded(); await settle(page)
  const measurement = await figureMeasurements(figure)
  const record = { surface, viewport: size, ...measurement }
  results.figures.push(record)
  assert.equal(measurement.viewBox, '0 0 384 192')
  assert.equal(measurement.title, 'Avalanche chute illustration on a 32 pixel tile grid')
  assert.equal(measurement.documentWidth > measurement.viewportWidth + 1, false, `${surface} ${size.width}: horizontal page overflow`)
  assert.equal(measurement.figureOutsideViewport, false, `${surface} ${size.width}: figure extends outside viewport`)
  assert.equal(measurement.texts.some(item => item.clipped), false, `${surface} ${size.width}: clipped diagram text`)
  assert.deepEqual(measurement.overlaps, [], `${surface} ${size.width}: overlapping diagram text`)
  if (phase === 'after') {
    assert.deepEqual(measurement.texts.map(item => item.text).sort(), [...labels].sort())
    for (const text of measurement.texts) assert.ok(text.renderedFontPx >= 12 - .01, `${surface} ${size.width}: ${text.text} is ${text.renderedFontPx.toFixed(2)} CSS px`)
    assert.equal(measurement.caption, `${caption} ${note}`)
    assert.ok(measurement.description && measurement.ariaDescribedBy?.split(/\s+/).includes(measurement.descriptionId), 'SVG description must be present and accessible')
    for (const term of [/wait/i, /outside/i, /source/i, /warn/i, /snowball/i, /down|fall/i, /land/i, /clear/i]) assert.match(measurement.description, term)
    assert.equal(measurement.snowballCircles, 1, 'One circular snowball communicates the compact hazard')
  } else {
    assert.deepEqual(measurement.texts.map(item => item.text), ['Marked shore', 'component'], 'Before phase must capture the original generic diagram')
    record.baselineFindings = ['Generic Marked shore/component labels', 'No Avalanche-specific accessible description', ...(measurement.texts.some(item => item.renderedFontPx < 12) ? ['SVG labels scale below 12 CSS px'] : [])]
  }
  const prefix = `${phase}-${results.name}-${surface}-${size.width}`
  const crop = `${evidence}/${prefix}-figure.png`
  await figure.screenshot({ path: crop }); results.screenshots.push(crop)
  // Every matrix cell has a figure crop. Six full Chromium contexts keep the
  // shared surfaces reviewable without duplicating the entire page matrix.
  if (results.name === 'chromium' && size.width !== 390) {
    const context = `${evidence}/${prefix}-context.png`
    await page.screenshot({ path: context }); results.screenshots.push(context)
  }
}
async function foldingRegression(page, origin, results) {
  await page.goto(`${origin}/learn#mechanism-foldingBridge`)
  await page.getByRole('heading', { name: 'Folding bridge', exact: true }).waitFor()
  const figure = page.locator('.learn-article .guide-art')
  const normalized = await figure.evaluate(node => {
    const copy = node.cloneNode(true)
    for (const [index, element] of [...copy.querySelectorAll('[id]')].entries()) {
      const id = element.id, replacement = `diagram-id-${index}`
      for (const item of copy.querySelectorAll('*')) for (const attribute of [...item.attributes]) if (attribute.value.includes(id)) item.setAttribute(attribute.name, attribute.value.replaceAll(id, replacement))
      element.id = replacement
    }
    return copy.outerHTML
  })
  results.foldingBridgeSha256 = sha256(normalized)
  if (phase === 'after') {
    const baseline = JSON.parse(await readFile(`${evidence}/before-browser-results.json`, 'utf8')).browsers.find(item => item.name === results.name)
    assert.equal(results.foldingBridgeSha256, baseline.foldingBridgeSha256, 'Non-Avalanche figure markup remains unchanged')
  }
}
async function publicLearn(browser, origin, results) {
  for (const size of sizes) {
    const page = await browser.newPage({ viewport: size })
    collectErrors(page, results)
    const transport = await installUiBrowserFixture(page, origin, { role: 'guest' })
    try {
      await page.goto(`${origin}/learn#mechanism-avalanche`)
      await page.getByRole('heading', { name: 'Avalanche chute', exact: true }).waitFor()
      await captureFigure(page, page.locator('.learn-article'), 'learn', size, results)
      await page.reload()
      await page.getByRole('heading', { name: 'Avalanche chute', exact: true }).waitFor()
      if (size.width < 700) await page.getByRole('button', { name: 'Browse chapters', exact: true }).click()
      await page.getByRole('searchbox', { name: 'Search guides', exact: true }).fill('snowball')
      const link = page.getByRole('link', { name: 'Avalanche chute', exact: true })
      assert.equal(await link.getAttribute('href'), '/learn#mechanism-avalanche')
      await link.click()
      assert.equal(new URL(page.url()).hash, '#mechanism-avalanche')
      assert.equal(await page.locator('.learn-article').evaluate(node => node === document.activeElement), true, 'Chapter selection focuses its article')
      if (size.width === 1440) await foldingRegression(page, origin, results)
      assert.equal(transport.requests.some(item => !item.endsWith('/api/v1/me')), false, 'Public Learn needs no protected draft/API data')
      results.interactions.push({ surface: 'learn', width: size.width, guestDeepLinkAndReload: 'passed', snowballSearchAndChapterHash: 'passed', articleFocus: 'passed', fixtureRequests: transport.requests })
    } finally { await page.close() }
  }
}
async function avalancheChapter(guide) {
  await guide.getByRole('searchbox', { name: 'Search guides' }).fill('snowball')
  await guide.getByRole('button', { name: 'Avalanche chute', exact: true }).click()
  await guide.getByRole('heading', { name: 'Avalanche chute', exact: true }).waitFor()
  assert.equal(await guide.getByRole('link', { name: /Open this chapter in Learn/ }).getAttribute('href'), '/learn#mechanism-avalanche')
}
async function closeGuide(page, trigger, keyboard) {
  const guide = page.getByRole('complementary', { name: 'Contextual guide', exact: true })
  if (keyboard) await page.keyboard.press('Escape')
  else await guide.getByRole('button', { name: 'Close guide', exact: true }).click()
  await guide.waitFor({ state: 'detached' })
  assert.equal(await trigger.evaluate(node => node === document.activeElement), true, 'Closing guide restores opener focus')
}
async function sharedSurfaces(browser, origin, results) {
  const page = await browser.newPage({ viewport: sizes[0] })
  collectErrors(page, results); await observeRuntime(page)
  const transport = await installUiBrowserFixture(page, origin, { document: fixture })
  try {
    await page.goto(`${origin}/projects/${uiFixture.draftId}`)
    await page.getByLabel('Level title').waitFor({ state: 'attached' })
    const inspector = page.getByRole('complementary', { name: 'Map inspector', exact: true })
    await inspector.locator('.entity-list > summary').click()
    await inspector.locator('.entity-list button').filter({ hasText: contracts.COMPONENTS.avalanche.label }).click()
    await inspector.getByRole('heading', { name: 'Avalanche chute', exact: true }).waitFor()
    const trigger = inspector.getByRole('button', { name: 'Help: Avalanche chute', exact: true })
    await trigger.focus(); await page.keyboard.press('Enter')
    let guide = page.getByRole('complementary', { name: 'Contextual guide', exact: true })
    await guide.getByRole('heading', { name: 'Avalanche chute', exact: true }).waitFor()
    assert.equal(await guide.getAttribute('aria-modal'), null, 'Editor guide is complementary')
    await avalancheChapter(guide)
    for (const size of sizes) { await page.setViewportSize(size); await captureFigure(page, guide, 'editor-guide', size, results) }
    await page.setViewportSize(sizes[0]); await closeGuide(page, trigger, true)
    await trigger.focus(); await page.keyboard.press('Enter'); await closeGuide(page, trigger, false)
    results.interactions.push({ surface: 'editor-guide', directAvalancheSelection: 'passed', searchAndChapterLink: 'passed', EnterOpenEscapeAndCloseFocusReturn: 'passed', mobile: 'Opened at 1440 then resized; editing intentionally unavailable below 900.' })

    const play = page.getByRole('button', { name: 'Play here', exact: true })
    await play.focus(); await play.click()
    const dialog = page.getByRole('dialog', { name: fixture.title, exact: true })
    await dialog.locator('canvas').waitFor(); await page.bringToFront()
    await page.waitForFunction(() => window.__avalancheHelpBridge.last != null)
    if ((await page.evaluate(() => window.__avalancheHelpBridge.last)).paused) await dialog.getByRole('button', { name: 'Resume from pause', exact: true }).click()
    await page.waitForFunction(() => !window.__avalancheHelpBridge.last.paused)
    const liveHelp = dialog.getByRole('button', { name: 'Help: desktop playtest', exact: true })
    await liveHelp.focus(); await page.keyboard.press('Enter')
    guide = dialog.getByRole('complementary', { name: 'Contextual guide', exact: true })
    await guide.waitFor()
    assert.equal((await page.evaluate(() => window.__avalancheHelpBridge.last)).paused, true, 'Opening guide pauses compiled runtime')
    await avalancheChapter(guide)
    for (const size of sizes) { await page.setViewportSize(size); await captureFigure(page, guide, 'playtest-guide', size, results) }
    await page.setViewportSize(sizes[0]); await closeGuide(page, liveHelp, true)
    assert.equal(await dialog.isVisible(), true, 'Escape closes only guide')
    const paused = await page.evaluate(() => window.__avalancheHelpBridge.last)
    assert.equal(paused.paused, true)
    await settle(page)
    assert.equal((await page.evaluate(() => window.__avalancheHelpBridge.last)).tick, paused.tick, 'Closing help retains pause')
    await liveHelp.focus(); await page.keyboard.press('Enter'); await closeGuide(page, liveHelp, false)
    assert.equal((await page.evaluate(() => window.__avalancheHelpBridge.last)).paused, true, 'Close control also retains pause')
    await dialog.getByRole('button', { name: 'Resume', exact: true }).click()
    await page.waitForFunction(tick => !window.__avalancheHelpBridge.last.paused && window.__avalancheHelpBridge.last.tick > tick, paused.tick)
    await dialog.getByRole('button', { name: 'Return to editor', exact: true }).click()
    await dialog.waitFor({ state: 'detached' })
    await settle(page)
    await page.getByLabel('Level map canvas').waitFor()
    const returnFocus = await play.evaluate(node => ({ expected: 'Play here button', restoredToPlayHere: node === document.activeElement, activeTag: document.activeElement?.tagName, activeLabel: document.activeElement?.getAttribute('aria-label'), activeText: document.activeElement?.textContent?.trim().slice(0, 80) }))
    if (phase === 'after') {
      const baseline = JSON.parse(await readFile(`${evidence}/before-browser-results.json`, 'utf8')).browsers.find(item => item.name === results.name)
      const previous = baseline.interactions.find(item => item.surface === 'playtest-guide').returnFocus
      const actual = ({ restoredToPlayHere, activeTag, activeLabel, activeText }) => ({ restoredToPlayHere, activeTag, activeLabel, activeText })
      assert.deepEqual(actual(returnFocus), actual(previous), 'Return-to-editor focus matches its pre-existing browser baseline')
      returnFocus.baselineComparison = 'unchanged'
    }
    // Return-to-editor focus is outside the changed illustration. Record its
    // baseline separately; guide Escape/Close focus remains a hard assertion.
    results.interactions.push({ surface: 'playtest-guide', compiledDartRuntime: 'passed', searchAndChapterLink: 'passed', openingHelpPauses: 'passed', EscapeAndCloseRetainPause: 'passed', onlyExplicitResumeAdvancesTicks: 'passed', ReturnToEditor: 'passed', returnFocus })
    assert.equal(transport.requests.some(item => item.startsWith('PUT ')), false, 'Help must not alter or save authored data')
    results.fixtureRequests = transport.requests
  } finally { await page.close() }
}

await mkdir(evidence, { recursive: true })
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, browserType] of [['chromium', chromium], ['webkit', webkit]].filter(([name]) => !process.env.AVALANCHE_HELP_BROWSERS || process.env.AVALANCHE_HELP_BROWSERS.split(',').includes(name))) {
    const results = { name, status: 'running', figures: [], interactions: [], screenshots: [], pageErrors: [], consoleErrors: [], expectedGuestResponses: [] }
    report.browsers.push(results)
    let browser
    try {
      browser = await browserType.launch({ headless: true })
      results.browserVersion = browser.version()
      await publicLearn(browser, origin, results)
      await sharedSurfaces(browser, origin, results)
      assert.deepEqual(results.pageErrors, [])
      assert.deepEqual(results.consoleErrors, [])
      results.status = 'passed'
      console.log(`${phase} ${name}: 9 figure sizes, guest Learn navigation, selected editor guide, and compiled-runtime help lifecycle passed`)
    } catch (error) {
      results.status = 'failed'; results.error = error.stack
      throw error
    } finally { await browser?.close() }
  }
  report.status = 'passed'
} catch (error) {
  report.status = 'failed'; throw error
} finally {
  await writeFile(`${evidence}/${phase}-browser-results.json`, JSON.stringify(report, null, 2) + '\n')
  await server.close()
}
