import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { canonicalJson, PUBLIC_PLAY_LIMITS } from '../dist/index.js';

const destination = new URL('../fixtures/public-play/', import.meta.url);
mkdirSync(destination, { recursive: true });
for (const version of [1, 2]) {
  const legacy = JSON.parse(readFileSync(new URL(`../fixtures/playtests/v${version}.json`, import.meta.url), 'utf8'));
  const { draftId, draftRevision, document, createdAt, ...snapshot } = legacy.resolved.snapshot;
  const publicationId = 'a8f760cf-b1f6-4caa-8329-a068d792bfc2';
  const stage = {
    id: publicationId,
    author: { id: '68162724-dea3-4750-93ea-dae4187c3416', displayName: 'Foldmaker fixture', bio: 'Fictional local protocol data.' },
    version: { id: 'afbd04fd-2d45-457e-8cfe-190ec15e2c58', number: 2, description: 'A fixed public map for protocol checks.', difficulty: 'moderate', sources: version === 1 ? [] : [...new Set(document.channels.map(channel => channel.source))].sort(), approvedAt: createdAt, snapshot },
    document,
  };
  const grant = { ...stage, resultGrant: { id: '67df1e7b-1de5-41dd-9c8d-8b975cc1d1a8', token: 'A'.repeat(43), createdAt: legacy.clock, expiresAt: new Date(Date.parse(legacy.clock) + PUBLIC_PLAY_LIMITS.lifetimeMs).toISOString() } };
  const report = { publicationId, versionId: stage.version.id, versionNumber: 2, completion: legacy.report };
  const receipt = { created: true, result: { id: 'c6e1ae77-c036-46d3-8b83-1808a1a94d4c', grantId: grant.resultGrant.id, clientClaimed: true, receivedAt: legacy.clock, ...report } };
  const text = JSON.stringify({ clock: legacy.clock, stage, grant, report, receipt, reportCanonical: canonicalJson(report) }, null, 2) + '\n';
  const path = new URL(`v${version}.json`, destination);
  if (process.argv.includes('--check')) {
    if (readFileSync(path, 'utf8') !== text) throw new Error(`Public play V${version} fixture drifted; regenerate it.`);
  } else writeFileSync(path, text);
}
console.log('Public play V1/V2 fixtures match their canonical envelopes.');
