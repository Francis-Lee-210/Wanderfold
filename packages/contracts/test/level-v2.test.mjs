import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHANNELS, COMPONENTS, COMPONENT_KINDS, SENSOR_FAMILIES, V2_LIMITS, canonicalHash, canonicalJson, createLevelV2, createEmptyLevelV1, upgradeV1ToV2, parseLevelV2, validateLevelV2, validateSnapshotV2, signalEvaluationOrder } from '../dist/index.js';

const fixture = name => JSON.parse(readFileSync(new URL(`../fixtures/v2/${name}.json`, import.meta.url), 'utf8'));
const cavernKinds = ['slope','slideZone','headlamp','lightSwarm','glowThread','sideCurrent','crumblingLedge','lowArch','fixedLamp'];
const catalogue = () => fixture('catalogue').document;
const hasCode = (document, code, mode = 'draft') => assert.ok(validateLevelV2(document, mode).some(issue => issue.code === code), code);

test('the full catalogue fixture keeps its shared canonical identity', async () => {
  const expected = fixture('catalogue');
  assert.deepEqual(validateLevelV2(expected.document, 'playable'), []);
  assert.equal(canonicalJson(expected.document), expected.canonical);
  assert.equal(await canonicalHash(expected.document), expected.sha256);
  assert.deepEqual(expected.document.entities.map(entity => entity.kind).sort(), COMPONENT_KINDS.filter(kind => ![...cavernKinds, 'flameVent', 'rockfall', 'avalanche', 'blizzard', 'climbWall', 'piton', 'fallZone', 'foldingBridge', 'compassBridge', 'ferryPlatform', 'tiltElevator', 'prismBridge'].includes(kind)).sort());
  const families = new Set(Object.values(CHANNELS).flatMap(channel => channel.families));
  assert.deepEqual([...families].sort(), [...SENSOR_FAMILIES].sort());
  assert.notDeepEqual(CHANNELS.cameraLuminance.families, CHANNELS.ambientLux.families);
});

test('every component has a valid example and a rejected parameter or footprint example', () => {
  for (const entry of fixture('components')) {
    const level = catalogue();
    level.entities[entry.index] = entry.valid;
    assert.deepEqual(validateLevelV2(level, 'playable'), [], entry.kind);
    level.entities[entry.index] = entry.invalid;
    hasCode(level, entry.code);
  }
  for (const entry of fixture('invalid')) {
    const level = catalogue();
    let parent = level;
    for (const key of entry.path.slice(0, -1)) parent = parent[key];
    parent[entry.path.at(-1)] = entry.value;
    hasCode(level, entry.code);
  }
});

test('V1 migration preserves the source, tile semantics and directional objects', async () => {
  const original = createEmptyLevelV1();
  original.terrain[12 * 32 + 2] = 'oneWay';
  original.objects.push({ kind: 'spikeLeft', x: 5, y: 13 });
  const previous = canonicalJson(original);
  const hash = await canonicalHash(original);
  const upgraded = upgradeV1ToV2(original, 'A preserved room');
  assert.deepEqual(validateLevelV2(upgraded, 'playable'), []);
  assert.deepEqual(upgraded.terrain, original.terrain);
  assert.deepEqual(upgraded.entities.map(({ kind, x, y }) => ({ kind, x, y })), original.objects);
  assert.ok(upgraded.entities.every(entity => entity.definitionVersion === 1));
  upgraded.terrain[0] = 'solid';
  assert.equal(canonicalJson(original), previous);
  assert.equal(await canonicalHash(original), hash);
});

