import { canonicalHash, canonicalJson } from './canonical-json.js';
import { CHANNELS } from './catalogue.js';
import type { ChannelSource } from './catalogue.js';
import { parseLevelV1 } from './level-v1.js';
import type { LevelDocumentV1 } from './level-v1.js';
import { parseLevelV2, validateSnapshotV2 } from './level-v2.js';
import type { LevelDocumentV2, RuntimeSupport } from './level-v2.js';
import { parsePlaytestReport, playtestDate, playtestHash, playtestId, playtestObject, playtestToken, PlaytestValidationError } from './playtest.js';
import type { PlaytestReport } from './playtest.js';
import { PUBLICATION_DIFFICULTIES } from './publication.js';
import type { PublicAuthor, PublicPublication, PublicVersion } from './publication.js';

export const PUBLIC_PLAY_LIMITS = { lifetimeMs: 7 * 24 * 60 * 60 * 1000, activeGrantsPerVersion: 512, resultsPerGrant: 32, resultBytes: 16384, pageSize: 20 } as const;
export interface PublicPlayReport {
  readonly publicationId: string;
  readonly versionId: string;
  readonly versionNumber: number;
  readonly completion: PlaytestReport;
}
export interface PublicPlayResult extends PublicPlayReport {
  readonly id: string;
  readonly clientClaimed: true;
  readonly receivedAt: string;
}
export interface PublicPlayReceipt extends PublicPlayResult { readonly grantId: string }
export interface PublicStage extends PublicPublication { readonly document: LevelDocumentV1 | LevelDocumentV2 }
export interface PublicPlayGrant extends PublicStage { readonly resultGrant: { readonly id: string; readonly token: string; readonly createdAt: string; readonly expiresAt: string } }

