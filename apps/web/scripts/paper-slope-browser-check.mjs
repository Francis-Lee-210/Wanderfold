import assert from 'node:assert/strict'
import { blankMap, component } from './map-browser-fixtures.mjs'
import { canvas, clickCell, exportMap, inspector, isMain, redo, runSuite, twoFrames, undo, viewState, writeJson } from './map-browser-utils.mjs'

function joinedSlopes(contracts, assetPackId) {
  const document = blankMap(contracts, 32, 18, `Joined slopes · ${assetPackId}`)
  document.assetPackId = assetPackId
  for (let y = 14; y < 18; y++) for (let x = 0; x < 32; x++) document.terrain[y * 32 + x] = 'solid'
  for (let y = 11; y < 14; y++) for (let x = 14; x < 18; x++) document.terrain[y * 32 + x] = 'solid'
  document.entities = [
    component(contracts, 'playerSpawn', 'slope-start', 2, 13),
    component(contracts, 'slope', 'slope-up', 6, 11),
    component(contracts, 'slope', 'slope-down', 18, 11, { parameters: { risesRight: false } }),
    component(contracts, 'goal', 'slope-goal', 29, 13),
  ]
  return contracts.parseLevelV2(document, 'playable')
}

async function screenPoint(page, x, y) {
  const box = await canvas(page).boundingBox(), view = await viewState(page)
  return { x: box.x + view.x + (x + .5) * 32 * view.scale, y: box.y + view.y + (y + .5) * 32 * view.scale }
}

async function selectSlope(page) {
  const list = inspector(page).locator('.entity-list')
  if (!await list.evaluate(node => node.open)) await list.locator('summary').click()
  await list.getByRole('button', { name: /Limestone slope/ }).first().click()
}

async function traverseSlopes(ctx) {
  const { page, source, result } = ctx
  await page.getByRole('button', { name: 'Play here', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: source.title, exact: true })
  const playable = dialog.locator('canvas[aria-label^="Playable level."]')
  await playable.waitFor()
  await page.bringToFront()
  await page.waitForFunction(() => window.__mapBridge?.last != null)
  if ((await page.evaluate(() => window.__mapBridge.last)).paused) await dialog.getByRole('button', { name: 'Resume', exact: true }).click()
  await page.waitForFunction(() => window.__mapBridge.last?.player?.grounded && !window.__mapBridge.last.paused, undefined, { timeout: 15000 })
  await playable.focus()
  const initial = await page.evaluate(() => window.__mapBridge.last)
  await page.keyboard.down('ArrowRight')
  try { await page.waitForFunction(() => window.__mapBridge.last?.player?.x >= 17 * 32, undefined, { timeout: 15000 }) }
  finally { await page.keyboard.up('ArrowRight') }
  await twoFrames(page)
  const plateau = await page.evaluate(() => window.__mapBridge.last)
  assert.equal(plateau.deaths, 0)
  assert.ok(plateau.player.y < initial.player.y - 40, 'The real player climbed the ascending slope onto the high bank')
  await page.screenshot({ path: ctx.path('runtime-joined-slopes.png'), fullPage: true })
  await page.keyboard.down('ArrowRight')
  try { await page.waitForFunction(() => window.__mapBridge.last?.phase === 'completed', undefined, { timeout: 15000 }) }
  finally { await page.keyboard.up('ArrowRight') }
  const runtime = await page.evaluate(() => ({ starts: window.__mapBridge.starts, last: window.__mapBridge.last, advances: window.__mapBridge.commands.filter(item => item.command.type === 'advance' && item.command.movement?.horizontal === 1).length }))
  assert.equal(runtime.last.deaths, 0)
  assert.ok(runtime.advances > 0, 'Browser keyboard reached the production compiled Dart runtime')
  assert.deepEqual(runtime.starts.at(-1).dimensions, source.dimensions)
  assert.equal(runtime.starts.at(-1).entityCount, source.entities.length)
  await dialog.getByRole('heading', { name: 'Light restored', exact: true }).waitFor()
  await page.screenshot({ path: ctx.path('runtime-completed.png'), fullPage: true })
  await writeJson(ctx.path('runtime.json'), { mode: 'Real keyboard input; production compiled Dart runtime; no injected player or mechanism state', initial, plateau, ...runtime })
  await dialog.getByRole('button', { name: /^Return to editor/ }).click()
  assert.deepEqual(await exportMap(page), source, 'Playtest preserves both authored slopes and all terrain')
  result.runtime = { phase: runtime.last.phase, deaths: runtime.last.deaths, tick: runtime.last.tick, keyboardAdvances: runtime.advances, initialPlayer: initial.player, plateauPlayer: plateau.player }
}