test('incomplete drafts remain saveable while playable and runtime gates fail closed', () => {
  const draft = createLevelV2();
  draft.entities = [];
  draft.title = '';
  assert.deepEqual(validateLevelV2(draft), []);
  hasCode(draft, 'SPAWN_COUNT', 'playable');
  hasCode(draft, 'GOAL_COUNT', 'playable');
  hasCode(draft, 'TITLE', 'playable');
  const level = createLevelV2();
  const currentV1Runtime = { schemaVersions: [1], rulesVersions: ['swaybound-1'], assetPacks: [], components: {} };
  const denied = validateSnapshotV2(level, currentV1Runtime);
  assert.ok(denied.some(issue => issue.code === 'RUNTIME_VERSION'));
  assert.ok(denied.some(issue => issue.code === 'RUNTIME_COMPONENT'));
  // This is a synthetic contract fixture, not a claim about mobile support.
  const testRuntime = { schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['paper-theatre-v1'], components: { playerSpawn: 1, goal: 1 } };
  assert.deepEqual(validateSnapshotV2(level, testRuntime), []);
  testRuntime.components.goal = 2;
  assert.ok(validateSnapshotV2(level, testRuntime).some(issue => issue.code === 'RUNTIME_COMPONENT'));
});

test('tall spikes have a distinct hash and require explicit version support without changing legacy maps', async () => {
  const legacy = catalogue();
  const legacyHash = await canonicalHash(legacy);
  const runtime = { schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['paper-theatre-v1'],
    components: Object.fromEntries(COMPONENT_KINDS.map(kind => [kind, 1])) };
  for (const kind of ['spikeUp', 'spikeDown', 'spikeLeft', 'spikeRight']) {
    assert.equal(COMPONENTS[kind].version, 2);
    assert.deepEqual(COMPONENTS[kind].supportedVersions, [1, 2]);
    const tall = structuredClone(legacy);
    const spike = tall.entities.find(entity => entity.kind === kind);
    spike.definitionVersion = 2;
    assert.deepEqual(validateLevelV2(tall, 'playable'), []);
    assert.notEqual(await canonicalHash(tall), legacyHash);
    const issues = validateSnapshotV2(tall, runtime);
    assert.equal(issues.length, 1);
    assert.equal(issues[0].code, 'RUNTIME_COMPONENT');
    const both = { ...runtime, components: { ...runtime.components, [kind]: [1, 2] } };
    assert.deepEqual(validateSnapshotV2(legacy, both), []);
    assert.deepEqual(validateSnapshotV2(tall, both), []);
    assert.equal(validateSnapshotV2(legacy, { ...both, components: { ...both.components, [kind]: [2] } }).length, 1);
    for (const unsupported of [0, 3, '2', 1.5]) {
      spike.definitionVersion = unsupported;
      hasCode(tall, 'DEFINITION_VERSION');
    }
  }
  assert.equal(await canonicalHash(legacy), legacyHash);
  assert.deepEqual(validateSnapshotV2(legacy, runtime), []);
  for (const kind of COMPONENT_KINDS.filter(kind => !kind.startsWith('spike') && !['compassBridge', 'prismBridge', 'railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator', 'windField', 'slideZone'].includes(kind))) {
    assert.equal(COMPONENTS[kind].version, 1);
    assert.deepEqual(COMPONENTS[kind].supportedVersions, [1]);
    const future = structuredClone(fixture(kind === 'flameVent' ? 'flame-vent' : ['rockfall','avalanche','blizzard','climbWall','piton','fallZone'].includes(kind) ? 'alpine' : cavernKinds.includes(kind) ? 'glowworm' : ['ferryPlatform', 'tiltElevator', 'prismBridge'].includes(kind) ? 'travelling-mechanisms' : kind === 'compassBridge' ? 'compass-bridge' : 'folding-bridge').document);
    future.entities.find(entity => entity.kind === kind).definitionVersion = 2;
    hasCode(future, 'DEFINITION_VERSION');
  }
});

test('full-circle bridges add version 2 without changing historical snapshot identity', async () => {
  for (const [kind, name] of [['compassBridge', 'compass-bridge'], ['prismBridge', 'travelling-mechanisms']]) {
    const legacy = structuredClone(fixture(name).document);
    const legacyHash = await canonicalHash(legacy);
    const updated = structuredClone(legacy);
    updated.entities.find(entity => entity.kind === kind).definitionVersion = 2;
    const runtime = { schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['paper-theatre-v1'],
      components: Object.fromEntries(COMPONENT_KINDS.map(name => [name, 1])) };
    assert.deepEqual(COMPONENTS[kind].supportedVersions, [1, 2]);
    assert.equal(COMPONENTS[kind].version, 2);
    assert.deepEqual(validateLevelV2(updated, 'playable'), []);
    assert.notEqual(await canonicalHash(updated), legacyHash);
    assert.equal(validateSnapshotV2(updated, runtime).length, 1);
    runtime.components[kind] = [1, 2];
    assert.deepEqual(validateSnapshotV2(updated, runtime), []);
    assert.deepEqual(validateSnapshotV2(legacy, runtime), []);
    assert.equal(await canonicalHash(legacy), legacyHash);
    updated.entities.find(entity => entity.kind === kind).definitionVersion = 3;
    hasCode(updated, 'DEFINITION_VERSION');
  }
});

