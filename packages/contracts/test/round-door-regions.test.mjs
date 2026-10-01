import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseLevelV2, parseOfficialRoundDoorRegion, parseOfficialGlowwormRegion, V2_LIMITS } from '../dist/index.js';
import { largeMap } from './support/large-maps.mjs';

const region = () => JSON.parse(readFileSync(new URL('../../../apps/mobile/assets/levels/round-door-companions.region.json', import.meta.url), 'utf8'));

test('round-door regions within the public budget also support ordinary parsing', () => {
  const data = region();
  assert.equal(data.dimensions.width, 180);
  assert.equal(parseOfficialRoundDoorRegion(data).dimensions.width, 180);
  assert.equal(V2_LIMITS.cells, 16384);
  assert.deepEqual(parseLevelV2(data), data);
  assert.throws(() => parseOfficialGlowwormRegion(data));
  for (const invalid of [
    { ...data, assetPackId: 'glowworm-gouache-v1' },
    { ...data, officialRegion: true },
    { ...data, dimensions: { ...data.dimensions, width: 513 } },
    { ...data, dimensions: { ...data.dimensions, height: 49 } },
    { ...data, title: 'x'.repeat(786432) },
    { ...data, entities: Array.from({ length: 129 }, (_, i) => ({ ...data.entities[0], id: `entity-${i}` })) },
  ]) assert.throws(() => parseOfficialRoundDoorRegion(invalid));
});

test('only the matching trusted caller grants the larger official cell budget', () => {
  for (const height of [36, 48]) {
    const data = { ...largeMap(512, height), assetPackId: 'round-door-gouache-v1' };
    assert.deepEqual(parseOfficialRoundDoorRegion(data), data);
    assert.throws(() => parseOfficialGlowwormRegion(data));
    assert.throws(() => parseLevelV2(data));
    if (height === 36) {
      assert.ok(Buffer.byteLength(JSON.stringify(data)) < V2_LIMITS.bytes);
      assert.throws(() => parseLevelV2(data), error => error.issues.some(issue => issue.code === 'DIMENSIONS'));
    }
    assert.throws(() => parseOfficialRoundDoorRegion({ ...data, officialRegion: true }));
    assert.throws(() => parseOfficialRoundDoorRegion({ ...data, dimensions: { width: 513, height, tileSize: 32 } }),
      error => error.issues.some(issue => issue.code === 'DIMENSIONS' && issue.message.includes('512 × 48')));
  }
});
