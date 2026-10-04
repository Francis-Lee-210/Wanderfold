import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { canonicalJson, CHANNELS, componentDefaults, COMPONENTS, parseLevelV2 } from '../dist/index.js';

// An additive ordinary-map fixture. Historical scenes and their hashes are frozen.
const target = new URL('../fixtures/v2/universal-transports.json', import.meta.url);
const width = 64, height = 24;
function entity(id, kind, x, y, options = {}) {
  const definition = COMPONENTS[kind], source = definition.sources[0];
  const w = definition.width[2], h = definition.height[2];
  return {
    id, kind, definitionVersion: definition.version, x, y, width: w, height: h, rotation: 0,
    parameters: componentDefaults(kind), binding: source ? `transport-${source}` : null,
    activation: source ? { x, y, width: w, height: h } : null, track: [], ...options,
  };
}
const terrain = Array(width * height).fill('empty');
for (let y = 22; y < height; y++) for (let x = 0; x < width; x++) terrain[y * width + x] = 'solid';
const document = parseLevelV2({
  schemaVersion: 2, rulesVersion: 'swaybound-1', assetPackId: 'paper-theatre-v1',
  title: 'Universal transports and reaches', dimensions: { width, height, tileSize: 32 },
  terrain, decorations: { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') },
  channels: ['tiltX', 'tiltY'].map(source => ({ id: `transport-${source}`, source, fallback: CHANNELS[source].fallback })),
  entities: [
    entity('transport-spawn', 'playerSpawn', 2, 21),
    entity('transport-goal', 'goal', 60, 21),
    entity('transport-checkpoint', 'checkpoint', 59, 21),
    entity('ferry-v1', 'ferryPlatform', 3, 14, {
      definitionVersion: 1, activation: { x: 3, y: 11, width: 3, height: 3 },
      track: [{ x: 3, y: 14 }, { x: 11, y: 14 }, { x: 19, y: 14 }],
    }),
    entity('ferry-v2', 'ferryPlatform', 3, 20, {
      activation: null, track: [{ x: 3, y: 20 }, { x: 10, y: 20 }, { x: 17, y: 20 }],
    }),
    entity('elevator-v1', 'tiltElevator', 24, 20, {
      definitionVersion: 1, activation: { x: 24, y: 17, width: 3, height: 3 },
      track: [{ x: 24, y: 20 }, { x: 24, y: 16 }, { x: 24, y: 12 }],
    }),
    entity('elevator-v2', 'tiltElevator', 32, 20, {
      activation: null, track: [{ x: 32, y: 20 }, { x: 32, y: 15 }, { x: 32, y: 10 }],
    }),
    entity('slide-left', 'slideZone', 40, 10, {
      width: 10, height: 4, activation: { x: 40, y: 10, width: 10, height: 4 },
      parameters: { ...componentDefaults('slideZone'), direction: 'left' },
    }),
    entity('slide-right', 'slideZone', 40, 15, {
      width: 10, height: 4, activation: { x: 40, y: 15, width: 10, height: 4 },
      parameters: { ...componentDefaults('slideZone'), direction: 'right' },
    }),
    entity('slide-both', 'slideZone', 2, 17, {
      width: 18, height: 4, activation: { x: 2, y: 17, width: 18, height: 4 },
      parameters: componentDefaults('slideZone'),
    }),
    entity('fall-reach', 'fallZone', 52, 8, { width: 5, height: 14 }),
  ],
  links: [],
}, 'playable');
const canonical = canonicalJson(document);
const fixture = { document, canonical, sha256: createHash('sha256').update(canonical).digest('hex') };
const text = JSON.stringify(fixture, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== text) throw Error('Stale universal transport fixture');
} else writeFileSync(target, text);
console.log(`${process.argv.includes('--check') ? 'Checked' : 'Generated'} immutable ferry/elevator V1/V2 and directional slide/fall reach fixture.`);
