import { canonicalHash, canonicalJson } from './canonical-json.js';
import { CHANNELS } from './catalogue.js';
import type { ChannelSource } from './catalogue.js';
import { parseLevelV1 } from './level-v1.js';
import type { LevelDocumentV1 } from './level-v1.js';
import { parseLevelV2, validateSnapshotV2 } from './level-v2.js';
import type { LevelDocumentV2, RuntimeSupport } from './level-v2.js';

export const PLAYTEST_LIMITS = { lifetimeMs: 86_400_000, activePerOwner: 8, grantsPerSession: 32, resultsPerSession: 128, resultBytes: 8192, attempts: 100000, durationMs: 86_400_000 } as const;
export const MOVEMENT_MODES = ['touch', 'keyboard', 'tapHold', 'replay'] as const;
export const WORLD_ORIGINS = ['native', 'equivalent', 'replay', 'synthetic'] as const;
export type MovementMode = typeof MOVEMENT_MODES[number];
export type WorldOrigin = typeof WORLD_ORIGINS[number];
export interface InputUsage {
  readonly movement: readonly MovementMode[];
  readonly world: readonly { readonly source: ChannelSource; readonly origins: readonly WorldOrigin[] }[];
}
export interface PlaytestReport {
  readonly clientResultId: string;
  readonly snapshotId: string;
  readonly contentHash: string;
  readonly rulesVersion: string;
  readonly outcome: 'passed';
  readonly attempts: number;
  readonly durationMs: number;
  readonly inputUsage: InputUsage;
}
export interface PlaytestSnapshot {
  readonly id: string;
  readonly draftId: string;
  readonly draftRevision: number;
  readonly title: string;
  readonly schemaVersion: 1 | 2;
  readonly rulesVersion: string;
  readonly assetPackId: string;
  readonly contentHash: string;
  readonly document: LevelDocumentV1 | LevelDocumentV2;
  readonly createdAt: string;
}
export interface ResolvedPlaytest {
  readonly sessionId: string;
  readonly expiresAt: string;
  readonly snapshot: PlaytestSnapshot;
  readonly resultGrant: { readonly id: string; readonly token: string; readonly expiresAt: string };
}
export class PlaytestValidationError extends Error {
  constructor(message: string) { super(message); this.name = 'PlaytestValidationError'; }
}
const fail = (message: string): never => { throw new PlaytestValidationError(message); };
export function playtestObject(value: unknown, fields: readonly string[]): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return fail('Expected a playtest object');
  const record = value as Record<string, unknown>;
  if (Object.keys(record).some(key => !fields.includes(key)) || fields.some(key => !Object.hasOwn(record, key))) return fail('Unexpected playtest fields');
  return record;
}
export function playtestId(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) return fail('Expected a playtest UUID');
  return value.toLowerCase();
}
export function playtestToken(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(value)) return fail('Invalid playtest credential');
  return value;
}
/** QR payloads choose a capability, never an arbitrary API host or map URL. */
export function parsePlaytestLink(value: unknown): { token: string } {
  if (typeof value !== 'string' || value.length > 256) return fail('Invalid Swaybound playtest link');
  let url: URL;
  try { url = new URL(value); } catch { return fail('Invalid Swaybound playtest link'); }
  if (url.protocol !== 'swaybound:' || url.hostname !== 'play' || url.pathname !== '/session' || url.port || url.username || url.password || url.hash || [...url.searchParams.keys()].length !== 1 || !url.searchParams.has('token')) return fail('Invalid Swaybound playtest link');
  return { token: playtestToken(url.searchParams.get('token')) };
}
export function playtestHash(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value)) return fail('Expected a content hash');
  return value;
}
function integer(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) return fail('Playtest number is outside its supported range');
  return value;
}
export function playtestDate(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString() !== value) return fail('Expected a UTC playtest timestamp');
  return value;
}
function distinct<T extends string>(value: unknown, choices: readonly T[], min: number): T[] {
  if (!Array.isArray(value) || value.length < min || value.length > choices.length || value.some(item => !choices.includes(item as T)) || new Set(value).size !== value.length) return fail('Invalid or repeated input modes');
  return [...value] as T[];
}
export function parsePlaytestReport(value: unknown): PlaytestReport {
  try { if (new TextEncoder().encode(canonicalJson(value)).length > PLAYTEST_LIMITS.resultBytes) return fail('Playtest report is too large'); } catch { return fail('Invalid playtest report data'); }
  const record = playtestObject(value, ['clientResultId', 'snapshotId', 'contentHash', 'rulesVersion', 'outcome', 'attempts', 'durationMs', 'inputUsage']);
  if (record.outcome !== 'passed' || typeof record.rulesVersion !== 'string' || !['legacy-1', 'swaybound-1'].includes(record.rulesVersion)) return fail('Unsupported playtest outcome or rules');
  const usage = playtestObject(record.inputUsage, ['movement', 'world']);
  if (!Array.isArray(usage.world) || usage.world.length > Object.keys(CHANNELS).length) return fail('Invalid world input usage');
  const world = usage.world.map(raw => {
    const item = playtestObject(raw, ['source', 'origins']);
    if (typeof item.source !== 'string' || !Object.hasOwn(CHANNELS, item.source)) return fail('Unknown world input source');
    return { source: item.source as ChannelSource, origins: distinct(item.origins, WORLD_ORIGINS, 1) };
  });
  if (new Set(world.map(item => item.source)).size !== world.length) return fail('Repeated world input source');
  return {
    clientResultId: playtestId(record.clientResultId), snapshotId: playtestId(record.snapshotId), contentHash: playtestHash(record.contentHash), rulesVersion: String(record.rulesVersion), outcome: 'passed',
    attempts: integer(record.attempts, 1, PLAYTEST_LIMITS.attempts), durationMs: integer(record.durationMs, 1, PLAYTEST_LIMITS.durationMs),
    inputUsage: { movement: distinct(usage.movement, MOVEMENT_MODES, 0), world },
  };
}
/** Validation at download time is mandatory even when the authoring API validated creation. */
export async function parseResolvedPlaytest(value: unknown, runtime: RuntimeSupport, now = Date.now()): Promise<ResolvedPlaytest> {
  const resolved = playtestObject(value, ['sessionId', 'expiresAt', 'snapshot', 'resultGrant']);
  const expiresAt = playtestDate(resolved.expiresAt);
  if (!Number.isFinite(now) || Date.parse(expiresAt) <= now) return fail('This playtest has expired');
  const raw = playtestObject(resolved.snapshot, ['id', 'draftId', 'draftRevision', 'title', 'schemaVersion', 'rulesVersion', 'assetPackId', 'contentHash', 'document', 'createdAt']);
  if (typeof raw.title !== 'string' || !raw.title.trim() || raw.title.length > 80 || (raw.schemaVersion !== 1 && raw.schemaVersion !== 2)) return fail('Invalid snapshot metadata');
  const document = raw.schemaVersion === 1 ? parseLevelV1(raw.document) : parseLevelV2(raw.document, 'playable');
  const rulesVersion = document.schemaVersion === 1 ? 'legacy-1' : document.rulesVersion;
  const assetPackId = document.schemaVersion === 1 ? 'paper-theatre-v1' : document.assetPackId;
  if (raw.schemaVersion !== document.schemaVersion || raw.rulesVersion !== rulesVersion || raw.assetPackId !== assetPackId || (document.schemaVersion === 2 && raw.title !== document.title)) return fail('Snapshot metadata does not match its document');
  if (!runtime.schemaVersions.includes(document.schemaVersion) || !runtime.rulesVersions.includes(rulesVersion) || !runtime.assetPacks.includes(assetPackId) || (document.schemaVersion === 2 && validateSnapshotV2(document, runtime).length)) return fail('This runtime does not support the snapshot');
  const contentHash = playtestHash(raw.contentHash);
  if (await canonicalHash(document) !== contentHash) return fail('The downloaded snapshot does not match its content hash');
  const createdAt = playtestDate(raw.createdAt);
  if (Date.parse(createdAt) > Date.parse(expiresAt)) return fail('Invalid snapshot time bounds');
  const grant = playtestObject(resolved.resultGrant, ['id', 'token', 'expiresAt']);
  if (playtestDate(grant.expiresAt) !== expiresAt) return fail('Result credential expiry does not match the session');
  return {
    sessionId: playtestId(resolved.sessionId), expiresAt,
    snapshot: { id: playtestId(raw.id), draftId: playtestId(raw.draftId), draftRevision: integer(raw.draftRevision, 1, 2147483646), title: raw.title, schemaVersion: document.schemaVersion, rulesVersion, assetPackId, contentHash, document, createdAt },
    resultGrant: { id: playtestId(grant.id), token: playtestToken(grant.token), expiresAt },
  };
}
