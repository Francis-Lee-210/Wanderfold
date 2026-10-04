import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import {
  ALPINE_BACKGROUND, alpineModuleLayout, canonicalHash, canonicalJson,
  createLevelV2, parseLevelV2, parseResolvedPlaytest, parsePublicStage, parsePublicPlayGrant, runtimeSupportForLevel, THEME_AUTHORING_COMPONENTS,
  validateLevelV2, validateSnapshotV2, WORKSHOP_RUNTIME_PROFILES, WORKSHOP_RUNTIME_SUPPORT, SHARED_THEME_COMPONENTS,
} from '../dist/index.js';

const fixture = name => JSON.parse(readFileSync(new URL(`../fixtures/v2/${name}.json`, import.meta.url), 'utf8'));
const alpine = (width = 32, height = 64) => ({
  ...createLevelV2('Mountain modules'),
  assetPackId: 'alpine-gouache-v1', themeId: 'alpine-rain', alpineBackground: ALPINE_BACKGROUND,
  dimensions: { width, height, tileSize: 32 },
  terrain: Array(width * height).fill('empty'),
  decorations: { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') },
  entities: createLevelV2().entities.map(entity => ({ ...entity, y: Math.min(entity.y, height - 2) })),
});

test('explicit scenes and background serialize with matching shared identities; legacy fields stay absent', async () => {
  for (const entry of fixture('theme-authoring')) {
    const document = parseLevelV2(entry.document, 'playable');
    assert.equal(canonicalJson(document), entry.canonical);
    assert.equal(await canonicalHash(document), entry.sha256);
    assert.deepEqual(validateSnapshotV2(document, WORKSHOP_RUNTIME_SUPPORT), []);
  }
  for (const name of ['catalogue', 'alpine', 'glowworm']) {
    const old = fixture(name);
    const parsed = parseLevelV2(old.document, 'playable');
    assert.equal(Object.hasOwn(parsed, 'alpineBackground'), false);
    assert.equal(await canonicalHash(parsed), old.sha256);
    assert.equal(canonicalJson(parsed), old.canonical);
  }
  for (const themeId of ['glowworm-cave', 'glowworm-outdoor']) {
    assert.ok(validateLevelV2({ ...createLevelV2(), themeId }).some(issue => issue.code === 'THEME'));
  }
});

test('versioned mountain modules require an explicit Alpine theme and 32×12–512 dimensions in schema and runtime', () => {
  const schema = new Ajv2020({ strict: true, allErrors: true }).compile(JSON.parse(readFileSync(new URL('../schema/level-v2.schema.json', import.meta.url), 'utf8')));
  for (const height of [12, 17, 31, 64, 65, 512]) {
    const document = alpine(32, height);
    assert.deepEqual(validateLevelV2(document), []);
    assert.equal(schema(document), true, JSON.stringify(schema.errors));
  }
  const noTheme = alpine(); delete noTheme.themeId;
  for (const document of [
    alpine(31), alpine(33), alpine(32, 11), alpine(32, 513), noTheme,
    { ...alpine(), alpineBackground: null },
    { ...alpine(), alpineBackground: 'mountain-modules-v2' },
    { ...alpine(), assetPackId: 'glowworm-gouache-v1', themeId: 'glowworm-cave' },
    { ...alpine(), themeId: 'round-door-volcanic' },
  ]) {
    assert.ok(validateLevelV2(document).some(issue => issue.code === 'ALPINE_BACKGROUND'));
    assert.equal(schema(document), false);
  }
});

test('module layout covers every row exactly once with bottom-anchored alternation and no stretching', () => {
  for (const vector of fixture('alpine-modules')) assert.deepEqual(alpineModuleLayout(vector.height), vector.placements);
  for (let height = 12; height <= 512; height++) {
    const placements = alpineModuleLayout(height);
    let y = 0;
    for (const module of placements) {
      assert.equal(module.y, y);
      assert.equal(module.height, module.role === 'connector' ? 1 : ['top', 'bottom'].includes(module.role) ? 4 : 8);
      y += module.height;
    }
    assert.equal(y, height);
    assert.equal(placements.at(-1).role, 'bottom');
    const middle = placements.filter(module => module.role.startsWith('middle')).reverse();
    middle.forEach((module, index) => assert.equal(module.role, index % 2 ? 'middleB' : 'middleA'));
  }
  for (const invalid of [11, 513, 12.5, NaN, Infinity]) assert.throws(() => alpineModuleLayout(invalid), RangeError);
});

test('reviewed profiles have exact theme component unions, preserve Paper support and fail closed for backgrounds', () => {
  const counts = { 'glowworm-gouache-v1': 27, 'alpine-gouache-v1': 28, 'round-door-gouache-v1': 22 };
  for (const [pack, kinds] of Object.entries(THEME_AUTHORING_COMPONENTS)) {
    assert.equal(kinds.length, counts[pack]);
    assert.equal(new Set(kinds).size, kinds.length);
    for (const kind of SHARED_THEME_COMPONENTS) assert.ok(kinds.includes(kind));
    const profile = runtimeSupportForLevel({ assetPackId: pack });
    assert.deepEqual(Object.keys(profile.components).sort(), [...kinds].sort());
    assert.equal(Object.hasOwn(profile.components, 'colourLens'), false);
    assert.equal(Object.hasOwn(profile.components, 'shadowGate'), false);
  }
  assert.equal(WORKSHOP_RUNTIME_PROFILES['paper-theatre-v1'].components.regionStar, 1);
  assert.equal(WORKSHOP_RUNTIME_PROFILES['paper-theatre-v1'].components.compassBeacon, 1);
  assert.deepEqual(runtimeSupportForLevel({ assetPackId: 'pixel-ruins-v1' }).assetPacks, []);
  const document = alpine();
  const profile = runtimeSupportForLevel(document);
  assert.deepEqual(validateSnapshotV2(document, profile), []);
  const old = { ...profile }; delete old.alpineBackgrounds;
  assert.ok(validateSnapshotV2(document, old).some(issue => issue.code === 'RUNTIME_BACKGROUND'));
  const outside = fixture('theme-authoring').find(entry => entry.document.themeId === 'glowworm-outdoor').document;
  const unreviewed = { ...outside, entities: [...outside.entities, {
    id: 'unreviewed-gate', kind: 'gate', definitionVersion: 1, x: 12, y: 8,
    width: 1, height: 3, rotation: 0, parameters: { initiallyOpen: false }, binding: null, activation: null, track: [],
  }] };
  assert.deepEqual(validateLevelV2(unreviewed, 'playable'), []);
  assert.deepEqual(validateSnapshotV2(unreviewed, WORKSHOP_RUNTIME_SUPPORT), []);
  assert.deepEqual(validateSnapshotV2({ ...unreviewed, assetPackId: 'round-door-gouache-v1', themeId: 'round-door-pastoral' }, WORKSHOP_RUNTIME_SUPPORT), []);
});

test('six shared mechanisms retain their authored identity across all scenes and reject unreviewed clients', async () => {
  for (const entry of fixture('theme-shared-mechanisms')) {
    const document = parseLevelV2(entry.document, 'playable');
    assert.equal(canonicalJson(document), entry.canonical);
    assert.equal(await canonicalHash(document), entry.sha256);
    assert.deepEqual(validateSnapshotV2(document, WORKSHOP_RUNTIME_SUPPORT), []);
    const current = runtimeSupportForLevel(document);
    const old = { ...current, components: Object.fromEntries(Object.entries(current.components).filter(([kind]) => !SHARED_THEME_COMPONENTS.includes(kind))) };
    assert.equal(validateSnapshotV2(document, old).filter(issue => issue.code === 'RUNTIME_COMPONENT').length, 6);
    assert.equal(document.channels.find(channel => channel.id === document.entities.find(entity => entity.kind === 'resonanceSwitch').binding).source, 'motionPulse');
    assert.equal(document.channels.find(channel => channel.id === document.entities.find(entity => entity.kind === 'rhythmLock').binding).source, 'audioPulse');
    assert.ok(document.links.some(link => link.from === 'shared-resonanceSwitch' && link.to === 'shared-gate' && link.input === 'toggle'));
    assert.ok(document.links.some(link => link.from === 'shared-rhythmLock' && link.to === 'shared-windField' && link.input === 'enabled'));
    assert.equal(document.links.some(link => link.to === 'shared-gate' && link.input === 'open'), false, 'A held false open input must not cancel the fixture’s shake toggle.');
    assert.equal(Object.hasOwn(current.components, 'pitchBloom'), false);
    assert.equal(Object.hasOwn(current.components, 'pressureLift'), false);
  }
});

test('all scene snapshots pass QR/public gates with immutable identity and reject changed background content', async () => {
  const testFixture = JSON.parse(readFileSync(new URL('../fixtures/playtests/v2.json', import.meta.url), 'utf8'));
  const publicFixture = JSON.parse(readFileSync(new URL('../fixtures/public-play/v2.json', import.meta.url), 'utf8'));
  for (const entry of [...fixture('theme-authoring'), ...fixture('theme-shared-mechanisms')]) {
    const { document, sha256 } = entry;
    const metadata = { title: document.title, assetPackId: document.assetPackId, contentHash: sha256 };
    const resolved = structuredClone(testFixture.resolved);
    Object.assign(resolved.snapshot, metadata, { document: structuredClone(document) });
    const accepted = await parseResolvedPlaytest(resolved, WORKSHOP_RUNTIME_SUPPORT, Date.parse(testFixture.clock));
    const stage = structuredClone(publicFixture.stage);
    stage.document = structuredClone(document);
    stage.version.sources = [...new Set(document.channels.map(channel => channel.source))].sort();
    Object.assign(stage.version.snapshot, metadata);
    assert.deepEqual(await parsePublicStage(stage, WORKSHOP_RUNTIME_SUPPORT), stage);
    const grant = { ...structuredClone(stage), resultGrant: publicFixture.grant.resultGrant };
    assert.deepEqual(await parsePublicPlayGrant(grant, stage, WORKSHOP_RUNTIME_SUPPORT, Date.parse(publicFixture.clock)), grant);
    resolved.snapshot.document.title = 'Later working draft';
    assert.equal(accepted.snapshot.document.title, document.title);
    assert.equal(accepted.snapshot.contentHash, sha256);
    await assert.rejects(parseResolvedPlaytest(resolved, WORKSHOP_RUNTIME_SUPPORT, Date.parse(testFixture.clock)));
    if (document.alpineBackground) {
      delete stage.document.alpineBackground;
      await assert.rejects(parsePublicStage(stage, WORKSHOP_RUNTIME_SUPPORT));
      const legacySupport = { ...WORKSHOP_RUNTIME_SUPPORT }; delete legacySupport.alpineBackgrounds;
      await assert.rejects(parsePublicPlayGrant(grant, grant, legacySupport, Date.parse(publicFixture.clock)));
    }
  }
});
