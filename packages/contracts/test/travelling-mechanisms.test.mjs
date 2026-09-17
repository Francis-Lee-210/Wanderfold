import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { COMPONENTS, canonicalHash, canonicalJson, validateLevelV2, validateSnapshotV2 } from '../dist/index.js';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/v2/travelling-mechanisms.json', import.meta.url), 'utf8'));
const newKinds = ['ferryPlatform', 'tiltElevator', 'prismBridge'];
const copy = () => structuredClone(fixture.document);
const find = (level, kind) => level.entities.find(entity => entity.kind === kind);

test('travelling fixture mutations retain explicit cross-client rejection codes', () => {
  const invalid = JSON.parse(readFileSync(new URL('../fixtures/v2/travelling-invalid.json', import.meta.url), 'utf8'));
  for (const example of invalid) {
    const level = copy(); level.entities[example.index] = example.valid;
    assert.deepEqual(validateLevelV2(level), [], example.name);
    level.entities[example.index] = example.invalid;
    assert.ok(validateLevelV2(level).some(issue => issue.code === example.code), example.name);
  }
});

test('travelling vehicles and prism bridge are additive and require compiled support', async () => {
  assert.deepEqual(validateLevelV2(fixture.document, 'playable'), []);
  assert.equal(canonicalJson(fixture.document), fixture.canonical);
  assert.equal(await canonicalHash(fixture.document), fixture.sha256);
  const old = JSON.parse(readFileSync(new URL('../fixtures/v2/catalogue.json', import.meta.url), 'utf8'));
  assert.equal(await canonicalHash(old.document), old.sha256);
  assert.ok(old.document.entities.some(entity => entity.kind === 'compassBeacon'));
  const support = { schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['paper-theatre-v1'],
    components: Object.fromEntries(fixture.document.entities.filter(entity => !newKinds.includes(entity.kind)).map(entity => [entity.kind, 1])) };
  assert.equal(validateSnapshotV2(fixture.document, support).filter(issue => issue.code === 'RUNTIME_COMPONENT').length, 3);
  for (const kind of newKinds) support.components[kind] = 1;
  assert.deepEqual(validateSnapshotV2(fixture.document, support), []);
});

test('new vehicles enforce their channel, size and speed contracts', () => {
  for (const [kind, source, maximum] of [['ferryPlatform', 'tiltX', 256], ['tiltElevator', 'tiltY', 192]]) {
    assert.deepEqual(COMPONENTS[kind].sources, [source]);
    for (const speed of [16, maximum]) {
      const level = copy(); find(level, kind).parameters.speed = speed;
      assert.deepEqual(validateLevelV2(level), []);
    }
    for (const patch of [{ width: 1 }, { width: 9 }, { height: 2 }, { binding: 'ch-audioLevel' }]) {
      const level = copy(); Object.assign(find(level, kind), patch);
      assert.ok(validateLevelV2(level).length, `${kind}: ${JSON.stringify(patch)}`);
    }
    const level = copy(); find(level, kind).parameters.speed = maximum + 1;
    assert.ok(validateLevelV2(level).some(issue => issue.code === 'PARAMETER'));
  }
});

test('new tracks are monotonic in either direction and do not change legacy track acceptance', () => {
  for (const kind of ['ferryPlatform', 'tiltElevator']) {
    const axis = kind === 'ferryPlatform' ? 'x' : 'y';
    for (const sign of [-1, 1]) {
      const level = copy(); const entity = find(level, kind);
      entity.track = [0, 2, 4].map(distance => ({ x: entity.x, y: entity.y, [axis]: entity[axis] + sign * distance }));
      assert.deepEqual(validateLevelV2(level), [], `${kind}: direction ${sign}`);
      entity.track.push({ x: entity.x, y: entity.y, [axis]: entity[axis] + sign * 3 });
      assert.ok(validateLevelV2(level).some(issue => issue.code === 'TRACK_DIRECTION'));
    }
  }
  for (const kind of ['railPlatform', 'pressureLift']) {
    const level = copy(); const entity = find(level, kind);
    entity.track.push({ ...entity.track[0] });
    assert.deepEqual(validateLevelV2(level), [], kind);
  }
});

test('prism bridge reserves three rows and has a fixed permanent-success contract', () => {
  assert.deepEqual(COMPONENTS.prismBridge.sources, ['relativeRotation']);
  assert.deepEqual(COMPONENTS.prismBridge.inputs, { enabled: 'held' });
  assert.deepEqual(COMPONENTS.prismBridge.outputs, { active: 'held' });
  for (const width of [4, 12]) {
    const level = copy(); find(level, 'prismBridge').width = width;
    assert.deepEqual(validateLevelV2(level), []);
  }
  for (const patch of [{ height: 2 }, { width: 13 }, { track: [{ x: 45, y: 48 }, { x: 46, y: 48 }] }, { binding: 'ch-heading' }]) {
    const level = copy(); Object.assign(find(level, 'prismBridge'), patch);
    assert.ok(validateLevelV2(level).length);
  }
  const changingLatch = copy(); find(changingLatch, 'prismBridge').parameters.latch = false;
  assert.ok(validateLevelV2(changingLatch).some(issue => issue.code === 'UNKNOWN_FIELD'));
  const obstructed = copy(); const bridge = find(obstructed, 'prismBridge');
  obstructed.terrain[(bridge.y + 2) * obstructed.dimensions.width + bridge.x + 2] = 'solid';
  assert.ok(validateLevelV2(obstructed).some(issue => issue.code === 'TERRAIN_OCCUPANCY'));
});
