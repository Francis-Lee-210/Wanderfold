import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { canonicalHash, canonicalJson, parseLevelV2, validateLevelV2, validateSnapshotV2 } from '../dist/index.js';
const fixture = JSON.parse(readFileSync(new URL('../fixtures/v2/folding-bridge.json', import.meta.url), 'utf8'));
const room = () => structuredClone(fixture.document);
const bridge = level => level.entities.find(entity => entity.id === 'folding');
test('folding bridge additive fixture has canonical identity and an explicit runtime gate', async () => {
  assert.deepEqual(validateLevelV2(fixture.document, 'playable'), []);
  assert.equal(canonicalJson(fixture.document), fixture.canonical);
  assert.equal(await canonicalHash(fixture.document), fixture.sha256);
  const components = Object.fromEntries(fixture.document.entities.filter(e => e.kind !== 'foldingBridge').map(e => [e.kind, 1]));
  const runtime = { schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['paper-theatre-v1'], components };
  assert.equal(validateSnapshotV2(fixture.document, runtime).at(-1).code, 'RUNTIME_COMPONENT');
  assert.deepEqual(validateSnapshotV2(fixture.document, { ...runtime, components: { ...components, foldingBridge: 1 } }), []);
});
test('both hinge directions reserve the full sweep against terrain, occupants and map edges', () => {
  for (const direction of ['left', 'right']) {
    const level = room(); bridge(level).parameters.foldDirection = direction;
    assert.doesNotThrow(() => parseLevelV2(level));
    for (const tile of ['solid', 'oneWay']) {
      const blocked = structuredClone(level); blocked.terrain[47 * 96 + 51] = tile;
      assert.ok(validateLevelV2(blocked).some(issue => issue.code === 'TERRAIN_OCCUPANCY'));
    }
    const occupied = structuredClone(level); Object.assign(occupied.entities.find(e => e.kind === 'goal'), { x: 51, y: 47 });
    assert.ok(validateLevelV2(occupied).some(issue => issue.code === 'OCCUPANCY'));
    occupied.entities.reverse();
    assert.ok(validateLevelV2(occupied).some(issue => issue.code === 'OCCUPANCY'));
    const edge = structuredClone(level); bridge(edge).y = 2;
    assert.ok(validateLevelV2(edge).some(issue => issue.code === 'SWEEP_BOUNDS'));
  }
});
test('folding length, direction, alignment and source reject unsupported values', () => {
  for (const patch of [{ width: 9 }, { parameters: { ...bridge(room()).parameters, foldDirection: 'down' } }, { parameters: { ...bridge(room()).parameters, dwellMs: 0 } }, { binding: 'ch-stability' }]) {
    const level = room(); Object.assign(bridge(level), patch);
    assert.ok(validateLevelV2(level).length > 0);
  }
});
