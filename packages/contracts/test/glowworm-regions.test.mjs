import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseLevelV2, parseOfficialGlowwormRegion, V2_LIMITS } from '../dist/index.js';

function region(width = 512, height = 48) {
  const data = JSON.parse(readFileSync(new URL('../../../apps/mobile/assets/levels/glowworm-outside.region.json', import.meta.url), 'utf8'));
  const old = data.terrain, dimensions = data.dimensions;
  data.dimensions = { width, height, tileSize: 32 };
  data.terrain = Array.from({ length: width * height }, (_, i) => i % width < dimensions.width && Math.floor(i / width) < dimensions.height ? old[Math.floor(i / width) * dimensions.width + i % width] : 'empty');
  data.decorations = { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') };
  return data;
}

test('official regions have explicit bounded parsing independent of the public cell budget', () => {
  assert.equal(V2_LIMITS.cells, 16384);
  assert.equal(V2_LIMITS.bytes, 524288);
  assert.equal(parseOfficialGlowwormRegion(region()).dimensions.width, 512);
  assert.throws(() => parseLevelV2(region()));
  for (const invalid of [region(513), region(512, 49), { ...region(), assetPackId: 'paper-theatre-v1' }, { ...region(), officialRegion: true }]) {
    assert.throws(() => parseOfficialGlowwormRegion(invalid));
  }
  const crowded = region();
  crowded.entities = Array.from({ length: 129 }, (_, i) => ({ ...crowded.entities[0], id: `copy-${i}` }));
  assert.throws(() => parseOfficialGlowwormRegion(crowded));
  assert.throws(() => parseOfficialGlowwormRegion({ ...region(), title: 'x'.repeat(786432) }));
});

test('all four bundled official regions retain their unchanged document bytes', () => {
  for (const name of ['outside', 'entrance', 'depths', 'river']) {
    const data = JSON.parse(readFileSync(new URL(`../../../apps/mobile/assets/levels/glowworm-${name}.region.json`, import.meta.url), 'utf8'));
    assert.deepEqual(parseOfficialGlowwormRegion(data), data);
  }
});
