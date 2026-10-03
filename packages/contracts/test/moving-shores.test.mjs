import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { COMPONENTS, canonicalHash, isMovingMarkedShore, markedShoreBounds, validateLevelV2 } from '../dist/index.js';
const fixture = () => JSON.parse(readFileSync(new URL('../fixtures/v2/moving-shores.json', import.meta.url), 'utf8'));
const kinds = ['railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator'];
test('automatic moving shores share a canonical fixture and retain version-one support', async () => {
  const {document, sha256} = fixture();
  assert.deepEqual(validateLevelV2(document, 'playable'), []);
  assert.equal(await canonicalHash(document), sha256);
  for (const kind of kinds) {
    assert.equal(COMPONENTS[kind].version, 2);
    assert.deepEqual(COMPONENTS[kind].supportedVersions, [1, 2]);
    const entity = document.entities.find(entity => entity.kind === kind);
    assert.equal(isMovingMarkedShore(entity), true);
    assert.deepEqual(markedShoreBounds(entity, {x: 3.25, y: 1.5}), {x: 3.25, y: -2.5, width: entity.width, height: 5});
  }
});
test('only version-two moving platforms accept null activation', () => {
  for (const kind of kinds) {
    const {document} = fixture();
    const entity = document.entities.find(entity => entity.kind === kind);
    entity.activation = {x: entity.x, y: entity.y - 2, width: entity.width, height: 2};
    assert.ok(validateLevelV2(document).some(issue => issue.code === 'ACTIVATION'), kind);
    entity.definitionVersion = 1;
    assert.deepEqual(validateLevelV2(document), [], kind);
    entity.activation = null;
    assert.ok(validateLevelV2(document).some(issue => issue.code === 'ACTIVATION'), kind);
    entity.definitionVersion = 3;
    assert.ok(validateLevelV2(document).some(issue => issue.code === 'DEFINITION_VERSION'), kind);
  }
});
test('legacy translation and fixed authored areas remain unchanged', () => {
  for (const kind of kinds) {
    const entity = {...fixture().document.entities.find(entity => entity.kind === kind), definitionVersion: 1,
      activation: {x: 2, y: 3, width: 7, height: 6}};
    const moved = markedShoreBounds(entity, {x: entity.x + 2, y: entity.y + 3});
    assert.deepEqual(moved, ['ferryPlatform', 'tiltElevator'].includes(kind)
      ? {x: 4, y: 6, width: 7, height: 6} : entity.activation);
  }
});
test('automatic shores may extend above the map while board tracks remain bounded', () => {
  const {document} = fixture();
  const entity = document.entities.find(entity => entity.kind === 'tiltElevator');
  entity.track[1].y = 0;
  assert.deepEqual(validateLevelV2(document), []);
  entity.track[1].y = -1;
  assert.ok(validateLevelV2(document).some(issue => issue.code === 'TRACK_BOUNDS'));
});
