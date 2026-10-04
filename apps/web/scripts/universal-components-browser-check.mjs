import { selectPaperOption } from './paper-select-helper.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { COMPONENTS, UNIVERSAL_TRAVERSAL_COMPONENTS, canonicalJson, componentDefaults, parseLevelV2 } from '../../../packages/contracts/dist/index.js'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'
import { waitForPlayableRuntime } from './issue50-browser-utils.mjs'

const root = fileURLToPath(new URL('../../..', import.meta.url)), webRoot = join(root, 'apps/web')
const scope = process.env.UNIVERSAL_COMPONENTS_SCOPE ?? 'full'
assert.ok(['full', 'transport-reaches'].includes(scope), 'UNIVERSAL_COMPONENTS_SCOPE is full or transport-reaches.')
const evidence = process.env.UNIVERSAL_COMPONENTS_EVIDENCE_DIRECTORY ?? join(root, scope === 'transport-reaches' ? 'docs/evidence/2026-10-04-universal-transports-reach-art/browser' : 'docs/evidence/2026-10-04-universal-components/browser')
const apiOrigin = 'http://127.0.0.1:39996', fixtures = JSON.parse(await readFile(join(root, 'packages/contracts/fixtures/v2/theme-universal-components.json'), 'utf8'))
const transports = JSON.parse(await readFile(join(root, 'packages/contracts/fixtures/v2/universal-transports.json'), 'utf8')).document
const sceneDocument = (source, scene) => parseLevelV2({ ...structuredClone(source), assetPackId: scene.assetPackId, ...(scene.themeId ? { themeId: scene.themeId } : {}) })
const sceneName = d => d.themeId ?? 'paper-theatre'
const retained = fixtures.filter(f => f.document.assetPackId !== 'paper-theatre-v1')
const selected = process.env.UNIVERSAL_COMPONENTS_SCENE ? retained.filter(f => sceneName(f.document) === process.env.UNIVERSAL_COMPONENTS_SCENE) : retained
assert.ok(selected.length, 'UNIVERSAL_COMPONENTS_SCENE names a fixture scene.')
const ferryRoles = Object.fromEntries((await Promise.all(['glowworm', 'alpine', 'round-door'].map(async pack => {
  const manifest = JSON.parse(await readFile(join(root, `apps/web/public/art/${pack}/manifest.json`), 'utf8'))
  return Object.entries(manifest.sprites).filter(([role]) => /shared-ferry-/.test(role)).map(([role, sprite]) => [`/art/${pack}/${manifest.files[sprite.asset].file}::${sprite.rect.join(',')}`, role])
}))).flat())
const sha = value => createHash('sha256').update(value).digest('hex')
const report = { scope, suite: 'universal-components-browser-check', startedAt: new Date().toISOString(), status: 'running',
  sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  boundary: 'Real editor, Canvas art and compiled shared Dart runtime. Fictional intercepted account/draft APIs only; no database, mail, publication, deployment or phone acceptance. Observers forward all original Canvas and runtime arguments and results unchanged.',
  requestedBrowsers: ['chromium', 'webkit'], results: [] }
