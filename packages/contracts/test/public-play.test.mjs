import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { COMPONENTS, parsePublicAuthor, parsePublicPublication, parsePublicStage, parsePublicPlayGrant, parsePublicPlayReport, parsePublicPlayResult, canonicalJson } from '../dist/index.js';

const fixture = version => JSON.parse(readFileSync(new URL(`../fixtures/public-play/v${version}.json`, import.meta.url), 'utf8'));
const runtime = { schemaVersions: [1, 2], rulesVersions: ['legacy-1', 'swaybound-1'], assetPacks: ['paper-theatre-v1'], components: Object.fromEntries(Object.keys(COMPONENTS).map(kind => [kind, 1])) };
test('public V1/V2 grants retain a distinct publication identity and canonical completion', async () => {
  for (const number of [1, 2]) {
    const value = fixture(number);
    assert.deepEqual(await parsePublicStage(value.stage, runtime), value.stage);
    assert.deepEqual(await parsePublicPlayGrant(value.grant, value.stage, runtime, Date.parse(value.clock)), value.grant);
    assert.deepEqual(parsePublicPlayReport(value.report), value.report);
    assert.equal(canonicalJson(parsePublicPlayReport(value.report)), value.reportCanonical);
    const { grantId, ...result } = value.receipt.result;
    assert.deepEqual(parsePublicPlayResult(result), result);
    assert.notEqual(grantId, result.versionId);
  }
});
test('public metadata rejects private account information and unapproved/impossible fields', () => {
  const value = fixture(2).stage;
  assert.throws(() => parsePublicAuthor({ ...value.author, email: 'private@example.test' }));
  assert.throws(() => parsePublicPublication({ id: value.id, author: value.author, version: { ...value.version, status: 'pending' } }));
  assert.throws(() => parsePublicPublication({ id: value.id, author: value.author, version: { ...value.version, number: 201 } }));
});
test('download checks content, channel declarations and runtime support before public play', async () => {
  const value = fixture(2).stage;
  for (const mutate of [
    row => { row.document.title = 'Changed map'; },
    row => { row.version.sources = []; },
    row => { row.version.snapshot.rulesVersion = 'legacy-1'; },
    row => { row.version.snapshot.contentHash = '0'.repeat(64); },
  ]) { const row = structuredClone(value); mutate(row); await assert.rejects(parsePublicStage(row, runtime)); }
  await assert.rejects(parsePublicStage(value, { ...runtime, components: {} }));
  await assert.rejects(parsePublicStage(value, { ...runtime, assetPacks: [] }));
});
test('a start acknowledgement cannot replace the chosen version or extend a result lifetime', async () => {
  const value = fixture(2);
  const now = Date.parse(value.clock);
  for (const mutate of [
    row => { row.id = row.author.id; },
    row => { row.version.number = 3; },
    row => { row.resultGrant.expiresAt = value.clock; },
    row => { row.resultGrant.expiresAt = '2099-01-01T00:00:00.000Z'; },
    row => { row.resultGrant.token = 'invalid'; },
  ]) { const row = structuredClone(value.grant); mutate(row); await assert.rejects(parsePublicPlayGrant(row, value.stage, runtime, now)); }
});
test('public completions retain provenance and reject media, mutable ownership and non-claimed receipts', () => {
  const value = fixture(2);
  for (const change of [{ versionNumber: 0 }, { ownerId: 'private' }, { audio: 'raw' }, { completion: { ...value.report.completion, contentHash: 'bad' } }]) assert.throws(() => parsePublicPlayReport({ ...value.report, ...change }));
  const { grantId, ...result } = value.receipt.result;
  assert.throws(() => parsePublicPlayResult({ ...result, clientClaimed: false }));
  assert.throws(() => parsePublicPlayResult({ ...result, grantId }));
});
