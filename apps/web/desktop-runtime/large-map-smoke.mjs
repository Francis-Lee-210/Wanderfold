import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { largeMap, manyLongRails } from '../../../packages/contracts/test/support/large-maps.mjs'

const runtime = new URL('../public/desktop-playtest/runtime.js', import.meta.url)
vm.runInThisContext(readFileSync(runtime, 'utf8'), { filename: fileURLToPath(runtime) })
assert.equal(typeof globalThis.swayboundDesktopCreate, 'function')
const measurements = []
for (const source of [largeMap(512, 32), largeMap(1024, 16), largeMap(16, 1024), largeMap(1365, 12), manyLongRails()]) {
  // Keep a real route at the far map edge so simulation geometry, respawn and
  // movement exercise coordinates that old per-axis bounds could not accept.
  const { width, height } = source.dimensions
  source.entities = source.entities.map(entity => entity.kind === 'playerSpawn' ? { ...entity, x: width - 12, y: height - 2 } : entity.kind === 'goal' ? { ...entity, x: width - 2, y: height - 2 } : entity)
  source.terrain.fill('solid', (height - 1) * width)
  const start = performance.now(), invoke = globalThis.swayboundDesktopCreate(JSON.stringify(source))
  const call = command => JSON.parse(invoke(JSON.stringify(command)))
  let state = call({ type: 'state' })
  assert.equal(state.error, undefined)
  assert.equal(state.phase, 'playing')
  assert.equal(state.mechanisms.length, source.entities.length)
  const buildMs = performance.now() - start
  for (let index = 0; index < 80 && state.phase === 'playing'; index++) state = call({ type: 'advance', steps: 8, movement: { horizontal: 1 } })
  assert.equal(state.phase, 'completed')
  assert.equal(state.deaths, 0)
  const restarted = call({ type: 'restart' })
  assert.equal(restarted.phase, 'playing')
  assert.equal(call({ type: 'pause', paused: true }).paused, true)
  assert.equal(call({ type: 'advance', steps: 8 }).tick, restarted.tick)
  assert.equal(call({ type: 'dispose' }).paused, true)
  measurements.push({ width, height, entities: source.entities.length, buildMs })
}
console.log(JSON.stringify({ runtime: 'compiled shared Dart', measurements }, null, 2))