const sourcePaths = ['apps/web/src/art/reach-traces.ts', 'packages/contracts/fixtures/v2/universal-transports.json', 'apps/web/scripts/universal-components-browser-check.mjs', 'apps/web/scripts/account-browser-fixture.mjs', 'apps/web/scripts/retained-browser-fixture.mjs', 'apps/web/scripts/issue50-browser-utils.mjs', 'apps/web/src/art/themed-traversal.ts', 'apps/web/src/art/themed-mechanisms.ts', 'apps/web/src/art/themed-mechanism-assets.ts', 'apps/web/src/art/gouache-pack.ts', 'apps/web/src/art/alpine-pack.ts', 'apps/web/src/art/round-door-pack.ts', 'apps/web/src/editor/view/map-renderer.ts', 'apps/web/src/editor/view/material-icons.tsx', 'apps/web/src/editor/view/MapCanvas.tsx', 'apps/web/src/editor/view/static-map-preview.ts', 'apps/web/src/desktop-playtest/renderer.ts', 'apps/web/src/desktop-playtest/gouache-renderer.ts', 'apps/web/src/desktop-playtest/alpine-renderer.ts', 'apps/web/src/desktop-playtest/round-door-renderer.ts', 'apps/web/src/desktop-playtest/flame-renderer.ts', 'apps/web/src/desktop-playtest/sensor-feedback.ts', 'apps/web/public/desktop-playtest/runtime.js', 'packages/contracts/fixtures/v2/theme-universal-components.json', ...['glowworm', 'alpine', 'round-door'].map(pack => `apps/web/public/art/${pack}/manifest.json`)]
const hashes = async () => {
  const guidance = ['apps/web/scripts/paper-select-helper.mjs', 'apps/web/src/learn/topics.ts', 'apps/web/src/editor/authoring-guidance.ts']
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
  const button = page.getByRole('button', { name: /^Export JSON/ }); await button.waitFor({ state: 'visible' })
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
  await page.addInitScript(ferryRoles => {
    const observation = window.__universalObservation = { camera: null, editorImages: {}, playerImages: {}, playerDraws: 0, editorPaperDraws: 0, playerPaperDraws: 0, editorFerries: {}, playerFerries: {} }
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
        if (method === 'drawImage') {
          if (label.startsWith('Playable level.')) observation.playerDraws++
          if (args[0] instanceof HTMLCanvasElement) {
            if (label === 'Level map canvas') observation.editorPaperDraws++
            else if (label.startsWith('Playable level.')) observation.playerPaperDraws++
          }
        }
        if (method === 'drawImage' && args[0] instanceof HTMLImageElement && args[0].src.includes('/art/')) {
          const images = label === 'Level map canvas' ? observation.editorImages : label.startsWith('Playable level.') ? observation.playerImages : null
          if (images) {
            const path = new URL(args[0].src).pathname; images[path] = (images[path] ?? 0) + 1
            const role = ferryRoles[path + '::' + args.slice(1, 5).join(',')]
            if (role && args.length === 9) {
              const ferries = label === 'Level map canvas' ? observation.editorFerries : observation.playerFerries
              const item = ferries[role] ??= { count: 0, sizes: {} }; item.count++; item.sizes[args[7] + 'x' + args[8]] ??= args.slice(5)
            }
          }
        }
        return original.apply(this, args)
      }
    }
  }, ferryRoles)
}
async function runtimeObserver(page) {
  await page.addScriptTag({ url: origin + '/desktop-playtest/runtime.js' })
  await page.evaluate(() => {
    const realCreate = window.swayboundDesktopCreate; if (typeof realCreate !== 'function') throw Error('Compiled Dart runtime missing')
    window.__universalRuntime = { rooms: [] }
    window.swayboundDesktopCreate = bytes => {
      const invoke = realCreate(bytes), room = { document: JSON.parse(bytes), last: null, commands: [], phases: {}, drives: {}, compassCharged: null, compassLocked: null, elevatorMoved: null, transports: {} }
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
        for (const e of room.document.entities.filter(e => ['ferryPlatform', 'tiltElevator'].includes(e.kind))) {
          const m = state.mechanisms?.find(m => m.id === e.id); if (!m) continue
          const phases = room.transports[e.id] ??= {}
          if (m.docked) phases.docked ??= state
          if (m.docked && m.inputValue === 0 && !m.departureReady) phases.neutral ??= state
          if (m.departureReady) phases.ready ??= state
          if (!m.docked && (Math.abs(m.x - e.x * 32) > 4 || Math.abs(m.y - e.y * 32) > 4)) phases.moving ??= state
          if (m.reboardRequired) phases.reboard ??= state
          if (m.blocked) phases.blocked ??= state
        }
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
  if (document.entities.some(e => e.definitionVersion === 1 && ['ferryPlatform', 'tiltElevator', 'railPlatform', 'pressureLift'].includes(e.kind))) {
    const undo = page.locator('.history-tools').getByRole('button', { name: /Undo/ })
    assert.equal(await undo.getAttribute('title'), 'Update moving mechanisms', 'The legacy fixture has one explicit authoring upgrade.')
    await undo.click(); await frames(page)
  }
  assert.deepEqual(await exportDocument(page), document, 'Actual import/export preserves the exact V2 document.')
  const grid = page.getByRole('checkbox', { name: 'Grid', exact: true }); if (await grid.isChecked()) await grid.uncheck()
  await page.getByRole('button', { name: 'Fit map', exact: true }).click(); await frames(page, 5)
}
function transportProbe(d, name, width = 3) {
  const source = structuredClone(d), elevator = name.startsWith('elevator'), version = name.endsWith('v1') ? 1 : 2
  const e = structuredClone(source.entities.find(e => e.id === `${elevator ? 'elevator' : 'ferry'}-v${version}`))
  e.id = 'probe-transport'; e.width = width; e.x = elevator ? 32 : 3; e.y = 20
  e.track = elevator ? [{ x: e.x, y: 20 }, { x: e.x, y: 15 }, { x: e.x, y: 10 }] : [{ x: 3, y: 20 }, { x: 10, y: 20 }]
  e.activation = version === 1 ? { x: e.x, y: 17, width, height: 3 } : null
  source.entities = [...source.entities.filter(e => ['playerSpawn', 'goal', 'checkpoint'].includes(e.kind)), e]; source.links = []
  const spawn = source.entities.find(e => e.kind === 'playerSpawn'); spawn.x = e.x + 1; spawn.y = 19
  for (const p of elevator ? e.track : [e.track.at(-1)]) for (let x = p.x + width; x < p.x + width + 3; x++) source.terrain[p.y * source.dimensions.width + x] = 'solid'
  // Start-side shore stays outside every carriage footprint.
  for (let x = e.x - 2; x < e.x; x++) source.terrain[20 * source.dimensions.width + x] = 'solid'
  if (name.includes('blocked')) source.terrain[19 * source.dimensions.width + 8] = 'solid'
  source.channels = source.channels.filter(c => source.entities.some(e => e.binding === c.id))
  source.title = `${source.title} · ${name}`; return parseLevelV2(source)
}
async function moveUntil(page, direction, predicate) {
  await page.keyboard.down(direction)
  try { await page.waitForFunction(predicate, null, { timeout: 7000 }) } finally { await page.keyboard.up(direction) }
  await frames(page, 3)
}
async function transportReachChecks(page, d, result) {
  const scene = sceneName(d), prefix = `${result.browser}-${scene}`, history = page.locator('.history-tools')
  const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true }), search = palette.getByRole('searchbox', { name: 'Search palette', exact: true })
  const original = d.entities.find(e => e.id === 'ferry-v2')
  for (const width of [2, 8]) {
    await selectEntity(page, original); await page.getByRole('button', { name: 'Delete component', exact: true }).click()
    await search.fill(COMPONENTS.ferryPlatform.label); const option = palette.getByRole('button', { name: /^Sway ferry/ })
    assert.equal(await option.locator('svg').getAttribute('data-material-icon'), 'component:ferryPlatform')
    if (d.themeId) assert.equal(await option.locator('svg').getAttribute('data-theme-icon'), d.themeId)
    await option.click(); await page.getByRole('spinbutton', { name: 'Next width', exact: true }).fill(String(width)); await page.getByRole('spinbutton', { name: 'Next width', exact: true }).press('Enter')
    await clickCell(page, original.x, original.y)
    const placed = await exportDocument(page), e = placed.entities.find(e => e.kind === 'ferryPlatform' && e.id !== 'ferry-v1')
    assert.equal(e.width, width); assert.equal(e.definitionVersion, 2); assert.equal(e.activation, null)
    await selectEntity(page, e)
    const speed = page.locator('.selected-properties .inspector-section').filter({ has: page.getByRole('heading', { name: 'Behaviour', exact: true }) }).locator('input[type="number"]').first()
    await speed.fill(String(Number(e.parameters.speed) + 1)); await speed.press('Enter')
    assert.equal((await exportDocument(page)).entities.find(v => v.id === e.id).parameters.speed, Number(e.parameters.speed) + 1)
    await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), placed)
    result.screenshots.push(await screenshot(page, `${prefix}-ferry-width-${width}`))
    const from = await mapPoint(page, e.x + 1, e.y), to = await mapPoint(page, e.x + 2, e.y)
    await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(to.x, to.y, { steps: 8 }); await page.mouse.up()
    assert.equal((await exportDocument(page)).entities.find(v => v.id === e.id).x, e.x + 1)
    await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), placed)
    await selectEntity(page, e); await history.getByRole('button', { name: 'Copy', exact: true }).click(); await history.getByRole('button', { name: 'Paste', exact: true }).click(); await clickCell(page, 3, 8)
    const copied = await exportDocument(page); assert.equal(copied.entities.filter(v => v.kind === 'ferryPlatform').length, 3)
    await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), placed)
    await history.getByRole('button', { name: /Undo/ }).click(); await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), d)
    await page.keyboard.press('Escape'); result.components.push({ kind: 'ferryPlatform', width, searched: true, placed: true, dragged: true, copied: true, parameterEdited: 'speed', exactParameterUndo: true, exactUndo: true })
  }
  const originalElevator = d.entities.find(e => e.id === 'elevator-v2')
  await selectEntity(page, originalElevator); await page.getByRole('button', { name: 'Delete component', exact: true }).click()
  await search.fill(COMPONENTS.tiltElevator.label); await palette.getByRole('button', { name: /^Tilt elevator/ }).click()
  await page.getByRole('spinbutton', { name: 'Next width', exact: true }).fill('3'); await page.getByRole('spinbutton', { name: 'Next width', exact: true }).press('Enter')
  await clickCell(page, originalElevator.x, originalElevator.y)
  const elevatorPlaced = await exportDocument(page), authoredElevator = elevatorPlaced.entities.find(e => e.kind === 'tiltElevator' && e.id !== 'elevator-v1')
  assert.equal(authoredElevator.width, 3); assert.equal(authoredElevator.definitionVersion, 2); assert.equal(authoredElevator.activation, null)
  await selectEntity(page, authoredElevator)
  const elevatorSpeed = page.locator('.selected-properties .inspector-section').filter({ has: page.getByRole('heading', { name: 'Behaviour', exact: true }) }).locator('input[type="number"]').first()
  await elevatorSpeed.fill(String(Number(authoredElevator.parameters.speed) + 1)); await elevatorSpeed.press('Enter')
  assert.equal((await exportDocument(page)).entities.find(e => e.id === authoredElevator.id).parameters.speed, Number(authoredElevator.parameters.speed) + 1)
  await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), elevatorPlaced)
  const elevatorFrom = await mapPoint(page, authoredElevator.x + 1, authoredElevator.y), elevatorTo = await mapPoint(page, authoredElevator.x + 2, authoredElevator.y)
  await page.mouse.move(elevatorFrom.x, elevatorFrom.y); await page.mouse.down(); await page.mouse.move(elevatorTo.x, elevatorTo.y, { steps: 8 }); await page.mouse.up()
  assert.equal((await exportDocument(page)).entities.find(e => e.id === authoredElevator.id).x, authoredElevator.x + 1)
  await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), elevatorPlaced)
  await selectEntity(page, authoredElevator); await history.getByRole('button', { name: 'Copy', exact: true }).click(); await history.getByRole('button', { name: 'Paste', exact: true }).click(); await clickCell(page, 36, 20)
  assert.equal((await exportDocument(page)).entities.filter(e => e.kind === 'tiltElevator').length, 3)
  await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), elevatorPlaced)
  result.screenshots.push(await screenshot(page, `${prefix}-elevator-authoring`))
  await history.getByRole('button', { name: /Undo/ }).click(); await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), d)
  await page.keyboard.press('Escape'); result.components.push({ kind: 'tiltElevator', width: 3, searched: true, placed: true, dragged: true, copied: true, parameterEdited: 'speed', exactParameterUndo: true, exactUndo: true })
  result.paletteSanity = []
  for (const kind of ['ferryPlatform', 'tiltElevator', 'slideZone', 'fallZone']) {
    await search.fill(COMPONENTS[kind].label); const option = palette.getByRole('button', { name: new RegExp('^' + COMPONENTS[kind].label) })
    assert.equal(await option.locator('svg').getAttribute('data-material-icon'), `component:${kind}`)
    if (d.themeId) assert.equal(await option.locator('svg').getAttribute('data-theme-icon'), d.themeId)
    await selectEntity(page, d.entities.find(e => e.kind === kind))
    assert.equal(await page.locator('.inspector-title svg').getAttribute('data-material-icon'), `component:${kind}`)
    result.paletteSanity.push({ kind, searched: true, paletteIcon: true, selectedDetailsIcon: true })
  }
  await search.fill(''); result.screenshots.push(await screenshot(page, `${prefix}-transport-reaches-editor`))
  const themeToggle = page.getByRole('button', { name: /^Theme and scene/ }); if (await themeToggle.getAttribute('aria-expanded') === 'false') await themeToggle.click()
  const target = d.assetPackId === 'round-door-gouache-v1' ? 'glowworm-gouache-v1' : 'round-door-gouache-v1'
  await selectPaperOption(palette.getByLabel('Theme', { exact: true }), target); await page.getByRole('button', { name: 'Apply theme change', exact: true }).click()
  assert.deepEqual((await exportDocument(page)).entities, d.entities)
  await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), d)
  result.themeSwitch = { target, componentsPreserved: true, exactUndo: true }
  await runtimeObserver(page); result.transportProbes = []
  for (const name of ['ferry-v1', 'ferry-v2', 'ferry-blocked', 'elevator-v2']) {
    const document = transportProbe(d, name), archived = await archive(`${scene}-${name}`, document)
    await importDocument(page, archived, document); const dialog = await openPlayer(page), elevator = name.startsWith('elevator'), e = document.entities.find(e => e.id === 'probe-transport')
    await page.waitForFunction(() => window.__universalRuntime.rooms.at(-1).last.player.grounded)
    const controls = e.definitionVersion === 1 ? dialog.getByRole('group', { name: 'Aboard the ferry', exact: true }) : dialog.locator(`[data-sensor-source="${elevator ? 'tiltY' : 'tiltX'}"]`)
    await controls.getByRole('button', { name: 'Neutral', exact: true }).click()
    await page.waitForFunction(() => window.__universalRuntime.rooms.at(-1).last.mechanisms.find(m => m.id === 'probe-transport').departureReady)
    result.screenshots.push(await playerScreenshot(page, `${prefix}-${name}-ready`))
    const forward = controls.getByRole('button', { name: elevator ? /Tilt forward/ : /Tilt right/ })
    await hold(page, forward, () => !!window.__universalRuntime.rooms.at(-1).transports['probe-transport'].moving, async () => result.screenshots.push(await playerScreenshot(page, `${prefix}-${name}-moving`)))
    if (name.includes('blocked')) {
      await hold(page, forward, () => !!window.__universalRuntime.rooms.at(-1).transports['probe-transport'].blocked, async () => result.screenshots.push(await playerScreenshot(page, `${prefix}-${name}-blocked`)))
    } else {
      await hold(page, forward, () => { const room = window.__universalRuntime.rooms.at(-1), s = room.last, m = s.mechanisms.find(m => m.id === 'probe-transport'); return room.document.entities.find(e => e.id === m.id).kind === 'tiltElevator' ? m.docked && m.y < 20 * 32 - 16 : m.reboardRequired }, async () => result.screenshots.push(await playerScreenshot(page, `${prefix}-${name}-docked`)))
      if (!elevator) {
        const dockedX = await page.evaluate(() => window.__universalRuntime.rooms.at(-1).last.mechanisms.find(m => m.id === 'probe-transport').x)
        await controls.getByRole('button', { name: /Tilt left/ }).focus(); await page.keyboard.down('Space'); await frames(page, 12); await page.keyboard.up('Space')
        assert.equal(await page.evaluate(() => window.__universalRuntime.rooms.at(-1).last.mechanisms.find(m => m.id === 'probe-transport').x), dockedX, 'Held opposite input cannot bypass reboarding.')
        await page.locator('dialog[open] canvas').focus()
        await moveUntil(page, 'd', () => { const s = window.__universalRuntime.rooms.at(-1).last; return s.player.x > 13 * 32 + 22 && s.player.grounded })
        await moveUntil(page, 'a', () => { const s = window.__universalRuntime.rooms.at(-1).last; return s.riddenMovingId === 'probe-transport' || s.riddenTransport?.id === 'probe-transport' })
        const again = e.definitionVersion === 1 ? dialog.getByRole('group', { name: 'Aboard the ferry', exact: true }) : dialog.locator('[data-sensor-source="tiltX"]')
        await again.getByRole('button', { name: 'Neutral', exact: true }).click()
        await page.waitForFunction(() => window.__universalRuntime.rooms.at(-1).last.mechanisms.find(m => m.id === 'probe-transport').departureReady)
        await hold(page, again.getByRole('button', { name: /Tilt left/ }), () => window.__universalRuntime.rooms.at(-1).last.mechanisms.find(m => m.id === 'probe-transport').x < 10 * 32 - 8, async () => result.screenshots.push(await playerScreenshot(page, `${prefix}-${name}-reboard-return`)))
      } else {
        await controls.getByRole('button', { name: 'Neutral', exact: true }).click()
        await page.waitForFunction(() => window.__universalRuntime.rooms.at(-1).last.mechanisms.find(m => m.id === 'probe-transport').departureReady)
      }
    }
    const room = await page.evaluate(() => window.__universalRuntime.rooms.at(-1)), phases = room.transports['probe-transport']
    assert.deepEqual(room.document, document); assert.ok(phases.docked && phases.neutral && phases.ready && phases.moving, 'The compiled runtime observes docked, neutral, ready and moving states.')
    if (name.includes('blocked')) assert.ok(phases.blocked)
    else if (!elevator) assert.ok(phases.reboard)
    if (e.definitionVersion === 2) { const m = phases.moving.mechanisms.find(m => m.id === e.id); assert.ok(Math.abs(m.activationBounds.y - (m.y - 128)) < 1e-8); assert.ok(Math.abs(m.activationBounds.width - e.width * 32) < 1e-8) }
    result.transportProbes.push({ name, room }); await dialog.getByRole('button', { name: /^Return to editor/ }).click()
  }
  // These authoring documents exercise minimum, overlap and world-camera cues through the actual runtime.
  const reach = structuredClone(d), originals = reach.entities.filter(e => ['slideZone', 'fallZone'].includes(e.kind))
  reach.entities = reach.entities.filter(e => ['playerSpawn', 'goal', 'checkpoint'].includes(e.kind))
  for (const [id, x] of [['minimum-first', 2], ['minimum-second', 5], ['minimum-third', 8], ['overlap-other', 8]]) {
    const e = structuredClone(originals.find(e => e.kind === 'slideZone')); Object.assign(e, { id, x, y: 21, width: 2, height: 1 }); reach.entities.push(e)
  }
  const fall = structuredClone(originals.find(e => e.kind === 'fallZone')); Object.assign(fall, { id: 'minimum-fall', x: 12, y: 21, width: 1, height: 1 }); reach.entities.push(fall)
  const large = structuredClone(originals.find(e => e.kind === 'slideZone')); Object.assign(large, { id: 'large-reach', x: 16, y: 0, width: 36, height: 22 }); reach.entities.push(large)
  if (scene === 'glowworm-cave') {
    reach.entities.push({ id: 'darkness-headlamp', kind: 'headlamp', definitionVersion: COMPONENTS.headlamp.version, x: 0, y: 0, width: 64, height: 24, rotation: 0, parameters: componentDefaults('headlamp'), binding: 'darkness-audio', activation: { x: 0, y: 0, width: 64, height: 24 }, track: [] })
    reach.channels.push({ id: 'darkness-audio', source: 'audioPulse', fallback: 'pulse' })
  }
  reach.channels = reach.channels.filter(c => reach.entities.some(e => e.binding === c.id))
  reach.links = []; reach.title += ' · reach geometry probe'
  const document = parseLevelV2(reach); await importDocument(page, await archive(`${scene}-reach-geometry`, document), document)
  result.screenshots.push(await screenshot(page, `${prefix}-reach-geometry-editor`)); const dialog = await openPlayer(page)
  result.screenshots.push(await playerScreenshot(page, `${prefix}-minimum-reaches-play`))
  await page.locator('dialog[open] canvas').focus(); await moveUntil(page, 'd', () => window.__universalRuntime.rooms.at(-1).last.player.x > 20 * 32)
  result.screenshots.push(await playerScreenshot(page, `${prefix}-large-reach-camera`))
  const controls = dialog.locator('[data-sensor-source="tiltX"]'); await controls.getByRole('button', { name: 'Neutral', exact: true }).click(); await frames(page, 30)
  await hold(page, controls.getByRole('button', { name: /Tilt right/ }), () => window.__universalRuntime.rooms.at(-1).last.cavern?.slideOwnerId === 'large-reach' && window.__universalRuntime.rooms.at(-1).last.cavern.slideDriveDirection === 1, async () => result.screenshots.push(await playerScreenshot(page, `${prefix}-large-reach-drive-right`)))
  result.reachRuntime = await page.evaluate(() => window.__universalRuntime.rooms.at(-1)); result.reachDarkness = scene === 'glowworm-cave'; await dialog.getByRole('button', { name: /^Return to editor/ }).click()
}

