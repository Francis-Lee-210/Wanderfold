import assert from 'node:assert/strict'
import { blankMap, denseByteMap, expectedWindow, farEdgeMap } from './map-browser-fixtures.mjs'
import { assertUnchanged, cancelWindow, exportMap, fitView, focusCell, historyState, importMap, isMain, paintCell, playToGoal, runSuite, saveAndReload, stageWindow, timed, writeJson } from './map-browser-utils.mjs'

export function largeMapScenarios() {
  const scenarios = [[512, 32], [1024, 16], [16, 1024], [1365, 12]].map(([width, height]) => ({
    name: `${width}x${height}`,
    fixture: contracts => farEdgeMap(contracts, width, height),
    async run(ctx) {
      const { page, source, result, contracts } = ctx
      result.fit = await timed(result, 'fitWholeMap', () => fitView(page, source))
      assert.ok(result.fit.view.scale < .125)
      await page.getByText('Overview · zoom in for detail', { exact: true }).waitFor()
      const draws = await page.evaluate(() => window.__mapOverviewDraws)
      assert.ok(draws.some(image => image.width === width && image.height === height), 'Low zoom draws the cached whole-map overview canvas')
      result.overview = { actualDraws: draws, labelled: true }
      await page.screenshot({ path: ctx.path('whole-map-overview.png'), fullPage: true })
      const expected = structuredClone(source), y = height - 4
      await timed(result, 'focusFarEdge', () => focusCell(page, width - 5, y))
      await timed(result, 'paintThreeFarEdgeCells', async () => {
        await paintCell(page, 'terrain', 'Earth', width - 5, y); expected.terrain[y * width + width - 5] = 'solid'
        await paintCell(page, 'back', 'Cloud', width - 4, y); expected.decorations.back[y * width + width - 4] = 'cloud'
        await paintCell(page, 'front', 'Star', width - 3, y); expected.decorations.front[y * width + width - 3] = 'star'
      })
      contracts.parseLevelV2(expected, 'playable')
      assert.deepEqual(await exportMap(page, ctx.path('painted.v2.json')), expected, 'Far-edge pointer paint changes only the requested cells/layers')
      assert.match((await historyState(page)).sync, /unsaved (?:edits|changes)/i)
      await page.screenshot({ path: ctx.path('far-edge-detail.png'), fullPage: true })
      await timed(result, 'fixtureSaveAndReload', () => saveAndReload(ctx, expected))
      await timed(result, 'keyboardGoalCompletion', () => playToGoal(ctx, expected))
      result.exactArraysAfterExportAndReload = true
      result.cellCount = width * height
      result.canonicalBytes = Buffer.byteLength(contracts.canonicalJson(expected))
    },
  }))
  scenarios.push({
    name: 'invalid-resource-guards', fixture: contracts => blankMap(contracts),
    async run(ctx) {
      const { page, source, contracts, result } = ctx, before = await historyState(page)
      await stageWindow(page, { width: 1365, height: 1024 })
      await page.getByRole('alert').filter({ hasText: /16,384 total cells/ }).waitFor()
      assert.equal(await page.getByRole('button', { name: 'Apply resize', exact: true }).isDisabled(), true)
      await assertUnchanged(page, source, before, 'Over-area preview')
      await page.screenshot({ path: ctx.path('over-area-rejected.png'), fullPage: true }); await cancelWindow(page)
      const oversized = expectedWindow(denseByteMap(contracts), { originX: 0, originY: 0, width: 1365, height: 12 })
      assert.ok(1365 * 12 <= contracts.V2_LIMITS.cells)
      assert.ok(Buffer.byteLength(contracts.canonicalJson(oversized)) > contracts.V2_LIMITS.bytes)
      assert.ok(contracts.validateLevelV2(oversized).some(issue => issue.code === 'DOCUMENT_SIZE'))
      await writeJson(ctx.path('rejected-over-byte-budget.v2.json'), oversized)
      await importMap(page, oversized, 'over-byte-budget.v2.json')
      await page.getByRole('alert').filter({ hasText: /524288|512 KiB/ }).waitFor()
      await page.screenshot({ path: ctx.path('over-byte-rejected.png'), fullPage: true })
      await assertUnchanged(page, source, before, 'Over-byte import')
      result.rejections = { overArea: 'No document/history/recovery/dirty change', overBytes: 'Area-valid V2 input rejected without replacement', canonicalBytes: Buffer.byteLength(contracts.canonicalJson(oversized)) }
    },
  })
  return scenarios
}
export async function runLargeMapBrowserChecks() {
  return runSuite('734-w06-large-maps', largeMapScenarios().map(scenario => ({ ...scenario, preserveLegacyMovingShore: true })), [
    'packages/contracts/src/level-v2.ts', 'apps/web/src/editor/core/editor-model.ts',
    'apps/web/src/editor/view/viewport.ts', 'apps/web/src/editor/view/paper-renderer.ts',
    'apps/web/src/editor/view/map-overview.ts', 'apps/web/src/editor/view/MapCanvas.tsx',
    'apps/web/src/projects/ProjectEditor.tsx',
  ])
}
if (isMain(import.meta.url)) { const report = await runLargeMapBrowserChecks(); if (report.status !== 'passed') process.exitCode = 1 }