test('multi-cell occupancy, terrain overlap and blocked rail tracks are validated', () => {
  const level = catalogue();
  const rail = level.entities.find(entity => entity.kind === 'railPlatform');
  const goal = level.entities.find(entity => entity.kind === 'goal');
  goal.x = rail.x + 2; goal.y = rail.y;
  hasCode(level, 'OCCUPANCY');
  const blocked = catalogue();
  const moving = blocked.entities.find(entity => entity.kind === 'railPlatform');
  blocked.terrain[moving.y * blocked.dimensions.width + moving.x + 4] = 'solid';
  hasCode(blocked, 'TERRAIN_OCCUPANCY');
  const region = catalogue();
  const wind = region.entities.find(entity => entity.kind === 'windField');
  const spawn = region.entities.find(entity => entity.kind === 'playerSpawn');
  wind.x = spawn.x; wind.y = spawn.y;
  assert.deepEqual(validateLevelV2(region), []);
});

test('quiet crystal is additive and a previous runtime rejects it despite matching rules', () => {
  const level = catalogue();
  const quiet = level.entities.find(entity => entity.kind === 'quietCrystal');
  assert.deepEqual(quiet.parameters, { threshold: 200, hysteresis: 100, dwellMs: 1000, latch: true });
  assert.deepEqual(COMPONENTS.quietCrystal.sources, ['audioLevel']);
  assert.equal(COMPONENTS.quietCrystal.visualId, 'component.quietCrystal');
  assert.equal(CHANNELS.audioLevel.fallback, 'slider');
  const previous = { schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['paper-theatre-v1'],
    components: Object.fromEntries(COMPONENT_KINDS.filter(kind => kind !== 'quietCrystal').map(kind => [kind, 1])) };
  const issues = validateSnapshotV2(level, previous);
  assert.equal(issues.length, 1);
  assert.equal(issues[0].code, 'RUNTIME_COMPONENT');
  assert.match(issues[0].message, /quietCrystal/);
  const originalEntities = level.entities.filter(entity => entity.kind !== 'quietCrystal');
  assert.deepEqual(validateSnapshotV2({ ...level, entities: originalEntities }, previous), []);
  assert.deepEqual(validateSnapshotV2(level, { ...previous, components: { ...previous.components, quietCrystal: 1 } }), []);
});

test('links reject cycles, incompatible ports, ambiguous inputs and excessive fan-out', () => {
  const cyclic = catalogue();
  cyclic.links = [
    { id: 'a', from: 'component-prismWheel', output: 'active', to: 'component-compassBeacon', input: 'enabled' },
    { id: 'b', from: 'component-compassBeacon', output: 'active', to: 'component-prismWheel', input: 'enabled' },
  ];
  hasCode(cyclic, 'SIGNAL_CYCLE');
  assert.throws(() => signalEvaluationOrder(cyclic));
  cyclic.links.pop();
  assert.deepEqual(validateLevelV2(cyclic), []);
  const repeated = catalogue();
  repeated.links.push({ ...repeated.links[0], id: 'duplicate-destination' });
  hasCode(repeated, 'FAN_IN');
  repeated.links[0].output = '__proto__';
  hasCode(repeated, 'LINK_PORT');
  const wide = catalogue();
  const gate = wide.entities.find(entity => entity.kind === 'gate');
  for (let index = 0; index < 9; index++) wide.entities.push({ ...gate, id: `gate-${index}`, x: 2 + index * 10, y: 50 });
  wide.links = Array.from({ length: 8 }, (_, index) => ({ id: `fan-${index}`, from: 'component-resonanceSwitch', output: 'pulse', to: `gate-${index}`, input: 'toggle' }));
  assert.deepEqual(validateLevelV2(wide), []);
  wide.links.push({ id: 'fan-8', from: 'component-resonanceSwitch', output: 'pulse', to: 'gate-8', input: 'toggle' });
  hasCode(wide, 'FAN_OUT');
  wide.links[0].input = 'open';
  hasCode(wide, 'SIGNAL_TYPE');
});