async function prepareReachBaseline(directory) {
  const base = 'a4adbad4', folder = join(directory, 'reach-baseline'), modules = ['paper-journey.ts', 'paper-hazards.ts', 'themed-traversal.ts']
  const dependencies = ['art/paper-pack.generated.ts', 'art/paper-atlas.ts', 'editor/core/spike-attachment.ts', 'desktop-playtest/paper-prefabs.ts', 'art/alpine-pack.ts', 'art/gouache-pack.ts', 'art/round-door-pack.ts']
  await mkdir(folder, { recursive: true }); const moduleHashes = {}, dependencyHashes = {}
  for (const file of modules) {
    const path = `apps/web/src/art/${file}`, original = execFileSync('git', ['show', `${base}:${path}`], { cwd: root, encoding: 'utf8' })
    moduleHashes[path] = sha(original)
    const rewritten = original.replace(/(from\s+['"])(\.[^'"]+)(['"])/g, (_, start, target, end) => {
      const resolved = resolve(dirname(join(root, path)), target), name = relative(join(webRoot, 'src/art'), resolved)
      return start + (modules.some(file => file.replace('.ts', '') === name) ? '/@fs' + join(folder, name + '.ts') : '/src/' + relative(join(webRoot, 'src'), resolved)) + end
    })
    await writeFile(join(folder, file), rewritten)
  }
  for (const file of dependencies) {
    const path = `apps/web/src/${file}`, original = execFileSync('git', ['show', `${base}:${path}`], { cwd: root }), current = await readFile(join(root, path))
    assert.deepEqual(current, original, `Baseline dependency ${path} is unchanged.`); dependencyHashes[path] = sha(current)
  }
  const camera = { width: 2048, height: 768, x: 0, y: 0, scale: 1 }, spawn = transports.entities.find(e => e.kind === 'playerSpawn')
  const runtime = { phase: 'playing', paused: false, player: { x: (spawn.x + .5) * 32, y: (spawn.y + .5) * 32, velocityX: 0, velocityY: 0, grounded: true }, cavern: { sliding: false, slideOwnerId: null, slideDriveDirection: 0, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] }, alpine: null, inputs: [], elapsedSeconds: 0 }
  const html = `<!doctype html><html><body style="margin:0;background:#f0e6d2"><canvas id="reach" width="2048" height="768"></canvas><script type="module">
    import { drawPaperJourney as beforeJourney } from ${JSON.stringify('/@fs' + join(folder, 'paper-journey.ts'))};
    import { drawPaperHazard as beforeHazard } from ${JSON.stringify('/@fs' + join(folder, 'paper-hazards.ts'))};
    import { drawPaperJourney as afterJourney } from '/src/art/paper-journey.ts';
    import { drawPaperHazard as afterHazard } from '/src/art/paper-hazards.ts';
    const fixture = ${JSON.stringify(transports)}, runtime = ${JSON.stringify(runtime)}, c = document.querySelector('canvas').getContext('2d'), view = {left:0,top:0,right:2048,bottom:768};
    window.paintReachComparison = variant => { c.clearRect(0,0,2048,768); c.fillStyle='#f0e6d2'; c.fillRect(0,0,2048,768); for(const e of fixture.entities.filter(e=>['slideZone','fallZone'].includes(e.kind))) { (variant==='before'?beforeJourney:afterJourney)(c,e,view,{runtime}); (variant==='before'?beforeHazard:afterHazard)(c,e,view,{runtime}); } window.reachComparisonReady=variant; };
    window.paintReachComparison('before');
    </script></body></html>`
  return { html, report: { baseCommit: execFileSync('git', ['rev-parse', base], { cwd: root, encoding: 'utf8' }).trim(), moduleHashes, unchangedDependencyHashes: dependencyHashes, fixtureSha256: sha(canonicalJson(transports)), camera, runtime,
    boundary: 'Actual frozen base-main Paper journey/hazard painters versus current painters. Same unmodified transport fixture rectangles, neutral runtime and Canvas viewport. Imports are rewritten only for isolated loading; all reused runtime dependencies are byte-identical to base. This controlled painter comparison is separate from the full gameplay captures.' } }
}
async function captureReachComparison(browser, prepared) {
  const page = await browser.newPage({ viewport: { width: 2048, height: 768 }, deviceScaleFactor: 1 })
  try {
    await page.goto(origin + '/__reach-comparison.html'); await page.waitForFunction(() => window.reachComparisonReady === 'before')
    const before = join(evidence, 'paper-reach-before-a4adbad4.png'), after = join(evidence, 'paper-reach-after.png')
    await page.locator('canvas').screenshot({ path: before }); await page.evaluate(() => window.paintReachComparison('after')); await frames(page)
    await page.locator('canvas').screenshot({ path: after }); return { ...prepared.report, before: relative(root, before), after: relative(root, after) }
  } finally { await page.close() }
}

