import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { largeMap } from '../../../packages/contracts/test/support/large-maps.mjs'

const runtime = new URL('../public/desktop-playtest/runtime.js', import.meta.url)
vm.runInThisContext(readFileSync(runtime, 'utf8'), { filename: fileURLToPath(runtime) })
assert.equal(typeof globalThis.swayboundDesktopCreate, 'function')
const create = document => {
  const invoke = globalThis.swayboundDesktopCreate(JSON.stringify(document))
  assert.equal(typeof invoke, 'function')
  return command => JSON.parse(invoke(JSON.stringify(command)))
}
const levels = new URL('../../mobile/assets/levels/', import.meta.url)
const names = readdirSync(levels).filter(name => name.endsWith('.v2.json'))
const experiments = new URL('../../mobile/test/fixtures/device_experiments/', import.meta.url)
const fixtures = readdirSync(experiments).filter(name => name.endsWith('.v2.json'))
assert.equal(names.length, 15, 'Retain fourteen tutorials and Garden Steps compatibility')
assert.ok(!names.includes('workshop-trial.v2.json'), 'Do not bundle the retired workshop sample')
assert.equal(fixtures.length, 4, 'Retain all four reusable experiment fixtures outside the bundle')
for (const file of [...names.map(name => new URL(name, levels)), ...fixtures.map(name => new URL(name, experiments))]) {
  const name = file.pathname.split('/').at(-1)
  const source = JSON.parse(readFileSync(file, 'utf8'))
  const call = create(source)
  const initial = call({ type: 'state' })
  assert.equal(initial.phase, 'playing', name)
  assert.equal(initial.fixedStep, 1 / 120)
  assert.equal(initial.mechanisms.length, source.entities.length)
  assert.equal(initial.station, null)
  assert.equal(call({ type: 'advance', steps: 8 }).tick, 8)
  assert.equal(call({ type: 'pause', paused: true }).paused, true)
  assert.equal(call({ type: 'advance', steps: 8 }).tick, 8)
  assert.equal(call({ type: 'restart' }).attempts, 2)
  assert.equal(call({ type: 'dispose' }).paused, true)
  assert.match(call({ type: 'step' }).error, /closed/)
}

const source = JSON.parse(readFileSync(new URL('../../../docs/evidence/2026-09-08-editor/authored-map.v2.json', import.meta.url), 'utf8'))
source.terrain = source.terrain.map((_, index) => index >= 17 * 32 ? 'solid' : 'empty')
source.entities = source.entities.filter(entity => ['playerSpawn', 'goal'].includes(entity.kind))
source.channels = []
source.links = []
const run = create(source)
let finished
for (let index = 0; index < 100; index++) finished = run({ type: 'advance', steps: 8, movement: { horizontal: 1 } })
assert.equal(finished.phase, 'completed')
assert.equal(finished.player.grounded, true)
assert.equal(finished.deaths, 0)
assert.match(run({ type: 'advance', steps: 1000 }).error, /1 to 8/)
assert.match(create({})({ type: 'state' }).error, /Invalid level|schemaVersion|unsupported|required|Expected/i)

