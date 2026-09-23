import { canonicalJson } from './canonical-json.js';

export const TERRAIN_KINDS = ['empty', 'solid', 'oneWay'] as const;
export type TerrainKind = typeof TERRAIN_KINDS[number];
export const V1_OBJECT_KINDS = ['playerSpawn', 'goal', 'spikeUp', 'spikeDown', 'spikeLeft', 'spikeRight'] as const;
export const V1_MAX_BYTES = 65_536;
export type V1ObjectKind = typeof V1_OBJECT_KINDS[number];

export interface GridPoint { readonly x: number; readonly y: number }
export interface LevelObjectV1 extends GridPoint { readonly kind: V1ObjectKind }
export interface LevelDocumentV1 {
  readonly schemaVersion: 1;
  readonly dimensions: { readonly width: 32; readonly height: 18; readonly tileSize: 32 };
  readonly terrain: readonly TerrainKind[];
  readonly objects: readonly LevelObjectV1[];
}
export interface ValidationIssue {
  readonly path: string;
  readonly code: string;
  readonly message: string;
}
export class LevelValidationError extends Error {
  constructor(readonly issues: readonly ValidationIssue[]) {
    super(issues.map((issue) => `${issue.path}: ${issue.message}`).join('; '));
    this.name = 'LevelValidationError';
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** Validate the historical playable contract. Incomplete drafts use a separate V2 mode. */
export function validateLevelV1(value: unknown): readonly ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const issue = (path: string, code: string, message: string) => issues.push({ path, code, message });
  const exact = (record: Record<string, unknown>, keys: readonly string[], path: string) => {
    for (const key of Object.keys(record)) if (!keys.includes(key)) issue(`${path}.${key}`, 'UNKNOWN_FIELD', 'Unknown field');
    for (const key of keys) if (!Object.hasOwn(record, key)) issue(`${path}.${key}`, 'REQUIRED', 'Required field');
  };
  if (!isRecord(value)) return [{ path: '$', code: 'TYPE', message: 'Expected level object' }];
  try {
    if (new TextEncoder().encode(canonicalJson(value)).byteLength > V1_MAX_BYTES) {
      return [{ path: '$', code: 'DOCUMENT_SIZE', message: `Level exceeds ${V1_MAX_BYTES} UTF-8 bytes` }];
    }
  } catch {
    return [{ path: '$', code: 'JSON_DATA', message: 'Expected finite, acyclic Unicode JSON data' }];
  }
  exact(value, ['schemaVersion', 'dimensions', 'terrain', 'objects'], '$');
  if (value.schemaVersion !== 1) issue('$.schemaVersion', 'VERSION', 'Expected schemaVersion 1');
  if (!isRecord(value.dimensions)) {
    issue('$.dimensions', 'TYPE', 'Expected dimensions');
  } else {
    exact(value.dimensions, ['width', 'height', 'tileSize'], '$.dimensions');
    for (const [key, expected] of [['width', 32], ['height', 18], ['tileSize', 32]] as const) {
      if (value.dimensions[key] !== expected) issue(`$.dimensions.${key}`, 'DIMENSIONS', `Expected ${expected}`);
    }
  }
  const terrain = value.terrain;
  if (!Array.isArray(terrain) || terrain.length !== 576) {
    issue('$.terrain', 'TILE_COUNT', 'Expected 576 row-major cells');
  } else {
    for (let index = 0; index < terrain.length; index++) {
      if (!TERRAIN_KINDS.includes(terrain[index] as TerrainKind)) issue(`$.terrain[${index}]`, 'TERRAIN_KIND', 'Unknown terrain');
    }
  }
  if (!Array.isArray(value.objects) || value.objects.length > 576) {
    issue('$.objects', 'OBJECT_COUNT', 'Expected at most 576 objects');
    return issues;
  }
  const positions = new Set<string>();
  let spawnCount = 0;
  let goalCount = 0;
  for (let index = 0; index < value.objects.length; index++) {
    const object: unknown = value.objects[index];
    const path = `$.objects[${index}]`;
    if (!isRecord(object)) { issue(path, 'TYPE', 'Expected object'); continue; }
    exact(object, ['kind', 'x', 'y'], path);
    if (!V1_OBJECT_KINDS.includes(object.kind as V1ObjectKind)) issue(`${path}.kind`, 'OBJECT_KIND', 'Unknown object kind');
    if (object.kind === 'playerSpawn') spawnCount++;
    if (object.kind === 'goal') goalCount++;
    const { x, y } = object;
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= 32 || y < 0 || y >= 18) {
      issue(path, 'BOUNDS', 'Expected integer coordinates inside 32 × 18');
      continue;
    }
    const cell = `${x},${y}`;
    if (positions.has(cell)) issue(path, 'OCCUPANCY', 'Only one object may occupy a cell');
    positions.add(cell);
    if ((object.kind === 'playerSpawn' || object.kind === 'goal') && Array.isArray(terrain) && terrain[y * 32 + x] === 'solid') {
      issue(path, 'SOLID_OCCUPANCY', 'Spawn and goal cannot occupy solid terrain');
    }
  }
  if (spawnCount !== 1) issue('$.objects', 'SPAWN_COUNT', 'Exactly one playerSpawn required');
  if (goalCount !== 1) issue('$.objects', 'GOAL_COUNT', 'Exactly one goal required');
  return issues;
}

export function parseLevelV1(value: unknown): LevelDocumentV1 {
  const issues = validateLevelV1(value);
  if (issues.length) throw new LevelValidationError(issues);
  // Copy to detach the validated document from the caller's mutable input.
  return structuredClone(value) as LevelDocumentV1;
}

export function createEmptyLevelV1(): LevelDocumentV1 {
  return {
    schemaVersion: 1,
    dimensions: { width: 32, height: 18, tileSize: 32 },
    terrain: Array.from({ length: 576 }, (_, index) => index >= 32 * 13 ? 'solid' : 'empty'),
    objects: [{ kind: 'playerSpawn', x: 2, y: 12 }, { kind: 'goal', x: 29, y: 12 }],
  };
}
