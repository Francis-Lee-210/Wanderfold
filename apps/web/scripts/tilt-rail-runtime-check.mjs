// Run with the pinned Node 24 toolchain after building contracts and the desktop
// runtime: node apps/web/scripts/tilt-rail-runtime-check.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { createTiltRailExample, TILT_RAIL_EXAMPLE_ID } from '../src/learn/tilt-rail-example.ts'

const runtimeFile = new URL('../public/desktop-playtest/runtime.js', import.meta.url)
const source = readFileSync(runtimeFile, 'utf8')
vm.runInThisContext(source, { filename: fileURLToPath(runtimeFile) })
const document = createTiltRailExample()
const create = () => {
  const invoke = globalThis.swayboundDesktopCreate(JSON.stringify(document))
  return command => {
    const result = JSON.parse(invoke(JSON.stringify(command)))
    if (result.error) throw new Error(result.error)
    return result
  }
}
const call = create()
const state = () => call({ type: 'state' })
const railX = () => state().mechanisms.find(item => item.id === TILT_RAIL_EXAMPLE_ID).x
const steps = (count, horizontal = 0) => {
  for (let i = 0; i < count; i++) call({ type: 'step', movement: { horizontal, jumpPressed: false, jumpHeld: false } })
}
// The first step grounds the traveller; station availability requires landing.
steps(1)
assert(state().nearbyStations.includes(TILT_RAIL_EXAMPLE_ID))
const start = railX()
call({ type: 'input', source: 'tiltX', enabled: true, value: 700 }); steps(120)
const right = railX(); assert(right > start + 60)
call({ type: 'input', source: 'tiltX', enabled: true, value: 0 }); steps(120)
const neutral = railX(); assert.equal(neutral, right)
call({ type: 'input', source: 'tiltX', enabled: true, value: -700 }); steps(120)
const left = railX(); assert(Math.abs(left - start) < 1e-7)
call({ type: 'input', source: 'tiltX', enabled: true, value: 700 }); steps(800)
const rightEndpoint = railX(); assert.equal(rightEndpoint, 20 * 32)
call({ type: 'input', source: 'tiltX', enabled: true, value: -700 }); steps(800)
const leftEndpoint = railX(); assert.equal(leftEndpoint, 10 * 32)
call({ type: 'input', source: 'tiltX', enabled: true, value: 0 }); steps(90, -1)
assert(!state().nearbyStations.includes(TILT_RAIL_EXAMPLE_ID))
call({ type: 'input', source: 'tiltX', enabled: true, value: 700 }); steps(120)
const outside = railX(); assert.equal(outside, leftEndpoint)
call({ type: 'dispose' })

const route = create()
let current = route({ type: 'state' }), jumped = false
for (let step = 0; step < 2400 && current.phase !== 'completed' && current.deaths === 0; step++) {
  const jump = !jumped && current.player.grounded && current.player.x >= 275
  jumped ||= jump
  current = route({ type: 'step', movement: { horizontal: 1, jumpPressed: jump, jumpHeld: jumped } })
}
assert.equal(current.phase, 'completed'); assert.equal(current.deaths, 0)
route({ type: 'dispose' })
const result = {
  runtimeSha256: createHash('sha256').update(source).digest('hex'),
  factorySha256: createHash('sha256').update(readFileSync(new URL('../src/learn/tilt-rail-example.ts', import.meta.url))).digest('hex'),
  example: document.title,
  positions: { start, right, neutral, left, rightEndpoint, leftEndpoint, outside },
  behaviour: ['right input moves rail', 'neutral stops rail', 'left input returns rail', 'both track endpoints stop motion', 'outside stationary shore input does not move rail'],
  route: { phase: current.phase, deaths: current.deaths, attempts: current.attempts, tick: current.tick, elapsedSeconds: current.elapsedSeconds },
  scope: 'Compiled shared runtime with equivalent desktop commands; no browser or phone sensor evidence',
}
const output = new URL('../../../docs/evidence/2026-10-01-issue87/first-level/', import.meta.url)
mkdirSync(output, { recursive: true })
writeFileSync(new URL('engine-result.json', output), JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result, null, 2))
