import assert from 'node:assert/strict'
import { blankMap, component } from './map-browser-fixtures.mjs'
import { canvas, clickCell, exportMap, importMap, inspector, isMain, runSuite, twoFrames, undo, redo, viewState } from './map-browser-utils.mjs'

function geometryMap(contracts, kind = 'railPlatform') {
  const document = blankMap(contracts, 64, 48, `Geometry · ${kind}`), definition = contracts.COMPONENTS[kind]
  const source = definition.sources[0], binding = source ? 'geometry-input' : null
  if (source) document.channels = [{ id: binding, source, fallback: contracts.CHANNELS[source].fallback }]
  document.entities = [component(contracts, kind, 'geometry', 8, 12, { binding, height: kind === 'flameVent' ? 1 : Math.min(definition.height[2], 32), activation: source && !contracts.isMovingMarkedShore({ kind, definitionVersion: definition.version }) && !contracts.isWindFieldControl({ kind, definitionVersion: definition.version }) ? { x: 2, y: 2, width: 3, height: 2 } : null,
    track: definition.track === 'none' ? [] : definition.track === 'horizontal' ? [{ x: 8, y: 12 }, { x: 20, y: 12 }, { x: 28, y: 12 }] : [{ x: 8, y: 12 }, { x: 8, y: 20 }, { x: 8, y: 28 }] })]
  return contracts.parseLevelV2(document)
}
async function select(page) {
  await page.getByRole('button', { name: 'Select tool', exact: true }).click(); await clickCell(page, 8, 12)
  await page.getByRole('button', { name: 'Resize component right', exact: true }).waitFor()
}
async function drag(page, label, dx, dy, { cancel = false, camera = false } = {}) {
  const handle = page.getByRole('button', { name: label, exact: true }), box = await handle.boundingBox(), view = await viewState(page)
  assert.ok(box && box.width >= 24 && box.height >= 24)
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y); await page.mouse.down()
  await page.mouse.move(x + dx * 32 * view.scale, y + dy * 32 * view.scale, { steps: 4 })
  if (camera) { await page.mouse.wheel(30, 40); await twoFrames(page); assert.deepEqual(await viewState(page), view, 'Pointer geometry gesture freezes camera') }
  if (cancel) await page.keyboard.press('Escape')
  await page.mouse.up(); await twoFrames(page)
}
function axes(definition) { const w = definition.width[0] !== definition.width[1], h = definition.height[0] !== definition.height[1]; return w ? h ? 4 : 2 : h ? 2 : 0 }
export function geometryScenarios() {
  return [
    { name: 'catalogue-variable-axes', fixture: geometryMap, async run({ page, contracts, result }) {
      const kinds = contracts.COMPONENT_KINDS.filter(kind => axes(contracts.COMPONENTS[kind]))
      assert.equal(kinds.length, 23); result.kinds = []
      for (const kind of kinds) {
        const document = geometryMap(contracts, kind); await importMap(page, document, `${kind}.v2.json`); await twoFrames(page)
        await page.getByRole('button', { name: 'Select tool', exact: true }).click(); await clickCell(page, 8, 12)
        const handles = page.locator('.entity-geometry-handle'), sizes = page.getByRole('button', { name: /^Resize component / })
        assert.equal(await sizes.count(), axes(contracts.COMPONENTS[kind]), kind)
        assert.equal(await page.getByRole('button', { name: 'Move component', exact: true }).count(), 1, kind)
        assert.equal(await page.getByRole('button', { name: /^Resize component .*-/ }).count(), 0, `${kind}: no corner handles`)
        assert.equal(await page.getByRole('button', { name: /^Move track point / }).count(), document.entities[0].track.length, kind)
        const boxes = await handles.evaluateAll(nodes => nodes.map(node => { const rect = node.getBoundingClientRect(); return { width: rect.width, height: rect.height, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, hit: document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('button') === node } }))
        assert.ok(boxes.every(box => box.width >= 24 && box.height >= 24 && box.hit), `${kind}: every handle centre actually hits its button`)
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) assert.ok(Math.hypot(boxes[i].x - boxes[j].x, boxes[i].y - boxes[j].y) >= 31.9, `${kind}: 32px separation`)
        const edge = contracts.COMPONENTS[kind].width[0] !== contracts.COMPONENTS[kind].width[1] ? 'right' : 'bottom'
        const axis = edge === 'right' ? 'width' : 'height', value = document.entities[0][axis], max = contracts.COMPONENTS[kind][axis][1]
        await drag(page, `Resize component ${edge}`, edge === 'right' ? value === max ? -1 : 1 : 0, edge === 'bottom' ? value === max ? -1 : 1 : 0)
        const actual = await exportMap(page)
        assert.equal(actual.entities[0][axis], value + (value === max ? -1 : 1), `${kind}: actual pointer resize`)
        await undo(page).click(); assert.deepEqual(await exportMap(page), document, `${kind}: one Undo restores complete geometry`)
        await drag(page, 'Move component', 1, 1)
        const moved = (await exportMap(page)).entities[0], before = document.entities[0]
        assert.deepEqual(moved, { ...before, x: before.x + 1, y: before.y + 1, track: before.track.map(point => ({ x: point.x + 1, y: point.y + 1 })), activation: before.activation ? { ...before.activation, x: before.activation.x + 1, y: before.activation.y + 1 } : null }, `${kind}: move handle translates body, full route and manual Shore`)
        await undo(page).click(); assert.deepEqual(await exportMap(page), document, `${kind}: one Undo restores the whole move`)
        result.kinds.push({ kind, handles: boxes.length, sizeHandles: axes(contracts.COMPONENTS[kind]), moveHandles: 1, centreHit: true, pointerAndUndo: true, wholeMoveAndUndo: true })
      }
    } },
    { name: 'fixed-material-move-handle', fixture: contracts => geometryMap(contracts, 'playerSpawn'), async run({ page, source, result, path }) {
      await page.getByRole('button', { name: 'Select tool', exact: true }).click(); await clickCell(page, 8, 12)
      assert.equal(await page.getByRole('button', { name: /^Resize component / }).count(), 0)
      assert.equal(await page.locator('.entity-geometry-handle').count(), 1)
      await drag(page, 'Move component', 2, -1)
      assert.deepEqual((await exportMap(page)).entities[0], { ...source.entities[0], x: 10, y: 11 })
      await undo(page).click(); assert.deepEqual(await exportMap(page), source)
      await page.screenshot({ path: path('fixed-move-handle.png'), fullPage: true }); result.pointerMoveAndUndo = true
    } },
    ...[1370, 1280, 1024].map(width => ({ name: `rail-map-workflow-${width}`, fixture: geometryMap, async run({ page, source, result, path }) {
      await page.setViewportSize({ width, height: 1056 }); await twoFrames(page); await select(page)
      assert.equal(await inspector(page).locator('.resize-panel').evaluate(node => node.open), false)
      const advanced = inspector(page).locator('.resize-advanced'); assert.equal(await advanced.evaluate(node => node.open), false)
      const old = await exportMap(page)
      await drag(page, 'Move component', 1, 1, { cancel: true }); assert.deepEqual(await exportMap(page), old, 'Escape cancels a move without changing its route')
      await drag(page, 'Move component', 1, 1, { camera: true })
      assert.deepEqual((await exportMap(page)).entities[0].track, [{ x: 9, y: 13 }, { x: 21, y: 13 }, { x: 29, y: 13 }])
      await undo(page).click(); assert.deepEqual(await exportMap(page), old)
      const moveHandle = page.getByRole('button', { name: 'Move component', exact: true }); await moveHandle.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Shift+ArrowDown'); await page.keyboard.press('Enter')
      assert.deepEqual((await exportMap(page)).entities[0].track, [{ x: 9, y: 22 }, { x: 21, y: 22 }, { x: 29, y: 22 }])
      await moveHandle.focus(); await page.keyboard.press('Control+z'); assert.deepEqual(await exportMap(page), old, 'Common undo works from focused move handle')
      await drag(page, 'Resize component left', -1, 0, { cancel: true }); assert.deepEqual(await exportMap(page), old, 'Escape leaves document intact')
      await drag(page, 'Resize component left', -1, 0, { camera: true })
      let actual = await exportMap(page); assert.equal(actual.entities[0].x, 7); assert.equal(actual.entities[0].width, 4); assert.deepEqual(actual.entities[0].track, [{ x: 7, y: 12 }, { x: 20, y: 12 }, { x: 28, y: 12 }])
      await undo(page).click(); assert.deepEqual(await exportMap(page), old); await redo(page).click()
      await drag(page, 'Move track point 3 (end)', 2, 0)
      actual = await exportMap(page); assert.equal(actual.entities[0].track.length, 3); assert.equal(actual.entities[0].track[2].x, 30)
      const handle = page.getByRole('button', { name: 'Resize component right', exact: true }); await handle.focus(); await page.keyboard.press('ArrowRight')
      assert.deepEqual(await exportMap(page), actual, 'Arrow adjustment remains preview only')
      // Export focuses another control and intentionally cancels a keyboard proposal.
      await handle.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); actual = await exportMap(page); assert.equal(actual.entities[0].width, 5)
      await handle.focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Control+z'); assert.equal((await exportMap(page)).entities[0].width, 4, 'Common undo works from focused geometry handle')
      const beforeBoundary = await exportMap(page)
      await page.locator('.stage-heading').getByRole('button', { name: 'Adjust map size', exact: true }).click()
      assert.equal(await page.getByRole('button', { name: /^Resize .* boundary$/ }).count(), 8)
      assert.equal(await page.locator('.entity-geometry-handle').count(), 0, 'Geometry and boundary handles are mutually exclusive')
      assert.equal(await inspector(page).locator('.resize-panel').evaluate(node => node.open), false, 'Map entry does not expand technical properties')
      const boundary = page.getByRole('button', { name: 'Resize right boundary', exact: true }); await boundary.focus(); await page.keyboard.press('ArrowRight')
      await page.locator('.resize-canvas-actions').getByRole('button', { name: 'Cancel', exact: true }).click(); assert.deepEqual(await exportMap(page), beforeBoundary)
      await page.locator('.stage-heading').getByRole('button', { name: 'Adjust map size', exact: true }).click(); await boundary.focus(); await page.keyboard.press('ArrowRight'); await page.locator('.resize-canvas-actions').getByRole('button', { name: 'Apply', exact: true }).click()
      assert.equal((await exportMap(page)).dimensions.width, source.dimensions.width + 1)
      await undo(page).click(); assert.deepEqual(await exportMap(page), beforeBoundary)
      await page.screenshot({ path: path('geometry-workflow.png'), fullPage: true }); result.viewportWidth = width; result.pointerKeyboardMapAndUndo = true
    } })),
  ]
}
export async function runGeometryBrowserChecks() { return runSuite('734-editor-geometry', geometryScenarios(), ['apps/web/src/editor/core/editor-model.ts', 'apps/web/src/editor/core/entity-geometry.ts', 'apps/web/src/editor/view/EntityHandles.tsx', 'apps/web/src/editor/view/entity-handles.css', 'apps/web/src/editor/view/MapCanvas.tsx', 'apps/web/src/editor/view/Inspector.tsx', 'apps/web/src/editor/Workshop.tsx', 'apps/web/src/art/flame-vent.ts']) }
if (isMain(import.meta.url)) { const report = await runGeometryBrowserChecks(); if (report.status !== 'passed') process.exitCode = 1 }
