import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { COMPONENTS, canonicalHash, canonicalJson, isMovingMarkedShore, isWindFieldControl, markedShoreBounds, validateLevelV2, validateSnapshotV2 } from '../dist/index.js';

const fixture = name => JSON.parse(readFileSync(new URL(`../fixtures/v2/${name}.json`, import.meta.url), 'utf8'));
const codes = document => validateLevelV2(document, 'playable').map(issue => issue.code);

test('wind version 2 derives exactly its field bounds and keeps historical wind identity', async () => {
  const source = fixture('wind-controls');
  assert.deepEqual(codes(source.document), []);
  assert.equal(canonicalJson(source.document), source.canonical);
  assert.equal(await canonicalHash(source.document), source.sha256);
  assert.equal(COMPONENTS.windField.version, 2);
  assert.deepEqual(COMPONENTS.windField.supportedVersions, [1, 2]);
  assert.equal(COMPONENTS.windField.sources[0], 'tiltX');
  for (const wind of source.document.entities.filter(entity => entity.kind === 'windField')) {
    assert.equal(isWindFieldControl(wind), true);
    assert.equal(isMovingMarkedShore(wind), false);
    assert.deepEqual(markedShoreBounds(wind), {x: wind.x, y: wind.y, width: wind.width, height: wind.height});
    assert.deepEqual(markedShoreBounds(wind, {x: 0.5, y: 0.5}), markedShoreBounds(wind));
    assert.equal(wind.activation, null);
  }
  for (const name of ['catalogue', 'folding-bridge', 'compass-bridge', 'travelling-mechanisms', 'moving-shores', 'glowworm', 'alpine', 'flame-vent']) {
    const legacy = fixture(name);
    assert.equal(canonicalJson(legacy.document), legacy.canonical, name);
    assert.equal(await canonicalHash(legacy.document), legacy.sha256, name);
    const wind = legacy.document.entities.find(entity => entity.kind === 'windField');
    if (wind) {
      assert.equal(wind.definitionVersion, 1);
      assert.equal(legacy.document.channels.find(channel => channel.id === wind.binding).source, 'tiltY');
      assert.equal(isWindFieldControl(wind), false);
      assert.deepEqual(markedShoreBounds(wind), wind.activation);
    }
  }
});

test('wind source follows its version and axis while activation version rules remain strict', () => {
  for (const version of [1, 2]) for (const axis of ['horizontal', 'vertical']) for (const source of ['tiltX', 'tiltY', 'audioLevel']) {
    const level = fixture('catalogue').document;
    const wind = level.entities.find(entity => entity.kind === 'windField');
    wind.definitionVersion = version;
    wind.parameters.axis = axis;
    wind.binding = `ch-${source}`;
    if (version === 2) wind.activation = null;
    level.channels = level.channels.filter(channel => level.entities.some(entity => entity.binding === channel.id));
    const allowed = source === 'audioLevel' || source === (version === 2 && axis === 'horizontal' ? 'tiltX' : 'tiltY');
    assert.equal(codes(level).includes('BINDING'), !allowed, `${version} ${axis} ${source}`);
    if (allowed) assert.deepEqual(codes(level), []);
  }
  for (const version of [1, 2]) {
    const level = fixture('catalogue').document;
    const wind = level.entities.find(entity => entity.kind === 'windField');
    wind.definitionVersion = version;
    wind.binding = 'ch-audioLevel';
    wind.activation = version === 1 ? null : {x: 2, y: 2, width: 2, height: 2};
    assert.ok(codes(level).includes('ACTIVATION'));
    wind.definitionVersion = 3;
    assert.ok(codes(level).includes('DEFINITION_VERSION'));
  }
});

test('wind version support must be explicitly registered at the snapshot gate', () => {
  const level = fixture('wind-controls').document;
  const runtime = {schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['paper-theatre-v1'],
    components: Object.fromEntries(Object.entries(COMPONENTS).map(([kind, definition]) => [kind, definition.supportedVersions]))};
  assert.deepEqual(validateSnapshotV2(level, runtime), []);
  runtime.components.windField = [1];
  assert.equal(validateSnapshotV2(level, runtime).filter(issue => issue.code === 'RUNTIME_COMPONENT').length, 3);
  assert.deepEqual(validateSnapshotV2(fixture('catalogue').document, runtime), []);
});
