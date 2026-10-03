import assert from 'node:assert/strict'
import { blankMap, component } from './map-browser-fixtures.mjs'
import { canvas, clickCell, exportMap, focusCell, inspector, isMain, runSuite, twoFrames, undo, viewState, writeJson } from './map-browser-utils.mjs'

const kinds = ['slideZone', 'fixedLamp', 'climbWall']

function journeyRoom(contracts, assetPackId, mode) {
  const level = blankMap(contracts, 32, 24, `Paper journey artwork · ${assetPackId} · ${mode}`)
  level.assetPackId = assetPackId
  const floor = (left, right, top) => {
    for (let y = top; y < 24; y++) for (let x = left; x < right; x++) level.terrain[y * 32 + x] = 'solid'
  }
  if (mode === 'slide') {
    floor(0, 10, 15); floor(10, 32, 18)
    level.channels = [{ id: 'journey-tilt', source: 'tiltX', fallback: contracts.CHANNELS.tiltX.fallback }]
    level.entities = [
      component(contracts, 'playerSpawn', 'journey-start', 9, 14),
      component(contracts, 'slope', 'journey-slope', 10, 15, { parameters: { risesRight: false } }),
      component(contracts, 'slideZone', 'journey-slide', 8, 10, { binding: 'journey-tilt', activation: { x: 8, y: 12, width: 2, height: 3 } }),
      component(contracts, 'fixedLamp', 'journey-lamp', 23, 17),
      component(contracts, 'goal', 'journey-goal', 28, 17),
    ]
  } else {
    floor(0, 32, 20)
    for (let y = 6; y < 20; y++) level.terrain[y * 32 + 16] = 'solid'
    level.entities = [
      component(contracts, 'playerSpawn', 'journey-start', 14, 19),
      component(contracts, 'climbWall', 'journey-climb', 14, 6),
      component(contracts, 'fixedLamp', 'journey-lamp', 9, 19),
      component(contracts, 'goal', 'journey-goal', 28, 19),
    ]
  }
  for (const entity of level.entities.filter(entity => kinds.includes(entity.kind))) {
    assert.equal(entity.width, contracts.COMPONENTS[entity.kind].width[2])
    assert.equal(entity.height, contracts.COMPONENTS[entity.kind].height[2])
  }
  return contracts.parseLevelV2(level, 'playable')
}

async function screenPoint(page, x, y) {
  const box = await canvas(page).boundingBox(), view = await viewState(page)
  return { x: box.x + view.x + (x + .5) * 32 * view.scale, y: box.y + view.y + (y + .5) * 32 * view.scale }
}

// Observe real production bridge responses. Every argument, result and clock
// passes through unchanged; no player, input or simulation state is injected.
async function observeJourney(page) {
  await page.evaluate(() => {
    const previous = Object.getOwnPropertyDescriptor(window, 'swayboundDesktopCreate')
    if (!previous?.get || !previous?.set) throw new Error('Missing production bridge observation boundary')
    window.__paperJourneyObservation = { last: null, states: [] }
    const wrap = factory => factory && (documentJson => {
      const invoke = factory(documentJson)
      return commandJson => {
        const result = invoke(commandJson), state = JSON.parse(result)
        const observed = { tick: state.tick, elapsedSeconds: state.elapsedSeconds, paused: state.paused, phase: state.phase, deaths: state.deaths, player: state.player, cavern: state.cavern, alpine: state.alpine, inputs: state.inputs }
        window.__paperJourneyObservation.last = observed
        window.__paperJourneyObservation.states.push(observed)
        if (window.__paperJourneyObservation.states.length > 1200) window.__paperJourneyObservation.states.shift()
        return result
      }
    })
    let factory = wrap(previous.get())
    Object.defineProperty(window, 'swayboundDesktopCreate', { configurable: true, get: () => factory, set: original => { previous.set(original); factory = wrap(previous.get()) } })
  })
}

