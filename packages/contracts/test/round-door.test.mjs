import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { COMPONENTS, LEVEL_THEMES, canonicalHash, validateLevelV2, validateSnapshotV2 } from '../dist/index.js';
const fixture = () => JSON.parse(readFileSync(new URL('../fixtures/v2/flame-vent.json', import.meta.url)));
test('flame fixture keeps canonical identity and explicit theme compatibility', async () => {
  const f = fixture();
  assert.deepEqual(validateLevelV2(f.document), []);
  assert.equal(await canonicalHash(f.document), f.sha256);
  for (const themeId of ['round-door-pastoral', 'round-door-volcanic']) {
    assert.equal(LEVEL_THEMES[themeId].assetPackId, 'round-door-gouache-v1');
    const d = { ...f.document, assetPackId: 'round-door-gouache-v1', themeId };
    assert.deepEqual(validateLevelV2(d), []);
    assert.ok(validateLevelV2({ ...d, assetPackId: 'paper-theatre-v1' }).some(x => x.code === 'THEME'));
  }
});
test('every flame timing bound rejects malformed or unsafe authoring', () => {
  for (const [key, def] of Object.entries(COMPONENTS.flameVent.parameters)) {
    for (const value of [def.min - 1, def.max + 1, '1000', 0.5]) {
      const d = fixture().document;
      d.entities.find(e => e.kind === 'flameVent').parameters[key] = value;
      assert.ok(validateLevelV2(d).some(x => x.code === 'PARAMETER'), `${key}: ${value}`);
    }
  }
});
test('editable fire remains rejected by a runtime without explicit support', () => {
  const d = fixture().document;
  const runtime = {schemaVersions:[2], rulesVersions:['swaybound-1'], assetPacks:['paper-theatre-v1'], components:Object.fromEntries(Object.entries(COMPONENTS).filter(([id]) => id !== 'flameVent').map(([id, def]) => [id, def.supportedVersions]))};
  assert.ok(validateSnapshotV2(d, runtime).some(x => x.code === 'RUNTIME_COMPONENT'));
  assert.ok(validateSnapshotV2({...d,assetPackId:'round-door-gouache-v1',themeId:'round-door-volcanic'}, runtime).some(x => x.code === 'RUNTIME_VERSION'));
});
