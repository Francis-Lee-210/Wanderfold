import { selectPaperOption } from './paper-select-helper.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { COMPONENTS, UNIVERSAL_TRAVERSAL_COMPONENTS, canonicalJson, parseLevelV2 } from '../../../packages/contracts/dist/index.js'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'
import { waitForPlayableRuntime } from './issue50-browser-utils.mjs'

const root = fileURLToPath(new URL('../../..', import.meta.url)), webRoot = join(root, 'apps/web')
const evidence = process.env.UNIVERSAL_COMPONENTS_EVIDENCE_DIRECTORY ?? join(root, 'docs/evidence/2026-10-04-universal-components/browser')
const apiOrigin = 'http://127.0.0.1:39996', fixtures = JSON.parse(await readFile(join(root, 'packages/contracts/fixtures/v2/theme-universal-components.json'), 'utf8'))
const sceneName = d => d.themeId ?? 'paper-theatre'
const selected = process.env.UNIVERSAL_COMPONENTS_SCENE ? fixtures.filter(f => sceneName(f.document) === process.env.UNIVERSAL_COMPONENTS_SCENE) : fixtures
assert.ok(selected.length, 'UNIVERSAL_COMPONENTS_SCENE names a fixture scene.')
const sha = value => createHash('sha256').update(value).digest('hex')
const report = { suite: 'universal-components-browser-check', startedAt: new Date().toISOString(), status: 'running',
  sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  boundary: 'Real editor, Canvas art and compiled shared Dart runtime. Fictional intercepted account/draft APIs only; no database, mail, publication, deployment or phone acceptance. Observers forward all original Canvas and runtime arguments and results unchanged.',
  requestedBrowsers: ['chromium', 'webkit'], results: [] }
