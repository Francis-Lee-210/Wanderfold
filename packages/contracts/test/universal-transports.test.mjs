import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import {
  canonicalHash, canonicalJson, LEVEL_THEMES, markedShoreBounds, parseLevelV2,
  parsePublicPlayGrant, parsePublicStage, parseResolvedPlaytest, runtimeSupportForLevel,
  validateLevelV2, validateSnapshotV2, WORKSHOP_RUNTIME_SUPPORT,
} from '../dist/index.js';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const fixture = read('../fixtures/v2/universal-transports.json');
const scenes = [{ assetPackId: 'paper-theatre-v1' }, ...Object.entries(LEVEL_THEMES).map(([themeId, theme]) => ({ assetPackId: theme.assetPackId, themeId }))];
const copy = scene => ({ ...structuredClone(fixture.document), ...scene });
const ferry = (document, version) => document.entities.find(entity => entity.id === `ferry-v${version}`);

test('the additive transport fixture has exact bytes and supports both vehicle versions across four packs and nine scenes', async () => {
  const schema = new Ajv2020({ strict: true, allErrors: true }).compile(read('../schema/level-v2.schema.json'));
  assert.equal(canonicalJson(fixture.document), fixture.canonical);
  assert.equal(await canonicalHash(fixture.document), fixture.sha256);
  assert.equal(scenes.length, 9);
  assert.equal(new Set(scenes.map(scene => scene.assetPackId)).size, 4);
  for (const scene of scenes) {
    const document = copy(scene), identity = canonicalJson(document);
    assert.deepEqual(parseLevelV2(document, 'playable'), document);
    assert.equal(schema(document), true, JSON.stringify(schema.errors));
    const profile = runtimeSupportForLevel(document);
    assert.deepEqual(profile.components.ferryPlatform, [1, 2]);
    assert.deepEqual(profile.components.tiltElevator, [1, 2]);
    assert.deepEqual(validateSnapshotV2(document, profile), []);
    assert.deepEqual(validateSnapshotV2(document, WORKSHOP_RUNTIME_SUPPORT), []);
    for (const version of [1, 2]) {
      const entity = ferry(document, version);
      assert.deepEqual(entity.parameters, { speed: 96 });
      assert.equal(document.channels.find(channel => channel.id === entity.binding).source, 'tiltX');
      assert.deepEqual(markedShoreBounds(entity, { x: entity.x + 2, y: entity.y }), version === 1
        ? { ...entity.activation, x: entity.activation.x + 2 }
        : { x: entity.x + 2, y: entity.y - 4, width: entity.width, height: 5 });
    }
    const old = { ...profile, components: { ...profile.components, ferryPlatform: [1] } };
    const issues = validateSnapshotV2(document, old).filter(issue => issue.code === 'RUNTIME_COMPONENT');
    assert.equal(issues.length, 1);
    assert.equal(issues[0].path, `$.entities[${document.entities.findIndex(entity => entity.id === 'ferry-v2')}]`);
    assert.equal(canonicalJson(document), identity);
  }
});

test('malformed ferry tracks, future versions and retired packs remain rejected', () => {
  const mutations = [
    ['TRACK', entity => { entity.track = [entity.track[0]]; }],
    ['TRACK_AXIS', entity => { entity.track[1].y++; }],
    ['TRACK_ANCHOR', entity => { entity.track[0].x++; }],
    ['TRACK_DIRECTION', entity => { entity.track[2].x = entity.track[1].x - 1; }],
    ['TRACK_SEGMENT', entity => { entity.track[1] = { ...entity.track[0] }; }],
    ['TRACK_BOUNDS', entity => { entity.track[2].x = 64; }],
    ['DEFINITION_VERSION', entity => { entity.definitionVersion = 3; }],
  ];
  for (const scene of scenes) for (const version of [1, 2]) for (const [code, mutate] of mutations) {
    const document = copy(scene); mutate(ferry(document, version));
    assert.ok(validateLevelV2(document, 'playable').some(issue => issue.code === code), `${scene.themeId ?? scene.assetPackId} V${version}: ${code}`);
    assert.ok(validateSnapshotV2(document, WORKSHOP_RUNTIME_SUPPORT).some(issue => issue.code === code));
  }
  const pixel = copy({ assetPackId: 'pixel-ruins-v1' });
  assert.deepEqual(validateLevelV2(pixel, 'playable'), []);
  assert.ok(validateSnapshotV2(pixel, WORKSHOP_RUNTIME_SUPPORT).some(issue => issue.code === 'RUNTIME_VERSION'));
  assert.deepEqual(runtimeSupportForLevel({ assetPackId: 'unknown-pack' }).assetPacks, []);
});

test('transport scene clones retain the unchanged QR/PIN and public grant envelopes', async () => {
  const temporary = read('../fixtures/playtests/v2.json'), publication = read('../fixtures/public-play/v2.json');
  for (const scene of scenes) {
    const document = copy(scene), contentHash = await canonicalHash(document);
    const metadata = { title: document.title, assetPackId: document.assetPackId, contentHash };
    const resolved = structuredClone(temporary.resolved);
    Object.assign(resolved.snapshot, metadata, { document });
    const accepted = await parseResolvedPlaytest(resolved, WORKSHOP_RUNTIME_SUPPORT, Date.parse(temporary.clock));
    assert.deepEqual(accepted.snapshot.document, document);
    const stage = structuredClone(publication.stage);
    stage.document = document; stage.version.sources = ['tiltX', 'tiltY'];
    Object.assign(stage.version.snapshot, metadata);
    assert.deepEqual(await parsePublicStage(stage, WORKSHOP_RUNTIME_SUPPORT), stage);
    const grant = { ...structuredClone(stage), resultGrant: publication.grant.resultGrant };
    assert.deepEqual(await parsePublicPlayGrant(grant, stage, WORKSHOP_RUNTIME_SUPPORT, Date.parse(publication.clock)), grant);
    resolved.snapshot.document = { ...document, title: 'Later draft' };
    await assert.rejects(parseResolvedPlaytest(resolved, WORKSHOP_RUNTIME_SUPPORT, Date.parse(temporary.clock)));
    assert.equal(accepted.snapshot.contentHash, contentHash);
  }
});
