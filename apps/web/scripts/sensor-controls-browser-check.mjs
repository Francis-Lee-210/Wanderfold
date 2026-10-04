// Portable source for apps/web/scripts. Account transport is a fixture;
// the rendered desktop player and every recorded runtime response are real Dart.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildSensorFixtures } from './sensor-fixtures.mjs'
import { selectPaperOption } from './paper-select-helper.mjs'

const relativeRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const root = resolve(process.env.SWAYBOUND_PROJECT_ROOT ??
  (existsSync(join(relativeRoot, 'apps/web/package.json')) ? relativeRoot : process.cwd()))
const require = createRequire(join(root, 'package.json'))
const { chromium, webkit } = require('playwright')
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const fromRoot = path => import(pathToFileURL(join(root, path)).href)
const contracts = await fromRoot('packages/contracts/dist/index.js')
const { installAccountBrowserFixture } = await fromRoot('apps/web/scripts/account-browser-fixture.mjs')
const { waitForPlayableRuntime } = await fromRoot('apps/web/scripts/issue50-browser-utils.mjs')
const northGarden = JSON.parse(await readFile(join(root, 'apps/mobile/assets/levels/north-garden.v2.json'), 'utf8'))
const fixtures = buildSensorFixtures(contracts, northGarden)
const runtimeSha256 = createHash('sha256').update(await readFile(join(root,
  'apps/web/public/desktop-playtest/runtime.js'))).digest('hex')
const evidence = resolve(process.env.SENSOR_EVIDENCE_DIRECTORY ?? join(root, 'docs/evidence/2026-10-01-sensor-controls'))
const apiOrigin = 'http://127.0.0.1:3008' // Routed in-memory; no API listener is started.
const port = Number(process.env.SENSOR_BROWSER_PORT ?? 5193)
assert.ok(Number.isInteger(port) && port >= 1024 && port <= 65535)
const server = await createServer({ root: join(root, 'apps/web'), logLevel: 'error',
  define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) },
  server: { host: '127.0.0.1', port, strictPort: true },
})
const results = []
const startedAt = new Date().toISOString()
const sourceSha256 = Object.fromEntries(await Promise.all([
  'apps/web/scripts/sensor-controls-browser-check.mjs',
  'apps/web/scripts/sensor-fixtures.mjs',
  'apps/web/scripts/paper-select-helper.mjs',
  'apps/web/src/ui/PaperSelect.tsx',
  'apps/web/src/ui/paper-select.css',
  'apps/web/src/ui/dialog-layout.css',
  'apps/web/src/ui/paper-integration.css',
  'apps/web/src/App.css',
  'apps/web/src/editor/editor-layout.css',
  'apps/web/src/editor/Workshop.tsx',
  'apps/web/src/editor/palette-usability.css',
  'apps/web/src/desktop-playtest/PlaytestDialog.tsx',
  'apps/web/src/desktop-playtest/SensorControls.tsx',
  'apps/web/src/desktop-playtest/desktop-playtest.css',
  'apps/web/src/desktop-playtest/sensor-feedback.ts',
  'apps/web/src/desktop-playtest/sensor-controls.css',
  'apps/web/src/desktop-playtest/TransportControls.tsx',
].map(async path => [path, createHash('sha256').update(await readFile(join(root, path))).digest('hex')])))

