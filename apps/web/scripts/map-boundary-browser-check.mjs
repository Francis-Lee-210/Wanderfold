import assert from 'node:assert/strict'
import { blankMap, boundaryMap, component, denseByteMap, expectedWindow, foldingMap, paintedCropMap } from './map-browser-fixtures.mjs'
import { applyWindow, assertUnchanged, cancelWindow, clickCell, dragHandle, exportMap, fitView, historyState, inspector, isMain, playToGoal, redo, runSuite, saveAndReload, stageWindow, timed, twoFrames, undo, viewState, writeJson } from './map-browser-utils.mjs'

async function proposed(page) {
  const read = async label => Number(await page.getByLabel(label, { exact: true }).inputValue())
  return { originX: await read('Boundary left'), originY: await read('Boundary top'), width: await read('Map columns'), height: await read('Map rows') }
}
async function singleUndoRedo(ctx, original, resized) {
  const { page } = ctx
  assert.deepEqual(await exportMap(page, ctx.path('resized.v2.json')), resized)
  assert.equal(await undo(page).getAttribute('title'), 'Resize map')
  await undo(page).click(); assert.deepEqual(await exportMap(page, ctx.path('undo.v2.json')), original)
  assert.equal(await undo(page).isDisabled(), true, 'One undo returned to the initial fixture; there was one committed resize')
  assert.equal(await redo(page).isEnabled(), true)
  await redo(page).click(); assert.deepEqual(await exportMap(page, ctx.path('redo.v2.json')), resized)
  assert.equal(await redo(page).isDisabled(), true)
  ctx.result.singleUndoRedo = true
}
async function selectSceneEntity(page, name) {
  const list = inspector(page).locator('.entity-list')
  if (!await list.evaluate(node => node.open)) await list.locator('summary').click()
  await list.getByRole('button', { name: new RegExp(name) }).click()
  await inspector(page).getByRole('heading', { name, exact: true }).waitFor()
}
const edges = [
  ['top-left', -1, -1], ['top', 0, -1], ['top-right', 1, -1], ['left', -1, 0],
  ['right', 1, 0], ['bottom-left', -1, 1], ['bottom', 0, 1], ['bottom-right', 1, 1],
]
function adjust(target, edge, dx, dy) {
  return { originX: target.originX + (edge.includes('left') ? dx : 0), originY: target.originY + (edge.includes('top') ? dy : 0), width: target.width + (edge.includes('right') ? dx : 0) - (edge.includes('left') ? dx : 0), height: target.height + (edge.includes('bottom') ? dy : 0) - (edge.includes('top') ? dy : 0) }
}

