import assert from 'node:assert/strict';
import test from 'node:test';
import { CHANNELS, COMPONENTS, componentDefaults, canonicalJson, parseLevelV2, validateLevelV2, validV2Dimensions, maxV2Dimension, V2_LIMITS } from '../dist/index.js';
import { largeMap, manyLongRails } from './support/large-maps.mjs';

for (const [width, height] of [[512, 32], [1024, 16], [16, 1024], [1365, 12]]) {
  test(`accepts a ${width} × ${height} ordinary map without changing its dense wire format`, () => {
    const value = largeMap(width, height), parsed = parseLevelV2(value, 'playable');
    assert.equal(canonicalJson(parsed), canonicalJson(value));
    assert.equal(parsed.terrain.length, width * height);
  });
}
test('checks safe dimensions and area before allocating terrain validation tables', () => {
  for (const [width, height] of [[565, 29], [17, 964], [512, 33], [16, 1025], [1366, 12], [1e100, 12], [Infinity, 12], [16.5, 12], [0, 12], [16, 0], [16, -1]]) {
    assert.equal(validV2Dimensions(width, height), false);
    const value = { ...largeMap(16, 12), dimensions: { width, height, tileSize: 32 } };
    assert.throws(() => parseLevelV2(value));
  }
  assert.equal(maxV2Dimension(32, 'width'), 512);
  assert.equal(maxV2Dimension(512, 'height'), 32);
  assert.equal(maxV2Dimension(NaN, 'width'), 1365);
  const wrongCount = largeMap(); wrongCount.terrain.pop();
  assert.ok(validateLevelV2(wrongCount).some(issue => issue.code === 'TILE_COUNT'));
});
test('retains the canonical UTF-8 limit separately from the area budget', () => {
  const value = largeMap();
  value.extra = 'x'.repeat(V2_LIMITS.bytes);
  assert.equal(validateLevelV2(value)[0].code, 'DOCUMENT_SIZE');
});
test('checks all long rail segments with bounded diagnostics', () => {
  const value = manyLongRails();
  assert.equal(value.entities.length, 256);
  assert.deepEqual(validateLevelV2(value, 'playable'), []);
  value.terrain[4 * 1365 + 1300] = 'solid';
  const issues = validateLevelV2(value);
  assert.ok(issues.some(issue => issue.code === 'TERRAIN_OCCUPANCY'));
  assert.equal(issues.length, V2_LIMITS.issues);
  assert.equal(issues.at(-1).code, 'ISSUE_LIMIT');
});
test('rejects an invalid folding footprint before constructing its sweep', () => {
  const value = largeMap(1365, 12);
  value.entities.push({ ...manyLongRails().entities[2], id: 'bad-fold', kind: 'foldingBridge', x: 0, y: 0, width: 1365, height: 12, track: [] });
  const issues = validateLevelV2(value);
  assert.ok(issues.some(issue => issue.code === 'FOOTPRINT'));
  assert.ok(!issues.some(issue => issue.code === 'SWEEP_BOUNDS' || issue.code === 'OCCUPANCY'));
});
test('one swept rectangle detects an interior tile and the far footprint edge', () => {
  const value = manyLongRails();
  value.entities = value.entities.slice(0, 3);
  value.terrain[4 * 1365 + 900] = 'oneWay';
  assert.ok(validateLevelV2(value).some(issue => issue.code === 'TERRAIN_OCCUPANCY'));
  value.terrain.fill('empty');
  value.entities[2].track = [{ x: 0, y: 4 }, { x: 1362, y: 4 }];
  value.terrain[4 * 1365 + 1364] = 'solid';
  assert.ok(validateLevelV2(value).some(issue => issue.code === 'TERRAIN_OCCUPANCY'));
});
test('swept terrain checks cover vertical motion and leave adjacent clear columns valid', () => {
  const value = largeMap(16, 1024), source = manyLongRails().entities[2];
  const channel = COMPONENTS.pressureLift.sources[0];
  value.channels = [{ id: 'pressure', source: channel, fallback: CHANNELS[channel].fallback }];
  value.entities.push({ ...source, id: 'lift', kind: 'pressureLift', x: 4, y: 900,
    width: 3, height: 1, parameters: componentDefaults('pressureLift'), binding: 'pressure',
    activation: { x: 4, y: 900, width: 3, height: 2 }, track: [{ x: 4, y: 900 }, { x: 4, y: 2 }] });
  assert.deepEqual(validateLevelV2(value), []);
  value.terrain[450 * 16 + 7] = 'solid';
  assert.deepEqual(validateLevelV2(value), []);
  value.terrain[450 * 16 + 6] = 'solid';
  assert.ok(validateLevelV2(value).some(issue => issue.code === 'TERRAIN_OCCUPANCY'));
  value.terrain[450 * 16 + 6] = 'oneWay';
  assert.ok(validateLevelV2(value).some(issue => issue.code === 'TERRAIN_OCCUPANCY'));
});