test('signal evaluation respects dependencies and survives authoring-array reordering', () => {
  const level = catalogue();
  const order = signalEvaluationOrder(level);
  for (const link of level.links) assert.ok(order.indexOf(link.from) < order.indexOf(link.to));
  level.entities.reverse(); level.links.reverse();
  assert.deepEqual(signalEvaluationOrder(level), order);
});

test('dimension, entity, channel, link, track and byte limits are enforced at boundaries', () => {
  const max = createLevelV2();
  max.dimensions = { width: 128, height: 64, tileSize: 32 };
  max.terrain = Array(8192).fill('empty');
  max.decorations = { back: Array(8192).fill('none'), front: Array(8192).fill('none') };
  max.entities = Array.from({ length: V2_LIMITS.entities }, (_, index) => ({ ...max.entities[0], id: `hazard-${index}`, kind: 'spikeUp', x: index % 128, y: Math.floor(index / 128) }));
  assert.deepEqual(validateLevelV2(max), []);
  max.entities.push({ ...max.entities[0], id: 'overflow' });
  hasCode(max, 'COUNT');
  const channels = createLevelV2();
  channels.channels = Array.from({ length: V2_LIMITS.channels }, (_, index) => ({ id: `tilt-${index}`, source: 'tiltX', fallback: 'slider' }));
  assert.deepEqual(validateLevelV2(channels), []);
  channels.channels.push({ ...channels.channels[0], id: 'overflow' });
  hasCode(channels, 'COUNT');
  const links = createLevelV2(); links.links = Array(V2_LIMITS.links + 1).fill(null); hasCode(links, 'COUNT');
  const tracks = catalogue();
  const rail = tracks.entities.find(entity => entity.kind === 'railPlatform');
  rail.track = Array.from({ length: 8 }, (_, index) => ({ x: rail.x + (index % 2) * 5, y: rail.y }));
  assert.deepEqual(validateLevelV2(tracks), []);
  rail.track.push({ x: rail.x, y: rail.y }); hasCode(tracks, 'COUNT');
  const oversized = createLevelV2(); oversized.extra = 'x'.repeat(V2_LIMITS.bytes); hasCode(oversized, 'DOCUMENT_SIZE');
});

test('malformed JSON and references yield issues rather than throwing incidental errors', () => {
  const mutations = [
    level => { level.entities[0].parameters = null; },
    level => { level.channels[0].source = '__proto__'; },
    level => { level.entities[0].kind = 'constructor'; },
    level => { level.entities[0].x = NaN; },
    level => { level.entities[0].parameters.extra = '\ud800'; },
    level => { level.entities[0].track = [null]; },
    level => { level.links[0].output = []; },
    level => { level.extra = level; },
  ];
  for (const mutate of mutations) {
    const level = catalogue(); mutate(level);
    assert.ok(validateLevelV2(level).length > 0);
    assert.throws(() => parseLevelV2(level));
  }
  const original = catalogue(); const detached = parseLevelV2(original);
  original.entities[0].x = 95;
  assert.notEqual(detached.entities[0].x, original.entities[0].x);
});

test('glowworm additive fixture preserves canonical bytes and rejects invalid parameters', async () => {
  const source=fixture('glowworm');
  assert.deepEqual(validateLevelV2(source.document,'playable'),[]);
  assert.equal(await canonicalHash(source.document),source.sha256);
  for(const kind of cavernKinds){
    const d=structuredClone(source.document), e=d.entities.find(e=>e.kind===kind);
    assert.ok(e,kind);
    e.width=129;hasCode(d,'FOOTPRINT');
  }
});