const catalogue = JSON.parse(readFileSync(new URL('../../../packages/contracts/schema/component-catalogue.json', import.meta.url), 'utf8'))
for (const [axis, channel] of [['horizontal', 'tiltX'], ['vertical', 'tiltY'], ['vertical', 'audioLevel']]) {
  const room = structuredClone(source)
  Object.assign(room.entities.find(entity => entity.kind === 'playerSpawn'), { x: 2, y: 16 })
  Object.assign(room.entities.find(entity => entity.kind === 'goal'), { x: 29, y: 16 })
  room.channels = [{ id: 'wind-input', source: channel, fallback: catalogue.channels[channel].fallback }]
  for (const id of ['b', 'a']) room.entities.push({
    id, kind: 'windField', definitionVersion: 2, x: 0, y: 10, width: 8, height: 7,
    rotation: 0, parameters: { axis, force: 1200 }, binding: 'wind-input', activation: null, track: [],
  })
  const call = create(room)
  let state = call({ type: 'state' })
  assert.deepEqual(state.eligibleWindIds, ['a', 'b'])
  assert.deepEqual(state.eligibleMovingIds, [])
  assert.equal(state.controlledWindId, 'a')
  assert.deepEqual(state.mechanisms.find(view => view.id === 'a').activationBounds, { x: 0, y: 320, width: 256, height: 224 })
  call({ type: 'input', source: channel, enabled: true, value: 700 })
  state = call({ type: 'step' })
  assert.equal(state.mechanisms.find(view => view.id === 'a').windStrength, 0)
  call({ type: 'input', source: channel, targetId: 'a', enabled: true, value: 600, fresh: true })
  state = call({ type: 'advance', steps: 8, movement: { jumpPressed: true, jumpHeld: true } })
  assert.equal(state.player.grounded, false)
  assert.equal(state.controlledWindId, 'a')
  assert.equal(state.mechanisms.find(view => view.id === 'a').windStrength, .6)
  assert.equal(state.mechanisms.find(view => view.id === 'b').windStrength, 0)
  state = call({ type: 'selectWind', id: 'b' })
  assert.equal(state.mechanisms.find(view => view.id === 'a').windStrength, 0)
  assert.equal(state.inputs.find(input => input.source === channel).value, 0)
  call({ type: 'input', source: channel, targetId: 'b', enabled: true, value: channel === 'audioLevel' ? 300 : -300, fresh: true })
  state = call({ type: 'step' })
  assert.equal(state.mechanisms.find(view => view.id === 'b').windStrength, channel === 'audioLevel' ? .3 : -.3)
  state = call({ type: 'pause', paused: true })
  assert.equal(state.mechanisms.find(view => view.id === 'b').windStrength, 0)
  call({ type: 'pause', paused: false })
  state = call({ type: 'state' })
  call({ type: 'input', source: channel, targetId: state.controlledWindId, enabled: true, value: 800, fresh: false })
  state = call({ type: 'step' })
  assert.ok(state.mechanisms.filter(view => ['a', 'b'].includes(view.id)).every(view => view.windStrength === 0))
  assert.equal(call({ type: 'selectWind', id: null }).controlledWindId, null)
  assert.equal(call({ type: 'step' }).controlledWindId, null)
  call({ type: 'dispose' })
}
console.log('PASS compiled full-field wind geometry, airborne input, isolated selection, signed/audio directions and fresh pause/release')
let stations = 0
for (const [kind, definition] of Object.entries(catalogue.components)) {
  if (!definition.sources.length) continue
  if (['ferryPlatform', 'tiltElevator', 'slideZone', 'headlamp', 'lightSwarm', 'blizzard', 'piton'].includes(kind)) continue
  const room = structuredClone(source)
  const channel = kind === 'windField' ? 'tiltY' : definition.sources[0]
  const metadata = catalogue.channels[channel]
  const parameters = Object.fromEntries(Object.entries(definition.parameters).map(([key, value]) => [key, value.default]))
  room.entities.push({
    // This matrix checks historical authored station snapshots. Automatic
    // moving regions have their own live-input matrix below.
    id: 'device', kind, definitionVersion: definition.track === 'none' && kind !== 'windField' ? definition.version : 1,
    x: 12, y: 8, width: definition.width[2], height: definition.height[2], rotation: 0,
    parameters, binding: 'equivalent', activation: { x: 0, y: 0, width: 32, height: 18 },
    track: definition.track === 'none' ? [] : [{ x: 12, y: 8 }, {
      x: definition.track === 'horizontal' ? 18 : 12,
      y: definition.track === 'vertical' ? 2 : 8,
    }],
  })
  room.channels = [{ id: 'equivalent', source: channel, fallback: metadata.fallback }]
  const call = create(room)
  if (['colourLens', 'shadowGate'].includes(kind)) {
    assert.match(call({ type: 'state' }).error, /retired/i)
    continue
  }
  assert.equal(call({ type: 'step' }).player.grounded, true, kind)
  assert.equal(call({ type: 'station', id: 'device' }).station.source, channel, kind)
  const pulse = metadata.signal === 'pulse'
  if (!pulse) {
    const value = channel === 'heading'
      ? (kind === 'compassBridge' ? { north: 0, east: 250, south: 500, west: 750 }[parameters.direction] : parameters.target)
      : ['relativeRotation', 'pitch', 'cameraHue'].includes(channel) ? parameters.target
        : ['quietCrystal', 'shadowGate'].includes(kind) ? 0 : metadata.max
    call({ type: 'input', source: channel, value })
  }
  let preview
  for (let step = 0; step < 360; step++) {
    if (pulse && step % 72 === 0) call({ type: 'input', source: channel, pulse: true })
    preview = call({ type: 'step' })
  }
  assert.equal(preview.tick, 1, `${kind} station must freeze the room clock`)
  assert.equal(preview.station.canConfirm, true, `${kind} accepts its equivalent result`)
  assert.equal(call({ type: 'confirm' }).station, null, kind)
  assert.equal(call({ type: 'state' }).paused, false, kind)
  stations++
}
for (const kind of ['ferryPlatform', 'tiltElevator']) {
  const room = structuredClone(source)
  const definition = catalogue.components[kind]
  const channel = definition.sources[0]
  const start = room.entities.find(entity => entity.kind === 'playerSpawn')
  start.x = 13; start.y = 9
  room.entities.push({
    id: 'vehicle', kind, definitionVersion: 1, x: 12, y: 10, width: 3, height: 1, rotation: 0,
    parameters: { speed: definition.parameters.speed.default }, binding: 'live-tilt',
    activation: { x: 12, y: 8, width: 3, height: 2 },
    track: [{ x: 12, y: 10 }, { x: kind === 'ferryPlatform' ? 18 : 12, y: kind === 'tiltElevator' ? 4 : 10 }],
  })
  room.channels = [{ id: 'live-tilt', source: channel, fallback: 'slider' }]
  const call = create(room)
  let state
  for (let i = 0; i < 4; i++) state = call({ type: 'advance', steps: 8 })
  assert.equal(state.riddenTransport.id, 'vehicle', kind)
  assert.equal(state.riddenTransport.departureReady, true, kind)
  assert.match(call({ type: 'station', id: 'vehicle' }).error, /station|solid|vehicle/i)
  const before = state.mechanisms.find(item => item.id === 'vehicle')
  call({ type: 'transport', id: 'vehicle', value: 700 })
  for (let i = 0; i < 5; i++) state = call({ type: 'advance', steps: 8 })
  const after = state.mechanisms.find(item => item.id === 'vehicle')
  assert.ok(kind === 'ferryPlatform' ? after.x > before.x : after.y < before.y, kind)
  state = call({ type: 'advance', steps: 1, movement: { jumpPressed: true, jumpHeld: true } })
  assert.equal(state.riddenTransport, null, `${kind}: jumping clears aboard controls`)
  assert.ok(state.inputs.every(input => !input.enabled))
  assert.equal(call({ type: 'transport', id: 'vehicle', value: 0 }).error, undefined)
  assert.match(call({ type: 'transport', id: 'vehicle', value: 700 }).error, /Stand/)
  call({ type: 'dispose' })
}
console.log(`Compiled JavaScript bridge passed: ${names.length} bundled V2 maps and ${fixtures.length} retained experiment fixtures, ${stations} mechanism stations, 2 live vehicles, movement-to-goal, lifecycle, and error boundaries.`)

