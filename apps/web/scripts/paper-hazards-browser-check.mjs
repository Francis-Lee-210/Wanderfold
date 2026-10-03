import assert from 'node:assert/strict'
import { blankMap, component } from './map-browser-fixtures.mjs'
import { canvas, exportMap, focusCell, isMain, runSuite, twoFrames, viewState, writeJson } from './map-browser-utils.mjs'

const kinds = ['crumblingLedge', 'lowArch', 'rockfall', 'avalanche', 'blizzard', 'fallZone']

function hazardRoom(contracts, assetPackId, mode) {
  const room = blankMap(contracts, 48, 80, `Native Paper hazards · ${assetPackId} · ${mode}`)
  room.assetPackId = assetPackId
  room.channels = [{ id: 'paper-voice', source: 'audioLevel', fallback: contracts.CHANNELS.audioLevel.fallback }]
  for (const y of [13, 78]) for (let x = 0; x < 48; x++) room.terrain[y * 48 + x] = 'solid'
  for (let x = 6; x < 9; x++) room.terrain[13 * 48 + x] = 'empty'
  room.entities = [
    component(contracts, 'playerSpawn', 'hazard-start', mode === 'crumble' ? 7 : 18, mode === 'crumble' ? 11 : 12),
    component(contracts, 'crumblingLedge', 'paper-crumble', 6, 12),
    component(contracts, 'lowArch', 'paper-arch', 12, 10),
    component(contracts, 'rockfall', 'paper-rockfall', 19, 1),
    component(contracts, 'avalanche', 'paper-avalanche', 22, 1),
    component(contracts, 'blizzard', 'paper-blizzard', 27, 7, { binding: 'paper-voice', activation: { x: 27, y: 7, width: 8, height: 8 } }),
    component(contracts, 'fallZone', 'paper-fall', 8, 16),
    component(contracts, 'goal', 'hazard-goal', 44, 12),
  ]
  for (const entity of room.entities.filter(entity => kinds.includes(entity.kind))) {
    assert.equal(entity.width, contracts.COMPONENTS[entity.kind].width[2])
    assert.equal(entity.height, contracts.COMPONENTS[entity.kind].height[2])
  }
  return contracts.parseLevelV2(room, 'playable')
}

async function screenPoint(page, x, y) {
  const box = await canvas(page).boundingBox(), view = await viewState(page)
  return { x: box.x + view.x + (x + .5) * 32 * view.scale, y: box.y + view.y + (y + .5) * 32 * view.scale }
}

// This wraps the harness's existing observation wrapper before the production
// bridge loads. It passes every document, command and result through unchanged.
async function observeHazards(page) {
  await page.evaluate(() => {
    const previous = Object.getOwnPropertyDescriptor(window, 'swayboundDesktopCreate')
    if (!previous?.get || !previous?.set) throw new Error('Production bridge observation boundary is missing')
    window.__paperHazardObservation = { last: null, states: [] }
    const wrap = create => create && (documentJson => {
      const invoke = create(documentJson)
      return commandJson => {
        const result = invoke(commandJson), state = JSON.parse(result)
        const observed = { tick: state.tick, elapsedSeconds: state.elapsedSeconds, phase: state.phase, paused: state.paused, deaths: state.deaths, player: state.player, cavern: state.cavern, alpine: state.alpine }
        window.__paperHazardObservation.last = observed
        window.__paperHazardObservation.states.push(observed)
        if (window.__paperHazardObservation.states.length > 600) window.__paperHazardObservation.states.shift()
        return result
      }
    })
    let create = wrap(previous.get())
    Object.defineProperty(window, 'swayboundDesktopCreate', { configurable: true, get: () => create, set: original => { previous.set(original); create = wrap(previous.get()) } })
  })
}