async function frames(page, milliseconds = 250) {
  await page.evaluate(duration => new Promise(resolve => {
    const end = performance.now() + duration
    function next(now) { if (now >= end) resolve(); else requestAnimationFrame(next) }
    requestAnimationFrame(next)
  }), milliseconds)
}
async function installRuntimeObserver(page) {
  await page.addScriptTag({ url: `${new URL(page.url()).origin}/desktop-playtest/runtime.js` })
  await page.evaluate(() => {
    const realCreate = window.swayboundDesktopCreate
    if (typeof realCreate !== 'function') throw new Error('The compiled Dart runtime is missing')
    window.__sensorProbe = { rooms: [], milestones: [] }
    // Observe and forward the exact original factory and invocation bytes.
    // No command, response, clock, physics state or sensor readiness is replaced.
    window.swayboundDesktopCreate = documentJson => {
      const invoke = realCreate(documentJson)
      const room = { id: window.__sensorProbe.rooms.length, document: JSON.parse(documentJson), commands: [], last: null }
      window.__sensorProbe.rooms.push(room)
      return commandJson => {
        const responseJson = invoke(commandJson)
        const response = JSON.parse(responseJson)
        room.commands.push({ atMs: performance.now(), command: JSON.parse(commandJson), response })
        room.last = response
        return responseJson
      }
    }
  })
}
const state = page => page.evaluate(() => window.__sensorProbe.rooms.at(-1)?.last)
const commands = page => page.evaluate(() => window.__sensorProbe.rooms.at(-1)?.commands ?? [])
async function milestone(page, label) {
  return page.evaluate(label => {
    const room = window.__sensorProbe.rooms.at(-1)
    const mark = { label, roomId: room?.id ?? null, index: room?.commands.length ?? 0,
      atMs: performance.now(), state: structuredClone(room?.last ?? null),
      status: document.querySelector('.desktop-playtest-runbar [role="status"]')?.textContent ?? null,
      feedback: Array.from(document.querySelectorAll('.sensor-responder-feedback')).map(node => node.textContent),
    }
    window.__sensorProbe.milestones.push(mark)
    return mark
  }, label)
}
async function since(page, mark) {
  return page.evaluate(mark => window.__sensorProbe.rooms[mark.roomId].commands.slice(mark.index), mark)
}
async function waitInput(page, source, expected) {
  await page.waitForFunction(({ source, expected }) => {
    const input = window.__sensorProbe.rooms.at(-1)?.last?.inputs?.find(input => input.source === source)
    return input && Object.entries(expected).every(([key, value]) => input[key] === value)
  }, { source, expected })
}
async function pointerHold(page, button) {
  await button.scrollIntoViewIfNeeded()
  // The aside's sticky heading can cover an otherwise intersecting button.
  await button.evaluate(node => node.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }))
  await button.evaluate(node => node.addEventListener('pointerdown', event => {
    node.dataset.testPointerId = String(event.pointerId)
  }, { capture: true, once: true }))
  const box = await button.boundingBox()
  assert.ok(box)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  assert.equal(await button.evaluate(node => {
    const box = node.getBoundingClientRect()
    return node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
  }), true, 'The real pointer targets the held button below the sticky heading')
  await page.mouse.down()
}
async function journey(browserType, name, fixtureName) {
  const browser = await browserType.launch({ headless: true })
  let context, page, layoutRegression = null
  const apiRequests = [], pageErrors = [], fixtureSetupActions = []
  const document = fixtures[fixtureName]
  try {
    context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
    await context.route(/^https?:\/\//, route => {
      if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue()
      return route.abort('blockedbyclient')
    })
    page = await context.newPage()
    page.setDefaultTimeout(20000)
    page.on('pageerror', error => pageErrors.push(error.message))
    page.on('request', request => {
      if (new URL(request.url()).origin === apiOrigin) apiRequests.push({ method: request.method(),
        path: new URL(request.url()).pathname, account: request.headers()['x-swaybound-account'] ?? null })
    })
    const address = server.httpServer.address()
    assert.ok(address && typeof address !== 'string')
    const origin = `http://127.0.0.1:${address.port}`
    const accountFixture = await installAccountBrowserFixture(page, origin, { document, apiOrigin })
    await page.goto(origin + '/projects')
    await page.getByRole('button', { name: /^Open stage/ }).click()
    await page.getByRole('textbox', { name: 'Level title', exact: true }).waitFor()
    assert.equal(await page.getByRole('textbox', { name: 'Level title', exact: true }).inputValue(), document.title)
    await page.getByRole('button', { name: 'Save draft', exact: true }).waitFor()
    await installRuntimeObserver(page)
    const dialog = () => page.locator('dialog.desktop-playtest-dialog[open]')
    const canvas = () => dialog().locator('canvas[aria-label^="Playable level."]')
    const controls = () => dialog().getByRole('complementary', { name: 'Sensor controls', exact: true })
    const channel = source => controls().locator(`[data-sensor-source="${source}"] .sensor-channel`)
    const responder = id => {
      const entity = document.entities.find(item => item.id === id)
      assert.ok(entity)
      return controls().locator('.sensor-responder').filter({ has: page.getByText(
        `${contracts.COMPONENTS[entity.kind].label} (${entity.x}, ${entity.y})`, { exact: true }) })
    }
    async function expandChannel(source) {
      const heading = channel(source).locator('.sensor-channel-heading > button').first()
      if (await heading.getAttribute('aria-expanded') === 'false') await heading.click()
      assert.equal(await heading.getAttribute('aria-expanded'), 'true', `${source}: channel opens through its rendered control`)
    }
    async function expandResponder(id) {
      const details = responder(id).locator(':scope > details')
      if (await details.getAttribute('open') == null) await details.locator(':scope > summary').click()
      assert.notEqual(await details.getAttribute('open'), null, `${id}: responder opens through its rendered summary`)
    }
    const screenshot = label => page.screenshot({ path: join(evidence, `${name}-${fixtureName}-${label}.png`), fullPage: true })
    async function checkPanelScrollAcrossViewports() {
      const originalViewport = page.viewportSize()
      assert.ok(originalViewport)
      const showAll = controls().getByRole('checkbox', { name: 'Show all controls', exact: true })
      const originallyShowAll = await showAll.isChecked()
      await showAll.check()
      const layoutFrame = () => page.evaluate(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const getScrollPositions = () => dialog().evaluate(node => {
        const content = node.querySelector('.desktop-playtest-content')
        const body = node.querySelector('.desktop-playtest-body')
        const stage = node.querySelector('.desktop-playtest-stage')
        const panel = node.querySelector('.desktop-playtest-controls')
        return {
          windowX: window.scrollX, windowY: window.scrollY,
          documentX: document.scrollingElement?.scrollLeft ?? 0,
          documentY: document.scrollingElement?.scrollTop ?? 0,
          bodyX: document.body.scrollLeft, bodyY: document.body.scrollTop,
          dialogX: node.scrollLeft, dialogY: node.scrollTop,
          contentX: content?.scrollLeft ?? 0, contentY: content?.scrollTop ?? 0,
          bodyLayoutX: body?.scrollLeft ?? 0, bodyLayoutY: body?.scrollTop ?? 0,
          stageX: stage?.scrollLeft ?? 0, stageY: stage?.scrollTop ?? 0,
          panelX: panel?.scrollLeft ?? 0, panelY: panel?.scrollTop ?? 0,
        }
      })
      const getGeometry = () => dialog().evaluate(node => {
        const elements = {
          dialog: node,
          header: node.querySelector('.desktop-playtest-header'),
          content: node.querySelector('.desktop-playtest-content'),
          body: node.querySelector('.desktop-playtest-body'),
          stage: node.querySelector('.desktop-playtest-stage'),
          runbar: node.querySelector('.desktop-playtest-runbar'),
          scene: node.querySelector('.desktop-playtest-scene'),
          canvas: node.querySelector('canvas[aria-label^="Playable level."]'),
          controls: node.querySelector('.desktop-playtest-controls'),
          controlsHeading: node.querySelector('.desktop-playtest-controls > .guide-heading'),
          footer: node.querySelector('.desktop-playtest-footer'),
        }
        return Object.fromEntries(Object.entries(elements).map(([name, element]) => {
          if (!element) return [name, null]
          const rect = element.getBoundingClientRect()
          return [name, { x: rect.x, y: rect.y, width: rect.width, height: rect.height }]
        }))
      })
      const assertGeometryStable = (before, after, label) => {
        for (const [name, prior] of Object.entries(before)) {
          assert.ok(after[name], `${label}: ${name} is still present`)
          for (const property of ['x', 'y', 'width', 'height']) {
            assert.ok(Math.abs(prior[property] - after[name][property]) <= 0.75,
              `${label}: ${name} ${property} moved from ${prior[property]} to ${after[name][property]}`)
          }
        }
      }
      const getPanelMetrics = () => controls().evaluate(node => {
        const css = getComputedStyle(node)
        return {
          scrollTop: node.scrollTop, scrollLeft: node.scrollLeft,
          scrollHeight: node.scrollHeight, clientHeight: node.clientHeight,
          scrollWidth: node.scrollWidth, clientWidth: node.clientWidth,
          overflowY: css.overflowY, overflowX: css.overflowX,
          overscrollBehaviorY: css.overscrollBehaviorY,
        }
      })
      const getHorizontalOverflow = () => dialog().evaluate(node => {
        const items = [
          ['documentElement', document.documentElement], ['body', document.body], ['dialog', node],
          ...[
            ['header', '.desktop-playtest-header'], ['content', '.desktop-playtest-content'],
            ['bodyLayout', '.desktop-playtest-body'], ['stage', '.desktop-playtest-stage'],
            ['runbar', '.desktop-playtest-runbar'], ['scene', '.desktop-playtest-scene'],
            ['canvas', 'canvas[aria-label^="Playable level."]'],
            ['controls', '.desktop-playtest-controls'], ['footer', '.desktop-playtest-footer'],
          ].map(([label, selector]) => [label, node.querySelector(selector)]).filter(([, element]) => element),
        ]
        return items.map(([label, element]) => ({
          label, scrollWidth: element.scrollWidth, clientWidth: element.clientWidth,
          viewportWidth: window.innerWidth,
        }))
      })
      const assertNoHorizontalOverflow = async label => {
        const measurements = await getHorizontalOverflow()
        const overflow = measurements.filter(item => item.scrollWidth > item.clientWidth + 1
          || item.label === 'documentElement' && item.scrollWidth > item.viewportWidth + 1)
        assert.deepEqual(overflow, [], `${label}: unexpected horizontal overflow: ${JSON.stringify(overflow)}`)
        return measurements
      }
      const assertOuterScrollStable = (before, after, label) => {
        for (const [key, value] of Object.entries(before)) {
          if (key === 'panelY') continue
          assert.equal(after[key], value, `${label}: ${key} changed from ${value} to ${after[key]}`)
        }
      }
      const toggleDisclosureWithKey = async key => {
        await page.keyboard.down(key)
        await layoutFrame()
        await page.keyboard.up(key)
        await layoutFrame()
      }
      const originalScroll = await getScrollPositions()
      const viewports = [
        { width: 1280, height: 720, label: '1280x720' },
        { width: 1024, height: 768, label: '1024x768' },
        { width: 900, height: 600, label: '900x600' },
        { width: 1024, height: 576, label: '1024x576-layout-125-percent', layoutEmulation: '125%' },
        { width: 390, height: 844, label: '390x844-stacked' },
      ]
      const checks = []

      for (const viewport of viewports) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height })
        await layoutFrame()
        await controls().evaluate(node => { node.scrollTop = 0 })

        const firstResponder = controls().locator('.sensor-responder').first()
        const details = firstResponder.locator('.sensor-responder-action-details')
        const summary = details.locator('summary')
        assert.equal((await summary.innerText()).trim(), 'Action & reach',
          `${viewport.label}: responder disclosure keeps its label`)
        const summaryFontSize = await summary.evaluate(node => Number.parseFloat(getComputedStyle(node).fontSize))
        assert.ok(summaryFontSize >= 14, `${viewport.label}: the interactive disclosure label is at least 14px`)
        assert.equal(await details.getAttribute('open'), null,
          `${viewport.label}: Action & reach starts collapsed`)
        await firstResponder.locator('.sensor-responder-heading').waitFor({ state: 'visible' })
        await firstResponder.locator('.sensor-responder-status').waitFor({ state: 'visible' })

        const beforeDisclosure = await getGeometry()
        const disclosureMark = await milestone(page, `layout-${viewport.label}-action-reach-keyboard`)
        await summary.focus()
        assert.equal(await summary.evaluate(node => node === document.activeElement), true,
          `${viewport.label}: Action & reach summary receives keyboard focus`)
        await toggleDisclosureWithKey('Enter')
        assert.notEqual(await details.getAttribute('open'), null,
          `${viewport.label}: Enter opens Action & reach`)
        assertGeometryStable({ canvas: beforeDisclosure.canvas }, await getGeometry(),
          `${viewport.label}: Enter disclosure`)
        await toggleDisclosureWithKey('Space')
        assert.equal(await details.getAttribute('open'), null,
          `${viewport.label}: Space closes Action & reach`)
        assertGeometryStable({ canvas: beforeDisclosure.canvas }, await getGeometry(),
          `${viewport.label}: Space disclosure`)
        await toggleDisclosureWithKey('Space')
        assert.notEqual(await details.getAttribute('open'), null,
          `${viewport.label}: Space opens Action & reach`)
        assertGeometryStable({ canvas: beforeDisclosure.canvas }, await getGeometry(),
          `${viewport.label}: Space disclosure reopen`)
        await toggleDisclosureWithKey('Enter')
        assert.equal(await details.getAttribute('open'), null,
          `${viewport.label}: Enter closes Action & reach`)
        assertGeometryStable({ canvas: beforeDisclosure.canvas }, await getGeometry(),
          `${viewport.label}: Enter disclosure close`)
        const disclosureCommands = await since(page, disclosureMark)
        const jumpCommands = disclosureCommands.filter(({ command }) => command.type === 'advance'
          && (command.movement?.jumpPressed || command.movement?.jumpHeld))
        assert.deepEqual(jumpCommands, [],
          `${viewport.label}: disclosure keyboard toggles do not send jump input to the compiled player`)
        assert.equal((await state(page)).paused, false,
          `${viewport.label}: disclosure keyboard toggles keep the real player running`)

        // Focusing a disclosure may scroll its own container; start the wheel
        // regression at a known top position after the native keyboard toggles.
        await controls().evaluate(node => { node.scrollTop = 0 })
        await layoutFrame()
        const panelBefore = await getPanelMetrics()
        assert.equal(panelBefore.overflowY, 'auto', `${viewport.label}: Sensor controls owns vertical scrolling`)
        assert.equal(panelBefore.overflowX, 'hidden', `${viewport.label}: Sensor controls clips horizontal overflow`)
        assert.ok(panelBefore.scrollHeight > panelBefore.clientHeight,
          `${viewport.label}: Sensor controls has content taller than its fixed viewport`)
        assert.equal(panelBefore.scrollTop, 0, `${viewport.label}: Sensor controls starts at the top`)
        assert.equal(panelBefore.scrollLeft, 0, `${viewport.label}: Sensor controls has no horizontal scroll`)
        const beforeGeometry = await getGeometry()
        const beforeScroll = await getScrollPositions()
        const horizontalBefore = await assertNoHorizontalOverflow(`${viewport.label} before scrolling`)
        const panelBox = await controls().boundingBox()
        assert.ok(panelBox, `${viewport.label}: Sensor controls remains in the fixed dialog`)

        // Wheel over the sticky heading so the event bubbles to the aside and
        // cannot adjust a range, select, or held sensor button.
        await page.mouse.move(panelBox.x + Math.min(32, panelBox.width / 2), panelBox.y + 12)
        await page.mouse.wheel(0, Math.max(160, Math.round(panelBox.height / 2)))
        await layoutFrame()
        const afterWheel = await getPanelMetrics()
        assert.ok(afterWheel.scrollTop > panelBefore.scrollTop,
          `${viewport.label}: a real wheel event increases Sensor controls scrollTop`)
        const afterWheelGeometry = await getGeometry()
        const afterWheelScroll = await getScrollPositions()
        assertGeometryStable(beforeGeometry, afterWheelGeometry,
          `${viewport.label}: Sensor controls wheel scroll keeps the playtest window fixed`)
        assertOuterScrollStable(beforeScroll, afterWheelScroll,
          `${viewport.label}: only Sensor controls scrolls on wheel`)
        const horizontalAfter = await assertNoHorizontalOverflow(`${viewport.label} after scrolling`)

        const screenshotPath = join(evidence, `${name}-${fixtureName}-layout-scroll-${viewport.label}.png`)
        await page.screenshot({ path: screenshotPath })

        for (let attempt = 0; attempt < 8; attempt += 1) {
          const metrics = await getPanelMetrics()
          if (metrics.scrollTop + metrics.clientHeight >= metrics.scrollHeight - 1) break
          await page.mouse.wheel(0, 1200)
          await layoutFrame()
        }
        const atBottom = await getPanelMetrics()
        assert.ok(atBottom.scrollTop + atBottom.clientHeight >= atBottom.scrollHeight - 1,
          `${viewport.label}: real wheel events scroll Sensor controls to its bottom`)
        const bottomScroll = await getScrollPositions()
        assertOuterScrollStable(beforeScroll, bottomScroll,
          `${viewport.label}: scrolling to the bottom does not move the dialog or document`)
        await page.mouse.wheel(0, 1200)
        await layoutFrame()
        const afterOverscroll = await getPanelMetrics()
        const overscrollPositions = await getScrollPositions()
        assert.equal(afterOverscroll.overscrollBehaviorY, 'contain',
          `${viewport.label}: Sensor controls contains vertical overscroll`)
        assert.ok(Math.abs(afterOverscroll.scrollTop - atBottom.scrollTop) <= 1,
          `${viewport.label}: bottom overscroll keeps Sensor controls at its limit`)
        assertOuterScrollStable(bottomScroll, overscrollPositions,
          `${viewport.label}: bottom overscroll does not move the dialog or document`)
        assertGeometryStable(beforeGeometry, await getGeometry(),
          `${viewport.label}: bottom overscroll keeps the playtest window fixed`)
        const horizontalAtBottom = await assertNoHorizontalOverflow(`${viewport.label} at bottom`)

        // A wheel at the bottom can keep Chromium's native overscroll gesture
        // active after scrollTop stops changing. Drive a real upward scroll and
        // wait for its scrollend before assigning the exact restored position.
        await canvas().evaluate(node => node.focus({ preventScroll: true }))
        await controls().evaluate(node => {
          const restore = { wheelDelivered: false, finished: false, abort: new AbortController() }
          node.__sensorScrollRestore = restore
          node.addEventListener('wheel', () => { restore.wheelDelivered = true },
            { once: true, signal: restore.abort.signal })
          node.addEventListener('scrollend', () => {
            if (restore.wheelDelivered) restore.finished = true
          }, { signal: restore.abort.signal })
        })
        try {
          await page.mouse.wheel(0, -atBottom.scrollHeight)
          await page.waitForFunction(() =>
            document.querySelector('.desktop-playtest-controls')?.__sensorScrollRestore?.finished,
          undefined, { timeout: 3000 })
        } finally {
          await controls().evaluate(node => {
            node.__sensorScrollRestore?.abort.abort()
            delete node.__sensorScrollRestore
          })
        }
        await controls().evaluate(node => { node.scrollTop = 0 })
        await frames(page)
        await page.waitForFunction(() => document.querySelector('.desktop-playtest-controls')?.scrollTop === 0,
          undefined, { timeout: 3000 })
        assert.equal((await getPanelMetrics()).scrollTop, 0,
          `${viewport.label}: Sensor controls resets to the top`)
        const restoredPanelScroll = await getScrollPositions()
        assertOuterScrollStable(beforeScroll, restoredPanelScroll,
          `${viewport.label}: restoring Sensor controls does not move the dialog or document`)
        assertGeometryStable(beforeGeometry, await getGeometry(),
          `${viewport.label}: restoring Sensor controls keeps the playtest window fixed`)
        checks.push({
          viewport: { width: viewport.width, height: viewport.height,
            ...(viewport.layoutEmulation ? { layoutEmulation: viewport.layoutEmulation } : {}) },
          disclosure: { summary: 'Action & reach', initiallyCollapsed: true,
            summaryFontSize,
            openedBy: 'Enter and Space', closedBy: 'Space and Enter', canvasStable: true,
            jumpCommands: jumpCommands.length },
          panel: { before: panelBefore, afterWheel, atBottom, afterOverscroll,
            horizontalBefore, horizontalAfter, horizontalAtBottom },
          fixedGeometry: { before: beforeGeometry, afterWheel: afterWheelGeometry },
          outerScroll: { before: beforeScroll, afterWheel: afterWheelScroll,
            atBottom: bottomScroll, afterOverscroll: overscrollPositions, restored: restoredPanelScroll },
          screenshot: screenshotPath,
          passed: true,
        })
      }

      await page.setViewportSize(originalViewport)
      await layoutFrame()
      await controls().evaluate((node, scrollTop) => { node.scrollTop = scrollTop }, originalScroll.panelY)
      await page.evaluate(({ x, y }) => window.scrollTo(x, y),
        { x: originalScroll.windowX, y: originalScroll.windowY })
      await layoutFrame()
      const restoredScroll = await getScrollPositions()
      assert.equal(page.viewportSize().width, originalViewport.width)
      assert.equal(page.viewportSize().height, originalViewport.height)
      for (const [key, value] of Object.entries(originalScroll)) {
        assert.equal(restoredScroll[key], value, `Restoring the original viewport restores ${key}`)
      }
      await showAll.setChecked(originallyShowAll)
      return checks
    }
    async function openPlayer() {
      const playActions = page.locator('details.editor-action-play')
      if (await playActions.getAttribute('open') == null) await playActions.locator(':scope > summary').click()
      await playActions.getByRole('button', { name: 'On this computer', exact: true }).click()
      await waitForPlayableRuntime(page)
      const resume = dialog().getByRole('button', { name: 'Resume', exact: true })
      if (await resume.count()) await resume.click()
      await page.waitForFunction(() => {
        const state = window.__sensorProbe.rooms.at(-1)?.last
        return state?.phase === 'playing' && !state.paused
      })
      assert.deepEqual(await page.evaluate(() => window.__sensorProbe.rooms.at(-1).document), document)
      assert.equal(await controls().getByRole('checkbox', { name: /^Enable / }).count(), 0,
        'Ordinary controls have no legacy enable checkbox')
      assert.equal(await controls().getByRole('checkbox', { name: 'Show all controls', exact: true }).count(), 1,
        'Contextual controls retain the explicit Show all controls option')
      assert.equal(await controls().getByRole('checkbox', { name: 'Show all controls', exact: true }).isChecked(), false,
        'Each session defaults to nearby contextual controls')
      // Keep the intentional boarding hold's focus until its readiness check.
      if (fixtureName !== 'transport') {
        const focus = controls().getByRole('combobox', { name: 'Focus mechanism', exact: true })
        const focusedValue = await focus.getAttribute('value')
        assert.notEqual(focusedValue, null)
        const focusMark = await milestone(page, 'before-paper-focus-option')
        await selectPaperOption(focus, focusedValue)
        assert.equal(await focus.getAttribute('value'), focusedValue)
        assert.equal(await focus.getAttribute('aria-expanded'), 'false')
        await focus.press('Enter')
        const choices = dialog().getByRole('listbox', { name: 'Focus mechanism', exact: true })
        await choices.waitFor({ state: 'visible' })
        await focus.press('Escape')
        await choices.waitFor({ state: 'hidden' })
        assert.equal((await state(page)).paused, false, 'PaperSelect Escape closes the choices while play continues')
        assert.equal((await since(page, focusMark)).some(({ command }) =>
          ['input', 'station', 'pause', 'selectWind'].includes(command.type)), false,
        'Choosing the existing focus does not change runtime input ownership')
      }
      await milestone(page, 'player-open')
    }
    async function closePlayer() {
      if (!await dialog().count()) return
      await dialog().getByRole('button', { name: /^Return to editor/ }).evaluate(button => button.click())
      await dialog().waitFor({ state: 'hidden' })
    }
    async function assertNoRuntimeError() {
      for (const room of await page.evaluate(() => window.__sensorProbe.rooms)) {
        assert.deepEqual(room.commands.filter(packet => packet.response.error), [], 'The real bridge must accept all UI commands')
        const pulseSources = Object.entries(contracts.CHANNELS).filter(([, definition]) => definition.signal === 'pulse').map(([source]) => source)
        for (const { command } of room.commands) if (command.type === 'input' && pulseSources.includes(command.source)) {
          assert.equal(Object.hasOwn(command, 'value'), false, 'Pulse input/stop must omit unsupported value commands')
        }
      }
    }
    async function assertResponders(source) {
      await expandChannel(source)
      const ids = new Set(document.channels.filter(item => item.source === source).map(item => item.id))
      const targets = document.entities.filter(item => ids.has(item.binding))
      assert.equal(await channel(source).locator('.sensor-responder').count(), targets.length)
      for (const entity of targets) {
        await responder(entity.id).waitFor()
        await expandResponder(entity.id)
        const details = responder(entity.id).locator('.sensor-responder-action-details')
        await details.locator('summary').click()
        if (entity.activation) await responder(entity.id).getByText(
          `Marked shore: (${entity.activation.x}, ${entity.activation.y}) · ${entity.activation.width} × ${entity.activation.height} tiles`, { exact: true }).waitFor()
        const shares = targets.filter(other => other.binding === entity.binding).length - 1
        if (shares) await responder(entity.id).getByText(
          `Shares this channel with ${shares} other object${shares === 1 ? '' : 's'}.`, { exact: true }).waitFor()
        await details.locator('summary').click()
      }
    }

    if (fixtureName === 'transport') {
      // The actual boarding neutral gate is only 180 ms. This one synthetic DOM
      // Enter event holds a real button as soon as the real engine reports boarding,
      // keeping the actual gate unready for a stable UI/screenshot observation.
      // The bridge wrapper remains observation-only; no runtime command is injected.
      await page.evaluate(() => {
        window.__boardingHold = { fired: false, before: null }
        const observer = new MutationObserver(() => {
          const state = window.__sensorProbe.rooms.at(-1)?.last
          const button = Array.from(document.querySelectorAll('.desktop-playtest-transport button'))
            .find(button => button.textContent?.includes('Tilt right'))
          if (!button || button.disabled || !state?.riddenTransport?.docked || state.riddenTransport.departureReady) return
          window.__boardingHold = { fired: true, before: structuredClone(state) }
          observer.disconnect()
          button.focus()
          button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }))
        })
        window.__boardingObserver = observer
        observer.observe(document.body, { childList: true, subtree: true, attributes: true })
      })
    }
    const legacyMovingMechanisms = document.entities.some(entity => entity.definitionVersion === 1
      && ['railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator'].includes(entity.kind))
    const undoButton = page.locator('.history-tools').getByRole('button', { name: /Undo$/ })
    const undoTitle = await undoButton.getAttribute('title')
    if (legacyMovingMechanisms) {
      assert.equal(undoTitle, 'Update moving mechanisms', 'Legacy fixture has one separate editor upgrade transaction')
      await undoButton.click()
      await frames(page)
      fixtureSetupActions.push('Rendered editor Undo button: Update moving mechanisms')
    } else {
      assert.notEqual(undoTitle, 'Update moving mechanisms', 'Current fixtures retain their normal editor entry')
    }
    await openPlayer()
    if (fixtureName === 'tilt') layoutRegression = await checkPanelScrollAcrossViewports()
    if (fixtureName !== 'transport') {
      for (const source of [...new Set(document.channels.map(item => item.source))]) await assertResponders(source)
    }

    if (fixtureName === 'compass') {
      const beforeE = await milestone(page, 'before-E')
      const existing = await controls().evaluate(node => { node.dataset.focusProof = 'existing'; return node.dataset.focusProof })
      await canvas().focus()
      await page.keyboard.press('e')
      assert.equal(await controls().evaluate(node => document.activeElement === node && node.dataset.focusProof), existing)
      assert.equal(await controls().count(), 1)
      const afterE = await state(page)
      assert.equal(afterE.paused, false)
      assert.equal(afterE.station, null)
      assert.equal((await since(page, beforeE)).some(({ command }) => ['pause', 'station', 'input'].includes(command.type)), false,
        'E only focuses the already mounted Sensor controls')
      const advanced = controls().locator('details.desktop-playtest-inspect')
      assert.equal(await advanced.getAttribute('open'), null)
      await responder('north-bridge').getByText('Move into the Marked shore on solid ground', { exact: true }).waitFor()
      const heading = channel('heading')
      for (const [direction, value, angle] of [['East', 250, 90], ['South', 500, 180], ['West', 750, 270], ['North', 0, 0]]) {
        await heading.getByRole('button', { name: direction, exact: true }).click()
        await waitInput(page, 'heading', { enabled: true, value })
        assert.equal(await heading.getByLabel('Magnetic heading current value', { exact: true }).innerText(), `${angle}° · ${direction}`)
        assert.equal(await heading.locator('.sensor-heading-needle').evaluate(node => node.style.transform), `rotate(${angle}deg)`)
      }
      const angle = heading.getByRole('slider', { name: 'Magnetic heading angle', exact: true })
      await angle.press('End')
      await waitInput(page, 'heading', { enabled: true, value: 997 })
      assert.equal(await angle.inputValue(), '359')
      await angle.press('Home')
      await waitInput(page, 'heading', { enabled: true, value: 0 })
      const points = await heading.locator('.sensor-heading-dial').evaluate(node => Object.fromEntries(
        ['north', 'east', 'south', 'west'].map(direction => {
          const rect = node.querySelector(`.sensor-heading-${direction}`).getBoundingClientRect()
          return [direction, { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }]
        })))
      assert.ok(points.west.x < points.north.x && points.east.x > points.north.x)
      assert.ok(Math.abs(points.west.y - points.east.y) < 2 && points.north.y < points.west.y && points.south.y > points.east.y)
      assert.equal(await controls().getByText(/Waiting for neutral/).count(), 0,
        'Enabled heading input is not neutral readiness')
      await screenshot('direct-compass-outside-reach')
      await canvas().focus()
      await page.keyboard.down('d')
      try {
        await page.waitForFunction(() => window.__sensorProbe.rooms.at(-1)?.last?.nearbyStations.includes('north-bridge'))
      } finally { await page.keyboard.up('d') }
      await responder('north-bridge').getByText(/^Hold steady ·/).waitFor()
      await milestone(page, 'actual-compass-hold')
      await screenshot('hold-feedback')
      await page.waitForFunction(() => window.__sensorProbe.rooms.at(-1)?.last?.mechanisms.find(item => item.id === 'north-bridge')?.active)
      await responder('north-bridge').getByText('Activated', { exact: true }).waitFor()
      await milestone(page, 'actual-compass-activated')
      await screenshot('activated')

      await advanced.getByText('Advanced tools', { exact: true }).click()
      await advanced.getByRole('heading', { name: 'Inspect mechanism', exact: true }).waitFor()
      const inspect = advanced.getByRole('button', { name: 'Inspect Compass bridge (8, 9)', exact: true })
      await inspect.click()
      await page.waitForFunction(() => window.__sensorProbe.rooms.at(-1)?.last?.station?.id === 'north-bridge')
      await responder('shared-beacon').getByText('Paused outside this isolated preview', { exact: true }).waitFor()
      await screenshot('advanced-isolated-inspect')
      const beforeHelp = await milestone(page, 'before-inspection-help')
      await responder('north-bridge').getByRole('button', { name: 'Help: Compass bridge', exact: true }).click()
      await dialog().getByRole('complementary', { name: 'Contextual guide', exact: true }).waitFor()
      const helpState = await state(page)
      assert.equal(helpState.station, null)
      assert.equal(helpState.paused, true)
      assert.ok(helpState.inputs.every(input => !input.enabled))
      const helpCommands = (await since(page, beforeHelp)).map(packet => packet.command)
      assert.ok(helpCommands.some(command => command.type === 'cancel'))
      assert.ok(helpCommands.some(command => command.type === 'pause' && command.paused))
      await screenshot('help-cancels-inspection')
      await dialog().getByRole('button', { name: 'Close guide', exact: true }).click()
      await frames(page)
      assert.equal((await state(page)).paused, true, 'Closing Help must not resume')
      await milestone(page, 'inspection-help-return-still-paused')
    }

    if (fixtureName === 'tilt') {
      const x = channel('tiltX'), y = channel('tiltY')
      await responder('far-rail').getByText('Move into the Marked shore on solid ground', { exact: true }).waitFor()
      const right = x.getByRole('button', { name: /Tilt right/ })
      await pointerHold(page, right)
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      await page.waitForFunction(() => {
        const rail = window.__sensorProbe.rooms.at(-1)?.last?.mechanisms.find(item => item.id === 'near-rail')
        return rail?.active && rail.progress > 0 && rail.progress < 1
      })
      await responder('near-rail').getByText(/^Track position · \d+%$/).waitFor()
      assert.equal(await responder('near-rail').getByText('Activated', { exact: true }).count(), 0,
        'A moving rail is continuous track position, not a completed activation')
      await screenshot('first-hold-starts-input')
      await page.mouse.up()
      await waitInput(page, 'tiltX', { enabled: true, value: 0 })
      await milestone(page, 'pointerup-centred')

      await pointerHold(page, right)
      await right.evaluate(node => node.dispatchEvent(new PointerEvent('pointercancel', {
        pointerId: Number(node.dataset.testPointerId), button: 0, bubbles: true,
      })))
      await waitInput(page, 'tiltX', { enabled: false, value: 0 })
      await page.mouse.up()
      await milestone(page, 'synthetic-pointercancel-stopped')

      await right.focus()
      await page.keyboard.down('Enter')
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      await x.getByRole('button', { name: 'Neutral', exact: true }).focus()
      await waitInput(page, 'tiltX', { enabled: false, value: 0 })
      await page.keyboard.up('Enter')
      await milestone(page, 'button-blur-stopped')

      const forward = y.getByRole('button', { name: /Tilt forward/ })
      await forward.focus()
      await page.keyboard.down('Enter')
      await waitInput(page, 'tiltY', { enabled: true, value: 700 })
      await page.keyboard.up('Enter')
      await waitInput(page, 'tiltY', { enabled: true, value: 0 })
      await responder('near-wind').getByText('Receiving neutral input · wind strength 0%', { exact: true }).waitFor()
      assert.equal(await responder('near-wind').getByText('Activated', { exact: true }).count(), 0)
      await milestone(page, 'tiltY-key-release-centred')

      const movementStart = await milestone(page, 'before-movement-and-hold')
      await canvas().focus()
      await page.keyboard.down('d')
      await right.focus()
      await page.keyboard.down('Space')
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      await frames(page, 150)
      await page.keyboard.up('Space')
      await page.keyboard.up('d')
      const movingAdvances = (await since(page, movementStart)).filter(packet => packet.command.type === 'advance')
      assert.ok(movingAdvances.some(packet => packet.command.movement.horizontal === 1))
      assert.ok(movingAdvances.every(packet => !packet.command.movement.jumpPressed && !packet.command.movement.jumpHeld),
        'Space on a hold button must not jump or erase held movement')
      await waitInput(page, 'tiltX', { enabled: true, value: 0 })

      await right.focus()
      await page.keyboard.down('Enter')
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      // DOM click preserves hold focus, so this verifies the paused transition,
      // not a pointer click's earlier button blur.
      await dialog().getByRole('button', { name: 'Pause', exact: true }).evaluate(button => button.click())
      await page.waitForFunction(() => window.__sensorProbe.rooms.at(-1)?.last?.paused)
      assert.ok((await state(page)).inputs.every(input => !input.enabled && input.value === 0))
      await page.keyboard.up('Enter')
      await milestone(page, 'pause-released-held-input')
      await dialog().getByRole('button', { name: 'Resume', exact: true }).click()
      await right.focus()
      await page.keyboard.down('Enter')
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await page.waitForFunction(() => window.__sensorProbe.rooms.at(-1)?.last?.paused)
      assert.ok((await state(page)).inputs.every(input => !input.enabled && input.value === 0))
      await page.keyboard.up('Enter')
      await milestone(page, 'synthetic-window-blur-released')
      await dialog().getByRole('button', { name: 'Resume', exact: true }).click()

      // Help while movement and tilt are held: cancel inputs/keys, keep paused,
      // protect restart/E shortcuts, and require an explicit Resume afterwards.
      await canvas().focus()
      await page.keyboard.down('d')
      await right.focus()
      await page.keyboard.down('Enter')
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      const helpButton = responder('near-fold').getByRole('button', { name: 'Help: Folding bridge', exact: true })
      await helpButton.click()
      const guide = dialog().getByRole('complementary', { name: 'Contextual guide', exact: true })
      await guide.waitFor()
      const paused = await state(page)
      assert.equal(paused.paused, true)
      assert.ok(paused.inputs.every(input => !input.enabled && input.value === 0))
      const helpMark = await milestone(page, 'help-cleared-held-keys-and-input')
      await canvas().focus()
      await page.keyboard.press('r')
      await page.keyboard.press('e')
      await page.keyboard.press('Space')
      await frames(page)
      assert.equal((await state(page)).tick, paused.tick)
      assert.equal((await state(page)).attempts, paused.attempts)
      assert.ok(!(await since(page, helpMark)).some(({ command }) =>
        command.type === 'restart' || command.type === 'station' || command.type === 'pause' && !command.paused))
      await screenshot('help-paused-and-released')
      await guide.getByRole('button', { name: 'Close guide', exact: true }).click()
      await guide.waitFor({ state: 'hidden' })
      await frames(page)
      assert.equal((await state(page)).paused, true)
      assert.equal((await state(page)).tick, paused.tick)
      assert.equal(await helpButton.evaluate(node => node === document.activeElement), true)
      const resumed = await milestone(page, 'before-explicit-resume')
      await dialog().getByRole('button', { name: 'Resume', exact: true }).click()
      await frames(page)
      const resumedAdvances = (await since(page, resumed)).filter(packet => packet.command.type === 'advance')
      assert.ok(resumedAdvances.length)
      assert.ok(resumedAdvances.every(({ command }) => command.movement.horizontal === 0 && !command.movement.jumpHeld))
      await page.keyboard.up('Enter')
      await page.keyboard.up('d')

      await dialog().getByRole('button', { name: 'Restart', exact: true }).click()
      await pointerHold(page, right)
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      await responder('near-fold').getByText(/^Hold steady ·/).waitFor()
      await page.waitForFunction(() => window.__sensorProbe.rooms.at(-1)?.last?.mechanisms.find(item => item.id === 'near-fold')?.active)
      await responder('near-fold').getByText('Activated', { exact: true }).waitFor()
      await screenshot('fold-activated')
      await closePlayer()
      await page.mouse.up()
      const disposed = await state(page)
      assert.equal(disposed.paused, true)
      assert.ok(disposed.inputs.every(input => !input.enabled && input.value === 0))
      const closedCount = (await commands(page)).length
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await page.keyboard.press('Enter')
      await frames(page)
      assert.equal((await commands(page)).length, closedCount, 'Unmount must remove held-input listeners and RAF')
      await milestone(page, 'unmounted-no-command-leak')
      await openPlayer()
      assert.ok((await state(page)).inputs.every(input => !input.enabled && input.value === 0), 'A new session must not inherit held input')
      await screenshot('new-session-neutral')
    }

    if (fixtureName === 'pulse') {
      const rhythm = channel('audioPulse'), motion = channel('motionPulse')
      await rhythm.getByRole('button', { name: 'Send Sound rhythm', exact: true }).click()
      await waitInput(page, 'audioPulse', { enabled: true })
      await page.waitForFunction(() => window.__sensorProbe.rooms.at(-1)?.last?.mechanisms.find(item => item.id === 'rhythm-lock')?.beats === 1)
      await responder('rhythm-lock').getByText('Rhythm · 1 / 2 beats', { exact: true }).waitFor()
      await frames(page, 250)
      await rhythm.getByRole('button', { name: 'Send Sound rhythm', exact: true }).click()
      await page.waitForFunction(() => window.__sensorProbe.rooms.at(-1)?.last?.mechanisms.find(item => item.id === 'rhythm-lock')?.active)
      await responder('rhythm-lock').getByText('Activated', { exact: true }).waitFor()
      for (const id of ['motion-stone', 'shared-stone']) assert.equal((await state(page)).mechanisms.find(item => item.id === id).progress, 1)
      await motion.getByRole('button', { name: 'Send Gentle motion pulse', exact: true }).click()
      await waitInput(page, 'motionPulse', { enabled: true })
      // A resonance pulse is active for one fixed tick, which a browser frame
      // can batch past. Its real cooldown reset proves receipt on both targets.
      await page.waitForFunction(() => window.__sensorProbe.rooms.at(-1)?.commands.some(packet =>
        packet.response.mechanisms?.find(item => item.id === 'motion-stone')?.progress < 1
        && packet.response.mechanisms?.find(item => item.id === 'shared-stone')?.progress < 1))
      await milestone(page, 'real-pulses-received')
      await screenshot('pulse-and-rhythm-feedback')
      await rhythm.getByRole('button', { name: 'Stop Sound rhythm', exact: true }).click()
      await waitInput(page, 'audioPulse', { enabled: false })
      await controls().getByRole('button', { name: 'Stop all sensor input', exact: true }).click()
      await waitInput(page, 'motionPulse', { enabled: false })
      await motion.getByRole('button', { name: 'Send Gentle motion pulse', exact: true }).click()
      const attempts = (await state(page)).attempts
      await dialog().getByRole('button', { name: 'Restart', exact: true }).click()
      await page.waitForFunction(attempts => window.__sensorProbe.rooms.at(-1)?.last?.attempts === attempts + 1, attempts)
      assert.ok((await state(page)).inputs.every(input => !input.enabled))
      await motion.getByRole('button', { name: 'Send Gentle motion pulse', exact: true }).click()
      await waitInput(page, 'motionPulse', { enabled: true })
      await motion.getByRole('button', { name: 'Stop Gentle motion pulse', exact: true }).click()
      await waitInput(page, 'motionPulse', { enabled: false })
      await milestone(page, 'pulse-stop-and-restart-valid-commands')
    }

    if (fixtureName === 'transport') {
      await page.waitForFunction(() => window.__boardingHold?.fired)
      const beforeBoardingHold = await page.evaluate(() => window.__boardingHold.before)
      assert.equal(beforeBoardingHold.riddenTransport.id, 'boarding-ferry')
      assert.equal(beforeBoardingHold.riddenTransport.docked, true)
      assert.equal(beforeBoardingHold.riddenTransport.departureReady, false)
      await responder('boarding-ferry').getByText('Waiting for neutral · keep the boarding input centred', { exact: true }).waitFor()
      const waiting = await state(page)
      assert.equal(waiting.riddenTransport.docked, true)
      assert.equal(waiting.riddenTransport.departureReady, false)
      assert.equal(waiting.riddenTransport.value, 700)
      await channel('tiltX').getByText('The aboard tilt controls operate this shared input.', { exact: true }).waitFor()
      await milestone(page, 'actual-transport-waiting-for-neutral')
      await screenshot('actual-neutral-wait')
      const transportControls = controls().getByRole('group', { name: 'Aboard the ferry', exact: true })
      const right = transportControls.getByRole('button', { name: /Tilt right/ })
      await right.evaluate(button => button.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })))
      await page.waitForFunction(() => window.__sensorProbe.rooms.at(-1)?.last?.riddenTransport?.departureReady)
      await responder('boarding-ferry').getByText('Ready to depart · hold a direction', { exact: true }).waitFor()
      assert.equal(await controls().getByText(/Waiting for neutral/).count(), 0)
      // Disclosure clicks transfer focus. Inspect them after releasing the
      // intentional boarding hold, so a real blur cannot end it prematurely.
      for (const source of [...new Set(document.channels.map(item => item.source))]) await assertResponders(source)
      await pointerHold(page, right)
      await page.waitForFunction(() => {
        const state = window.__sensorProbe.rooms.at(-1)?.last
        return state?.riddenTransport?.docked === false && state.mechanisms.find(item => item.id === 'boarding-ferry').x > 4 * 32
      })
      await responder('boarding-ferry').getByText('Moving · release to return to neutral', { exact: true }).waitFor()
      await screenshot('actual-transport-moving')
      await page.mouse.up()
      await waitInput(page, 'tiltX', { enabled: true, value: 0 })
      await transportControls.getByRole('status').getByText('Neutral. Hold a direction to continue along the route.', { exact: true }).waitFor()
      await responder('boarding-ferry').getByText('Stopped along the route · hold a direction to continue', { exact: true }).waitFor()
      // Hold through a DOM Stop click to isolate Stop from an earlier blur.
      await right.focus()
      await page.keyboard.down('Enter')
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      const stoppedAt = await milestone(page, 'before-aboard-stop-all')
      await controls().getByRole('button', { name: 'Stop all sensor input', exact: true }).evaluate(button => button.click())
      await waitInput(page, 'tiltX', { enabled: false, value: 0 })
      await frames(page, 700)
      await page.keyboard.up('Enter')
      await frames(page)
      const stopPackets = await since(page, stoppedAt)
      const centredIndex = stopPackets.findIndex(packet => packet.command.type === 'transport'
        && packet.command.id === 'boarding-ferry' && packet.command.value === 0)
      const disabledIndex = stopPackets.findIndex(packet => packet.command.type === 'input'
        && packet.command.source === 'tiltX' && packet.command.enabled === false)
      assert.ok(centredIndex >= 0 && disabledIndex > centredIndex,
        'Stop all must centre the aboard owner before disabling its source')
      // Browser frames can run between the pre-click milestone and the click.
      // Check persistence from the actual disable command, including late keyup.
      const stoppedPackets = stopPackets.slice(disabledIndex)
      const stoppedAdvances = stoppedPackets.filter(packet => packet.command.type === 'advance')
      assert.ok(stoppedAdvances.length > 5)
      assert.ok(stoppedAdvances.every(packet => packet.response.inputs.find(input => input.source === 'tiltX').enabled === false),
        'Stop all must stay disabled across real ticks and a late held-key release')
      assert.equal(stoppedPackets.some(packet => packet.command.type === 'transport'
        || packet.command.type === 'input' && packet.command.enabled), false,
      'A late held-key release must not send a new enable command')
      await responder('boarding-ferry').getByText('Stopped along the route · hold a direction to continue', { exact: true }).waitFor()
      await milestone(page, 'transport-stop-stays-disabled-after-late-release')
      await transportControls.getByRole('status').getByText('Input stopped. Use a direction when ready to start again.', { exact: true }).waitFor()
      await screenshot('actual-transport-stopped')
      await page.evaluate(() => window.__boardingObserver.disconnect())
    }

    await closePlayer()
    await assertNoRuntimeError()
    assert.deepEqual(pageErrors, [])
    const probe = await page.evaluate(() => window.__sensorProbe)
    if (fixtureName !== 'transport') for (const source of [...new Set(document.channels.map(item => item.source))]) {
      const firstInput = probe.rooms[0].commands.find(packet => packet.command.type === 'input' && packet.command.source === source)?.command
      assert.ok(firstInput, `An ordinary ${source} control must be exercised`)
      assert.equal(firstInput.enabled, true, `The first ${source} operation enables immediately`)
      if (contracts.CHANNELS[source].signal === 'pulse') assert.equal(firstInput.pulse, true)
    }
    for (const request of apiRequests) if (request.path.startsWith('/api/v1/drafts') && request.method !== 'OPTIONS') {
      assert.equal(request.account, accountFixture.account.id)
    }
    assert.ok(apiRequests.some(request => request.path === '/api/v1/me'))
    assert.ok(apiRequests.some(request => request.path.endsWith(accountFixture.record.id)))
    await writeFile(join(evidence, `${name}-${fixtureName}-raw.json`), `${JSON.stringify({
      browser: name, fixtureName, runtimeSha256, boundary: 'Verified-owner API fixture; actual compiled Dart desktop runtime; no physical sensor claim',
      accountTransportRequests: apiRequests, authoredDocument: document, runtime: probe, fixtureSetupActions, layoutRegression,
      syntheticLifecycleEvents: ['Return to editor DOM click', ...(fixtureName === 'tilt'
        ? ['pointercancel', 'window blur', 'Pause DOM click preserving hold focus']
        : fixtureName === 'transport' ? ['boarding Enter keydown/keyup via DOM'] : [])],
      layoutInteractions: layoutRegression
        ? ['Playwright wheel scrolling at five viewports', 'Enter/Space Action & reach keyboard toggles'] : [],
    })}\n`)
    results.push({ browser: name, fixture: fixtureName, rooms: probe.rooms.length,
      runtimeCommands: probe.rooms.reduce((count, room) => count + room.commands.length, 0),
      milestones: probe.milestones.map(mark => mark.label), fixtureSetupActions,
      ...(layoutRegression ? { layoutRegression } : {}), passed: true })
    console.log(`${name}/${fixtureName}: UI controls and real compiled runtime assertions passed`)
  } catch (error) {
    if (page && !page.isClosed()) {
      await page.screenshot({ path: join(evidence, `${name}-${fixtureName}-failure.png`), fullPage: true }).catch(() => {})
      await writeFile(join(evidence, `${name}-${fixtureName}-failure.json`), JSON.stringify({
        message: error.message, pageErrors, runtime: await page.evaluate(() => window.__sensorProbe), layoutRegression,
      })).catch(() => {})
    }
    throw error
  } finally {
    try { await context?.close() }
    finally { await browser.close() }
  }
}