for (const kind of ['railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator']) {
  const room = structuredClone(source), definition = catalogue.components[kind]
  const channel = definition.sources[0], start = room.entities.find(entity => entity.kind === 'playerSpawn')
  start.x = 13; start.y = 9
  room.entities.push({
    id: 'moving', kind, definitionVersion: 2, x: 12, y: 10, width: 3, height: 1, rotation: 0,
    parameters: Object.fromEntries(Object.entries(definition.parameters).map(([key, value]) => [key, value.default])),
    binding: 'live', activation: null,
    track: [{ x: 12, y: 10 }, { x: definition.track === 'horizontal' ? 18 : 12, y: definition.track === 'vertical' ? 4 : 10 }],
  })
  room.channels = [{ id: 'live', source: channel, fallback: catalogue.channels[channel].fallback }]
  const call = create(room)
  let state = call({ type: 'advance', steps: 8 })
  assert.equal(state.error, undefined, kind)
  assert.ok(state.eligibleMovingIds.includes('moving'), kind)
  assert.ok(state.needsFreshInputIds.includes('moving'), kind)
  call({ type: 'input', source: channel, enabled: true, value: 0 })
  for (let i = 0; i < 4; i++) state = call({ type: 'advance', steps: 8 })
  const before = state.mechanisms.find(view => view.id === 'moving')
  call({ type: 'input', source: channel, enabled: true, value: 700 })
  for (let i = 0; i < 5; i++) state = call({ type: 'advance', steps: 8 })
  const after = state.mechanisms.find(view => view.id === 'moving')
  assert.ok(definition.track === 'horizontal' ? after.x !== before.x : after.y !== before.y, kind)
  state = call({ type: 'advance', steps: 1, movement: { jumpPressed: true, jumpHeld: true } })
  assert.equal(state.player.grounded, false, `${kind}: real jump leaves the deck`)
  assert.ok(state.eligibleMovingIds.includes('moving'), `${kind}: moving area retains airborne control`)
  assert.ok(!state.needsFreshInputIds.includes('moving'), `${kind}: jumping does not require a new operation`)
  assert.ok(state.inputs.some(input => input.source === channel && input.enabled), kind)
  const airborne = state.mechanisms.find(view => view.id === 'moving')
  assert.equal(airborne.activationBounds.width, 96, kind)
  assert.equal(airborne.activationBounds.height, 160, kind)
  assert.equal(airborne.activationBounds.y, airborne.y - 128, kind)
  assert.equal(call({ type: 'pause', paused: true }).inputs.some(input => input.enabled), false, kind)
  call({ type: 'dispose' })
}
console.log('PASS four automatic moving platforms through compiled JavaScript: fresh input, real jump, moving five-cell areas and pause')