async function realRuntime(ctx, mode) {
  const { page, source, result } = ctx
  await observeJourney(page)
  await page.getByRole('button', { name: 'Play here', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: source.title, exact: true })
  const playable = dialog.locator('canvas[aria-label^="Playable level."]')
  await playable.waitFor(); await page.bringToFront()
  await page.waitForFunction(() => window.__paperJourneyObservation?.last != null)
  const observed = () => page.evaluate(() => window.__paperJourneyObservation.last)
  if ((await observed()).paused) await dialog.getByRole('button', { name: 'Resume', exact: true }).click()
  await page.waitForFunction(() => window.__paperJourneyObservation.last?.player.grounded && !window.__paperJourneyObservation.last.paused)
  const snapshots = { initial: await observed() }
  if (mode === 'slide') {
    const controls = dialog.getByRole('complementary', { name: 'Sensor controls', exact: true })
    await controls.getByRole('button', { name: 'Neutral', exact: true }).click()
    await page.waitForFunction(() => {
      const s = window.__paperJourneyObservation.last
      return s.inputs.some(input => input.source === 'tiltX' && input.enabled && input.value === 0) && s.tick >= 4
    })
    assert.equal((await observed()).cavern.sliding, false, 'Neutral prepares without starting a slide')
    const right = controls.getByRole('button', { name: 'Tilt right →', exact: true })
    await right.focus(); await page.keyboard.down('Enter')
    try {
      await page.waitForFunction(() => {
        const s = window.__paperJourneyObservation.last
        return s?.cavern?.sliding && s.player.x >= 12 * 32
      }, undefined, { timeout: 15000 })
      snapshots.sliding = await observed()
      assert.ok(snapshots.sliding.player.x > snapshots.initial.player.x, 'Actual right tilt moves the crouched traveller right')
      assert.ok(snapshots.sliding.player.velocityX > 0)
      await page.screenshot({ path: ctx.path('runtime-sliding.png'), fullPage: true })
    } finally { await page.keyboard.up('Enter') }
    await page.waitForFunction(() => {
      const s = window.__paperJourneyObservation.last
      return s?.cavern?.sliding === false && s.inputs.some(input => input.source === 'tiltX' && input.value === 0)
    })
    snapshots.stopped = await observed()
    await page.screenshot({ path: ctx.path('runtime-slide-stopped.png'), fullPage: true })
  } else {
    await playable.focus(); await page.keyboard.down('ArrowUp')
    try {
      await page.waitForFunction(initialY => {
        const s = window.__paperJourneyObservation.last
        return s?.alpine?.climbing && s.player.y < initialY - 70
      }, snapshots.initial.player.y, { timeout: 15000 })
      snapshots.climbing = await observed()
      assert.ok(snapshots.climbing.player.velocityY < 0)
      await page.screenshot({ path: ctx.path('runtime-climbing.png'), fullPage: true })
    } finally { await page.keyboard.up('ArrowUp') }
    await page.keyboard.down('ArrowDown')
    try {
      await page.waitForFunction(topY => {
        const s = window.__paperJourneyObservation.last
        return s?.alpine?.climbing && s.player.y > topY + 24
      }, snapshots.climbing.player.y, { timeout: 15000 })
      snapshots.descending = await observed()
      assert.ok(snapshots.descending.player.velocityY > 0)
    } finally { await page.keyboard.up('ArrowDown') }
  }
  const observation = await page.evaluate(() => window.__paperJourneyObservation)
  assert.ok(observation.states.some(state => state.tick > 0))
  assert.equal(observation.last.deaths, 0)
  assert.equal(await dialog.getByRole('alert').count(), 0, 'No runtime rendering errors')
  await writeJson(ctx.path('runtime.json'), { boundary: 'Real browser controls and production compiled Dart responses, with unchanged arguments, results and animation clock.', mode, snapshots, observation })
  result.runtime = { mode, snapshots, tick: observation.last.tick }
  await dialog.getByRole('button', { name: /^Return to editor/ }).click()
  assert.deepEqual(await exportMap(page), source, 'The entire authored document is unchanged by playtesting')
}

