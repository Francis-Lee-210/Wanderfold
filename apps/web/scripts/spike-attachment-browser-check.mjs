import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blankMap, component } from './map-browser-fixtures.mjs'
import { assertUnchanged, canvas, clickCell, exportMap, historyState, inspector, isMain, redo, runSuite, twoFrames, undo, viewState, waitRecovery, writeJson } from './map-browser-utils.mjs'

const directions = [
  { label: 'Upward spikes', kind: 'spikeUp', surface: [4, 9], placed: [4, 8] },
  { label: 'Downward spikes', kind: 'spikeDown', surface: [10, 5], placed: [10, 6] },
  { label: 'Leftward spikes', kind: 'spikeLeft', surface: [18, 8], placed: [17, 8] },
  { label: 'Rightward spikes', kind: 'spikeRight', surface: [24, 8], placed: [25, 8] },
]

function terrainFixture(contracts) {
  const document = blankMap(contracts, 32, 18, 'Attached directional spikes')
  // Independent, literal backing faces. No support is fabricated by the test.
  for (const { surface: [x, y] } of directions) document.terrain[y * 32 + x] = 'solid'
  for (let y = 6; y <= 10; y++) document.terrain[y * 32 + 18] = 'solid'
  return document
}

async function choose(page, label) {
  const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
  await palette.getByRole('searchbox', { name: 'Search palette', exact: true }).fill(label)
  const button = palette.getByRole('button', { name: new RegExp(`^${label}`) })
  await button.click()
  return button
}

async function screenPoint(page, x, y) {
  const box = await canvas(page).boundingBox(), view = await viewState(page)
  return { x: box.x + view.x + (x + .5) * 32 * view.scale, y: box.y + view.y + (y + .5) * 32 * view.scale }
}

async function hoverCell(page, x, y) {
  const point = await screenPoint(page, x, y)
  await page.mouse.move(point.x, point.y)
  await twoFrames(page)
}

async function selectEntity(page, label) {
  const list = inspector(page).locator('.entity-list')
  if (!await list.evaluate(node => node.open)) await list.locator('summary').click()
  await list.getByRole('button', { name: new RegExp(label) }).click()
}

async function dragCells(page, from, to, caption) {
  const a = await screenPoint(page, ...from), b = await screenPoint(page, ...to)
  await page.mouse.move(a.x, a.y); await page.mouse.down()
  try {
    await page.mouse.move(b.x, b.y, { steps: 8 })
    await page.getByText(caption, { exact: true }).waitFor()
  } finally { await page.mouse.up() }
}

async function dismiss(page) {
  const button = page.getByRole('alert').getByRole('button', { name: 'Dismiss message', exact: true })
  if (await button.count()) await button.click()
}

function positions(document) { return document.entities.map(({ kind, x, y }) => [kind, x, y]) }

async function saveAndReloadStage(ctx, document) {
  const { page, fixture, result } = ctx
  const response = page.waitForResponse(value => value.url().endsWith(`/api/v1/drafts/${fixture.id}`) && value.request().method() === 'PUT')
  await page.getByRole('button', { name: 'Save draft', exact: true }).click()
  assert.equal((await response).status(), 200)
  await waitRecovery(page)
  assert.deepEqual(fixture.current().document, document, 'Fictional owner transport received exact attached geometry')
  // The current project route restores its editor directly after a reload.
  await page.reload(); await canvas(page).waitFor(); await waitRecovery(page)
  assert.deepEqual(await exportMap(page, ctx.path('reload.v2.json')), document)
  result.transport = { scope: 'Intercepted fictional-owner save/reload; no real API or database writes', revision: fixture.current().revision, contentHash: fixture.current().contentHash }
}

