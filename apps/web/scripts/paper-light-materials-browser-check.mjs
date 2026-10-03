import assert from 'node:assert/strict'
import { blankMap, component } from './map-browser-fixtures.mjs'
import { canvas, clickCell, exportMap, focusCell, isMain, runSuite, twoFrames, writeJson } from './map-browser-utils.mjs'

const kinds = ['stabilityBridge', 'prismBridge', 'lightSwarm']

export function lightRoom(contracts, assetPackId, kind) {
  const level = blankMap(contracts, 32, 20, `Paper light artwork · ${assetPackId} · ${kind}`)
  level.assetPackId = assetPackId
  for (let y = 14; y < 20; y++) for (let x = 0; x < 32; x++) {
    if (kind === 'lightSwarm' || x < 14 || x >= (kind === 'prismBridge' ? 20 : 18)) level.terrain[y * 32 + x] = 'solid'
  }
  const source = { stabilityBridge: 'stability', prismBridge: 'relativeRotation', lightSwarm: 'audioPulse' }[kind]
  level.channels = [{ id: 'light-input', source, fallback: contracts.CHANNELS[source].fallback }]
  level.entities = [
    component(contracts, 'playerSpawn', 'light-start', kind === 'lightSwarm' ? 14 : 12, 13),
    component(contracts, kind, 'light-material', 14, kind === 'stabilityBridge' ? 14 : 12, {
      binding: 'light-input', activation: { x: kind === 'lightSwarm' ? 14 : 12, y: 12, width: 2, height: 2 },
    }),
    component(contracts, 'goal', 'light-goal', 28, 13),
  ]
  const material = level.entities[1]
  assert.equal(material.width, contracts.COMPONENTS[kind].width[2])
  assert.equal(material.height, contracts.COMPONENTS[kind].height[2])
  return contracts.parseLevelV2(level, 'playable')
}

async function observeLight(page) {
  await page.evaluate(() => {
    const previous = Object.getOwnPropertyDescriptor(window, 'swayboundDesktopCreate')
    if (!previous?.get || !previous?.set) throw new Error('Missing production runtime observation boundary')
    window.__paperLightObservation = { last: null, states: [] }
    const wrap = factory => factory && (documentJson => {
      const invoke = factory(documentJson)
      return commandJson => {
        const response = invoke(commandJson), state = JSON.parse(response)
        window.__paperLightObservation.last = state
        window.__paperLightObservation.states.push(state)
        if (window.__paperLightObservation.states.length > 2000) window.__paperLightObservation.states.shift()
        return response
      }
    })
    let factory = wrap(previous.get())
    Object.defineProperty(window, 'swayboundDesktopCreate', { configurable: true, get: () => factory, set: original => { previous.set(original); factory = wrap(previous.get()) } })
  })
}