export function journeyScenarios() {
  return ['paper-theatre-v1', 'pixel-ruins-v1'].flatMap(assetPackId => ['slide', 'climb-lamp'].map(mode => ({
    name: `${assetPackId}-${mode}`,
    fixture: contracts => journeyRoom(contracts, assetPackId, mode),
    async run(ctx) {
      const { page, source, contracts, result } = ctx
      await page.getByRole('button', { name: 'Fit map', exact: true }).click(); await twoFrames(page)
      await page.screenshot({ path: ctx.path('editor-journey-room.png'), fullPage: true })
      if (mode === 'climb-lamp') {
        await focusCell(page, 13, 15, .8)
        const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
        for (const kind of kinds) {
          const label = contracts.COMPONENTS[kind].label
          await palette.getByRole('searchbox', { name: 'Search palette', exact: true }).fill(label)
          await palette.getByRole('button', { name: new RegExp(`^${label}`) }).click()
          const point = await screenPoint(page, 19, 10)
          await page.mouse.move(point.x, point.y); await twoFrames(page)
          await page.screenshot({ path: ctx.path(`editor-${kind}-placement.png`), fullPage: true })
          assert.deepEqual(await exportMap(page), source, `${kind} placement preview leaves the document unchanged`)
        }
        await page.getByRole('button', { name: 'Select tool', exact: true }).click()
        const list = inspector(page).locator('.entity-list')
        if (!await list.evaluate(node => node.open)) await list.locator('summary').click()
        await list.getByRole('button', { name: /Cave safety lamp/ }).click()
        const radius = page.getByLabel(/^Safe light reach/)
        await radius.fill('96'); await radius.press('Tab')
        const expected = structuredClone(source)
        expected.entities.find(entity => entity.kind === 'fixedLamp').parameters.radius = 96
        assert.deepEqual(await exportMap(page), expected, 'Lamp radius changes only the actual parameter')
        await page.screenshot({ path: ctx.path('editor-lamp-radius-96.png'), fullPage: true })
        await undo(page).click(); assert.deepEqual(await exportMap(page), source)
        await clickCell(page, 9, 19)
        const from = await screenPoint(page, 9, 19), to = await screenPoint(page, 11, 18)
        await page.mouse.move(from.x, from.y); await page.mouse.down()
        try {
          await page.mouse.move(to.x, to.y, { steps: 8 })
          await page.getByText('Release to move Cave safety lamp to 11, 18.', { exact: true }).waitFor()
          await page.screenshot({ path: ctx.path('editor-lamp-move-preview.png'), fullPage: true })
          await page.keyboard.press('Escape')
        } finally { await page.mouse.up() }
        assert.deepEqual(await exportMap(page), source, 'Cancelled movement keeps the original lamp and map')
      }
      result.checked = ['Unchanged component default sizes', 'Actual authored region versus supporting terrain', ...(mode === 'climb-lamp' ? ['Three placement previews', 'Real lamp radius and undo', 'Cancelled movement preview'] : [])]
      await realRuntime(ctx, mode)
    },
  })))
}

if (isMain(import.meta.url)) {
  const report = await runSuite('paper-journey-browser-check', journeyScenarios(), [
    'apps/web/scripts/paper-journey-browser-check.mjs',
    'apps/web/src/art/paper-journey.ts',
    'apps/web/src/art/paper-terrain.ts',
    'apps/web/src/editor/view/paper-renderer.ts',
    'apps/web/src/desktop-playtest/renderer.ts',
    'apps/web/src/desktop-playtest/alpine-fallback.ts',
    'apps/web/src/desktop-playtest/sensor-feedback.ts',
  ])
  if (report.status !== 'passed') process.exitCode = 1
}
