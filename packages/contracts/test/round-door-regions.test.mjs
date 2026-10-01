import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseLevelV2, parseOfficialRoundDoorRegion, parseOfficialGlowwormRegion, V2_LIMITS } from '../dist/index.js';

const region = () => JSON.parse(readFileSync(new URL('../../../apps/mobile/assets/levels/round-door-companions.region.json', import.meta.url), 'utf8'));

test('long round-door regions require their explicit official entry point', () => {
  const data = region();
  assert.equal(data.dimensions.width, 176);
  assert.equal(parseOfficialRoundDoorRegion(data).dimensions.width, 176);
  assert.equal(V2_LIMITS.maxWidth, 128);
  assert.throws(() => parseLevelV2(data));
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
