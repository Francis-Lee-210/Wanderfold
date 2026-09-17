import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { canonicalJson, canonicalHash, createEmptyLevelV1, parseLevelV1, validateLevelV1 } from '../dist/index.js';

test('published cross-client fixtures keep their canonical bytes, hashes and rejection reasons', async () => {
  const fixture = JSON.parse(readFileSync(new URL('../fixtures/v1/starter.json', import.meta.url), 'utf8'));
  assert.deepEqual(validateLevelV1(fixture.document), []);
  assert.equal(canonicalJson(fixture.document), fixture.canonical);
  assert.equal(await canonicalHash(fixture.document), fixture.sha256);
  const invalid = JSON.parse(readFileSync(new URL('../fixtures/v1/invalid.json', import.meta.url), 'utf8'));
  for (const fixture of invalid) assert.ok(validateLevelV1(fixture.document).some(issue => issue.code === fixture.code), fixture.name);
});

test('V1 keeps the historical room dimensions, terrain and playable spawn/goal contract', () => {
  const source = createEmptyLevelV1();
  const parsed = parseLevelV1(source);
  assert.deepEqual(parsed, source);
  source.terrain[0] = 'solid';
  assert.equal(parsed.terrain[0], 'empty');
  assert.equal(parsed.terrain.length, 576);
});

test('V1 rejects extensions, unknown fields, missing goals, bounds and ambiguous occupancy', () => {
  const mutations = [
    [level => { level.schemaVersion = 2; }, 'VERSION'],
    [level => { level.rulesVersion = 1; }, 'UNKNOWN_FIELD'],
    [level => { level.dimensions.width = 64; }, 'DIMENSIONS'],
    [level => { level.terrain.pop(); }, 'TILE_COUNT'],
    [level => { level.terrain[0] = 'ice'; }, 'TERRAIN_KIND'],
    [level => { level.objects.pop(); }, 'GOAL_COUNT'],
    [level => { level.objects[0].x = 0.5; }, 'BOUNDS'],
    [level => { level.objects[0].y = 18; }, 'BOUNDS'],
    [level => { level.objects[0].y = 13; }, 'SOLID_OCCUPANCY'],
    [level => { level.objects.push({ ...level.objects[0], kind: 'spikeUp' }); }, 'OCCUPANCY'],
    [level => { level.objects.push({ kind: 'sensor', x: 0, y: 0 }); }, 'OBJECT_KIND'],
  ];
  for (const [mutate, code] of mutations) {
    const level = createEmptyLevelV1();
    mutate(level);
    assert.ok(validateLevelV1(level).some(issue => issue.code === code), code);
    assert.throws(() => parseLevelV1(level));
  }
});

test('canonical serialization sorts UTF-16 keys recursively and preserves array order', () => {
  assert.equal(canonicalJson({ z: [{ b: 2, a: 1 }, false], a: '纸艺' }), '{"a":"纸艺","z":[{"a":1,"b":2},false]}');
  assert.equal(canonicalJson({ '\ue000': 1, '😀': 2, a: 3 }), '{"a":3,"😀":2,"":1}');
  assert.equal(canonicalJson([-0, 1e30, 4.5, 0.002, 1e-27]), '[0,1e+30,4.5,0.002,1e-27]');
});

test('V1 bounds serialized input and rejects non-JSON values before traversing structure', () => {
  const oversized = { ...createEmptyLevelV1(), extra: '纸'.repeat(30_000) };
  assert.equal(validateLevelV1(oversized)[0].code, 'DOCUMENT_SIZE');
  const circular = createEmptyLevelV1(); circular.extra = circular;
  assert.equal(validateLevelV1(circular)[0].code, 'JSON_DATA');
});

test('canonical serialization refuses lossy, malformed or non-JSON input', () => {
  const cycle = {}; cycle.self = cycle;
  for (const value of [NaN, Infinity, undefined, BigInt(1), '\ud800', '\udc00', { '\ud800': 1 }, { [Symbol('x')]: 1 }, new Date(), Array(1), cycle]) {
    assert.throws(() => canonicalJson(value), TypeError);
  }
});

test('SHA256 is independent of property insertion order and changes with level content', async () => {
  const first = createEmptyLevelV1();
  const reordered = { objects: first.objects, terrain: first.terrain, dimensions: { tileSize: 32, height: 18, width: 32 }, schemaVersion: 1 };
  const expected = createHash('sha256').update(canonicalJson(first), 'utf8').digest('hex');
  assert.equal(await canonicalHash(first), expected);
  assert.equal(await canonicalHash(reordered), expected);
  first.terrain[0] = 'oneWay';
  assert.notEqual(await canonicalHash(first), expected);
});