export function spikeScenarios() {
  return [
    {
      name: 'four-faces-click-drag-and-persistence', fixture: terrainFixture,
      async run(ctx) {
        const { page, source, result } = ctx
        for (const { label, surface, placed } of directions) {
          await choose(page, label)
          await hoverCell(page, ...surface)
          await page.getByText(`Click to place ${label} at ${placed[0]}, ${placed[1]}.`, { exact: true }).waitFor()
          await clickCell(page, ...surface)
        }
        let authored = await exportMap(page, ctx.path('four-directions.v2.json'))
        assert.deepEqual(positions(authored), directions.map(({ kind, placed }) => [kind, ...placed]))
        assert.deepEqual(authored.terrain, source.terrain)
        await page.screenshot({ path: ctx.path('four-attached-faces.png'), fullPage: true })

        // Empty-space rejection preserves the exact document and the redo branch.
        await undo(page).click()
        const afterUndo = await exportMap(page), beforeInvalid = await historyState(page)
        await choose(page, 'Rightward spikes'); await hoverCell(page, 29, 3)
        await page.locator('.palette-drag-caption.is-invalid').waitFor()
        await clickCell(page, 29, 3)
        await page.getByRole('alert').filter({ hasText: /support|attach|solid surface/i }).waitFor()
        await assertUnchanged(page, afterUndo, beforeInvalid, 'Floating spike rejected with redo retained')
        await dismiss(page)

        // Palette drop uses the snapped coordinate, rather than its raw solid cell.
        const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
        const button = palette.getByRole('button', { name: /^Rightward spikes/ }), box = await button.boundingBox()
        const target = await screenPoint(page, 24, 8)
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down()
        try {
          await page.mouse.move(target.x, target.y, { steps: 12 })
          await page.getByText(/^Drop to place Rightward spikes at 25, 8\./).waitFor()
        } finally { await page.mouse.up() }
        authored = await exportMap(page)
        assert.deepEqual(positions(authored), directions.map(({ kind, placed }) => [kind, ...placed]))
        assert.equal(await redo(page).isEnabled(), false)
        await undo(page).click(); assert.deepEqual(await exportMap(page), afterUndo)
        await redo(page).click(); assert.deepEqual(await exportMap(page), authored)

        // Inspector movement cannot bypass the same attachment rule.
        await selectEntity(page, 'Rightward spikes')
        const beforeField = await historyState(page)
        const column = page.getByLabel('Column', { exact: true })
        await column.fill('29'); await column.press('Enter')
        await page.getByRole('alert').filter({ hasText: /support|attach|solid surface/i }).waitFor()
        await assertUnchanged(page, authored, beforeField, 'Inspector floating move rejected')
        assert.equal(await column.inputValue(), '25'); await dismiss(page)

        await saveAndReloadStage(ctx, authored)
        result.previewMatchesCommit = true
        result.directions = directions.map(({ kind, placed }) => ({ kind, x: placed[0], y: placed[1] }))
        result.checked = ['click snap', 'palette drag snap', 'empty-space rejection', 'redo preservation', 'inspector rejection', 'single undo/redo', 'fictional-owner save and reload']
      },
    },
    {
      name: 'fixed-solid-object-faces', fixture: contracts => {
        const document = blankMap(contracts, 32, 18, 'Spikes on fixed rock faces')
        document.assetPackId = 'glowworm-gouache-v1'
        document.entities = [component(contracts, 'lowArch', 'fixed-rock', 8, 12)]
        return document
      },
      async run(ctx) {
        const { page, result } = ctx
        // These outer faces are derived from production hangingRockSolids(),
        // above the authored arch rectangle; its bounding box is not support.
        await choose(page, 'Leftward spikes'); await hoverCell(page, 8, 4)
        await page.getByText('Click to place Leftward spikes at 7, 4.', { exact: true }).waitFor()
        await clickCell(page, 8, 4)
        await choose(page, 'Rightward spikes'); await hoverCell(page, 12, 5)
        await page.getByText('Click to place Rightward spikes at 13, 5.', { exact: true }).waitFor()
        await clickCell(page, 12, 5)
        const attached = await exportMap(page)
        assert.deepEqual(positions(attached), [['lowArch', 8, 12], ['spikeLeft', 7, 4], ['spikeRight', 13, 5]])
        await page.screenshot({ path: ctx.path('fixed-rock-side-attachment.png'), fullPage: true })

        await page.getByRole('button', { name: 'Select tool', exact: true }).click()
        await clickCell(page, 8, 4)
        assert.equal(await page.getByLabel('Column', { exact: true }).inputValue(), '8')
        assert.equal(await page.getByLabel('Row', { exact: true }).inputValue(), '12', 'Visible ceiling-root mass selects its authored arch')
        const beforeMove = await historyState(page)
        const column = page.getByLabel('Column', { exact: true })
        await column.fill('9'); await column.press('Enter')
        await page.getByRole('alert').filter({ hasText: /spike|support|attach/i }).waitFor()
        await assertUnchanged(page, attached, beforeMove, 'Moving fixed support away rejected')
        assert.equal(await column.inputValue(), '8'); await dismiss(page)
        await page.getByRole('button', { name: 'Erase tool', exact: true }).click()
        const beforeErase = await historyState(page)
        await clickCell(page, 8, 4)
        await page.getByRole('alert').filter({ hasText: /spike|support|attach/i }).waitFor()
        await assertUnchanged(page, attached, beforeErase, 'Erasing visible rock mass with attached spikes rejected')
        await dismiss(page)
        result.checked = ['actual static rock geometry', 'left face snap', 'right face snap', 'visible mass selection', 'object move rollback', 'visible mass erase rollback']
      },
    },
    {
      name: 'move-copy-and-support-removal', fixture: contracts => {
        const document = terrainFixture(contracts)
        document.entities = [component(contracts, 'spikeLeft', 'attached-left', 17, 8)]
        return document
      },
      async run(ctx) {
        const { page, result } = ctx
        await page.getByRole('button', { name: 'Select tool', exact: true }).click()
        await dragCells(page, [17, 8], [18, 7], 'Release to move Leftward spikes to 17, 7.')
        const moved = await exportMap(page)
        assert.deepEqual(positions(moved), [['spikeLeft', 17, 7]])
        await page.screenshot({ path: ctx.path('left-attached-after-move.png'), fullPage: true })

        await selectEntity(page, 'Leftward spikes')
        await page.getByRole('button', { name: 'Copy', exact: true }).click()
        await page.getByRole('button', { name: 'Paste', exact: true }).click()
        const beforePaste = await historyState(page)
        await clickCell(page, 8, 8)
        await page.getByRole('alert').filter({ hasText: /support|attach|solid surface/i }).waitFor()
        await assertUnchanged(page, moved, beforePaste, 'Spike-only floating paste rejected')
        await dismiss(page)
        await clickCell(page, 17, 9)
        const pasted = await exportMap(page)
        assert.deepEqual(positions(pasted), [['spikeLeft', 17, 7], ['spikeLeft', 17, 9]])

        await page.getByRole('button', { name: 'Erase tool', exact: true }).click()
        const beforeErase = await historyState(page)
        await clickCell(page, 18, 9)
        await page.getByRole('alert').filter({ hasText: /spike|support|attach/i }).waitFor()
        await assertUnchanged(page, pasted, beforeErase, 'Deleting backing terrain rejected')
        await page.screenshot({ path: ctx.path('unsupported-erasure-blocked.png'), fullPage: true })
        await dismiss(page)
        // A single eraser stroke touching spike and support removes both atomically.
        const from = await screenPoint(page, 17, 9), to = await screenPoint(page, 18, 9)
        await page.mouse.move(from.x, from.y); await page.mouse.down()
        await page.mouse.move(to.x, to.y, { steps: 4 }); await page.mouse.up()
        const erased = await exportMap(page)
        assert.deepEqual(positions(erased), [['spikeLeft', 17, 7]])
        assert.equal(erased.terrain[9 * 32 + 18], 'empty')
        await undo(page).click(); assert.deepEqual(await exportMap(page), pasted)
        await redo(page).click(); assert.deepEqual(await exportMap(page), erased)
        result.checked = ['resolved drag preview', 'same snapped commit', 'spike-only paste rejection', 'supported paste', 'support erase rollback', 'joint spike/support erasure', 'single undo/redo']
      },
    },
  ]
}

if (isMain(import.meta.url)) {
  const report = await runSuite('spike-attachment', spikeScenarios(), [
    'apps/web/src/editor/core/editor-model.ts', 'apps/web/src/editor/core/spike-attachment.ts',
    'apps/web/src/editor/view/MapCanvas.tsx', 'apps/web/src/editor/view/paper-renderer.ts',
    'apps/web/src/editor/view/map-overview.ts',
    'apps/web/scripts/spike-attachment-browser-check.mjs',
  ])
  report.boundary.runtime = 'Editor-only interactions. The compiled Dart file is hashed by the shared harness but these scenarios do not invoke a playtest or prove gameplay completion.'
  const directory = process.env.MAP_EVIDENCE_DIRECTORY ?? fileURLToPath(new URL('../../../output/playwright/spike-attachment', import.meta.url))
  await writeJson(resolve(directory, 'browser-results.json'), report)
  console.log(`Spike attachment browser checks: ${report.status}`)
  if (report.status !== 'passed') process.exitCode = 1
}
