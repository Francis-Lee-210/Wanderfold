import type { Access, Session, SessionDetail } from './api'
export const draftId = '7505b2d1-c9a8-4c46-9c7a-6e93d19d8281'
export const sessionId = '496de7d2-80b1-419a-9eb7-d8c57ba9e7f4'
export const access: Access = { token: 'A'.repeat(43), pin: '001234', qrUrl: `swaybound://play/session?token=${'A'.repeat(43)}` }
export const clock = Date.parse('2026-09-08T01:00:00.000Z')
export const session: Session = { id: sessionId, draftId, createdAt: '2026-09-08T00:00:00.000Z', expiresAt: '2026-09-09T00:00:00.000Z', revokedAt: null, state: 'active', snapshot: { id: 'd9c31a11-fad3-4e9b-8636-7c6f28fbc6dc', draftId, draftRevision: 2, title: 'Glowworm rail rehearsal', schemaVersion: 2, rulesVersion: 'swaybound-1', assetPackId: 'glowworm-gouache-v1', contentHash: 'a'.repeat(64), createdAt: '2026-09-08T00:00:00.000Z' } }
export const detail: SessionDetail = { session, currentDraftRevision: 3, results: [{ id: 'de6c0fab-87e6-4aa8-8642-0f8a1bd8618c', sessionId, clientResultId: 'f6e60b47-a8c8-4cb9-b58c-57c9ac265e20', snapshotId: session.snapshot.id, contentHash: session.snapshot.contentHash, rulesVersion: 'swaybound-1', outcome: 'passed', attempts: 2, durationMs: 16800, inputUsage: { movement: ['tapHold'], world: [{ source: 'tiltX', origins: ['equivalent'] }] }, clientClaimed: true, receivedAt: '2026-09-08T00:01:00.000Z' }] }
export function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(yes => { resolve = yes }); return { promise, resolve } }
