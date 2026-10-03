import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

// Measure the actual compiled shared simulation, not a separate physics model.
const root = new URL('../../../', import.meta.url)
const runtime = await readFile(new URL('apps/web/public/desktop-playtest/runtime.js', root), 'utf8')
vm.runInThisContext(runtime)
const map = JSON.parse(await readFile(new URL('docs/evidence/2026-09-08-editor/authored-map.v2.json', root), 'utf8'))
map.dimensions = { width: 128, height: 18, tileSize: 32 }
map.terrain = Array.from({ length: 128 * 18 }, (_, index) => index >= 17 * 128 ? 'solid' : 'empty')
map.decorations = { back: Array(128 * 18).fill('none'), front: Array(128 * 18).fill('none') }
map.entities = map.entities.filter(entity => entity.kind === 'playerSpawn' || entity.kind === 'goal')
for (const entity of map.entities) { entity.x = entity.kind === 'playerSpawn' ? 16 : 120; entity.y = 16 }
map.channels = []; map.links = []
const samples = []
for (const mode of ['held', 'released-after-one-step']) {
  const invoke = globalThis.swayboundDesktopCreate(JSON.stringify(map))
  const run = command => { const state = JSON.parse(invoke(JSON.stringify(command))); assert.ok(!state.error, 'Runtime command must succeed'); return state }
  try {
    let state = run({ type: 'state' })
    for (let step = 0; step < 120 && !state.player.grounded; step++) state = run({ type: 'step' })
    const start = { ...state.player }
    assert.equal(start.grounded, true); assert.equal(start.velocityX, 0)
    let minY = start.y, steps = 0, airborne = false
    for (; steps < 240; steps++) {
      state = run({ type: 'step', movement: { horizontal: 1, jumpPressed: steps === 0, jumpHeld: mode === 'held' || steps === 0, jumpReleased: mode !== 'held' && steps === 1 } })
      minY = Math.min(minY, state.player.y); airborne ||= !state.player.grounded
      if (airborne && state.player.grounded) break
    }
    assert.ok(airborne && steps < 240); assert.equal(state.player.y, start.y)
    samples.push({ mode, fixedStep: 1 / 120, tilePixels: 32, steps: steps + 1, airSeconds: (steps + 1) / 120, risePixels: start.y - minY, riseTiles: (start.y - minY) / 32, horizontalPixels: state.player.x - start.x, horizontalTiles: (state.player.x - start.x) / 32, start, end: state.player })
  } finally { run({ type: 'dispose' }) }
}
const output = {
  runtimeSha256: createHash('sha256').update(runtime).digest('hex'),
  node: process.version,
  conditions: 'Paper Theatre flat ground; zero initial horizontal speed; horizontal intent +1 from takeoff until first same-height landing; 32 px tiles; fixed step 1/120 s; no mechanisms or external forces. Held jump versus release after one step. No run-up; these are not maximum running-jump distances.',
  samples,
}
const destination = new URL('docs/evidence/2026-10-01-learning/jump-measurements.json', root)
await writeFile(destination, `${JSON.stringify(output, null, 2)}\n`)
console.log(`Shared-runtime jump measurements saved to ${fileURLToPath(destination)}`)
