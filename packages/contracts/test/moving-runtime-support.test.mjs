import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { canonicalJson, parseLevelV2, validateSnapshotV2, WORKSHOP_RUNTIME_SUPPORT } from '../dist/index.js';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/v2/moving-shores.json', import.meta.url), 'utf8')).document;
function movingMap(kind, pack, version) {
  const document = structuredClone(fixture);
  document.assetPackId = pack;
  delete document.themeId;
  document.entities = document.entities.filter(entity => ['playerSpawn', 'goal', kind].includes(entity.kind));
  const moving = document.entities.find(entity => entity.kind === kind);
  moving.definitionVersion = version;
  moving.activation = version === 2 ? null : { x: moving.x, y: moving.y - 1, width: moving.width, height: 1 };
  document.channels = document.channels.filter(channel => document.entities.some(entity => entity.binding === channel.id));
  document.links = [];
  return parseLevelV2(document, 'playable');
}

test('moving platform v2 grants follow the reviewed pack and preserve legacy document identities', () => {
  for (const [kind, pack] of [['railPlatform', 'paper-theatre-v1'], ['pressureLift', 'paper-theatre-v1'], ['ferryPlatform', 'paper-theatre-v1'], ['tiltElevator', 'round-door-gouache-v1']]) {
    for (const version of [1, 2]) {
      const document = movingMap(kind, pack, version);
      const identity = canonicalJson(document);
      assert.deepEqual(validateSnapshotV2(document, WORKSHOP_RUNTIME_SUPPORT), []);
      assert.equal(canonicalJson(document), identity);
      const old = { ...WORKSHOP_RUNTIME_SUPPORT, componentsByAssetPack: {
        ...WORKSHOP_RUNTIME_SUPPORT.componentsByAssetPack,
        [pack]: { ...WORKSHOP_RUNTIME_SUPPORT.componentsByAssetPack[pack], [kind]: 1 },
      } };
      assert.equal(validateSnapshotV2(document, old).some(issue => issue.code === 'RUNTIME_COMPONENT'), version === 2);
      const outside = { ...document, assetPackId: 'glowworm-gouache-v1' };
      if (kind === 'railPlatform' || kind === 'tiltElevator' || kind === 'ferryPlatform') {
        for (const assetPackId of ['glowworm-gouache-v1', 'alpine-gouache-v1', 'round-door-gouache-v1']) assert.deepEqual(validateSnapshotV2({ ...outside, assetPackId }, WORKSHOP_RUNTIME_SUPPORT), []);
      } else assert.ok(validateSnapshotV2(outside, WORKSHOP_RUNTIME_SUPPORT).some(issue => issue.code === 'RUNTIME_COMPONENT'));
    }
  }
  assert.deepEqual(validateSnapshotV2(movingMap('tiltElevator', 'paper-theatre-v1', 2), WORKSHOP_RUNTIME_SUPPORT), []);
  assert.deepEqual(validateSnapshotV2(movingMap('ferryPlatform', 'paper-theatre-v1', 2), WORKSHOP_RUNTIME_SUPPORT), []);
});