async function realRuntime(ctx, mode) {
  const { page, source, result } = ctx
  await observeHazards(page)
  await page.getByRole('button', { name: 'Play here', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: source.title, exact: true })
  const playable = dialog.locator('canvas[aria-label^="Playable level."]')
  await playable.waitFor(); await page.bringToFront()
  await page.waitForFunction(() => window.__paperHazardObservation?.last != null)
  if ((await page.evaluate(() => window.__paperHazardObservation.last)).paused) await dialog.getByRole('button', { name: 'Resume', exact: true }).click()
  await playable.focus()
  const observed = () => page.evaluate(() => window.__paperHazardObservation.last)
  const snapshots = {}
  if (mode === 'crumble') {
    await page.waitForFunction(() => {
      const state = window.__paperHazardObservation.last, crack = state?.cavern?.cracks['paper-crumble']
      return state?.player.grounded && crack > 0 && crack < 1
    })
    snapshots.supported = await observed()
    await page.screenshot({ path: ctx.path('runtime-cracking-ledge.png'), fullPage: true })
    await page.waitForFunction(() => {
      const state = window.__paperHazardObservation.last
      return state?.cavern?.cracks['paper-crumble'] >= 1 && state.player.y > 12 * 32
    })
    await page.keyboard.press('Escape')
    snapshots.collapsed = await observed()
    assert.equal(snapshots.collapsed.cavern.cracks['paper-crumble'], 1)
    assert.ok(snapshots.collapsed.player.y > snapshots.supported.player.y, 'Real support disappeared and the traveller fell')
    await page.screenshot({ path: ctx.path('runtime-collapsed-ledge.png'), fullPage: true })
  } else {
    await page.waitForFunction(() => {
      const hazards = window.__paperHazardObservation.last?.alpine?.hazards
      return hazards?.filter(hazard => ['paper-rockfall', 'paper-avalanche'].includes(hazard.id)).every(hazard => hazard.phase === 'warning' && hazard.front === null) && hazards.length >= 2
    })
    snapshots.warning = await observed()
    await page.screenshot({ path: ctx.path('runtime-warning.png'), fullPage: true })
    await page.waitForFunction(() => {
      const rock = window.__paperHazardObservation.last?.alpine?.hazards.find(hazard => hazard.id === 'paper-rockfall')
      return rock?.phase === 'falling' && rock.front?.bottom >= 240
    }, undefined, { timeout: 15000 })
    snapshots.rockfall = await observed()
    await page.screenshot({ path: ctx.path('runtime-rockfall.png'), fullPage: true })
    await page.waitForFunction(() => {
      const snow = window.__paperHazardObservation.last?.alpine?.hazards.find(hazard => hazard.id === 'paper-avalanche')
      return snow?.phase === 'falling' && snow.front?.bottom >= 300
    }, undefined, { timeout: 15000 })
    await page.keyboard.press('Escape')
    snapshots.avalanche = await observed()
    for (const [snapshot, id, depth] of [[snapshots.rockfall, 'paper-rockfall', 28], [snapshots.avalanche, 'paper-avalanche', 72]]) {
      const front = snapshot.alpine.hazards.find(hazard => hazard.id === id).front
      assert.ok(front)
      assert.equal(front.right - front.left, depth)
      assert.ok(Math.abs(front.bottom - front.top - depth) < 1e-8)
    }
    await page.screenshot({ path: ctx.path('runtime-avalanche.png'), fullPage: true })
  }
  const observation = await page.evaluate(() => window.__paperHazardObservation)
  assert.ok(observation.states.some(state => state.tick > 0), 'Production runtime advanced its own clock')
  assert.equal(await dialog.getByRole('alert').count(), 0, 'Runtime rendered without error')
  await writeJson(ctx.path('runtime.json'), { boundary: 'Observed production compiled Dart responses only; real animation clock and browser controls; no injected hazard/player state.', mode, snapshots, observation })
  await dialog.getByRole('button', { name: /^Return to editor/ }).click()
  assert.deepEqual(await exportMap(page), source, 'Hazard rendering and runtime preserve the authored document exactly')
  result.runtime = { mode, snapshots, tick: observation.last.tick }
}

export function paperHazardScenarios() {
  return ['paper-theatre-v1', 'pixel-ruins-v1'].flatMap(assetPackId => ['regions', 'crumble'].map(mode => ({
    name: `${assetPackId}-${mode}`,
    fixture: contracts => hazardRoom(contracts, assetPackId, mode),
    async run(ctx) {
      const { page, source, result, contracts } = ctx
      await focusCell(page, 20, 11, .7)
      await page.screenshot({ path: ctx.path('editor-hazard-context.png'), fullPage: true })
      if (mode === 'regions') {
        const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
        for (const kind of kinds) {
          const label = contracts.COMPONENTS[kind].label
          await palette.getByRole('searchbox', { name: 'Search palette', exact: true }).fill(label)
          await palette.getByRole('button', { name: new RegExp(`^${label}`) }).click()
          const point = await screenPoint(page, kind === 'fallZone' ? 18 : 34, 10)
          await page.mouse.move(point.x, point.y); await twoFrames(page)
          await page.screenshot({ path: ctx.path(`editor-${kind}-placement.png`), fullPage: true })
          assert.deepEqual(await exportMap(page), source, `${kind} placement preview does not mutate the document`)
        }
        await page.getByRole('button', { name: 'Select tool', exact: true }).click()
        await focusCell(page, 20, 46, .55)
        await page.screenshot({ path: ctx.path('editor-full-depth-fall-zone.png'), fullPage: true })
        await focusCell(page, 20, 11, .7)
      }
      await realRuntime(ctx, mode)
      result.checked = ['All six default-size hazard fixtures accepted by playable contracts', 'Cold Paper/Pixel editor and production desktop renderer', ...(mode === 'regions' ? ['Six placement ghosts preserve exact JSON', 'Full-height fall region remains a region', 'Real warning / 28px rock / 72px snow fronts'] : ['Real eight-pixel landing support cracks and disappears'])]
    },
  })))
}

if (isMain(import.meta.url)) {
  const report = await runSuite('paper-hazards-browser-check', paperHazardScenarios(), [
    'apps/web/scripts/paper-hazards-browser-check.mjs',
    'apps/web/src/art/paper-hazards.ts',
    'apps/web/src/art/paper-atlas.ts',
    'apps/web/src/editor/view/paper-renderer.ts',
    'apps/web/src/desktop-playtest/renderer.ts',
    'apps/web/src/desktop-playtest/alpine-fallback.ts',
  ])
  if (report.status !== 'passed') process.exitCode = 1
}
