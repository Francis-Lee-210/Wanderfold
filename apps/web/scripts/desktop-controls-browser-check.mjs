// Isolated fixture API + actual compiled Dart runtime. This suite never opens
// the user's 5173 editor, contacts a draft service, or changes runtime replies.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildDesktopControlsFixtures } from './desktop-controls-fixture.mjs'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'
import { waitForPlayableRuntime } from './issue50-browser-utils.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const require = createRequire(join(root, 'package.json'))
const { chromium, webkit } = require('playwright')
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const contracts = await import(pathToFileURL(join(root, 'packages/contracts/dist/index.js')).href)
const fixtures = buildDesktopControlsFixtures(contracts)
const evidence = resolve(process.env.DESKTOP_CONTROLS_EVIDENCE_DIRECTORY ??
  join(root, 'docs/evidence/2026-10-04-web-authoring-usability/desktop-controls'))
const apiOrigin = 'http://127.0.0.1:3008' // Every request is fulfilled in-memory.
const port = Number(process.env.DESKTOP_CONTROLS_BROWSER_PORT ?? 5197)
assert.ok(Number.isInteger(port) && port >= 1024 && port <= 65535 && port !== 5173)
const sourcePaths = [
  'apps/web/scripts/desktop-controls-browser-check.mjs', 'apps/web/scripts/desktop-controls-fixture.mjs',
  'apps/web/src/desktop-playtest/SensorControls.tsx', 'apps/web/src/desktop-playtest/sensor-feedback.ts',
  'apps/web/src/desktop-playtest/PlaytestDialog.tsx', 'apps/web/src/desktop-playtest/index.tsx',
  'apps/web/src/desktop-playtest/sensor-controls.css', 'apps/web/src/editor/Workshop.tsx',
]
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const sourceSha256 = Object.fromEntries(await Promise.all(sourcePaths.map(async path =>
  [path, sha256(await readFile(join(root, path)))])))
const runtimeSha256 = sha256(await readFile(join(root, 'apps/web/public/desktop-playtest/runtime.js')))
const server = await createServer({ root: join(root, 'apps/web'), logLevel: 'error',
  define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) },
  server: { host: '127.0.0.1', port, strictPort: true },
})
const results = [], screenshots = [], contrastChecks = []
const startedAt = new Date().toISOString()