const fail = (message: string): never => { throw new PlaytestValidationError(message); };
const text = (value: unknown, max: number, min = 0) => typeof value === 'string' && value.length <= max && value.trim().length >= min ? value : fail('Invalid public text');
const integer = (value: unknown, min: number, max: number) => typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max ? value : fail('Invalid public version number');
export function parsePublicAuthor(value: unknown): PublicAuthor {
  const row = playtestObject(value, ['id', 'displayName', 'bio']);
  return { id: playtestId(row.id), displayName: text(row.displayName, 60, 1), bio: text(row.bio, 600) };
}
export function parsePublicVersion(value: unknown): PublicVersion {
  const row = playtestObject(value, ['id', 'number', 'description', 'difficulty', 'sources', 'approvedAt', 'snapshot']);
  const raw = playtestObject(row.snapshot, ['id', 'title', 'contentHash', 'schemaVersion', 'rulesVersion', 'assetPackId']);
  const schemaVersion = integer(raw.schemaVersion, 1, 2);
  if (raw.rulesVersion !== (schemaVersion === 1 ? 'legacy-1' : 'swaybound-1') || !PUBLICATION_DIFFICULTIES.includes(row.difficulty as PublicVersion['difficulty'])) return fail('Unsupported public version metadata');
  if (!Array.isArray(row.sources) || row.sources.length > Object.keys(CHANNELS).length || new Set(row.sources).size !== row.sources.length || row.sources.some(source => typeof source !== 'string' || !Object.hasOwn(CHANNELS, source))) return fail('Invalid public input channels');
  return {
    id: playtestId(row.id), number: integer(row.number, 1, 200), description: text(row.description, 1200, 1), difficulty: row.difficulty as PublicVersion['difficulty'], sources: [...row.sources] as ChannelSource[], approvedAt: playtestDate(row.approvedAt),
    snapshot: { id: playtestId(raw.id), title: text(raw.title, 80, 1), schemaVersion, contentHash: playtestHash(raw.contentHash), rulesVersion: String(raw.rulesVersion), assetPackId: text(raw.assetPackId, 80, 1) },
  };
}
export function parsePublicPublication(value: unknown): PublicPublication {
  const row = playtestObject(value, ['id', 'author', 'version']);
  return { id: playtestId(row.id), author: parsePublicAuthor(row.author), version: parsePublicVersion(row.version) };
}
export async function parsePublicStage(value: unknown, runtime: RuntimeSupport): Promise<PublicStage> {
  const row = playtestObject(value, ['id', 'author', 'version', 'document']);
  const publication = parsePublicPublication({ id: row.id, author: row.author, version: row.version });
  const snapshot = publication.version.snapshot;
  const document = snapshot.schemaVersion === 1 ? parseLevelV1(row.document) : parseLevelV2(row.document, 'playable');
  const rules = document.schemaVersion === 1 ? 'legacy-1' : document.rulesVersion;
  const pack = document.schemaVersion === 1 ? 'paper-theatre-v1' : document.assetPackId;
  const sources = document.schemaVersion === 1 ? [] : [...new Set(document.channels.map(channel => channel.source))].sort();
  if (snapshot.schemaVersion !== document.schemaVersion || snapshot.rulesVersion !== rules || snapshot.assetPackId !== pack || (document.schemaVersion === 2 && snapshot.title !== document.title) || canonicalJson([...publication.version.sources].sort()) !== canonicalJson(sources)) return fail('Public metadata does not match its fixed map');
  if (!runtime.schemaVersions.includes(document.schemaVersion) || !runtime.rulesVersions.includes(rules) || !runtime.assetPacks.includes(pack) || (document.schemaVersion === 2 && validateSnapshotV2(document, runtime).length)) return fail('This runtime does not support the public stage');
  if (await canonicalHash(document) !== snapshot.contentHash) return fail('The public stage does not match its content hash');
  return { ...publication, document };
}
export async function parsePublicPlayGrant(value: unknown, expected: PublicPublication, runtime: RuntimeSupport, now = Date.now()): Promise<PublicPlayGrant> {
  const row = playtestObject(value, ['id', 'author', 'version', 'document', 'resultGrant']);
  const { resultGrant, ...raw } = row;
  const stage = await parsePublicStage(raw, runtime);
  if (stage.id !== expected.id || canonicalJson(stage.version) !== canonicalJson(expected.version)) return fail('The play grant does not match the reviewed public version');
  const grant = playtestObject(resultGrant, ['id', 'token', 'createdAt', 'expiresAt']);
  const createdAt = playtestDate(grant.createdAt), expiresAt = playtestDate(grant.expiresAt);
  if (!Number.isFinite(now) || Date.parse(expiresAt) <= now || Date.parse(expiresAt) - Date.parse(createdAt) !== PUBLIC_PLAY_LIMITS.lifetimeMs) return fail('The public result credential is expired or invalid');
  return { ...stage, resultGrant: { id: playtestId(grant.id), token: playtestToken(grant.token), createdAt, expiresAt } };
}
export function parsePublicPlayReport(value: unknown): PublicPlayReport {
  if (new TextEncoder().encode(canonicalJson(value)).length > PUBLIC_PLAY_LIMITS.resultBytes) return fail('Public completion report is too large');
  const row = playtestObject(value, ['publicationId', 'versionId', 'versionNumber', 'completion']);
  return { publicationId: playtestId(row.publicationId), versionId: playtestId(row.versionId), versionNumber: integer(row.versionNumber, 1, 200), completion: parsePlaytestReport(row.completion) };
}
export function parsePublicPlayResult(value: unknown): PublicPlayResult {
  const row = playtestObject(value, ['id', 'clientClaimed', 'receivedAt', 'publicationId', 'versionId', 'versionNumber', 'completion']);
  const { id, clientClaimed, receivedAt, ...report } = row;
  if (clientClaimed !== true) return fail('Public results must be marked client-claimed');
  return { id: playtestId(id), clientClaimed: true, receivedAt: playtestDate(receivedAt), ...parsePublicPlayReport(report) };
}