try {
  await server.listen()
  await mkdir(evidence, { recursive: true })
  const shellQuote = value => `'${String(value).replaceAll("'", "'\\''")}'`
  await writeFile(join(evidence, 'commands.txt'), `Working directory: ${root}\nNode: ${process.version}\n` +
    `${shellQuote(process.execPath)} ${shellQuote(fileURLToPath(import.meta.url))}\n` +
    `Vite: 127.0.0.1:${port}\nAPI: intercepted verified-owner transport fixture at ${apiOrigin}; no account service\n` +
    `Compiled desktop runtime SHA-256: ${runtimeSha256}\nPhysical sensor/device acceptance: not performed\n`)
  await writeFile(join(evidence, 'authored-fixtures.json'), `${JSON.stringify(fixtures, null, 2)}\n`)
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    for (const fixture of Object.keys(fixtures)) await journey(type, name, fixture)
  }
  assert.equal(results.length, 8)
  await writeFile(join(evidence, 'browser-results.json'), `${JSON.stringify({
    suite: '734-w08-sensor-controls', status: 'passed', startedAt, finishedAt: new Date().toISOString(),
    sourceState: 'Working-tree content; source hashes identify the executed implementation.', sourceSha256,
    scope: 'Browser equivalent controls only. Authentication is a verified-owner transport fixture; hardware sensing remains untested.', runtimeSha256, results,
  }, null, 2)}\n`)
} catch (error) {
  await mkdir(evidence, { recursive: true })
  await writeFile(join(evidence, 'browser-results.json'), JSON.stringify({
    suite: '734-w08-sensor-controls', status: 'failed', startedAt, failedAt: new Date().toISOString(),
    message: error.message, sourceSha256, runtimeSha256, results,
  }, null, 2)).catch(() => {})
  throw error
} finally { await server.close() }