async function frames(page, duration = 250) {
  await page.evaluate(duration => new Promise(resolve => {
    const end = performance.now() + duration
    function next(now) { if (now >= end) resolve(); else requestAnimationFrame(next) }
    requestAnimationFrame(next)
  }), duration)
}
async function observeRuntime(page, origin) {
  await page.addScriptTag({ url: `${origin}/desktop-playtest/runtime.js` })
  await page.evaluate(() => {
    const create = window.swayboundDesktopCreate
    if (typeof create !== 'function') throw new Error('Compiled Dart factory is missing')
    window.__desktopControlsProbe = { rooms: [], milestones: [], domEvents: [] }
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'focusin', 'focusout']) document.addEventListener(type, event => {
      const node = event.target
      if (!(node instanceof HTMLElement) || !node.closest('.desktop-playtest-controls')) return
      window.__desktopControlsProbe.domEvents.push({ type, atMs: performance.now(), target: node.tagName,
        text: node.textContent?.slice(0, 80), source: node.closest('[data-sensor-source]')?.dataset.sensorSource,
        active: document.activeElement?.tagName,
        order: Array.from(document.querySelectorAll('[data-sensor-source]')).map(node => node.dataset.sensorSource) })
    }, true)
    window.swayboundDesktopCreate = documentJson => {
      const invoke = create(documentJson)
      const room = { document: JSON.parse(documentJson), commands: [], last: null }
      window.__desktopControlsProbe.rooms.push(room)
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
const state = page => page.evaluate(() => window.__desktopControlsProbe.rooms.at(-1)?.last)
const commands = page => page.evaluate(() => window.__desktopControlsProbe.rooms.at(-1)?.commands ?? [])
async function waitState(page, predicate, argument) {
  // Predicates inspect replies only. No input/clock/state is injected.
  await page.waitForFunction(({ predicate, argument }) =>
    new Function('state', 'argument', `return (${predicate})(state, argument)`)(
      window.__desktopControlsProbe.rooms.at(-1)?.last, argument),
  { predicate: predicate.toString(), argument })
}
async function waitInput(page, source, expected) {
  await waitState(page, (state, { source, expected }) => {
    const input = state?.inputs.find(input => input.source === source)
    return input && Object.entries(expected).every(([key, value]) => input[key] === value)
  }, { source, expected })
}
async function mark(page, label) {
  return page.evaluate(label => {
    const room = window.__desktopControlsProbe.rooms.at(-1)
    const mark = { label, index: room.commands.length, atMs: performance.now(), state: structuredClone(room.last),
      order: Array.from(document.querySelectorAll('[data-sensor-source]')).map(node => node.dataset.sensorSource),
      expanded: Array.from(document.querySelectorAll('.sensor-channel-heading [aria-controls]')).map(node =>
        ({ source: node.closest('[data-sensor-source]').dataset.sensorSource, expanded: node.getAttribute('aria-expanded') })),
      receiving: Array.from(document.querySelectorAll('.sensor-responders > strong')).map(node => node.textContent),
      feedback: Array.from(document.querySelectorAll('.sensor-responder-feedback')).map(node => node.textContent),
      controlsHeight: document.querySelector('.desktop-playtest-controls')?.scrollHeight ?? null,
      channelHeight: document.querySelector('.sensor-channels')?.scrollHeight ?? null,
    }
    window.__desktopControlsProbe.milestones.push(mark)
    return mark
  }, label)
}
async function assertPresentationOnly(page, before) {
  const emitted = (await commands(page)).slice(before.index).map(packet => packet.command)
  assert.ok(emitted.every(command => ['advance', 'state'].includes(command.type)),
    `Presentation change emitted a runtime action: ${JSON.stringify(emitted.filter(command => !['advance', 'state'].includes(command.type)))}`)
}
async function pointerHold(page, button) {
  await button.scrollIntoViewIfNeeded()
  const box = await button.boundingBox()
  assert.ok(box)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
}

async function assertReadable(button, label, browser, fixture) {
  const colors = await button.evaluate(node => {
    const style = getComputedStyle(node)
    return { foreground: style.color, background: style.backgroundColor }
  })
  const luminance = color => {
    const values = color.match(/[\d.]+/g)?.map(Number)
    assert.ok(values?.length >= 3 && (values.length === 3 || values[3] === 1), `Expected opaque RGB color: ${color}`)
    const linear = values.slice(0, 3).map(value => {
      const channel = value / 255
      return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4
    })
    return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722
  }
  const values = [luminance(colors.foreground), luminance(colors.background)]
  const ratio = (Math.max(...values) + .05) / (Math.min(...values) + .05)
  assert.ok(ratio >= 4.5, `${label} contrast is ${ratio.toFixed(2)}:1`)
  contrastChecks.push({ browser, fixture, label, ...colors, ratio })
}

async function journey(browserType, browserName, fixtureName) {
  const browser = await browserType.launch({ headless: true })
  let context, page
  const apiRequests = [], pageErrors = [], unexpectedRequests = []
  const document = fixtures[fixtureName]
  try {
    const address = server.httpServer.address()
    assert.ok(address && typeof address !== 'string')
    const origin = `http://127.0.0.1:${address.port}`
    context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
    // Fail closed: only this temporary frontend and the intercepted fixture API.
    await context.route(/^https?:\/\//, route => {
      const url = new URL(route.request().url())
      if (url.origin === origin) return route.continue()
      unexpectedRequests.push(url.href)
      return route.abort('blockedbyclient')
    })
    page = await context.newPage()
    page.setDefaultTimeout(20000)
    page.on('pageerror', error => pageErrors.push(error.message))
    page.on('request', request => {
      const url = new URL(request.url())
      if (url.origin === apiOrigin) apiRequests.push({ method: request.method(), path: url.pathname,
        account: request.headers()['x-swaybound-account'] ?? null })
    })
    const account = await installAccountBrowserFixture(page, origin, { document, apiOrigin })
    await page.goto(`${origin}/projects/${account.record.id}`)
    await page.getByRole('textbox', { name: 'Level title', exact: true }).waitFor()
    assert.equal(await page.getByRole('textbox', { name: 'Level title', exact: true }).inputValue(), document.title)
    await observeRuntime(page, origin)
    if (fixtureName === 'overview') {
      await page.locator('.entity-list > summary').click()
      await page.locator('.entity-list button').filter({ hasText: contracts.COMPONENTS.compassBeacon.label }).click()
    }
    await page.locator('.editor-action-play > summary').click()
    await page.getByRole('button', { name: 'On this computer', exact: true }).click()
    await waitForPlayableRuntime(page)
    const dialog = page.locator('dialog.desktop-playtest-dialog[open]')
    const controls = dialog.getByRole('complementary', { name: 'Sensor controls', exact: true })
    const canvas = dialog.locator('canvas[aria-label^="Playable level."]')
    const focus = controls.getByRole('combobox', { name: 'Focus mechanism', exact: true })
    const showAll = controls.getByRole('checkbox', { name: 'Show all controls', exact: true })
    const channel = source => controls.locator(`[data-sensor-source="${source}"]`)
    const body = source => channel(source).locator('.sensor-channel-body')
    const heading = source => channel(source).locator('.sensor-channel-heading button[aria-controls]')
    const pin = source => controls.getByRole('button', { name: `Pin ${contracts.CHANNELS[source].label}`, exact: true })
    const responder = id => {
      const entity = document.entities.find(entity => entity.id === id)
      return controls.locator('.sensor-responder').filter({ has: page.locator('.sensor-responder-heading').getByText(
        `${contracts.COMPONENTS[entity.kind].label} (${entity.x}, ${entity.y})`, { exact: true }) })
    }
    const stopAll = controls.getByRole('button', { name: 'Stop all sensor input', exact: true })
    const order = () => controls.locator('[data-sensor-source]').evaluateAll(nodes => nodes.map(node => node.dataset.sensorSource))
    async function screenshot(label) {
      const path = join(evidence, `${browserName}-${fixtureName}-${label}.png`)
      await page.screenshot({ path, fullPage: true })
      screenshots.push({ browser: browserName, fixture: fixtureName, label,
        path: path.slice(root.length + 1), sha256: sha256(await readFile(path)) })
    }
    async function assertExpanded(source, expanded) {
      await page.waitForFunction(({ source, expanded }) => document.querySelector(`[data-sensor-source="${source}"] .sensor-channel-heading button[aria-controls]`)
        ?.getAttribute('aria-expanded') === String(expanded), { source, expanded })
      assert.equal(await body(source).isVisible(), expanded)
    }
    async function resume() {
      if ((await state(page)).paused) await dialog.getByRole('button', { name: 'Resume from pause', exact: true }).click()
      await waitState(page, state => state?.phase === 'playing' && !state.paused)
    }
    async function assertStopped() {
      await waitState(page, state => !state.hasEnabledInputs && state.inputs.every(input => !input.enabled && input.value === 0))
    }
    async function receivingCount(source, count, linked) {
      await channel(source).locator('.sensor-responders > strong').getByText(
        `${linked} linked object${linked === 1 ? '' : 's'} · ${count} receiving input`, { exact: true }).waitFor()
    }
    await resume()
    await waitState(page, state => state?.player.grounded)
    assert.deepEqual(await page.evaluate(() => window.__desktopControlsProbe.rooms.at(-1).document), document)
    assert.equal(await controls.locator('[data-sensor-source]').count(), 7)
    assert.equal(await controls.getByRole('checkbox').count(), 1, 'Only Show all exists; channels have no enable checkbox')
    await mark(page, 'opened-real-runtime')

    if (fixtureName === 'overview') {
      assert.equal(await focus.inputValue(), 'compass', 'Selected editor object seeds initial focus')
      assert.equal((await order())[0], 'heading')
      await assertExpanded('heading', true)
      await receivingCount('heading', 0, 1)
      await screenshot('initial-editor-focus')
      const presentation = await mark(page, 'before-nearby-pin-focus')
      await focus.selectOption('')
      await assertExpanded('tiltX', true)
      await assertExpanded('motionPulse', true)
      for (const source of ['tiltY', 'stability', 'heading', 'relativeRotation', 'audioLevel']) await assertExpanded(source, false)
      const nearbyLayout = await mark(page, 'nearby-layout')
      await screenshot('nearby-first')
      await heading('audioLevel').scrollIntoViewIfNeeded()
      await screenshot('nearby-collapsed-groups')
      await focus.scrollIntoViewIfNeeded()
      await receivingCount('tiltX', 0, 2)
      const mounted = await body('stability').elementHandle()
      await pin('stability').click()
      await focus.focus() // End the pin button's focus lock before observing order.
      assert.equal(await pin('stability').getAttribute('aria-pressed'), 'true')
      await assertExpanded('stability', true)
      assert.equal((await order())[0], 'stability')
      assert.equal(await mounted.evaluate(node => node === document.querySelector('#sensor-body-stability')), true,
        'Pinning opens the existing channel without remounting it')
      await page.mouse.move(10, 10)
      await assertReadable(pin('stability'), 'Pinned control', browserName, fixtureName)
      await pin('stability').hover()
      await assertReadable(pin('stability'), 'Hovered pinned control', browserName, fixtureName)
      await screenshot('pinned')
      await focus.selectOption('rotation-wheel')
      await assertExpanded('relativeRotation', true)
      assert.equal((await order())[0], 'relativeRotation')
      await focus.selectOption('bellows')
      await assertExpanded('relativeRotation', false)
      await assertExpanded('audioLevel', true)
      assert.equal((await order())[0], 'audioLevel')
      await focus.selectOption('')
      await showAll.check()
      for (const source of document.channels.map(channel => channel.source)) await assertExpanded(source, true)
      const allLayout = await mark(page, 'show-all-layout')
      assert.ok(nearbyLayout.channelHeight < allLayout.channelHeight * .65,
        'Nearby-first materially reduces the seven-group scroll height')
      await screenshot('show-all')
      await assertPresentationOnly(page, presentation)

      // Real UI starts each independent source without cancelling existing ones.
      await channel('stability').getByRole('slider').press('End')
      await waitInput(page, 'stability', { enabled: true, value: 1000 })
      await channel('heading').getByRole('button', { name: 'East', exact: true }).click()
      await waitInput(page, 'heading', { enabled: true, value: 250 })
      await channel('relativeRotation').getByRole('slider').press('End')
      await waitInput(page, 'relativeRotation', { enabled: true, value: 1000 })
      await channel('audioLevel').getByRole('slider').press('End')
      await waitInput(page, 'audioLevel', { enabled: true, value: 1000 })
      const pulseClick = await mark(page, 'before-motion-pulse-click')
      await channel('motionPulse').getByRole('button', { name: 'Send Gentle motion pulse', exact: true }).click()
      await waitInput(page, 'motionPulse', { enabled: true })
      assert.equal((await commands(page)).slice(pulseClick.index).filter(packet => packet.command.type === 'input' &&
        packet.command.source === 'motionPulse' && packet.command.pulse).length, 1, 'A pointer click sends exactly one pulse')
      await channel('audioLevel').getByRole('slider').focus()
      const beforePin = await mark(page, 'before-pin-with-pending-input-priority')
      await pin('relativeRotation').click()
      assert.equal(await pin('relativeRotation').getAttribute('aria-pressed'), 'true', 'Pin also survives source reprioritization')
      await assertPresentationOnly(page, beforePin)
      const right = channel('tiltX').getByRole('button', { name: /Tilt right/ })
      await pointerHold(page, right)
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      await assertReadable(right, 'Held tilt control', browserName, fixtureName)
      await receivingCount('tiltX', 1, 2)
      const heldOrder = await order(), heldBody = await body('tiltX').elementHandle()
      await focus.selectOption('bellows')
      await frames(page)
      assert.deepEqual(await order(), heldOrder, 'Held pointer prevents reprioritization')
      assert.equal(await heldBody.evaluate(node => node === document.querySelector('#sensor-body-tiltX')), true)
      await assertExpanded('tiltX', true)
      const parallel = await state(page)
      for (const source of ['tiltX', 'stability', 'heading', 'relativeRotation', 'audioLevel', 'motionPulse'])
        assert.equal(parallel.inputs.find(input => input.source === source).enabled, true, `${source} remains enabled in parallel`)
      await mark(page, 'parallel-inputs-held-stable')
      await screenshot('parallel-inputs')
      // Deliberate DOM click isolates Stop all from an earlier pointer/focus blur.
      const stopMark = await mark(page, 'before-held-stop-all')
      await stopAll.evaluate(button => button.click())
      await assertStopped()
      await page.mouse.up()
      await frames(page, 400)
      await assertStopped()
      const tail = (await commands(page)).slice(stopMark.index)
      const disabled = tail.findIndex(packet => packet.command.type === 'input' && !packet.command.enabled)
      assert.ok(disabled >= 0)
      assert.ok(tail.slice(disabled).every(packet => !(packet.command.type === 'input' && packet.command.enabled)),
        'Late held release does not re-enable a stopped source')
      await receivingCount('tiltX', 0, 2)
      await mark(page, 'global-stop-after-late-release')
      await screenshot('all-stopped')

      const pulseKeys = await mark(page, 'before-keyboard-pulses')
      const pulse = channel('motionPulse').getByRole('button', { name: 'Send Gentle motion pulse', exact: true })
      await pulse.focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
      assert.equal((await commands(page)).slice(pulseKeys.index).filter(packet => packet.command.type === 'input' &&
        packet.command.source === 'motionPulse' && packet.command.pulse).length, 2, 'Enter and Space each send one native button pulse')
      await stopAll.click()
      await assertStopped()

      await focus.selectOption('')
      await showAll.uncheck()
      await pin('stability').click()
      await focus.focus()
      await assertExpanded('stability', false)
      assert.equal(await mounted.evaluate(node => node === document.querySelector('#sensor-body-stability')), true,
        'Unpin/collapse preserves the source component')
      // Movement remains a real held keyboard intent while a slider takes focus.
      await focus.selectOption('compass')
      const slider = channel('heading').getByRole('slider')
      await canvas.focus()
      await page.keyboard.down('d')
      await slider.focus()
      const focusOrder = await order(), beforeMove = (await state(page)).player.x
      try {
        await waitState(page, (state, beforeMove) => state.player.x > beforeMove + 80 && !state.nearbyStations.includes('motion-stone'), beforeMove)
        assert.deepEqual(await order(), focusOrder, 'Nearby changes cannot reorder controls while a slider owns keyboard focus')
        assert.equal(await slider.evaluate(node => document.activeElement === node), true)
        await assertExpanded('heading', true)
        await mark(page, 'keyboard-focus-stable-after-leaving-shore')
        await screenshot('keyboard-focus-stable')
      } finally { await page.keyboard.up('d') }
      await focus.focus()
      await focus.selectOption('')
      await assertExpanded('heading', false)

      // Pause and focus-loss must release held controls and await a fresh action.
      if (await heading('tiltX').getAttribute('aria-expanded') !== 'true') await heading('tiltX').click()
      await right.focus()
      await page.keyboard.down('Enter')
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      await dialog.getByRole('button', { name: 'Pause', exact: true }).evaluate(button => button.click())
      await waitState(page, state => state.paused)
      await assertStopped()
      await page.keyboard.up('Enter')
      await resume()
      await frames(page)
      await assertStopped()
      if (await heading('tiltX').getAttribute('aria-expanded') !== 'true') await heading('tiltX').click()
      await right.focus()
      await page.keyboard.down('Enter')
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      // Synthetic lifecycle event is explicit evidence, not a native window-switch claim.
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await waitState(page, state => state.paused)
      await assertStopped()
      await page.keyboard.up('Enter')
      await resume()
      await frames(page)
      await assertStopped()
      await mark(page, 'pause-and-window-blur-clear-held-input')
      await screenshot('resume-neutral')
    }

    if (fixtureName === 'moving') {
      assert.equal(await focus.inputValue(), '')
      await waitState(page, state => state.riddenMovingId === 'moving-rail' && state.eligibleMovingIds.includes('moving-rail'))
      await assertExpanded('tiltX', true)
      await assertExpanded('motionPulse', false)
      const rail = responder('moving-rail')
      await rail.getByText(/Moving Marked shore:.*follows the platform/).waitFor()
      await receivingCount('tiltX', 0, 2)
      const before = await state(page)
      const right = channel('tiltX').getByRole('button', { name: /Tilt right/ })
      await pointerHold(page, right)
      await waitInput(page, 'tiltX', { enabled: true, value: 700 })
      await waitState(page, (state, initial) => state.mechanisms.find(item => item.id === 'moving-rail').x > initial + 40,
        before.mechanisms.find(item => item.id === 'moving-rail').x)
      await rail.getByText(/^Track position · [1-9]/).waitFor()
      await assertReadable(right, 'Held moving-platform control', browserName, fixtureName)
      await receivingCount('tiltX', 1, 2)
      const moving = await state(page)
      assert.ok(moving.player.x > before.player.x + 30, 'The actual deck carries the player')
      assert.ok(moving.mechanisms.find(item => item.id === 'moving-rail').activationBounds.x > 4 * 32,
        'Authoritative Marked shore follows the moving platform')
      await mark(page, 'moving-platform-authoritative-feedback')
      await screenshot('carried-and-receiving')
      await rail.getByText(/^Track position ·/).scrollIntoViewIfNeeded()
      await screenshot('track-feedback')
      await page.mouse.up()
      await waitInput(page, 'tiltX', { enabled: true, value: 0 })
      await stopAll.click()
      await assertStopped()
      await receivingCount('tiltX', 0, 2)
    }

    if (fixtureName === 'wind') {
      await waitState(page, state => state.eligibleWindIds.includes('field-wind'))
      await assertExpanded('tiltY', true)
      await assertExpanded('heading', true)
      await assertExpanded('motionPulse', false)
      await controls.getByRole('combobox', { name: 'Wind field to control', exact: true }).selectOption('field-wind')
      await waitState(page, state => state.controlledWindId === 'field-wind')
      const wind = responder('field-wind')
      const forward = channel('tiltY').getByRole('button', { name: /Tilt forward/ })
      await forward.focus()
      await page.keyboard.down('Enter')
      await waitInput(page, 'tiltY', { enabled: true, value: 700 })
      await wind.getByText('Wind up · intensity 70%', { exact: true }).waitFor()
      await receivingCount('tiltY', 1, 1)
      // A second real keyboard action while Enter holds tilt proves independent inputs.
      await channel('heading').getByRole('button', { name: 'East', exact: true }).click()
      // Button blur deliberately releases tilt to neutral; restart it by pointer.
      await pointerHold(page, forward)
      await waitInput(page, 'tiltY', { enabled: true, value: 700 })
      await assertReadable(forward, 'Held wind control', browserName, fixtureName)
      assert.equal((await state(page)).inputs.find(input => input.source === 'heading').enabled, true)
      await receivingCount('heading', 1, 1)
      await mark(page, 'targeted-wind-and-heading-parallel')
      await screenshot('wind-up-and-parallel')
      await wind.getByText('Wind up · intensity 70%', { exact: true }).scrollIntoViewIfNeeded()
      await screenshot('wind-feedback')
      await page.mouse.up()
      await page.keyboard.up('Enter')
      await waitInput(page, 'tiltY', { enabled: true, value: 0 })
      await wind.getByText('Receiving neutral input · wind strength 0%', { exact: true }).waitFor()
      await stopAll.click()
      await assertStopped()
      await receivingCount('tiltY', 0, 1)
      const stopped = await commands(page)
      assert.ok(stopped.some(packet => packet.command.type === 'input' && packet.command.targetId === 'field-wind' && packet.command.enabled === false),
        'Global Stop explicitly releases the selected wind owner')
      await mark(page, 'targeted-wind-neutral-and-global-stop')
      await screenshot('wind-stopped')
    }

    await dialog.getByRole('button', { name: 'Return to editor', exact: true }).click()
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await page.locator('.editor-action-play > summary').evaluate(node => document.activeElement === node), true)
    assert.equal(await page.locator('.editor-action-play').getAttribute('open'), null)
    const closedCount = (await commands(page)).length
    await frames(page)
    assert.equal((await commands(page)).length, closedCount, 'Closed player removes runtime frame listeners')
    const probe = await page.evaluate(() => window.__desktopControlsProbe)
    for (const room of probe.rooms) for (const { command, response } of room.commands) {
      assert.equal(response.error, undefined, 'Real Dart bridge accepted every control command')
      if (command.type === 'input' && contracts.CHANNELS[command.source].signal === 'pulse')
        assert.equal(Object.hasOwn(command, 'value'), false, 'Pulse controls and global stops omit value')
    }
    assert.deepEqual(pageErrors, [])
    assert.deepEqual(unexpectedRequests, [], 'No request escaped the isolated frontend/fixture API')
    assert.ok(apiRequests.some(request => request.path === '/api/v1/me'))
    assert.ok(apiRequests.some(request => request.path.endsWith(account.record.id)))
    assert.ok(apiRequests.every(request => request.method === 'GET' || request.method === 'OPTIONS'),
      'Browser acceptance does not save or mutate a draft, even in the fixture API')
    for (const request of apiRequests) if (request.path.startsWith('/api/v1/drafts') && request.method !== 'OPTIONS')
      assert.equal(request.account, account.account.id)
    await writeFile(join(evidence, `${browserName}-${fixtureName}-raw.json`), `${JSON.stringify({
      browser: browserName, fixtureName, runtimeSha256, apiRequests, authoredDocument: document, runtime: probe,
      boundary: 'Separate frontend and fully intercepted fixture API; real compiled Dart replies; equivalent controls, no hardware sensor acceptance.',
      syntheticLifecycleEvents: fixtureName === 'overview' ? ['Stop all DOM click preserving pointer hold', 'Pause DOM click preserving keyboard hold', 'window blur DOM event'] : [],
    })}\n`)
    results.push({ browser: browserName, fixture: fixtureName, passed: true,
      runtimeCommands: probe.rooms.reduce((sum, room) => sum + room.commands.length, 0),
      milestones: probe.milestones.map(mark => mark.label) })
    console.log(`${browserName}/${fixtureName}: contextual controls and real-runtime assertions passed`)
  } catch (error) {
    if (page && !page.isClosed()) {
      await page.screenshot({ path: join(evidence, `${browserName}-${fixtureName}-failure.png`), fullPage: true }).catch(() => {})
      await writeFile(join(evidence, `${browserName}-${fixtureName}-failure.json`), JSON.stringify({
        message: error.message, pageErrors, unexpectedRequests,
        runtime: await page.evaluate(() => window.__desktopControlsProbe),
      })).catch(() => {})
    }
    throw error
  } finally {
    try { await context?.close() }
    finally { await browser.close() }
  }
}