const sourcePaths = ['apps/web/scripts/universal-components-browser-check.mjs', 'apps/web/src/art/themed-traversal.ts', 'apps/web/src/art/themed-mechanisms.ts', 'apps/web/src/art/themed-mechanism-assets.ts', 'apps/web/src/art/gouache-pack.ts', 'apps/web/src/art/alpine-pack.ts', 'apps/web/src/art/round-door-pack.ts', 'apps/web/src/art/paper-journey.ts', 'apps/web/src/art/paper-hazards.ts', 'apps/web/src/art/flame-vent.ts', 'apps/web/src/editor/view/paper-renderer.ts', 'apps/web/src/editor/view/material-icons.tsx', 'apps/web/src/editor/view/MapCanvas.tsx', 'apps/web/src/editor/view/static-map-preview.ts', 'apps/web/src/desktop-playtest/renderer.ts', 'apps/web/src/desktop-playtest/gouache-renderer.ts', 'apps/web/src/desktop-playtest/alpine-renderer.ts', 'apps/web/src/desktop-playtest/round-door-renderer.ts', 'apps/web/src/desktop-playtest/flame-renderer.ts', 'apps/web/src/desktop-playtest/sensor-feedback.ts', 'apps/web/public/desktop-playtest/runtime.js', 'packages/contracts/fixtures/v2/theme-universal-components.json', ...['glowworm', 'alpine', 'round-door'].map(pack => `apps/web/public/art/${pack}/manifest.json`)]
const hashes = async () => {
  const guidance = ['apps/web/src/learn/topics.ts', 'apps/web/src/editor/authoring-guidance.ts', 'apps/web/src/desktop-playtest/paper-prefabs.ts']
  const artwork = (await Promise.all(['glowworm', 'alpine', 'round-door'].map(async pack => {
    const manifest = JSON.parse(await readFile(join(root, `apps/web/public/art/${pack}/manifest.json`), 'utf8'))
    return Object.values(manifest.files).map(asset => `apps/web/public/art/${pack}/${asset.file}`)
  }))).flat()
  return Object.fromEntries(await Promise.all([...new Set([...sourcePaths, ...guidance, ...artwork])].map(async path => [path, sha(await readFile(join(root, path)))])))
}
const save = async () => { await mkdir(evidence, { recursive: true }); await writeFile(join(evidence, 'browser-results.json'), JSON.stringify(report, null, 2) + '\n') }
let server, temporaryDirectory, origin
async function frames(page, count = 3) { await page.evaluate(async n => { while (n-- > 0) await new Promise(resolve => requestAnimationFrame(resolve)) }, count) }
async function screenshot(page, name) { const path = join(evidence, name + '.png'); await page.screenshot({ path, fullPage: true }); return relative(root, path) }
async function playerScreenshot(page, name) { const path = join(evidence, name + '.png'); await page.locator('dialog[open] canvas[aria-label^="Playable level."]').screenshot({ path }); return relative(root, path) }
async function archive(name, document) { const path = join(evidence, 'fixtures', name + '.v2.json'), text = JSON.stringify(document, null, 2) + '\n'; await mkdir(join(evidence, 'fixtures'), { recursive: true }); await writeFile(path, text); return { path, sha256: sha(canonicalJson(document)) } }
async function exportDocument(page) {
  const button = page.getByRole('button', { name: /^Export JSON/ }); if (!await button.isVisible()) await page.getByText('File', { selector: 'summary', exact: true }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]); const document = JSON.parse(await readFile(await download.path(), 'utf8'))
  return document
}
async function mapPoint(page, x, y) {
  await frames(page); const view = await page.evaluate(() => window.__universalObservation.camera), box = await page.getByLabel('Level map canvas', { exact: true }).boundingBox()
  assert.ok(box && view?.scale, 'The actual map transform is observed.')
  return { x: box.x + view.x + (x + .5) * 32 * view.scale, y: box.y + view.y + (y + .5) * 32 * view.scale }
}
async function clickCell(page, x, y) {
  const p = await mapPoint(page, x, y)
  const target = await page.evaluate(({ x, y }) => { const element = document.elementFromPoint(x, y); return { tag: element?.tagName, label: element?.getAttribute('aria-label'), text: element?.textContent?.slice(0, 100) } }, p)
  assert.equal(target.label, 'Level map canvas', `Cell (${x},${y}) targets the canvas: ${JSON.stringify({ p, target })}`)
  await page.mouse.click(p.x, p.y); await frames(page)
}
async function selectEntity(page, e) {
  await page.getByRole('button', { name: /^Select/ }).click()
  const list = page.locator('details.entity-list'); if (!await list.evaluate(node => node.open)) await list.locator(':scope > summary').click()
  await list.getByRole('button').filter({ hasText: COMPONENTS[e.kind].label }).filter({ hasText: `${e.x},${e.y}` }).first().click()
  await page.locator('.inspector-title').getByRole('heading', { name: COMPONENTS[e.kind].label, exact: true }).waitFor()
}
async function installObservers(page) {
  await page.addInitScript(() => {
    const observation = window.__universalObservation = { camera: null, editorImages: {}, playerImages: {}, playerDraws: 0 }
    const transforms = new WeakMap()
    for (const method of ['setTransform', 'translate', 'scale', 'drawImage']) {
      const original = CanvasRenderingContext2D.prototype[method]
      CanvasRenderingContext2D.prototype[method] = function (...args) {
        const label = this.canvas?.getAttribute('aria-label') ?? ''
        if (label === 'Level map canvas') {
          if (method === 'setTransform') transforms.set(this, { translated: false, scaled: false })
          const state = transforms.get(this)
          if (method === 'translate' && state && !state.translated) { state.translated = true; observation.camera = { x: args[0], y: args[1], scale: null } }
          if (method === 'scale' && state?.translated && !state.scaled) { state.scaled = true; observation.camera.scale = args[0] }
        }
        if (method === 'drawImage' && args[0] instanceof HTMLImageElement && args[0].src.includes('/art/')) {
          const images = label === 'Level map canvas' ? observation.editorImages : label.startsWith('Playable level.') ? observation.playerImages : null
          if (images) { const path = new URL(args[0].src).pathname; images[path] = (images[path] ?? 0) + 1; if (label.startsWith('Playable level.')) observation.playerDraws++ }
        }
        return original.apply(this, args)
      }
    }
  })
}
async function runtimeObserver(page) {
  await page.addScriptTag({ url: origin + '/desktop-playtest/runtime.js' })
  await page.evaluate(() => {
    const realCreate = window.swayboundDesktopCreate; if (typeof realCreate !== 'function') throw Error('Compiled Dart runtime missing')
    window.__universalRuntime = { rooms: [] }
    window.swayboundDesktopCreate = bytes => {
      const invoke = realCreate(bytes), room = { document: JSON.parse(bytes), last: null, commands: [], phases: {}, drives: {}, compassCharged: null, compassLocked: null, elevatorMoved: null }
      window.__universalRuntime.rooms.push(room)
      return commandBytes => {
        const result = invoke(commandBytes), command = JSON.parse(commandBytes), state = JSON.parse(result)
        room.last = state
        if (!['advance', 'state'].includes(command.type)) room.commands.push(command)
        for (const flame of state.flames ?? []) room.phases[flame.phase] ??= state
        if (state.cavern?.slideOwnerId && state.cavern.slideDriveDirection) room.drives[state.cavern.slideDriveDirection] ??= state
        const compass = state.mechanisms?.find(m => room.document.entities.find(e => e.id === m.id)?.kind === 'compassBridge')
        if (compass?.progress > .1 && !compass.locked) room.compassCharged ??= state
        if (compass?.locked && compass.materialized) room.compassLocked ??= state
        const elevator = room.document.entities.find(e => e.kind === 'tiltElevator'), live = state.mechanisms?.find(m => m.id === elevator?.id)
        if (live && Math.abs(live.y - elevator.y * 32) > 8) room.elevatorMoved ??= state
        return result
      }
    }
  })
}
async function openPlayer(page) {
  await page.getByText('Play', { selector: 'summary', exact: true }).click(); await page.getByRole('button', { name: 'On this computer', exact: true }).click(); await waitForPlayableRuntime(page)
  const dialog = page.locator('dialog.desktop-playtest-dialog[open]'), resume = dialog.getByRole('button', { name: 'Resume', exact: true })
  if (await resume.count()) await resume.click(); await dialog.getByLabel('Show all controls', { exact: true }).check(); return dialog
}
async function hold(page, button, predicate, onHeld) {
  await button.focus(); await page.keyboard.down('Space')
  try { await page.waitForFunction(predicate, null, { timeout: 8000 }); if (onHeld) { await frames(page, 2); await onHeld() } } finally { await page.keyboard.up('Space') }
}
async function importDocument(page, archived, document) {
  await page.getByLabel('Import level JSON', { exact: true }).setInputFiles(archived.path)
  await page.getByText(/Imported as an editable V2 document/).waitFor()
  assert.deepEqual(await exportDocument(page), document, 'Actual import/export preserves the exact V2 document.')
  const grid = page.getByRole('checkbox', { name: 'Grid', exact: true }); if (await grid.isChecked()) await grid.uncheck()
  await page.getByRole('button', { name: 'Fit map', exact: true }).click(); await frames(page, 5)
}
async function runScene(browserName, browser, entry) {
  const d = parseLevelV2(entry.document), scene = sceneName(d), result = { browser: browserName, scene, status: 'running', components: [], screenshots: [] }
  const context = await browser.newContext({ viewport: { width: 1600, height: 1100 }, acceptDownloads: true, serviceWorkers: 'block' }), page = await context.newPage()
  const errors = [], layoutWarnings = [], blocked = [], assetFailures = []; page.setDefaultTimeout(18000); page.on('pageerror', e => (e.message === 'ResizeObserver loop completed with undelivered notifications.' ? layoutWarnings : errors).push(e.message))
  page.on('response', r => { if (r.url().includes('/art/') && r.status() >= 400) assetFailures.push({ url: r.url(), status: r.status() }) })
  try {
    await page.route('**/*', async route => { const u = new URL(route.request().url()); if ([origin, apiOrigin].includes(u.origin) || ['blob:', 'data:'].includes(u.protocol)) await route.continue(); else { blocked.push(u.origin + u.pathname); await route.abort() } })
    await installAccountBrowserFixture(page, origin, { signedIn: true, document: d, apiOrigin }); await installObservers(page); await page.goto(origin + '/projects')
    await page.getByLabel('Name a new stage', { exact: true }).fill('Universal editor · ' + scene)
    await selectPaperOption(page.getByLabel('Theme', { exact: true }), d.assetPackId); if (d.themeId) await selectPaperOption(page.getByLabel('Scene', { exact: true }), d.themeId)
    await page.locator('.new-stage').getByRole('button', { name: /Create stage/ }).click(); await page.getByLabel('Level map canvas', { exact: true }).waitFor()
    const fixture = await archive(scene, d); await importDocument(page, fixture, d)
    const history = page.locator('.history-tools'), palette = page.getByRole('complementary', { name: 'Tile palette', exact: true }), search = palette.getByRole('searchbox', { name: 'Search palette', exact: true })
    for (const kind of UNIVERSAL_TRAVERSAL_COMPONENTS) {
      const original = d.entities.find(e => e.kind === kind), before = await exportDocument(page)
      await selectEntity(page, original); await page.getByRole('button', { name: 'Delete component', exact: true }).click()
      await search.fill(COMPONENTS[kind].label); const option = palette.getByRole('button', { name: new RegExp('^' + COMPONENTS[kind].label) })
      assert.equal(await option.locator('svg').getAttribute('data-material-icon'), 'component:' + kind)
      if (d.themeId) assert.equal(await option.locator('svg').getAttribute('data-theme-icon'), d.themeId)
      await option.click()
      for (const [label, value] of [['Next width', original.width], ['Next height', original.height]]) {
        const field = page.getByRole('spinbutton', { name: label, exact: true }); if (Number(await field.inputValue()) !== value) { await field.fill(String(value)); await field.press('Enter') }
      }
      await clickCell(page, original.x, original.y)
      const placed = await exportDocument(page), e = placed.entities.find(item => item.kind === kind)
      assert.ok(e, 'Palette placement creates ' + kind); assert.equal(e.definitionVersion, COMPONENTS[kind].version)
      if (kind === 'slideZone') assert.equal(e.parameters.direction, 'both')
      await selectEntity(page, e); if (d.themeId) assert.equal(await page.locator('.inspector-title svg').getAttribute('data-theme-icon'), d.themeId)
      const number = page.locator('.selected-properties .inspector-section').filter({ has: page.getByRole('heading', { name: 'Behaviour', exact: true }) }).locator('input[type="number"]').first()
      if (await number.count()) {
        const value = Number(await number.inputValue()), next = value < Number(await number.getAttribute('max')) ? value + 1 : value - 1
        await number.fill(String(next)); await number.press('Enter'); assert.notDeepEqual((await exportDocument(page)).entities.find(item => item.id === e.id).parameters, e.parameters)
        await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), placed)
      }
      const sideways = kind === 'spikeLeft' || kind === 'spikeRight', dx = sideways ? 0 : 1, dy = sideways ? -1 : 0
      const grabX = e.x + Math.min(1, e.width - 1), grabY = e.y + Math.min(1, e.height - 1)
      const from = await mapPoint(page, grabX, grabY), to = await mapPoint(page, grabX + dx, grabY + dy)
      await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(to.x, to.y, { steps: 8 }); await page.mouse.up()
      const moved = await exportDocument(page), live = moved.entities.find(item => item.id === e.id)
      assert.equal(live.x, e.x + dx); assert.equal(live.y, e.y + dy)
      await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), placed)
      await selectEntity(page, e); await history.getByRole('button', { name: 'Copy', exact: true }).click(); await history.getByRole('button', { name: 'Paste', exact: true }).click()
      await clickCell(page, kind === 'compassBridge' ? 3 : kind.startsWith('spike') ? e.x + dx : e.x, kind === 'compassBridge' ? 4 : kind.startsWith('spike') ? e.y + dy : e.y - 4)
      const copied = await exportDocument(page); assert.equal(copied.entities.filter(item => item.kind === kind).length, 2, `Copy/paste creates a second ${kind}`)
      const clone = copied.entities.find(item => item.kind === kind && item.id !== e.id); assert.deepEqual(clone.parameters, e.parameters)
      await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), placed)
      await history.getByRole('button', { name: /Undo/ }).click(); await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), before)
      await page.keyboard.press('Escape'); result.components.push({ kind, version: e.definitionVersion, searched: true, placed: true, detailsIcon: true, dragged: true, copied: true, exactUndo: true })
    }
    await search.fill(''); await selectEntity(page, d.entities.find(e => e.kind === 'compassBridge')); result.screenshots.push(await screenshot(page, `${browserName}-${scene}-editor`))
    const themeToggle = page.getByRole('button', { name: /^Theme and scene/ }); if (await themeToggle.getAttribute('aria-expanded') === 'false') await themeToggle.click()
    const target = d.assetPackId === 'paper-theatre-v1' ? 'round-door-gouache-v1' : 'paper-theatre-v1'
    await selectPaperOption(palette.getByLabel('Theme', { exact: true }), target); await page.getByRole('button', { name: 'Apply theme change', exact: true }).click()
    const converted = await exportDocument(page); assert.deepEqual(converted.entities, d.entities); assert.deepEqual(converted.channels, d.channels)
    await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), d); result.themeSwitch = { target, componentsPreserved: true, exactUndo: true }
    await runtimeObserver(page); let dialog = await openPlayer(page)
    await dialog.locator('[data-sensor-source="tiltX"]').getByRole('button', { name: 'Neutral', exact: true }).click(); await frames(page, 30)
    await hold(page, dialog.getByRole('button', { name: /Tilt right/ }), () => !!window.__universalRuntime.rooms.at(-1).drives['1'], async () => result.screenshots.push(await playerScreenshot(page, `${browserName}-${scene}-slide-right`)))
    await frames(page, 25); await hold(page, dialog.getByRole('button', { name: /Tilt left/ }), () => !!window.__universalRuntime.rooms.at(-1).drives['-1'], async () => result.screenshots.push(await playerScreenshot(page, `${browserName}-${scene}-slide-left`)))
    for (const phase of ['dormant', 'warning', 'active', 'cooling']) {
      await page.waitForFunction(phase => window.__universalRuntime.rooms.at(-1).last.flames.some(flame => flame.phase === phase), phase, { timeout: 6000 })
      await frames(page, 2); result.screenshots.push(await playerScreenshot(page, `${browserName}-${scene}-flame-${phase}`))
    }
    result.runtime = await page.evaluate(() => window.__universalRuntime.rooms.at(-1)); result.screenshots.push(await screenshot(page, `${browserName}-${scene}-desktop`))
    await dialog.getByRole('button', { name: /^Return to editor/ }).click()
    // The supplemental probes are documents imported through the UI, never injected player/mechanism state.
    if (['paper-theatre', 'glowworm-cave', 'alpine-rain', 'round-door-pastoral'].includes(scene)) {
      for (const probe of ['compass', 'elevator']) {
        const source = structuredClone(d), spawn = source.entities.find(e => e.kind === 'playerSpawn')
        spawn.x = probe === 'compass' ? 28 : 44; spawn.y = probe === 'compass' ? 18 : 20
        if (probe === 'compass') {
          source.entities.find(e => e.kind === 'compassBridge').activation = { x: 27, y: 17, width: 8, height: 2 }
          for (let x = 27; x < 35; x++) source.terrain[19 * source.dimensions.width + x] = 'solid'
        }
        else source.links = []
        source.title = `${source.title} · ${probe} probe`; const document = parseLevelV2(source), input = await archive(scene + '-' + probe, document)
        await importDocument(page, input, document); dialog = await openPlayer(page)
        if (probe === 'compass') { await page.waitForFunction(() => window.__universalRuntime.rooms.at(-1).last.player.grounded); await dialog.getByRole('button', { name: 'South', exact: true }).click(); await frames(page, 25); await dialog.getByRole('button', { name: 'North', exact: true }).click(); await page.waitForFunction(() => !!window.__universalRuntime.rooms.at(-1).compassLocked, null, { timeout: 5000 }) }
        else { await dialog.locator('[data-sensor-source="tiltY"]').getByRole('button', { name: 'Neutral', exact: true }).click(); await frames(page, 30); await hold(page, dialog.getByRole('button', { name: /Tilt forward/ }), () => !!window.__universalRuntime.rooms.at(-1).elevatorMoved) }
        const room = await page.evaluate(() => window.__universalRuntime.rooms.at(-1)); assert.deepEqual(room.document, document)
        if (probe === 'compass') assert.ok(room.compassCharged && room.compassLocked)
        else { const e = room.elevatorMoved.mechanisms.find(m => m.id === 'universal-tiltElevator'); assert.equal(e.activationBounds.y, e.y - 128); assert.equal(e.activationBounds.width, 96) }
        result[probe] = room; result.screenshots.push(await screenshot(page, `${browserName}-${scene}-${probe}`)); await dialog.getByRole('button', { name: /^Return to editor/ }).click()
      }
    }
    result.rendering = await page.evaluate(() => window.__universalObservation)
    assert.ok(result.rendering.playerDraws); assert.deepEqual(errors, []); assert.deepEqual(blocked, []); assert.deepEqual(assetFailures, [])
    result.layoutWarnings = layoutWarnings; result.status = 'passed'
  } catch (error) { result.status = 'failed'; result.error = error.message; result.errorStack = error.stack; result.errors = errors; result.layoutWarnings = layoutWarnings; result.blockedRequests = blocked; result.assetFailures = assetFailures; try { result.observedRuntime = await page.evaluate(() => window.__universalRuntime?.rooms); result.screenshots.push(await screenshot(page, `${browserName}-${scene}-failure`)) } catch {} }
  finally { await context.close(); report.results.push(result); await save(); console.log(`${browserName} ${scene}: ${result.status}${result.error ? ' · ' + result.error : ''}`) }
}
try {
  await mkdir(evidence, { recursive: true }); report.sourceSha256 = await hashes(); temporaryDirectory = await mkdtemp(join(tmpdir(), 'universal-components-browser-'))
  server = await createServer({ root: webRoot, configLoader: 'runner', envDir: false, logLevel: 'error', define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) }, cacheDir: join(temporaryDirectory, '.vite-cache'), server: { host: '127.0.0.1', port: 0, watch: null } })
  await server.listen(); origin = 'http://127.0.0.1:' + server.httpServer.address().port; report.viteOrigin = origin; await save()
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    const browser = await type.launch({ headless: true }); try { for (const entry of selected) await runScene(name, browser, entry) } finally { await browser.close() }
  }
  report.sourceSha256After = await hashes(); assert.deepEqual(report.sourceSha256After, report.sourceSha256, 'Tested source and runtime bytes remain unchanged during both browser runs.')
  report.failureCount = report.results.filter(r => r.status !== 'passed').length; report.status = report.failureCount ? 'failed' : 'passed'; if (report.failureCount) process.exitCode = 1
} catch (error) { report.status = 'failed'; report.harnessError = error.message; process.exitCode = 1 }
finally { report.finishedAt = new Date().toISOString(); await save(); await server?.close(); if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true }) }