async function runtimeChecks(ctx, kind) {
  const { page, source, result } = ctx
  await observeLight(page)
  await page.getByRole('button', { name: 'Play here', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: source.title, exact: true })
  const playable = dialog.locator('canvas[aria-label^="Playable level."]')
  await playable.waitFor(); await page.bringToFront()
  await page.waitForFunction(() => window.__paperLightObservation?.last != null)
  const observed = () => page.evaluate(() => window.__paperLightObservation.last)
  if ((await observed()).paused) await dialog.getByRole('button', { name: 'Resume', exact: true }).click()
  await page.waitForFunction(() => {
    const state = window.__paperLightObservation.last
    return state.player.grounded && !state.paused && state.tick > 1
  })
  const snapshots = { initial: await observed() }
  const mechanism = state => state.mechanisms.find(item => item.id === 'light-material')
  await page.screenshot({ path: ctx.path('runtime-resting.png'), fullPage: true })
  const controls = dialog.getByRole('complementary', { name: 'Sensor controls', exact: true })
  if (kind === 'stabilityBridge') {
    assert.equal(mechanism(snapshots.initial).materialized, false)
    await controls.getByRole('slider', { name: 'Hold steady value', exact: true }).press('End')
    await page.waitForFunction(() => {
      const bridge = window.__paperLightObservation.last.mechanisms.find(item => item.id === 'light-material')
      return bridge.progress > 0 && !bridge.materialized
    })
    snapshots.charging = await observed()
    await page.screenshot({ path: ctx.path('runtime-charging.png'), fullPage: true })
    await page.waitForFunction(() => window.__paperLightObservation.last.mechanisms.some(item => item.id === 'light-material' && item.materialized), undefined, { timeout: 15000 })
    snapshots.materialized = await observed()
    assert.ok(mechanism(snapshots.materialized).remainingMs > 0)
    await playable.focus(); await page.keyboard.down('ArrowRight')
    try { await page.waitForFunction(() => window.__paperLightObservation.last.player.x >= 16 * 32) }
    finally { await page.keyboard.up('ArrowRight') }
    await page.waitForFunction(() => window.__paperLightObservation.last.player.grounded)
    snapshots.supported = await observed()
    assert.ok(snapshots.supported.player.x > 14 * 32 && snapshots.supported.player.x < 18 * 32)
    assert.ok(Math.abs(snapshots.supported.player.y + 14 - 14 * 32) < 2, 'Actual one-way top remains at the authored deck')
    await page.screenshot({ path: ctx.path('runtime-supported.png'), fullPage: true })
    await page.waitForFunction(() => {
      const bridge = window.__paperLightObservation.last.mechanisms.find(item => item.id === 'light-material')
      return bridge.materialized && bridge.remainingMs > 0 && bridge.remainingMs <= 1500
    }, undefined, { timeout: 15000 })
    snapshots.expiring = await observed()
    await page.screenshot({ path: ctx.path('runtime-expiring.png'), fullPage: true })
    await page.waitForFunction(initialY => {
      const state = window.__paperLightObservation.last, bridge = state.mechanisms.find(item => item.id === 'light-material')
      return !bridge.materialized && !state.player.grounded && state.player.y > initialY + 28 && state.phase === 'playing'
    }, snapshots.supported.player.y, { timeout: 10000 })
    snapshots.supportExpired = await observed()
    await page.screenshot({ path: ctx.path('runtime-support-expired.png'), fullPage: true })
    assert.equal(snapshots.supportExpired.deaths, 0, 'Observed genuine fall before respawn, not an injected physics state')
  } else if (kind === 'prismBridge') {
    const entity = source.entities[1], target = entity.parameters.target
    const slider = controls.getByRole('slider', { name: 'Relative rotation value', exact: true })
    await slider.press('End')
    await page.waitForFunction(() => window.__paperLightObservation.last.inputs.some(input => input.source === 'relativeRotation' && input.enabled))
    snapshots.misaligned = await observed()
    assert.equal(mechanism(snapshots.misaligned).locked, false)
    await page.screenshot({ path: ctx.path('runtime-misaligned.png'), fullPage: true })
    // Real pointer control followed by actual arrow-key fine adjustment.
    const box = await slider.boundingBox(), min = Number(await slider.getAttribute('min')), max = Number(await slider.getAttribute('max'))
    await page.mouse.click(box.x + 8 + (target - min) / (max - min) * (box.width - 16), box.y + box.height / 2)
    let value = Number(await slider.inputValue())
    assert.ok(Math.abs(value - target) < 100, 'Pointer reaches the target neighbourhood')
    while (value !== target) { await slider.press(value < target ? 'ArrowRight' : 'ArrowLeft'); value = Number(await slider.inputValue()) }
    await page.waitForFunction(() => window.__paperLightObservation.last.mechanisms.some(item => item.id === 'light-material' && item.locked && item.materialized), undefined, { timeout: 15000 })
    snapshots.locked = await observed()
    await controls.getByRole('button', { name: 'Stop Relative rotation', exact: true }).click()
    await playable.focus(); await page.keyboard.down('ArrowRight')
    try {
      await page.waitForFunction(() => window.__paperLightObservation.last.player.x >= 17 * 32)
      snapshots.crossing = await observed()
      assert.equal(mechanism(snapshots.crossing).locked, true)
      await page.screenshot({ path: ctx.path('runtime-locked-crossing.png'), fullPage: true })
      await page.waitForFunction(() => window.__paperLightObservation.last.phase === 'completed', undefined, { timeout: 15000 })
    } finally { await page.keyboard.up('ArrowRight') }
    snapshots.completed = await observed()
    assert.equal(snapshots.completed.deaths, 0)
    assert.equal(mechanism(snapshots.completed).locked, true, 'Real locked deck persists after input stops')
  } else {
    const entity = source.entities[1], swarm = snapshots.initial.cavern?.swarms[0]
    assert.ok(swarm, 'Production runtime supplies a real resting colony')
    assert.equal(swarm.x, (entity.x + .5) * 32)
    assert.equal(swarm.y, (entity.y + .5) * 32)
    assert.equal(swarm.remaining, 0)
    await controls.getByRole('button', { name: 'Send Sound rhythm', exact: true }).click()
    await page.waitForFunction(startX => {
      const swarm = window.__paperLightObservation.last.cavern?.swarms[0]
      return swarm?.remaining > 0 && swarm.x > startX + 90
    }, swarm.x, { timeout: 10000 })
    snapshots.flying = await observed()
    const flying = snapshots.flying.cavern.swarms[0]
    assert.equal(flying.y, swarm.y)
    assert.equal(flying.radius, entity.parameters.radius)
    assert.ok(flying.x <= swarm.x + entity.parameters.travel)
    assert.ok(flying.remaining < entity.parameters.durationMs / 1000)
    assert.equal(snapshots.flying.deaths, 0)
    await page.screenshot({ path: ctx.path('runtime-folded-fireflies-flying.png'), fullPage: true })
  }
  assert.equal(await dialog.getByRole('alert').count(), 0, 'No actual renderer errors')
  const observation = await page.evaluate(() => window.__paperLightObservation)
  await writeJson(ctx.path('runtime.json'), { boundary: 'Production compiled runtime, unmodified bridge arguments/responses/clock; real browser sensor and keyboard controls.', kind, snapshots, observation })
  result.runtime = { kind, snapshots, tick: observation.last.tick }
  await dialog.getByRole('button', { name: /^Return to editor/ }).click()
  assert.deepEqual(await exportMap(page), source, 'Artwork and real playtest never mutate the fixture map')
}

