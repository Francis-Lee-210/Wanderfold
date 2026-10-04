// Pure authored seven-source fixtures. The browser harness supplies only a
// separate in-memory account/API; the compiled Dart runtime plays these maps.
export function buildDesktopControlsFixtures({ COMPONENTS, CHANNELS, componentDefaults, createLevelV2, parseLevelV2 }) {
  const sources = ['tiltX', 'tiltY', 'stability', 'heading', 'motionPulse', 'relativeRotation', 'audioLevel']
  function entity(id, kind, x, y, extra = {}) {
    const definition = COMPONENTS[kind]
    return { id, kind, x, y, width: definition.width[2], height: definition.height[2],
      definitionVersion: definition.version, rotation: 0, parameters: componentDefaults(kind),
      binding: null, activation: null, track: [], ...extra }
  }
  const nearStart = { x: 1, y: 15, width: 3, height: 2 }
  const document = { ...createLevelV2('Seven inputs · contextual desktop controls'),
    dimensions: { width: 40, height: 20, tileSize: 32 },
    terrain: Array.from({ length: 800 }, (_, index) => Math.floor(index / 40) >= 17 ? 'solid' : 'empty'),
    decorations: { back: Array(800).fill('none'), front: Array(800).fill('none') },
    channels: sources.map(source => ({ id: `channel-${source}`, source, fallback: CHANNELS[source].fallback })),
    entities: [
      entity('start', 'playerSpawn', 2, 16), entity('exit', 'goal', 36, 16),
      entity('moving-rail', 'railPlatform', 4, 15, { binding: 'channel-tiltX',
        track: [{ x: 4, y: 15 }, { x: 12, y: 15 }] }),
      entity('shared-fold', 'foldingBridge', 24, 10, { binding: 'channel-tiltX', activation: nearStart,
        parameters: { ...componentDefaults('foldingBridge'), dwellMs: 2000 } }),
      entity('field-wind', 'windField', 18, 14, { width: 6, height: 3, binding: 'channel-tiltY',
        parameters: { ...componentDefaults('windField'), axis: 'vertical', force: 0 } }),
      entity('steady-bridge', 'stabilityBridge', 10, 12, { binding: 'channel-stability',
        activation: { x: 10, y: 15, width: 4, height: 2 } }),
      entity('compass', 'compassBeacon', 20, 12, { binding: 'channel-heading',
        activation: { x: 18, y: 15, width: 6, height: 2 } }),
      entity('motion-stone', 'resonanceSwitch', 1, 14, { binding: 'channel-motionPulse', activation: nearStart }),
      entity('rotation-wheel', 'prismWheel', 28, 14, { binding: 'channel-relativeRotation',
        activation: { x: 26, y: 15, width: 5, height: 2 } }),
      entity('bellows', 'echoBellows', 30, 14, { binding: 'channel-audioLevel',
        activation: { x: 26, y: 15, width: 5, height: 2 } }),
    ],
  }
  return Object.fromEntries([['overview', [2, 16]], ['moving', [5, 14]], ['wind', [20, 16]]]
    .map(([name, [x, y]]) => {
      const value = structuredClone(document)
      value.title = `${document.title} · ${name}`
      value.entities[0] = entity('start', 'playerSpawn', x, y)
      return [name, parseLevelV2(value, 'playable')]
    }))
}
