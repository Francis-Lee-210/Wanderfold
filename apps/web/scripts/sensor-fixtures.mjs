// Pure authored mechanism fixtures; validation is separate from browser/runtime evidence.
import { retainedFixtureDocument } from './retained-browser-fixture.mjs'

export function buildSensorFixtures({ COMPONENTS, CHANNELS, componentDefaults, createLevelV2, parseLevelV2 }, northGarden) {
  function entity(id, kind, x, y, extra = {}) {
    const definition = COMPONENTS[kind]
    return { id, kind, x, y, width: definition.width[2], height: definition.height[2],
      definitionVersion: definition.version, rotation: 0, parameters: componentDefaults(kind),
      binding: null, activation: null, track: [], ...extra }
  }
  const channel = (id, source) => ({ id, source, fallback: CHANNELS[source].fallback })
  function flat(title, floor = 16) {
    return { ...createLevelV2(title), dimensions: { width: 32, height: 18, tileSize: 32 },
      terrain: Array.from({ length: 576 }, (_, index) => Math.floor(index / 32) >= floor ? 'solid' : 'empty'),
      decorations: { back: Array(576).fill('none'), front: Array(576).fill('none') },
      entities: [entity('start', 'playerSpawn', 2, floor - 1), entity('exit', 'goal', 29, floor - 1)],
    }
  }
  const nearby = { x: 2, y: 14, width: 6, height: 2 }
  const compass = structuredClone(northGarden)
  compass.title = 'W08 compass and shared heading'
  compass.entities.find(item => item.kind === 'compassBridge').parameters.dwellMs = 3000
  compass.entities.push(entity('shared-beacon', 'compassBeacon', 4, 10, {
    binding: 'garden-heading', activation: { x: 5, y: 11, width: 3, height: 2 },
    parameters: { ...componentDefaults('compassBeacon'), target: 0, dwellMs: 3000 },
  }))

  const tilt = flat('W08 held tilt and same-source responders')
  tilt.channels = [channel('tilt-shared', 'tiltX'), channel('tilt-second', 'tiltX'), channel('vertical-shared', 'tiltY')]
  tilt.entities.push(
    // Fixture-only: keep these authored-shore cases on legacy v1 semantics.
    entity('near-rail', 'railPlatform', 12, 12, { definitionVersion: 1, binding: 'tilt-shared', activation: nearby,
      track: [{ x: 12, y: 12 }, { x: 18, y: 12 }] }),
    entity('near-fold', 'foldingBridge', 22, 15, { binding: 'tilt-shared', activation: nearby,
      parameters: { ...componentDefaults('foldingBridge'), dwellMs: 1500 } }),
    entity('far-rail', 'railPlatform', 16, 10, { definitionVersion: 1, binding: 'tilt-second', activation: { x: 20, y: 14, width: 6, height: 2 },
      track: [{ x: 16, y: 10 }, { x: 20, y: 10 }] }),
    entity('near-wind', 'windField', 10, 8, { definitionVersion: 1, binding: 'vertical-shared', activation: nearby,
      parameters: { ...componentDefaults('windField'), force: 0 } }),
    entity('shared-wind', 'windField', 18, 8, { definitionVersion: 1, binding: 'vertical-shared', activation: nearby,
      parameters: { ...componentDefaults('windField'), force: 0 } }),
  )

  const pulse = flat('W08 pulse controls and restart')
  pulse.channels = [channel('rhythm', 'audioPulse'), channel('motion', 'motionPulse')]
  pulse.entities.push(
    entity('rhythm-lock', 'rhythmLock', 12, 15, { binding: 'rhythm', activation: nearby,
      parameters: { ...componentDefaults('rhythmLock'), beats: 2, intervalMs: 300, toleranceMs: 300 } }),
    entity('motion-stone', 'resonanceSwitch', 18, 15, { binding: 'motion', activation: nearby }),
    entity('shared-stone', 'resonanceSwitch', 22, 15, { binding: 'motion', activation: nearby }),
  )

  const transport = flat('W08 actual boarded neutral readiness', 17)
  transport.entities[0] = entity('start', 'playerSpawn', 5, 12)
  transport.channels = [channel('vehicle-shared', 'tiltX')]
  // Fixture-only: preserve legacy v1 authored-shore semantics for aboard tests.
  transport.entities.push(
    entity('boarding-ferry', 'ferryPlatform', 4, 15, { definitionVersion: 1, binding: 'vehicle-shared',
      activation: { x: 4, y: 13, width: 3, height: 3 }, track: [{ x: 4, y: 15 }, { x: 12, y: 15 }] }),
    entity('shared-rail', 'railPlatform', 20, 11, { definitionVersion: 1, binding: 'vehicle-shared',
      activation: { x: 20, y: 15, width: 6, height: 2 }, track: [{ x: 20, y: 11 }, { x: 25, y: 11 }] }),
  )
  return Object.fromEntries(Object.entries({ compass, tilt, pulse, transport })
    .map(([name, document]) => [name, parseLevelV2(retainedFixtureDocument(document), 'playable')]))
}