async function checkRoom(ctx, kind) {
  const { page, source, result } = ctx
  await focusCell(page, 16, 13, 1)
  await page.screenshot({ path: ctx.path('editor-authored-room.png'), fullPage: true })
  await page.getByRole('button', { name: 'Select tool', exact: true }).click()
  await clickCell(page, 14, kind === 'stabilityBridge' ? 14 : 12)
  await twoFrames(page)
  await page.screenshot({ path: ctx.path('editor-selected-material.png'), fullPage: true })
  const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
  await palette.getByRole('searchbox', { name: 'Search palette', exact: true }).fill(ctx.contracts.COMPONENTS[kind].label)
  const graphic = palette.locator(`svg[data-material-icon="component:${kind}"]`)
  assert.equal(await graphic.count(), 1)
  assert.equal(await graphic.getAttribute('aria-hidden'), 'true')
  const box = await graphic.boundingBox()
  assert.equal(box.width, 32); assert.equal(box.height, 32)
  await page.screenshot({ path: ctx.path('editor-current-icon.png'), fullPage: true })
  assert.deepEqual(await exportMap(page), source)
  // Paper and Pixel share this path; both receive actual runtime validation.
  await runtimeChecks(ctx, kind)
  result.defaultDimensions = [source.entities[1].width, source.entities[1].height]
  result.editor = { actualRenderer: true, selected: true, paletteIcon: true, unchangedDocument: true }
  assert.equal(await canvas(page).count(), 1)
}

if (isMain(import.meta.url)) {
  const scenarios = ['paper-theatre-v1', 'pixel-ruins-v1'].flatMap(theme => kinds.map(kind => ({
    name: `${theme}-${kind}`, fixture: contracts => lightRoom(contracts, theme, kind), run: ctx => checkRoom(ctx, kind),
  })))
  const report = await runSuite('paper-light-materials', scenarios, [
    'apps/web/scripts/paper-light-materials-browser-check.mjs',
    'apps/web/src/art/paper-light-materials.ts',
    'apps/web/src/desktop-playtest/paper-prefabs.ts',
    'apps/web/src/editor/view/paper-renderer.ts',
    'apps/web/src/desktop-playtest/renderer.ts',
    'apps/web/src/editor/view/material-icons.tsx',
  ])
  if (report.status !== 'passed') process.exitCode = 1
}