async function runScene(browserName, browser, entry) {
  const d = scope === 'transport-reaches' ? sceneDocument(transports, entry.document) : parseLevelV2(entry.document), scene = sceneName(d), result = { browser: browserName, scene, status: 'running', components: [], screenshots: [] }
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
    if (scope === 'transport-reaches') {
      await transportReachChecks(page, d, result)
      result.rendering = await page.evaluate(() => window.__universalObservation)
      assert.ok(result.rendering.playerDraws)
      if (d.assetPackId === 'paper-theatre-v1') assert.ok(result.rendering.editorPaperDraws && result.rendering.playerPaperDraws, 'Paper vector sprites are rasterized to Canvas and actually drawn in both editor and player.')
      if (d.assetPackId !== 'paper-theatre-v1') {
        const rolePrefix = d.themeId === 'alpine-rain' ? 'rain-' : d.themeId === 'round-door-volcanic' ? 'volcanic-' : ''
        for (const part of ['left', 'middle', 'right', 'dock']) { const role = `${rolePrefix}shared-ferry-${part}`; assert.ok(result.rendering.editorFerries[role], `Editor actually draws ${role}`); assert.ok(result.rendering.playerFerries[role], `Player actually draws ${role}`) }
        for (const cap of ['left', 'right']) assert.deepEqual(Object.keys(result.rendering.editorFerries[`${rolePrefix}shared-ferry-${cap}`].sizes), ['24x28'])
        for (const size of ['16x28', '208x28']) assert.ok(result.rendering.editorFerries[`${rolePrefix}shared-ferry-middle`].sizes[size], `Actual fixed-cap middle draws ${size}`)
      }
      assert.deepEqual(errors, []); assert.deepEqual(blocked, []); assert.deepEqual(assetFailures, [])
      result.layoutWarnings = layoutWarnings; result.status = 'passed'; return
    }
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
      if (kind === 'slideZone') assert.deepEqual(e.parameters, { speed: 360 })
      await selectEntity(page, e); if (d.themeId) assert.equal(await page.locator('.inspector-title svg').getAttribute('data-theme-icon'), d.themeId)
      let configured = false
      if (kind === 'slideZone') {
        assert.equal(await page.getByRole('combobox', { name: 'Slide direction', exact: true }).count(), 0)
        assert.equal(await page.getByRole('button', { name: 'Upgrade slide controls', exact: true }).count(), 0)
        await page.getByRole('spinbutton', { name: 'Slide speed', exact: true }).scrollIntoViewIfNeeded()
        await frames(page)
        result.screenshots.push(await screenshot(page, `${browserName}-${scene}-slide-details`))
      }
      const number = page.locator('.selected-properties .inspector-section').filter({ has: page.getByRole('heading', { name: 'Behaviour', exact: true }) }).locator('input[type="number"]').first()
      if (await number.count()) {
        const value = Number(await number.inputValue()), next = value < Number(await number.getAttribute('max')) ? value + 1 : value - 1
        await number.fill(String(next)); await number.press('Enter'); configured = true; assert.notDeepEqual((await exportDocument(page)).entities.find(item => item.id === e.id).parameters, e.parameters)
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
      await page.keyboard.press('Escape'); result.components.push({ kind, version: e.definitionVersion, searched: true, placed: true, detailsIcon: true, configured, configuration: configured ? 'numeric Behaviour edit and exact Undo' : 'no numeric Behaviour field exposed for this fixed kind', dragged: true, copied: true, exactUndo: true })
    }
    await search.fill(''); await selectEntity(page, d.entities.find(e => e.kind === 'compassBridge')); result.screenshots.push(await screenshot(page, `${browserName}-${scene}-editor`))
    const themeToggle = page.getByRole('button', { name: /^Theme and scene/ }); if (await themeToggle.getAttribute('aria-expanded') === 'false') await themeToggle.click()
    const target = d.assetPackId === 'round-door-gouache-v1' ? 'glowworm-gouache-v1' : 'round-door-gouache-v1'
    await selectPaperOption(palette.getByLabel('Theme', { exact: true }), target); await page.getByRole('button', { name: 'Apply theme change', exact: true }).click()
    const converted = await exportDocument(page); assert.deepEqual(converted.entities, d.entities); assert.deepEqual(converted.channels, d.channels)
    await history.getByRole('button', { name: /Undo/ }).click(); assert.deepEqual(await exportDocument(page), d); result.themeSwitch = { target, componentsPreserved: true, exactUndo: true }
    await runtimeObserver(page); let dialog = await openPlayer(page)
    await dialog.locator('[data-sensor-source="tiltX"]').getByRole('button', { name: 'Neutral', exact: true }).click(); await frames(page, 30)
    await hold(page, dialog.getByRole('button', { name: /Tilt right/ }), () => !!window.__universalRuntime.rooms.at(-1).drives['1'], async () => result.screenshots.push(await playerScreenshot(page, `${browserName}-${scene}-slide-right`)))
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
  } catch (error) { result.status = 'failed'; result.error = error.message; result.errorStack = error.stack; result.errors = errors; result.layoutWarnings = layoutWarnings; result.blockedRequests = blocked; result.assetFailures = assetFailures; try { result.observedRuntime = await page.evaluate(() => window.__universalRuntime?.rooms); result.screenshots.push(await screenshot(page, `${browserName}-${scene}-failure`)) } catch { /* Keep the original failure if diagnostic capture is also unavailable. */ } }
  finally { await context.close(); report.results.push(result); await save(); console.log(`${browserName} ${scene}: ${result.status}${result.error ? ' · ' + result.error : ''}`) }
}
try {
  await mkdir(evidence, { recursive: true }); report.sourceSha256 = await hashes(); temporaryDirectory = await mkdtemp(join(tmpdir(), 'universal-components-browser-'))
  const baseline = scope === 'transport-reaches' && selected.some(entry => entry.document.assetPackId === 'paper-theatre-v1') ? await prepareReachBaseline(temporaryDirectory) : null
  if (scope === 'transport-reaches' && !baseline) report.reachComparison = { status: 'not-applicable', reason: 'Historical Paper painter comparison is retained in earlier evidence; this Web matrix contains only available retained themes.' }
  server = await createServer({ root: webRoot, configLoader: 'runner', envDir: false, logLevel: 'error', define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) }, cacheDir: join(temporaryDirectory, '.vite-cache'), plugins: baseline ? [{ name: 'isolated-reach-comparison', configureServer(vite) { vite.middlewares.use((request, response, next) => { if (request.url?.split('?')[0] !== '/__reach-comparison.html') return next(); response.setHeader('Content-Type', 'text/html'); response.end(baseline.html) }) } }] : [], server: { host: '127.0.0.1', port: 0, watch: null, fs: { allow: [root, temporaryDirectory] } } })
  await server.listen(); origin = 'http://127.0.0.1:' + server.httpServer.address().port; report.viteOrigin = origin; await save()
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    const browser = await type.launch({ headless: true }); try { if (baseline && name === 'chromium') report.reachComparison = await captureReachComparison(browser, baseline); for (const entry of selected) await runScene(name, browser, entry) } finally { await browser.close() }
  }
  report.sourceSha256After = await hashes(); assert.deepEqual(report.sourceSha256After, report.sourceSha256, 'Tested source and runtime bytes remain unchanged during both browser runs.')
  report.failureCount = report.results.filter(r => r.status !== 'passed').length; report.status = report.failureCount ? 'failed' : 'passed'; if (report.failureCount) process.exitCode = 1
} catch (error) { report.status = 'failed'; report.harnessError = error.message; process.exitCode = 1 }
finally { report.finishedAt = new Date().toISOString(); await save(); await server?.close(); if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true }) }
