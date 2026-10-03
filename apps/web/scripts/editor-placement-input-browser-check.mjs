import assert from 'node:assert/strict'
import { rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blankMap } from './map-browser-fixtures.mjs'
import { canvas, clickCell, exportMap, runSuite, twoFrames, viewState } from './map-browser-utils.mjs'

const phase = process.argv[2] ?? 'before'
const root = resolve(process.env.MAP_REPOSITORY_ROOT ?? fileURLToPath(new URL('../../..', import.meta.url)))
process.env.MAP_EVIDENCE_DIRECTORY ??= `${root}/docs/evidence/2026-10-01-issue87/materials/placement-input-${phase}`

async function prepare(page) {
  const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
  await palette.getByRole('searchbox', { name: 'Search palette', exact: true }).fill('Dangerous fall reach')
  const choice = palette.getByRole('button', { name: /^Dangerous fall reach/ })
  assert.equal(await choice.count(), 1)
  await choice.click()
  await page.getByRole('button', { name: 'Fit size to map', exact: true }).click()
  const height = page.getByLabel('Next height', { exact: true })
  assert.equal(await height.inputValue(), '18')
  await page.getByRole('button', { name: 'Fit map', exact: true }).click()
  await twoFrames(page)
  // Observe the production ghost's stroke only; arguments/state are unchanged.
  await page.evaluate(() => {
    window.__placementGhosts = []
    const original = CanvasRenderingContext2D.prototype.strokeRect
    CanvasRenderingContext2D.prototype.strokeRect = function (...args) {
      const dash = this.getLineDash()
      if (this.canvas.getAttribute('aria-label') === 'Level map canvas' && dash.length === 2 && Math.abs(dash[0] / dash[1] - 1.5) < .001) {
        window.__placementGhosts.push({ width: args[2] / 32, height: args[3] / 32 })
      }
      return original.apply(this, args)
    }
  })
  await height.fill('12')
  assert.equal(await height.evaluate(input => input === document.activeElement), true, 'The size field is still focused; no Tab/Enter/blur')
  return { choice, height }
}

const scenarios = ['click', 'palette-drag'].map(action => ({
  name: `${action}-pending-height`,
  fixture: contracts => blankMap(contracts, 32, 18, 'Pending placement size fixture'),
  async run(ctx) {
    const { page, result } = ctx
    const { choice, height } = await prepare(page)
    result.pendingInput = await height.inputValue()
    const camera = await viewState(page), surface = await canvas(page).boundingBox()
    const target = { x: surface.x + camera.x + 16 * camera.scale, y: surface.y + camera.y + 16 * camera.scale }
    if (action === 'click') {
      await page.mouse.move(target.x, target.y)
      await twoFrames(page)
      result.ghostBeforeCommit = await page.evaluate(() => window.__placementGhosts.at(-1))
      await clickCell(page, 0, 0)
    } else {
      const opener = await choice.boundingBox()
      // Moving a real pointer does not blur the input. No focus helper is used.
      await page.mouse.move(opener.x + opener.width / 2, opener.y + opener.height / 2)
      assert.equal(await height.evaluate(input => input === document.activeElement), true)
      await page.mouse.down()
      await page.mouse.move(target.x, target.y, { steps: 12 })
      await twoFrames(page)
      result.ghostBeforeCommit = await page.evaluate(() => window.__placementGhosts.at(-1))
      await page.mouse.up()
      await twoFrames(page)
    }
    result.inputAfterCommit = await height.inputValue()
    result.ghostAfterCommit = await page.evaluate(() => window.__placementGhosts.at(-1))
    const document = await exportMap(page, ctx.path('committed.v2.json'))
    const entity = document.entities.find(item => item.kind === 'fallZone')
    result.committed = entity ? { x: entity.x, y: entity.y, width: entity.width, height: entity.height } : null
    result.usedLatestSize = entity?.height === 12
    if (result.browser === 'chromium') await page.screenshot({ path: ctx.path('placement-observation.png'), fullPage: true })
    assert.ok(entity, 'A fall region was actually committed')
    assert.equal(entity.height, 12, 'Direct placement must commit the pending 12-row input')
    assert.equal(entity.x, 0); assert.equal(entity.y, 0)
    assert.equal(result.ghostAfterCommit.height, 12, 'The ghost after focus/commit matches the committed dimensions')
    if (action === 'palette-drag') assert.equal(result.ghostBeforeCommit.height, 12, 'The drag ghost and committed dimensions match the pending input')
  },
}))
const report = await runSuite(`editor-placement-input-${phase}`, scenarios, [
  'apps/web/src/editor/Workshop.tsx', 'apps/web/src/editor/view/MapCanvas.tsx',
  'apps/web/src/editor/core/placement-config.ts', 'apps/web/src/editor/core/editor-model.ts',
])
await rm(resolve(process.env.MAP_EVIDENCE_DIRECTORY, '.vite-cache'), { recursive: true, force: true })
// Retain the full browser matrix and one image per action; duplicated generic
// runSuite images and WebKit observation copies add no distinct evidence here.
for (const browser of ['chromium', 'webkit']) for (const scenario of scenarios) {
  for (const image of ['failure.png', 'final.png', ...(browser === 'webkit' ? ['placement-observation.png'] : [])]) {
    await rm(resolve(process.env.MAP_EVIDENCE_DIRECTORY, browser, scenario.name, image), { force: true })
  }
}
console.log(JSON.stringify({ status: report.status, observations: report.results.map(({ browser, scenario, committed, ghostBeforeCommit, ghostAfterCommit, error }) => ({ browser, scenario, committed, ghostBeforeCommit, ghostAfterCommit, error })) }))
if (report.status !== 'passed') process.exitCode = 1
