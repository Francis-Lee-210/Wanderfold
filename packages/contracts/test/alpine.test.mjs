import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { LEVEL_THEMES, COMPONENTS, canonicalHash, validateLevelV2 } from '../dist/index.js';

const fixture = name => JSON.parse(readFileSync(new URL(`../fixtures/v2/${name}.json`, import.meta.url)));
test('alpine fixture roundtrips, every theme is explicit and legacy hashes stay unchanged', async () => {
  const alpine = fixture('alpine');
  assert.deepEqual(validateLevelV2(alpine.document, 'playable'), []);
  assert.equal(await canonicalHash(alpine.document), alpine.sha256);
  for (const themeId of Object.keys(LEVEL_THEMES).filter(id => LEVEL_THEMES[id].assetPackId === 'alpine-gouache-v1')) {
    assert.deepEqual(validateLevelV2({ ...alpine.document, themeId }), []);
  }
  for (const themeId of ['cave', null, 'summit-cutscene']) {
    assert.ok(validateLevelV2({ ...alpine.document, themeId }).some(x => x.code === 'THEME'));
  }
  assert.ok(validateLevelV2({ ...alpine.document, assetPackId: 'paper-theatre-v1' }).some(x => x.code === 'THEME'));
  const legacy = fixture('catalogue');
  assert.equal(await canonicalHash(legacy.document), legacy.sha256);
  assert.ok(!Object.hasOwn(legacy.document, 'themeId'));
});
test('all alpine controls reject out-of-range authored parameters', () => {
  for (const entity of fixture('alpine').document.entities.filter(e => e.id.startsWith('alpine-'))) {
    for (const [key, definition] of Object.entries(COMPONENTS[entity.kind].parameters)) {
      const document = fixture('alpine').document;
      const target = document.entities.find(e => e.id === entity.id);
      target.parameters[key] = definition.type === 'integer' ? definition.max + 1 : 'invalid';
      assert.ok(validateLevelV2(document).some(x => x.code === 'PARAMETER'), `${entity.kind}.${key}`);
    }
  }
});