const cavernRoom = JSON.parse(readFileSync(new URL('../../mobile/test/fixtures/glowworm-sections-v1/glowworm-14.v2.json', import.meta.url), 'utf8'))
cavernRoom.entities.find(e => e.kind === 'playerSpawn').x = 26
const cavernRun = create(cavernRoom)
cavernRun({type:'advance',steps:8})
cavernRun({type:'input',source:'tiltX',enabled:true,value:0})
cavernRun({type:'advance',steps:8})
cavernRun({type:'input',source:'tiltX',enabled:true,value:800})
cavernRun({type:'input',source:'audioPulse',enabled:true,pulse:true})
let cavernState
for(let i=0;i<12;i++)cavernState=cavernRun({type:'advance',steps:8,movement:{horizontal:1}})
assert.equal(cavernState.cavern.sliding,true)
assert.ok(cavernState.cavern.lampSeconds>5)
assert.equal(cavernState.deaths,0)
assert.equal(cavernRun({type:'pause',paused:true}).inputs.some(i=>i.enabled),false)
console.log('PASS compiled cavern tilt, simultaneous sound, silk clearance, and pause')

for (const zone of ['foothills','snowline','upper','cliff']) {
  const doc=JSON.parse(readFileSync(new URL(`alpine-${zone}.region.json`,levels),'utf8'))
  const call=create(doc), state=call({type:'state'})
  assert.ok(state.alpine,zone)
  assert.equal(call({type:'advance',steps:8,climbIntent:-1}).tick,8)
  assert.equal(call({type:'pause',paused:true}).paused,true)
  assert.match(call({type:'advance',steps:8,climbIntent:2}).error,/climbing/)
  call({type:'dispose'})
}
console.log('PASS four bounded alpine snapshots through compiled JavaScript bridge')

const roundDoorStage = JSON.parse(readFileSync(new URL('round-door-journey.stage.json', levels), 'utf8'))
assert.deepEqual(roundDoorStage.sections.map(s => s.zone), ['village','threshold','ash','causeway','companions','return','feast'])
for (const section of roundDoorStage.sections) {
  assert.ok(section.asset.startsWith('assets/levels/'))
  const doc = JSON.parse(readFileSync(new URL(section.asset.slice('assets/levels/'.length), levels), 'utf8'))
  const call = create(doc), phases = new Set()
  assert.equal(call({type:'state'}).error, undefined, section.zone)
  for (let i = 0; i < 160; i++) {
    const state = call({type:'advance', steps:8})
    assert.equal(state.error, undefined)
    for (const fire of state.flames) {
      phases.add(fire.phase)
      assert.ok(fire.bounds.bottom > fire.bounds.top)
      assert.ok(fire.progress >= 0 && fire.progress <= 1)
    }
  }
  if (doc.entities.some(e => e.kind === 'flameVent')) assert.deepEqual([...phases].sort(), ['active','cooling','dormant','warning'])
  const frozen = call({type:'pause',paused:true}).flames
  assert.deepEqual(call({type:'advance',steps:8}).flames, frozen)
  assert.ok(call({type:'restart'}).flames.every(f => f.phase === 'dormant'))
  call({type:'dispose'})
}
const oversizedRoundDoor = { ...largeMap(512, 33), assetPackId: 'round-door-gouache-v1' }
assert.match(create(oversizedRoundDoor)({type:'state'}).error, /dimensions|cells|DIMENSIONS/i)
assert.match(create({ ...oversizedRoundDoor, officialRegion: true })({type:'state'}).error, /dimensions|cells|Unknown field/i)
console.log('PASS seven round-door maps, ordinary cell-budget enforcement, compiled fire phases, pause and retry')
