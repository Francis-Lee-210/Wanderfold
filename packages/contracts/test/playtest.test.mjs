import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { canonicalHash, parsePlaytestLink, parsePlaytestReport, parseResolvedPlaytest, PLAYTEST_LIMITS, COMPONENTS, createEmptyLevelV1 } from '../dist/index.js';

const document = JSON.parse(readFileSync(new URL('../fixtures/v2/catalogue.json', import.meta.url), 'utf8')).document;
const runtime = { schemaVersions: [1, 2], rulesVersions: ['legacy-1', 'swaybound-1'], assetPacks: ['paper-theatre-v1'], components: Object.fromEntries(Object.keys(COMPONENTS).map(kind => [kind, 1])) };
const now = Date.parse('2026-09-08T00:00:00.000Z');
const validReport = () => ({ clientResultId: randomUUID(), snapshotId: randomUUID(), contentHash: 'a'.repeat(64), rulesVersion: 'swaybound-1', outcome: 'passed', attempts: 3, durationMs: 16800, inputUsage: { movement: ['touch', 'tapHold'], world: [{ source: 'tiltX', origins: ['equivalent'] }] } });
test('run replay retains its distinct movement and derived-world provenance', () => {
  const report = { ...validReport(), inputUsage: { movement: ['replay'], world: [{ source: 'tiltX', origins: ['replay'] }] } };
  assert.deepEqual(parsePlaytestReport(report), report);
});
test('shared mobile envelopes and reports keep the same V1/V2 protocol meaning', async () => {
  for (const version of [1, 2]) {
    const fixture = JSON.parse(readFileSync(new URL(`../fixtures/playtests/v${version}.json`, import.meta.url), 'utf8'));
    assert.deepEqual(await parseResolvedPlaytest(fixture.resolved, runtime, Date.parse(fixture.clock)), fixture.resolved);
    assert.deepEqual(parsePlaytestReport(fixture.report), fixture.report);
    assert.deepEqual(JSON.parse(fixture.reportCanonical), fixture.report);
  }
});
test('QR links accept only the Swaybound capability format and cannot redirect API traffic', () => {
  const token = 'A'.repeat(43); const url = `swaybound://play/session?token=${token}`;
  assert.deepEqual(parsePlaytestLink(url), { token });
  for (const bad of [`https://evil.test/session?token=${token}`, `${url}&token=${token}`, `${url}&api=https://evil.test`, `${url}#payload`, `swaybound://user@play/session?token=${token}`, `swaybound://play:3000/session?token=${token}`, 'file:///private/secret', JSON.stringify(document)]) assert.throws(() => parsePlaytestLink(bad));
});
async function resolved(level = document) {
  const expiresAt = new Date(now + PLAYTEST_LIMITS.lifetimeMs).toISOString();
  return { sessionId: randomUUID(), expiresAt, resultGrant: { id: randomUUID(), token: 'A'.repeat(43), expiresAt }, snapshot: { id: randomUUID(), draftId: randomUUID(), draftRevision: 4, title: level.title ?? 'Legacy room', schemaVersion: level.schemaVersion, rulesVersion: level.schemaVersion === 1 ? 'legacy-1' : level.rulesVersion, assetPackId: 'paper-theatre-v1', contentHash: await canonicalHash(level), document: level, createdAt: new Date(now).toISOString() } };
}

test('legacy snapshot envelopes remain valid while tall spikes cannot reuse their content hash', async () => {
  const original = await resolved();
  const tall = structuredClone(document);
  tall.entities.find(entity => entity.kind === 'spikeUp').definitionVersion = 2;
  const current = { ...runtime, components: { ...runtime.components, spikeUp: [1, 2] } };
  const updated = await resolved(tall);
  assert.notEqual(updated.snapshot.contentHash, original.snapshot.contentHash);
  assert.deepEqual(await parseResolvedPlaytest(original, current, now), original);
  assert.deepEqual(await parseResolvedPlaytest(updated, current, now), updated);
  await assert.rejects(parseResolvedPlaytest(updated, runtime, now));
  await assert.rejects(parseResolvedPlaytest({ ...original, snapshot: { ...original.snapshot, document: tall } }, current, now));
});

test('playtest results retain actual input origins while rejecting media, unknown fields and invalid bounds', () => {
  const report = validReport(); assert.deepEqual(parsePlaytestReport(report), report);
  assert.deepEqual(parsePlaytestReport({ ...report, inputUsage: { movement: [], world: [] } }).inputUsage, { movement: [], world: [] });
  for (const change of [{ durationMs: 0 }, { durationMs: PLAYTEST_LIMITS.durationMs + 1 }, { attempts: -1 }, { attempts: 1.5 }, { outcome: 'failed' }, { rulesVersion: 'future' }, { contentHash: 'bad' }, { audio: 'raw media' }, { inputUsage: { movement: ['touch', 'touch'], world: [] } }, { inputUsage: { movement: ['touch'], world: [{ source: 'tiltX', origins: ['equivalent', 'equivalent'] }] } }, { inputUsage: { movement: ['touch'], world: [{ source: 'gpsCoordinates', origins: ['native'] }] } }]) assert.throws(() => parsePlaytestReport({ ...report, ...change }));
  const duplicate = structuredClone(report); duplicate.inputUsage.world.push(duplicate.inputUsage.world[0]); assert.throws(() => parsePlaytestReport(duplicate));
  assert.throws(() => parsePlaytestReport({ ...report, media: 'a'.repeat(9000) }));
});

test('download verifies exact document hash, metadata, support and expiry before exposing a playable snapshot', async () => {
  const value = await resolved(); const parsed = await parseResolvedPlaytest(value, runtime, now); assert.deepEqual(parsed, value);
  for (const change of [
    { expiresAt: new Date(now).toISOString() },
    { snapshot: { ...value.snapshot, contentHash: '0'.repeat(64) } },
    { snapshot: { ...value.snapshot, schemaVersion: '2' } },
    { snapshot: { ...value.snapshot, rulesVersion: 'legacy-1' } },
    { snapshot: { ...value.snapshot, title: 'Mismatched title' } },
    { resultGrant: { ...value.resultGrant, expiresAt: new Date(now + 1).toISOString() } },
    { resultGrant: { ...value.resultGrant, token: 'invalid' } },
  ]) await assert.rejects(parseResolvedPlaytest({ ...value, ...change }, runtime, now));
  await assert.rejects(parseResolvedPlaytest(value, { ...runtime, assetPacks: [] }, now));
  await assert.rejects(parseResolvedPlaytest(value, { ...runtime, components: {} }, now));
  const legacy = await resolved(createEmptyLevelV1());
  assert.equal((await parseResolvedPlaytest(legacy, runtime, now)).snapshot.schemaVersion, 1);
});
