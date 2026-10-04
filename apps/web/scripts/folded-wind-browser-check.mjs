import { selectPaperOption } from './paper-select-helper.mjs'
// Account transport is isolated in-memory. UI commands and physics use the
// actual compiled Dart desktop runtime, without replacing its clock or state.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const require = createRequire(join(root, 'package.json'))
const { chromium, webkit } = require('playwright')
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const contracts = await import(pathToFileURL(join(root, 'packages/contracts/dist/index.js')).href)
const { installAccountBrowserFixture } = await import('./account-browser-fixture.mjs')
const { waitForPlayableRuntime } = await import('./issue50-browser-utils.mjs')
const { exportMap, importMap, inspector, clickCell, viewState, undo, redo, twoFrames } = await import('./map-browser-utils.mjs')
const evidence = process.env.FOLDED_WIND_EVIDENCE_DIRECTORY
  ? resolve(root, process.env.FOLDED_WIND_EVIDENCE_DIRECTORY)
  : join(root, 'docs/evidence/2026-10-03-folded-wind')
const apiOrigin = 'http://127.0.0.1:3008'
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const runtimeSha256 = hash(await readFile(join(root, 'apps/web/public/desktop-playtest/runtime.js')))
const sourcePaths = [
  'apps/web/desktop-runtime/engine.dart', 'apps/mobile/lib/gameplay/world/mechanism_simulation.dart',
  'apps/web/src/desktop-playtest/SensorControls.tsx', 'apps/web/src/desktop-playtest/sensor-feedback.ts',
  'apps/web/src/desktop-playtest/desktop-playtest.css',
  'apps/web/src/editor/core/editor-model.ts', 'packages/contracts/src/level-v2.ts',
]
const sourceSha256 = Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, hash(await readFile(join(root, path)))])))
function room(source, axis) {
  const level = contracts.createLevelV2(`Folded wind · ${source} · ${axis}`)
  level.terrain = level.terrain.map((_, i) => Math.floor(i / 32) >= 16 ? 'solid' : 'empty')
  const entity = (kind, id, x, y, extra = {}) => ({ id, kind, x, y,
    width: contracts.COMPONENTS[kind].width[2], height: contracts.COMPONENTS[kind].height[2],
    definitionVersion: contracts.COMPONENTS[kind].version, rotation: 0,
    parameters: contracts.componentDefaults(kind), binding: null, activation: null, track: [], ...extra })
  level.channels = [{ id: 'wind-source', source, fallback: contracts.CHANNELS[source].fallback }]
  level.entities = [entity('playerSpawn', 'start', 3, 15), entity('goal', 'exit', 29, 15),
    ...['wind-a', 'wind-b'].map(id => entity('windField', id, 2, 9, { width: 8, height: 7,
      binding: 'wind-source', parameters: { force: 300, axis } }))]
  // A legacy same-source responder must remain idle when a v2 wind is addressed.
  const sharedKind = source === 'tiltX' ? 'foldingBridge' : source === 'audioLevel' ? 'echoBellows' : 'windField'
  level.entities.push(entity(sharedKind, 'shared-object', 14, 15, {
    definitionVersion: 1, binding: 'wind-source', activation: { x: 1, y: 9, width: 12, height: 7 },
    ...(sharedKind === 'windField' ? { parameters: { force: 0, axis: 'vertical' } } : {}),
  }))
  return contracts.parseLevelV2(level, 'playable')
}
const state = page => page.evaluate(() => window.__windProbe.rooms.at(-1)?.last)
const frameWait = (page, ms = 140) => page.evaluate(ms => new Promise(resolve => {
  const end = performance.now() + ms
  function step(now) { if (now >= end) resolve(); else requestAnimationFrame(step) }
  requestAnimationFrame(step)
}), ms)
async function observeMapCamera(page) {
  await page.addInitScript(() => {
    const flags = new WeakMap()
    for (const method of ['setTransform', 'translate', 'scale']) {
      const original = CanvasRenderingContext2D.prototype[method]
      CanvasRenderingContext2D.prototype[method] = function (...args) {
        if (this.canvas.getAttribute('aria-label') === 'Level map canvas') {
          if (method === 'setTransform') flags.set(this, {})
          const state = flags.get(this)
          if (method === 'translate' && state && !state.translated) {
            state.translated = true; window.__mapCamera = { x: args[0], y: args[1], scale: window.__mapCamera?.scale }
          }
          if (method === 'scale' && state?.translated && !state.scaled) {
            state.scaled = true; window.__mapCamera.scale = args[0]
          }
        }
        return original.apply(this, args)
      }
    }
  })
}
async function checkEditor(page, document) {
  const panel = inspector(page), contents = panel.locator('.entity-list')
  await page.getByRole('button', { name: 'Select tool', exact: true }).click()
  await contents.locator('summary').click()
  await contents.getByRole('button', { name: /Folded wind/ }).first().click()
  await panel.getByText(/The entire wind field accepts input/).waitFor()
  assert.equal(await panel.getByRole('button', { name: 'Place Marked shore on map', exact: true }).count(), 0)
  const direction = panel.getByLabel('Direction')
  await selectPaperOption(direction, 'vertical')
  const vertical = await exportMap(page), changed = vertical.entities.find(e => e.id === 'wind-a')
  assert.equal(changed.parameters.axis, 'vertical')
  assert.equal(vertical.channels.find(c => c.id === changed.binding).source, 'tiltY')
  await undo(page).click(); assert.deepEqual(await exportMap(page), document)
  await redo(page).click(); assert.deepEqual(await exportMap(page), vertical)
  await undo(page).click()
  const handle = page.getByRole('button', { name: 'Resize component right', exact: true })
  const box = await handle.boundingBox(), camera = await viewState(page)
  assert.ok(box)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 32 * camera.scale, box.y + box.height / 2, { steps: 4 })
  await page.mouse.up(); await twoFrames(page)
  const resized = (await exportMap(page)).entities.find(e => e.id === 'wind-a')
  assert.equal(resized.width, 9); assert.equal(resized.activation, null)
  await undo(page).click(); assert.deepEqual(await exportMap(page), document)
  await page.getByRole('button', { name: 'Copy', exact: true }).click()
  await page.getByRole('button', { name: 'Paste', exact: true }).click()
  await clickCell(page, 20, 8)
  const pasted = await exportMap(page), copy = pasted.entities.find(e => e.kind === 'windField' && !document.entities.some(old => old.id === e.id))
  assert.ok(copy); assert.equal(copy.definitionVersion, 2); assert.equal(copy.activation, null)
  assert.equal(copy.width, 8); assert.equal(copy.height, 7)
  await undo(page).click(); assert.deepEqual(await exportMap(page), document)
  const legacy = structuredClone(document), old = legacy.entities.find(e => e.id === 'wind-a')
  old.definitionVersion = 1; old.activation = { x: 2, y: 14, width: 8, height: 2 }
  old.binding = 'legacy-wind'
  legacy.channels.push({ id: 'legacy-wind', source: 'tiltY', fallback: contracts.CHANNELS.tiltY.fallback })
  await importMap(page, legacy, 'legacy-wind.v2.json'); await twoFrames(page)
  if (!await contents.evaluate(element => element.open)) await contents.locator('summary').click()
  await contents.getByRole('button', { name: /Folded wind/ }).first().click()
  await panel.getByRole('button', { name: 'Upgrade wind controls', exact: true }).click()
  const upgraded = await exportMap(page), field = upgraded.entities.find(e => e.id === 'wind-a')
  assert.equal(field.definitionVersion, 2); assert.equal(field.activation, null)
  assert.deepEqual([field.x, field.y, field.width, field.height, field.parameters, upgraded.links], [old.x, old.y, old.width, old.height, old.parameters, legacy.links])
  await undo(page).click(); assert.deepEqual(await exportMap(page), legacy)
  await redo(page).click(); assert.deepEqual(await exportMap(page), upgraded)
  await importMap(page, document, 'wind-runtime.v2.json'); await twoFrames(page)
}
async function observeRuntime(page, origin) {
  await page.addScriptTag({ url: `${origin}/desktop-playtest/runtime.js` })
  await page.evaluate(() => {
    const realCreate = window.swayboundDesktopCreate
    if (typeof realCreate !== 'function') throw Error('Real compiled Dart bridge missing')
    window.__windProbe = { rooms: [] }
    window.swayboundDesktopCreate = documentJson => {
      const invoke = realCreate(documentJson)
      const room = { document: JSON.parse(documentJson), commands: [], last: null }
      window.__windProbe.rooms.push(room)
      return commandJson => {
        const responseJson = invoke(commandJson)
        room.last = JSON.parse(responseJson)
        room.commands.push({ command: JSON.parse(commandJson), response: room.last })
        return responseJson
      }
    }
  })
}
const report = { checkedAt: new Date().toISOString(), runtimeSha256, sourceSha256,
  transport: 'isolated account fixture', runtime: 'real Dart compilation', browsers: [] }