try {
  await mkdir(evidence, { recursive: true })
  await server.listen()
  await writeFile(join(evidence, 'authored-fixtures.json'), `${JSON.stringify(fixtures, null, 2)}\n`)
  await writeFile(join(evidence, 'commands.txt'), `Working directory: ${root}\nNode: ${process.version}\n` +
    `bash scripts/node-tool.sh node apps/web/scripts/desktop-controls-browser-check.mjs\n` +
    `Frontend: 127.0.0.1:${port}; API: ${apiOrigin}, fully intercepted in-memory\n` +
    `Runtime SHA-256: ${runtimeSha256}\nNo requests to 5173, no database, no physical sensor claim.\n`)
  const requestedBrowsers = (process.env.DESKTOP_CONTROLS_BROWSERS ?? 'chromium,webkit').split(',')
  assert.ok(requestedBrowsers.length && requestedBrowsers.every(name => ['chromium', 'webkit'].includes(name)))
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]].filter(([name]) => requestedBrowsers.includes(name)))
    for (const fixture of Object.keys(fixtures)) await journey(type, name, fixture)
  assert.equal(results.length, new Set(requestedBrowsers).size * 3)
  await writeFile(join(evidence, 'browser-results.json'), `${JSON.stringify({ suite: 'contextual-desktop-controls',
    status: 'passed', startedAt, finishedAt: new Date().toISOString(), sourceSha256, runtimeSha256, results, screenshots, contrastChecks,
    boundary: 'Fixture account transport and actual compiled runtime. No live draft or physical device acceptance.',
  }, null, 2)}\n`)
} catch (error) {
  await mkdir(evidence, { recursive: true })
  await writeFile(join(evidence, 'browser-results.json'), `${JSON.stringify({ suite: 'contextual-desktop-controls',
    status: 'failed', startedAt, failedAt: new Date().toISOString(), message: error.message,
    sourceSha256, runtimeSha256, results, screenshots, contrastChecks,
  }, null, 2)}\n`).catch(() => {})
  throw error
} finally { await server.close() }