export function boundaryScenarios() {
  return [
    {
      name: 'left-top-atomic-translation', fixture: boundaryMap,
      async run(ctx) {
        const { page, source, result } = ctx
        await selectSceneEntity(page, 'Sway ferry')
        await page.getByRole('button', { name: 'Zoom out', exact: true }).click()
        const box = await page.getByLabel('Level map canvas', { exact: true }).boundingBox()
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.wheel(-27, 19); await twoFrames(page)
        const camera = await viewState(page), before = await historyState(page)
        await page.getByLabel('Add space cells', { exact: true }).fill('4')
        await page.getByRole('button', { name: 'Add left', exact: true }).click()
        await page.getByLabel('Add space cells', { exact: true }).fill('3')
        await page.getByRole('button', { name: 'Add top', exact: true }).click()
        const target = { originX: -4, originY: -3, width: 68, height: 51 }
        assert.deepEqual(await proposed(page), target)
        await assertUnchanged(page, source, before, 'Left/top staged expansion')
        assert.deepEqual(await viewState(page), camera)
        await page.screenshot({ path: ctx.path('left-top-preview.png'), fullPage: true })
        const expected = expectedWindow(source, target)
        await timed(result, 'apply', () => applyWindow(page))
        await inspector(page).getByRole('heading', { name: 'Sway ferry', exact: true }).waitFor()
        assert.equal(await page.getByLabel('Column', { exact: true }).inputValue(), '14')
        assert.equal(await page.getByLabel('Row', { exact: true }).inputValue(), '13')
        await singleUndoRedo(ctx, source, expected)
        assert.deepEqual(expected.links, source.links); assert.deepEqual(expected.channels, source.channels)
        await timed(result, 'fixtureSaveAndReload', () => saveAndReload(ctx, expected))
        await timed(result, 'rebasedKeyboardGoal', () => playToGoal(ctx, expected))
        result.preserved = ['terrain', 'rear decorations', 'front decorations', 'anchors', 'all track points', 'activation rectangles', 'IDs', 'bindings', 'parameters', 'link order', 'selected entity during preview/apply', 'camera during preview']
      },
    },
    {
      name: 'fit-complete-content', fixture: boundaryMap,
      async run(ctx) {
        const { page, source, result } = ctx, before = await historyState(page)
        await page.getByLabel('Fit margin', { exact: true }).fill('2')
        await page.getByRole('button', { name: 'Fit to content', exact: true }).click()
        // Explicit fixture bounds: elevator boarding top=3, body left=5,
        // far-route terrain right=63 and bottom=46, plus two tiles per side.
        const target = { originX: 3, originY: 1, width: 62, height: 47 }
        assert.deepEqual(await proposed(page), target)
        assert.equal(await page.getByRole('button', { name: 'Apply resize', exact: true }).isEnabled(), true)
        await assertUnchanged(page, source, before, 'Fit preview')
        await page.screenshot({ path: ctx.path('fit-preview.png'), fullPage: true })
        await applyWindow(page)
        assert.equal(await page.getByRole('dialog', { name: 'Remove painted cells?', exact: true }).count(), 0)
        await singleUndoRedo(ctx, source, expectedWindow(source, target))
        result.expectedFit = target
      },
    },
    {
      name: 'fit-folding-sweep', fixture: foldingMap,
      async run(ctx) {
        const { page, source } = ctx, before = await historyState(page)
        await page.getByLabel('Fit margin', { exact: true }).fill('0')
        await page.getByRole('button', { name: 'Fit to content', exact: true }).click()
        assert.deepEqual(await proposed(page), { originX: 40, originY: 26, width: 16, height: 12 }, 'Upright swing begins four cells above the horizontal bridge')
        await page.screenshot({ path: ctx.path('fold-swing-fit.png'), fullPage: true })
        await cancelWindow(page); await assertUnchanged(page, source, before, 'Cancelled folding fit')
      },
    },
    {
      name: 'same-size-origin-translation', fixture: boundaryMap,
      async run(ctx) {
        const { page, source } = ctx, before = await historyState(page)
        const target = { originX: -1, originY: -1, width: 64, height: 48 }
        await stageWindow(page, target); await assertUnchanged(page, source, before, 'Equal-size shifted preview')
        await applyWindow(page); await singleUndoRedo(ctx, source, expectedWindow(source, target))
      },
    },
    {
      name: 'eight-pointer-and-keyboard-handles',
      fixture: contracts => { const document = blankMap(contracts); document.entities = [component(contracts, 'checkpoint', 'handle-selection', 8, 8)]; return document },
      async run(ctx) {
        const { page, source, result } = ctx
        await fitView(page, source)
        await page.getByRole('button', { name: 'Select tool', exact: true }).click(); await clickCell(page, 8, 8)
        await page.getByRole('button', { name: 'Zoom out', exact: true }).click(); await page.getByRole('button', { name: 'Zoom out', exact: true }).click(); await twoFrames(page)
        const camera = await viewState(page), before = await historyState(page), original = { originX: 0, originY: 0, width: 32, height: 18 }
        await page.locator('.stage-heading').getByRole('button', { name: 'Adjust map size', exact: true }).click()
        assert.equal(await page.getByRole('button', { name: /^Resize .* boundary$/ }).count(), 8)
        let target = original
        for (const [edge, dx, dy] of edges) {
          await dragHandle(page, edge, dx * 1.35, dy * 1.35)
          target = adjust(target, edge, dx, dy)
          assert.deepEqual(await proposed(page), target, `${edge}: real pointer movement snaps to one grid cell`)
        }
        await assertUnchanged(page, source, before, 'Eight handle previews'); assert.deepEqual(await viewState(page), camera)
        await page.screenshot({ path: ctx.path('all-pointer-handles.png'), fullPage: true }); await cancelWindow(page)
        await page.locator('.stage-heading').getByRole('button', { name: 'Adjust map size', exact: true }).click(); target = original
        for (const [edge, dx, dy] of edges) {
          const handle = page.getByRole('button', { name: `Resize ${edge} boundary`, exact: true }); await handle.focus()
          if (dx) await page.keyboard.press(dx < 0 ? 'ArrowLeft' : 'ArrowRight')
          if (dy) await page.keyboard.press(dy < 0 ? 'ArrowUp' : 'ArrowDown')
          target = adjust(target, edge, dx, dy); assert.deepEqual(await proposed(page), target)
        }
        const left = page.getByRole('button', { name: 'Resize left boundary', exact: true }); await left.focus(); await page.keyboard.press('Shift+ArrowLeft')
        target = adjust(target, 'left', -10, 0); assert.deepEqual(await proposed(page), target)
        await page.keyboard.press('Escape'); await assertUnchanged(page, source, before, 'Keyboard Escape cancellation')
        assert.deepEqual(await viewState(page), camera)
        await page.locator('.stage-heading').getByRole('button', { name: 'Adjust map size', exact: true }).click()
        await dragHandle(page, 'left', -2.4, 0, { cancel: true }); await assertUnchanged(page, source, before, 'Escape during captured pointer drag'); await cancelWindow(page)
        await page.locator('.stage-heading').getByRole('button', { name: 'Adjust map size', exact: true }).click()
        await dragHandle(page, 'left', -2.4, 0); await dragHandle(page, 'top', 0, -1.4)
        const applied = { originX: -2, originY: -1, width: 34, height: 19 }
        assert.deepEqual(await proposed(page), applied)
        await applyWindow(page); await singleUndoRedo(ctx, source, expectedWindow(source, applied))
        result.pointerHandles = edges.map(([edge]) => edge); result.keyboardHandles = [...result.pointerHandles]
        result.keyboardStep = { arrows: 1, shiftArrows: 10 }; result.cameraUnchangedDuringPreview = true
        result.manualRemaining = 'OS-level focus loss/pointer cancellation from hardware is outside this synthetic desktop pointer run.'
      },
    },
    {
      name: 'structural-crop-blockers', fixture: boundaryMap,
      async run(ctx) {
        const { page, source, result } = ctx, before = await historyState(page)
        await stageWindow(page, { originX: 2, originY: 28, width: 56, height: 18 })
        for (const text of ['Folding bridge swing exceeds proposed bounds', 'Movement track footprint exceeds proposed bounds', 'Travelling activation area exceeds proposed bounds']) await inspector(page).getByText(new RegExp(text)).first().waitFor()
        assert.equal(await page.getByRole('button', { name: 'Apply resize', exact: true }).isDisabled(), true)
        await assertUnchanged(page, source, before, 'Structural crop blocked')
        await page.screenshot({ path: ctx.path('structural-blockers.png'), fullPage: true })
        await page.getByRole('button', { name: 'Select Folding bridge', exact: true }).click()
        await inspector(page).getByRole('heading', { name: 'Folding bridge', exact: true }).waitFor()
        assert.deepEqual(await exportMap(page), source)
        await cancelWindow(page); result.blockers = ['folding swing', 'full movement footprint', 'travelling boarding area']
      },
    },
    {
      name: 'paint-loss-confirmation', fixture: paintedCropMap,
      async run(ctx) {
        const { page, source } = ctx, before = await historyState(page), target = { originX: 2, originY: 2, width: 16, height: 12 }
        await stageWindow(page, target); await applyWindow(page)
        const dialog = page.getByRole('dialog', { name: 'Remove painted cells?', exact: true })
        await dialog.waitFor()
        for (const text of ['Terrain cells removed: 1', 'Rear decoration cells removed: 1', 'Front decoration cells removed: 1']) await dialog.getByText(text, { exact: true }).waitFor()
        await page.screenshot({ path: ctx.path('paint-loss-dialog.png'), fullPage: true })
        await dialog.getByRole('button', { name: 'Keep map', exact: true }).click()
        await assertUnchanged(page, source, before, 'Dismissed paint-loss confirmation')
        await applyWindow(page); await dialog.getByRole('button', { name: 'Confirm resize', exact: true }).click()
        await singleUndoRedo(ctx, source, expectedWindow(source, target))
      },
    },
    {
      name: 'empty-fit-noop-invalid-and-stale', fixture: contracts => blankMap(contracts),
      async run(ctx) {
        const { page, source, result } = ctx, before = await historyState(page)
        await page.getByLabel('Fit margin', { exact: true }).fill('2'); await page.getByRole('button', { name: 'Fit to content', exact: true }).click()
        assert.deepEqual(await proposed(page), { originX: -2, originY: -2, width: 20, height: 16 })
        await cancelWindow(page); await assertUnchanged(page, source, before, 'Empty fit cancelled')
        await stageWindow(page, { originX: 0, originY: 0, width: 32, height: 18 }); await applyWindow(page)
        await assertUnchanged(page, source, before, 'True no-op apply')
        for (const [target, error] of [[{ originX: '', originY: 0, width: 32, height: 18 }, /safe whole-number/], [{ originX: 0, originY: 0, width: 1365, height: 1024 }, /16,384/], [{ originX: Number.MAX_SAFE_INTEGER, originY: 0, width: 32, height: 18 }, /safe whole-number/]]) {
          await stageWindow(page, target); await page.getByRole('alert').filter({ hasText: error }).first().waitFor()
          assert.equal(await page.getByRole('button', { name: 'Apply resize', exact: true }).isDisabled(), true)
          await cancelWindow(page); await assertUnchanged(page, source, before, 'Invalid boundary rejected')
        }
        const target = { originX: 0, originY: 0, width: 40, height: 24 }; await stageWindow(page, target)
        await page.getByLabel('Level title', { exact: true }).fill('Later fictional revision'); await page.getByLabel('Level title', { exact: true }).press('Tab')
        const changed = { ...source, title: 'Later fictional revision' }, changedHistory = await historyState(page)
        await applyWindow(page); await page.getByRole('alert').filter({ hasText: /map changed after this preview/ }).first().waitFor()
        await assertUnchanged(page, changed, changedHistory, 'First apply refreshes a stale preview')
        await applyWindow(page); assert.deepEqual(await exportMap(page), expectedWindow(changed, target))
        await undo(page).click(); assert.deepEqual(await exportMap(page), changed, 'One undo removes only the resize after the independent title edit')
        result.invalidNoopCancelHistory = 'unchanged'; result.staleRevision = 're-analysis and explicit second Apply'
      },
    },
    {
      name: 'byte-preflight-and-stale-budget', fixture: contracts => denseByteMap(contracts, 1236),
      async run(ctx) {
        const { page, source, contracts, result } = ctx, target = { originX: 0, originY: 0, width: 1365, height: 12 }
        await stageWindow(page, target)
        assert.equal(await page.getByRole('button', { name: 'Apply resize', exact: true }).isEnabled(), true)
        await page.getByLabel('Level title', { exact: true }).fill('界'.repeat(80)); await page.getByLabel('Level title', { exact: true }).press('Tab')
        const changed = { ...source, title: '界'.repeat(80) }, before = await historyState(page)
        const bytes = Buffer.byteLength(contracts.canonicalJson(expectedWindow(changed, target)))
        assert.ok(bytes > contracts.V2_LIMITS.bytes)
        await applyWindow(page); await page.getByRole('alert').filter({ hasText: /512 KiB/ }).first().waitFor()
        assert.equal(await page.getByRole('button', { name: 'Apply resize', exact: true }).isDisabled(), true)
        await assertUnchanged(page, changed, before, 'Stale content overflow rejected')
        await cancelWindow(page); await stageWindow(page, target)
        await page.getByRole('alert').filter({ hasText: /512 KiB/ }).first().waitFor()
        await assertUnchanged(page, changed, before, 'Fresh byte-overflow preview rejected')
        await writeJson(ctx.path('rejected-proposal.json'), { target, canonicalBytes: bytes, cellCount: target.width * target.height })
        await page.screenshot({ path: ctx.path('byte-preflight-rejection.png'), fullPage: true })
        result.canonicalBytes = bytes; result.cellBudgetValid = true
      },
    },
  ]
}
export async function runBoundaryBrowserChecks() {
  return runSuite('734-w07-map-boundary', boundaryScenarios().map(scenario => ({ ...scenario, preserveLegacyMovingShore: true, async run(ctx) {
    const panel = inspector(ctx.page).locator('.resize-panel'); if (!await panel.evaluate(node => node.open)) await panel.locator(':scope > summary').click()
    const advanced = panel.locator('.resize-advanced'); if (!await advanced.evaluate(node => node.open)) await advanced.locator(':scope > summary').click()
    await scenario.run(ctx)
  } })), [
    'apps/web/src/editor/core/editor-model.ts', 'apps/web/src/editor/core/resize-analysis.ts',
    'apps/web/src/editor/Workshop.tsx', 'apps/web/src/editor/view/Inspector.tsx',
    'apps/web/src/editor/view/BoundaryHandles.tsx', 'apps/web/src/editor/view/MapCanvas.tsx',
    'apps/web/src/projects/ProjectEditor.tsx',
  ])
}
if (isMain(import.meta.url)) { const report = await runBoundaryBrowserChecks(); if (report.status !== 'passed') process.exitCode = 1 }