const server = await createServer({ root: join(root, 'apps/web'), logLevel: 'error',
  define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) },
  server: { host: '127.0.0.1', port: Number(process.env.WIND_BROWSER_PORT ?? 5196), strictPort: true } })
await mkdir(evidence, { recursive: true })
try {
  await server.listen()
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  for (const [name, engine] of Object.entries({ chromium, webkit })) {
    const browser = await engine.launch({ headless: true })
    try {
      for (const [source, axis] of [['tiltX', 'horizontal'], ['tiltY', 'vertical'], ['audioLevel', 'horizontal'], ['audioLevel', 'vertical']]) {
        const context = await browser.newContext({ viewport: { width: 1440, height: 1060 } })
        const page = await context.newPage(), errors = []
        page.setDefaultTimeout(20000)
        page.on('pageerror', error => errors.push(error.message))
        await context.route(/^https?:\/\//, route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort())
        const document = room(source, axis)
        await writeFile(join(evidence, `${source}-${axis}.v2.json`), JSON.stringify(document, null, 2) + '\n')
        try {
        await installAccountBrowserFixture(page, origin, { document, apiOrigin })
        await observeMapCamera(page)
        await page.goto(origin + '/projects')
        await page.getByRole('button', { name: /^Open stage/ }).click()
        await page.getByRole('textbox', { name: 'Level title', exact: true }).waitFor()
        if (source === 'tiltX') await checkEditor(page, document)
        await observeRuntime(page, origin)
        await page.getByRole('button', { name: 'Play here', exact: true }).click()
        await waitForPlayableRuntime(page)
        const dialog = page.locator('dialog.desktop-playtest-dialog[open]')
        const controls = dialog.getByRole('complementary', { name: 'Sensor controls', exact: true })
        const canvas = dialog.locator('canvas[aria-label^="Playable level."]')
        const selector = controls.getByRole('combobox', { name: 'Wind field to control', exact: true })
        await selectPaperOption(selector, 'wind-a')
        await page.waitForFunction(() => window.__windProbe.rooms.at(-1)?.last?.controlledWindId === 'wind-a')
        const slider = controls.getByRole('slider', { name: `${contracts.CHANNELS[source].label} value`, exact: true })
        const positive = axis === 'horizontal' ? 'right' : 'up'
        if (source !== 'audioLevel') {
          const negativeButton = controls.getByRole('button', { name: source === 'tiltX' ? /Tilt left/ : /Tilt back/ })
          await negativeButton.focus(); await page.keyboard.down('Enter')
          await controls.getByText(`Wind ${source === 'tiltX' ? 'left' : 'down'} · intensity 70%`, { exact: true }).waitFor()
          await page.keyboard.up('Enter')
          await controls.getByText('Receiving neutral input · wind strength 0%', { exact: true }).waitFor()
        }
        await slider.focus(); await page.keyboard.press('End')
        await controls.getByText(`Wind ${positive} · intensity 100%`, { exact: true }).waitFor()
        if (source === 'audioLevel') {
          await page.keyboard.press('Home')
          await controls.getByText('Receiving neutral input · wind strength 0%', { exact: true }).waitFor()
          await page.keyboard.press('End')
        }
        await page.waitForFunction(() => window.__windProbe.rooms.at(-1)?.last?.mechanisms.find(m => m.id === 'wind-a')?.active)
        let snapshot = await state(page)
        assert.equal(snapshot.mechanisms.find(m => m.id === 'wind-b').active, false)
        assert.equal(snapshot.mechanisms.find(m => m.id === 'shared-object').active, false)
        // Held slider input continues while the actual player moves and jumps.
        await canvas.focus(); await page.keyboard.down('d'); await page.keyboard.down('Space')
        await page.waitForFunction(() => {
          const s = window.__windProbe.rooms.at(-1)?.last
          return s?.player && !s.player.grounded && s.mechanisms.find(m => m.id === 'wind-a')?.active
        })
        await frameWait(page, 80)
        await page.keyboard.up('Space'); await page.keyboard.up('d')
        snapshot = await state(page)
        assert.ok(snapshot.eligibleWindIds.includes('wind-a'), 'Airborne body remains eligible')
        assert.equal(snapshot.mechanisms.find(m => m.id === 'wind-a').active, true)
        await page.screenshot({ path: join(evidence, `${name}-${source}-${axis}-airborne.png`) })
        await selectPaperOption(selector, 'wind-b')
        await page.waitForFunction(() => window.__windProbe.rooms.at(-1)?.last?.controlledWindId === 'wind-b')
        assert.equal((await state(page)).inputs.find(i => i.source === source).enabled, false, 'Switch clears old capture')
        await slider.focus(); await page.keyboard.press('Home'); await page.keyboard.press('End')
        await page.waitForFunction(() => {
          const s = window.__windProbe.rooms.at(-1)?.last
          return s?.mechanisms.find(m => m.id === 'wind-b')?.active && !s.mechanisms.find(m => m.id === 'wind-a')?.active
        })
        await dialog.getByRole('button', { name: 'Pause', exact: true }).click()
        assert.ok((await state(page)).inputs.every(i => !i.enabled && i.value === 0))
        await dialog.getByRole('button', { name: 'Resume', exact: true }).click()
        await selectPaperOption(selector, 'wind-b')
        await slider.focus(); await page.keyboard.press('Home'); await page.keyboard.press('End')
        await page.evaluate(() => window.dispatchEvent(new Event('blur')))
        await page.waitForFunction(() => window.__windProbe.rooms.at(-1)?.last?.paused)
        assert.ok((await state(page)).inputs.every(i => !i.enabled && i.value === 0))
        await twoFrames(page)
        const bodyBounds = await dialog.locator('.paper-dialog__body').boundingBox()
        const pauseCard = await dialog.locator('.desktop-playtest-overlay > div').boundingBox()
        assert.ok(bodyBounds && pauseCard)
        assert.ok(pauseCard.x >= bodyBounds.x && pauseCard.y >= bodyBounds.y
          && pauseCard.x + pauseCard.width <= bodyBounds.x + bodyBounds.width
          && pauseCard.y + pauseCard.height <= bodyBounds.y + bodyBounds.height,
        'Pause card and its Resume button remain fully visible above the fixed footer')
        await page.screenshot({ path: join(evidence, `${name}-${source}-${axis}-paused.png`) })
        const probe = await page.evaluate(() => window.__windProbe.rooms.at(-1))
        assert.deepEqual(probe.commands.filter(packet => packet.response.error), [])
        assert.ok(probe.commands.some(({ command }) => command.type === 'input' && command.targetId === 'wind-a' && command.enabled))
        assert.ok(probe.commands.some(({ command }) => command.type === 'input' && command.targetId === 'wind-b' && command.enabled))
        assert.deepEqual(errors, [])
        const result = { browser: name, source, axis, passed: true, commands: probe.commands.length,
          checks: ['direction and neutral', 'same-source exclusion', 'movement and airborne continuity', 'explicit target switch', 'pause cleanup', 'window blur cleanup', 'pause card visible above footer'] }
        report.browsers.push(result)
        console.log(JSON.stringify(result))
        await writeFile(join(evidence, `${name}-${source}-${axis}-commands.json`), JSON.stringify(probe, null, 2) + '\n')
        } catch (error) {
          await page.screenshot({ path: join(evidence, `${name}-${source}-${axis}-failure.png`), fullPage: true }).catch(() => {})
          const probe = await page.evaluate(() => window.__windProbe?.rooms.at(-1) ?? null).catch(() => null)
          await writeFile(join(evidence, `${name}-${source}-${axis}-failure.json`), JSON.stringify({ error: String(error), probe }, null, 2) + '\n')
          throw error
        } finally { await context.close() }
      }
    } finally { await browser.close() }
  }
  report.passed = true
} catch (error) {
  report.passed = false; report.error = String(error); throw error
} finally {
  await server.close()
  await writeFile(join(evidence, 'browser-verification.json'), JSON.stringify(report, null, 2) + '\n')
}
