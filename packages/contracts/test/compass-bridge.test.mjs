import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { canonicalHash, canonicalJson, validateLevelV2, validateSnapshotV2 } from '../dist/index.js';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/v2/compass-bridge.json', import.meta.url), 'utf8'));
test('compass bridge is additive, canonical, and requires explicit runtime support', async () => {
  assert.deepEqual(validateLevelV2(fixture.document, 'playable'), []);
  assert.equal(canonicalJson(fixture.document), fixture.canonical);
  assert.equal(await canonicalHash(fixture.document), fixture.sha256);
  const components = Object.fromEntries(fixture.document.entities.filter(e => e.kind !== 'compassBridge').map(e => [e.kind, 1]));
  const runtime = { schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['paper-theatre-v1'], components };
  assert.ok(validateSnapshotV2(fixture.document, runtime).some(i => i.code === 'RUNTIME_COMPONENT'));
  assert.deepEqual(validateSnapshotV2(fixture.document, { ...runtime, components: { ...components, compassBridge: 1 } }), []);
});
test('compass authors choose cardinals and bounded forgiving holds, reserving the whole disc', () => {
  for (const direction of ['north', 'east', 'south', 'west']) {
    const level = structuredClone(fixture.document);
    level.entities.at(-1).parameters.direction = direction;
    assert.deepEqual(validateLevelV2(level), []);
  }
  for (const parameters of [{ direction: 'north-east' }, { toleranceDegrees: 0 }, { toleranceDegrees: 90 }, { dwellMs: 0 }]) {
    const level = structuredClone(fixture.document);
    Object.assign(level.entities.at(-1).parameters, parameters);
    assert.ok(validateLevelV2(level).some(i => i.code === 'PARAMETER'));
  }
  const obstructed = structuredClone(fixture.document);
  obstructed.terrain[47 * 96 + 51] = 'solid';
  assert.ok(validateLevelV2(obstructed).some(i => i.code === 'TERRAIN_OCCUPANCY'));
});
