import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import { COMPONENTS, UNIVERSAL_TRAVERSAL_COMPONENTS, componentParameters, componentDefaults, canonicalHash, canonicalJson, validateLevelV2, validateSnapshotV2, WORKSHOP_RUNTIME_PROFILES } from '../dist/index.js';
const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const schema = new Ajv2020({ strict: true, allErrors: true }).compile(read('../schema/level-v2.schema.json'));
const legacy = () => read('../fixtures/v2/glowworm.json');
const slides = () => read('../fixtures/v2/slide-controls.json');

test('slide parameter defaults resolve by version and historical bytes and hash remain fixed', async () => {
  assert.equal(COMPONENTS.slideZone.version, 2);
  assert.deepEqual(COMPONENTS.slideZone.supportedVersions, [1, 2]);
  assert.deepEqual(componentDefaults('slideZone', 1), { speed: 360 });
  assert.deepEqual(componentDefaults('slideZone'), { speed: 360, direction: 'both' });
  assert.deepEqual(Object.keys(componentParameters('slideZone', 1)), ['speed']);
  const old = legacy();
  assert.equal(canonicalJson(old.document), old.canonical);
  assert.equal(await canonicalHash(old.document), old.sha256);
  assert.equal(old.document.entities.find(e => e.kind === 'slideZone').definitionVersion, 1);
  for (const row of slides()) {
    assert.deepEqual(validateLevelV2(row.document, 'playable'), []);
    assert.equal(schema(row.document), true);
    assert.equal(canonicalJson(row.document), row.canonical);
    assert.equal(await canonicalHash(row.document), row.sha256);
    assert.notEqual(row.sha256, old.sha256);
  }
});

test('TS and JSON schema enforce exact slide parameters for both versions', () => {
  for (const [version, parameters] of [[1, { speed: 360, direction: 'right' }], [2, { speed: 360 }], [2, { speed: 360, direction: 'up' }], [2, { speed: 239, direction: 'both' }], [2, { speed: 521, direction: 'left' }]]) {
    const document = legacy().document;
    Object.assign(document.entities.find(e => e.kind === 'slideZone'), { definitionVersion: version, parameters });
    assert.notEqual(validateLevelV2(document).length, 0);
    assert.equal(schema(document), false);
  }
});

test('every reviewed pack explicitly grants the nine traversal kinds and both slide versions', () => {
  for (const profile of Object.values(WORKSHOP_RUNTIME_PROFILES)) {
    for (const kind of UNIVERSAL_TRAVERSAL_COMPONENTS) assert.ok(Object.hasOwn(profile.components, kind), kind);
    assert.deepEqual(profile.components.slideZone, [1, 2]);
    for (const original of [legacy(), ...slides()]) {
      const document = structuredClone(original.document);
      document.assetPackId = profile.assetPacks[0];
      document.entities = document.entities.filter(e => ['playerSpawn', 'goal', 'slideZone'].includes(e.kind));
      document.channels = document.channels.filter(c => document.entities.some(e => e.binding === c.id));
      assert.deepEqual(validateSnapshotV2(document, profile), []);
      const stale = { ...profile, components: { ...profile.components, slideZone: 1 } };
      assert.equal(validateSnapshotV2(document, stale).some(i => i.code === 'RUNTIME_COMPONENT'), document.entities.find(e => e.kind === 'slideZone').definitionVersion === 2);
    }
  }
});
