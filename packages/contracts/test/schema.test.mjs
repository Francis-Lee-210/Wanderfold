import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import { CHANNELS, COMPONENTS, validateLevelV2 } from '../dist/index.js';

const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

test('published schemas compile in strict 2020-12 mode and accept their fixtures', () => {
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  const v1 = ajv.compile(json('../schema/level-v1.schema.json'));
  const v2 = ajv.compile(json('../schema/level-v2.schema.json'));
  assert.equal(v1(json('../fixtures/v1/starter.json').document), true, JSON.stringify(v1.errors));
  assert.equal(v2(json('../fixtures/v2/moving-shores.json').document), true, JSON.stringify(v2.errors));
  assert.equal(v2(json('../fixtures/v2/wind-controls.json').document), true, JSON.stringify(v2.errors));
  const wind = json('../fixtures/v2/wind-controls.json').document;
  wind.entities.find(entity => entity.kind === 'windField').activation = {x: 0, y: 0, width: 1, height: 1};
  assert.equal(v2(wind), false);
  const source = json('../fixtures/v2/catalogue.json').document;
  assert.equal(v2(source), true, JSON.stringify(v2.errors));
  assert.equal(v2(json('../fixtures/v2/folding-bridge.json').document), true, JSON.stringify(v2.errors));
  assert.equal(v2(json('../fixtures/v2/travelling-mechanisms.json').document), true, JSON.stringify(v2.errors));
  for (const kind of ['spikeUp', 'spikeDown', 'spikeLeft', 'spikeRight']) {
    const tall = structuredClone(source);
    const spike = tall.entities.find(entity => entity.kind === kind);
    spike.definitionVersion = 2;
    assert.equal(v2(tall), true, JSON.stringify(v2.errors));
    spike.definitionVersion = 3;
    assert.equal(v2(tall), false);
  }
  const unsupportedVersion = structuredClone(source);
  unsupportedVersion.entities.find(entity => entity.kind === 'goal').definitionVersion = 2;
  assert.equal(v2(unsupportedVersion), false);
  for (const entry of json('../fixtures/v2/components.json')) {
    const document = structuredClone(source);
    document.entities[entry.index] = entry.invalid;
    assert.equal(v2(document), false, entry.kind);
  }
  const bad = structuredClone(source);
  bad.channels[0].fallback = 'none';
  assert.equal(v2(bad), false);
  const incomplete = structuredClone(source);
  incomplete.entities = []; incomplete.links = [];
  assert.equal(v2(incomplete), true);
  assert.ok(validateLevelV2(incomplete, 'playable').some(issue => issue.code === 'SPAWN_COUNT'));
});

test('published catalogue matches immutable runtime-neutral definitions and stable visual IDs', () => {
  const exported = json('../schema/component-catalogue.json');
  assert.deepEqual(exported, { version: 1, channels: CHANNELS, components: COMPONENTS });
  for (const [kind, definition] of Object.entries(COMPONENTS)) {
    assert.equal(definition.visualId, `component.${kind}`);
    assert.ok(Object.isFrozen(definition));
    assert.ok(Object.isFrozen(definition.parameters));
    assert.ok(Object.isFrozen(definition.supportedVersions));
  }
});