export function slopeScenarios() {
  return ['paper-theatre-v1', 'pixel-ruins-v1'].map(assetPackId => ({
    name: assetPackId,
    fixture: contracts => joinedSlopes(contracts, assetPackId),
    async run(ctx) {
      const { page, source, result } = ctx
      await page.getByRole('button', { name: 'Fit map', exact: true }).click()
      await twoFrames(page)
      await page.screenshot({ path: ctx.path('editor-joined-slopes.png'), fullPage: true })

      await selectSlope(page)
      const rise = page.getByLabel('Rise toward right', { exact: true })
      assert.equal(await rise.isChecked(), true)
      await rise.uncheck()
      const reversed = await exportMap(page)
      const expected = structuredClone(source)
      expected.entities.find(entity => entity.id === 'slope-up').parameters.risesRight = false
      assert.deepEqual(reversed, expected, 'Direction changes only the selected slope parameter')
      await undo(page).click()
      assert.deepEqual(await exportMap(page), source, 'Undo restores the original slope direction')
      await redo(page).click()
      assert.deepEqual(await exportMap(page), reversed, 'Redo restores the edited slope direction')
      await undo(page).click()

      const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
      await palette.getByRole('searchbox', { name: 'Search palette', exact: true }).fill('Limestone slope')
      await palette.getByRole('button', { name: /^Limestone slope/ }).click()
      const ghost = await screenPoint(page, 21, 5)
      await page.mouse.move(ghost.x, ghost.y)
      await twoFrames(page)
      await page.screenshot({ path: ctx.path('placement-preview.png'), fullPage: true })
      assert.deepEqual(await exportMap(page), source, 'Placement preview does not alter the document')

      await page.getByRole('button', { name: 'Select tool', exact: true }).click()
      await clickCell(page, 9, 12)
      const from = await screenPoint(page, 9, 12), to = await screenPoint(page, 9, 9)
      await page.mouse.move(from.x, from.y)
      await page.mouse.down()
      try {
        await page.mouse.move(to.x, to.y, { steps: 8 })
        await page.getByText('Release to move Limestone slope to 6, 8.', { exact: true }).waitFor()
        await page.screenshot({ path: ctx.path('move-preview.png'), fullPage: true })
        await page.keyboard.press('Escape')
      } finally { await page.mouse.up() }
      assert.deepEqual(await exportMap(page), source, 'Cancelled movement preview preserves both slopes and terrain')
      result.checked = ['Both slope directions join low and high solid banks', 'Direction parameter undo/redo', 'Placement ghost', 'Move ghost and cancellation', 'Real compiled-runtime ascent and descent']
      await traverseSlopes(ctx)
    },
  }))
}

if (isMain(import.meta.url)) {
  const report = await runSuite('paper-slope-browser-check', slopeScenarios(), [
    'apps/web/scripts/paper-slope-browser-check.mjs',
    'apps/web/src/art/paper-terrain.ts',
    'apps/web/src/art/paper-atlas.ts',
    'apps/web/src/editor/view/paper-renderer.ts',
    'apps/web/src/desktop-playtest/renderer.ts',
  ])
  if (report.status !== 'passed') process.exitCode = 1
}
