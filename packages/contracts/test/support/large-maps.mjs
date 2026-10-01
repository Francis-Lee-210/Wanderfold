import { CHANNELS, COMPONENTS, componentDefaults, createLevelV2 } from '../../dist/index.js';

export function largeMap(width = 512, height = 32) {
  const map = createLevelV2('Capacity check');
  map.dimensions = { width, height, tileSize: 32 };
  map.terrain = Array(width * height).fill('empty');
  map.decorations = { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') };
  map.channels = []; map.links = [];
  map.entities = map.entities.filter(entity => entity.kind === 'playerSpawn' || entity.kind === 'goal').map((entity, index) => ({ ...entity, x: index, y: 0 }));
  return map;
}
export function manyLongRails() {
  const map = largeMap(1365, 12), kind = 'railPlatform', definition = COMPONENTS[kind];
  map.channels = [{ id: 'tilt', source: 'tiltX', fallback: CHANNELS.tiltX.fallback }];
  for (let index = 0; index < 254; index++) {
    const x = index * 5, y = 4;
    map.entities.push({ id: `rail-${index}`, kind, definitionVersion: definition.version, x, y,
      width: definition.width[2], height: definition.height[2], rotation: 0,
      parameters: componentDefaults(kind), binding: 'tilt', activation: { x, y: 7, width: 3, height: 2 },
      track: Array.from({ length: 8 }, (_, step) => ({ x: step % 2 ? 1362 : x, y })),
    });
  }
  return map;
}
