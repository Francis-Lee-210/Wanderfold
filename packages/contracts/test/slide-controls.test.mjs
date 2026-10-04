import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import { COMPONENTS, UNIVERSAL_TRAVERSAL_COMPONENTS, componentParameters, componentDefaults, canonicalHash, canonicalJson, validateLevelV2, validateSnapshotV2, WORKSHOP_RUNTIME_PROFILES } from '../dist/index.js';
const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const schema = new Ajv2020({ strict: true, allErrors: true }).compile(read('../schema/level-v2.schema.json'));
const legacy = () => read('../fixtures/v2/glowworm.json');
const retired = () => read('../fixtures/v2/retired-slide-controls.json');

test('new slides keep V1 speed-only defaults and historical bytes and hash', async () => {
  assert.equal(COMPONENTS.slideZone.version, 1);
  assert.deepEqual(COMPONENTS.slideZone.supportedVersions, [1]);
  assert.deepEqual(componentDefaults('slideZone'), { speed: 360 });
  assert.deepEqual(Object.keys(componentParameters('slideZone', 1)), ['speed']);
  const old = legacy();
  assert.equal(canonicalJson(old.document), old.canonical);
  assert.equal(await canonicalHash(old.document), old.sha256);
  assert.equal(old.document.entities.find(e => e.kind === 'slideZone').definitionVersion, 1);
  assert.deepEqual(validateLevelV2(old.document, 'playable'), []);
  assert.equal(schema(old.document), true);
});

test('retired V2 slides fail TS, schema and runtime validation without rewriting snapshots', () => {
  for (const row of retired()) {
    const before = JSON.stringify(row);
    assert.notEqual(validateLevelV2(row.document, 'playable').length, 0);
    assert.equal(schema(row.document), false);
    for (const profile of Object.values(WORKSHOP_RUNTIME_PROFILES)) {
      assert.notEqual(validateSnapshotV2(row.document, profile).length, 0);
    }
    assert.equal(JSON.stringify(row), before);
  }
  for (const parameters of [{ speed: 360, direction: 'right' }, { speed: 239 }, { speed: 521 }]) {
    const document = legacy().document;
    document.entities.find(e => e.kind === 'slideZone').parameters = parameters;
    assert.notEqual(validateLevelV2(document).length, 0);
    assert.equal(schema(document), false);
  }
});

test('all reviewed packs retain universal mechanisms and grant only V1 slides', () => {
  for (const profile of Object.values(WORKSHOP_RUNTIME_PROFILES)) {
    for (const kind of UNIVERSAL_TRAVERSAL_COMPONENTS) assert.ok(Object.hasOwn(profile.components, kind), kind);
    assert.equal(profile.components.slideZone, 1);
    const document = legacy().document;
    document.assetPackId = profile.assetPacks[0];
    document.entities = document.entities.filter(e => ['playerSpawn', 'goal', 'slideZone'].includes(e.kind));
    document.channels = document.channels.filter(c => document.entities.some(e => e.binding === c.id));
    assert.deepEqual(validateSnapshotV2(document, profile), []);
  }
});
