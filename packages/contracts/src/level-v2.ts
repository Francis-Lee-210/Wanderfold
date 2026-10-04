import { LEVEL_THEMES, type LevelThemeId } from './themes.js';
import { ALPINE_BACKGROUND, type AlpineBackground } from './alpine-background.js';
import { canonicalJson } from './canonical-json.js';
import { CHANNELS, COMPONENTS, componentDefaults, componentParameters } from './catalogue.js';
import type { ChannelSource, ComponentDefinition, ComponentKind, FallbackControl, ParameterValue } from './catalogue.js';
import { createEmptyLevelV1, LevelValidationError, parseLevelV1, TERRAIN_KINDS } from './level-v1.js';
import type { GridPoint, TerrainKind, ValidationIssue } from './level-v1.js';

// Axis ceilings are derived safety bounds, not independent map-size allowances.
// A submitted width and height must also fit the shared total-cell budget.
export const V2_LIMITS = { minWidth: 16, maxWidth: Math.floor(16384 / 12), minHeight: 12, maxHeight: Math.floor(16384 / 16), cells: 16384, entities: 256, channels: 32, links: 512, fanOut: 8, trackPoints: 8, bytes: 524288, issues: 128 } as const;
export function validV2Dimensions(width: unknown, height: unknown): width is number {
  return typeof width === 'number' && typeof height === 'number'
    && Number.isSafeInteger(width) && Number.isSafeInteger(height)
    && width >= V2_LIMITS.minWidth && height >= V2_LIMITS.minHeight
    && width <= Math.floor(V2_LIMITS.cells / height);
}
/** Maximum editable axis for the proposed opposite dimension. */
export function maxV2Dimension(other: number, axis: 'width' | 'height'): number {
  const minimum = axis === 'width' ? V2_LIMITS.minHeight : V2_LIMITS.minWidth;
  return Math.floor(V2_LIMITS.cells / (Number.isSafeInteger(other) && other >= minimum ? other : minimum));
}
export const RULES_VERSION = 'swaybound-1';
export const ASSET_PACKS = ['paper-theatre-v1', 'pixel-ruins-v1', 'glowworm-gouache-v1', 'alpine-gouache-v1', 'round-door-gouache-v1'] as const;
export const DECORATION_KINDS = ['none', 'grass', 'fan', 'cloud', 'gear', 'star'] as const;
export type DecorationKind = typeof DECORATION_KINDS[number];
export interface GridRect extends GridPoint { readonly width: number; readonly height: number }
export interface LevelChannel { readonly id: string; readonly source: ChannelSource; readonly fallback: FallbackControl }
export interface LevelEntity extends GridRect {
  readonly id: string;
  readonly kind: ComponentKind;
  readonly definitionVersion: 1 | 2;
  readonly rotation: 0;
  readonly parameters: Readonly<Record<string, ParameterValue>>;
  readonly binding: string | null;
  readonly activation: GridRect | null;
  readonly track: readonly GridPoint[];
}
/** Versioned platform control area. Its logical top may extend above the map. */
export function isMovingMarkedShore(entity: Pick<LevelEntity, 'kind' | 'definitionVersion'>): boolean {
  return entity.definitionVersion === 2 && ['railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator'].includes(entity.kind);
}
/** Version 2 wind owns the exact field rectangle; no separate authored shore. */
export function isWindFieldControl(entity: Pick<LevelEntity, 'kind' | 'definitionVersion'>): boolean {
  return entity.kind === 'windField' && entity.definitionVersion === 2;
}
/** Grid coordinates, including fractional current positions during playback. */
export function markedShoreBounds(entity: Pick<LevelEntity, 'kind' | 'definitionVersion' | 'x' | 'y' | 'width' | 'height' | 'activation'>, position: GridPoint = entity): GridRect | null {
  if (isWindFieldControl(entity)) return { x: entity.x, y: entity.y, width: entity.width, height: entity.height };
  if (isMovingMarkedShore(entity)) return { x: position.x, y: position.y - 4, width: entity.width, height: 5 };
  if (!entity.activation) return null;
  return entity.kind === 'ferryPlatform' || entity.kind === 'tiltElevator'
    ? { ...entity.activation, x: entity.activation.x + position.x - entity.x, y: entity.activation.y + position.y - entity.y }
    : entity.activation;
}
export interface SignalLink { readonly id: string; readonly from: string; readonly output: string; readonly to: string; readonly input: string }
export interface LevelDocumentV2 {
  readonly schemaVersion: 2;
  readonly rulesVersion: typeof RULES_VERSION;
  readonly assetPackId: typeof ASSET_PACKS[number];
  readonly themeId?: LevelThemeId;
  readonly alpineBackground?: AlpineBackground;
  readonly title: string;
  readonly dimensions: { readonly width: number; readonly height: number; readonly tileSize: 32 };
  readonly terrain: readonly TerrainKind[];
  readonly decorations: { readonly back: readonly DecorationKind[]; readonly front: readonly DecorationKind[] };
  readonly channels: readonly LevelChannel[];
  readonly entities: readonly LevelEntity[];
  readonly links: readonly SignalLink[];
}
export type ValidationMode = 'draft' | 'playable';
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
const identifier = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(value);
const owns = (value: object, key: unknown): key is string => typeof key === 'string' && Object.hasOwn(value, key);

/** Drafts may omit spawn/goal, but never contain corrupt entities or references. */
export function validateLevelV2(value: unknown, mode: ValidationMode = 'draft'): readonly ValidationIssue[] {
  return validateWithLimits(value, mode);
}

// Explicit trusted caller, never selected from a submitted document's fields.
function validateWithLimits(value: unknown, mode: ValidationMode, officialAssetPack?: 'glowworm-gouache-v1' | 'round-door-gouache-v1'): readonly ValidationIssue[] {
  const limits = officialAssetPack ? { ...V2_LIMITS, maxWidth: 512, maxHeight: 48, cells: 512 * 48, entities: 128, bytes: 786432 } : V2_LIMITS;
  const issues: ValidationIssue[] = [];
  const issue = (path: string, code: string, message: string) => {
    if (issues.length < V2_LIMITS.issues - 1) issues.push({ path, code, message });
    else if (issues.length === V2_LIMITS.issues - 1) issues.push({ path: '$', code: 'ISSUE_LIMIT', message: 'Further issues omitted; fix the reported issues and validate again' });
  };
  const exact = (value: Record<string, unknown>, keys: readonly string[], path: string) => {
    for (const key of Object.keys(value)) if (!keys.includes(key)) issue(`${path}.${key}`, 'UNKNOWN_FIELD', 'Unknown field');
    for (const key of keys) if (!Object.hasOwn(value, key)) issue(`${path}.${key}`, 'REQUIRED', 'Required field');
  };
  if (!record(value)) return [{ path: '$', code: 'TYPE', message: 'Expected level object' }];
  if (officialAssetPack && value.assetPackId !== officialAssetPack) return [{ path: '$.assetPackId', code: 'ASSET_PACK', message: 'Matching official region asset pack required' }];
  try {
    if (new TextEncoder().encode(canonicalJson(value)).length > limits.bytes) return [{ path: '$', code: 'DOCUMENT_SIZE', message: `Maximum ${limits.bytes} UTF-8 bytes` }];
  } catch {
    return [{ path: '$', code: 'JSON_DATA', message: 'Expected finite, acyclic Unicode JSON data' }];
  }
  exact(value, ['schemaVersion', 'rulesVersion', 'assetPackId', 'title', 'dimensions', 'terrain', 'decorations', 'channels', 'entities', 'links', ...(Object.hasOwn(value, 'themeId') ? ['themeId'] : []), ...(Object.hasOwn(value, 'alpineBackground') ? ['alpineBackground'] : [])], '$');
  if (value.schemaVersion !== 2) issue('$.schemaVersion', 'VERSION', 'Expected schemaVersion 2');
  if (value.rulesVersion !== RULES_VERSION) issue('$.rulesVersion', 'RULES_VERSION', 'Unsupported rules version');
  if (!ASSET_PACKS.includes(value.assetPackId as typeof ASSET_PACKS[number])) issue('$.assetPackId', 'ASSET_PACK', 'Unknown asset pack');
  if (Object.hasOwn(value, 'themeId') && (!owns(LEVEL_THEMES, value.themeId) || LEVEL_THEMES[value.themeId as LevelThemeId].assetPackId !== value.assetPackId)) issue('$.themeId', 'THEME', 'Unknown theme or incompatible asset pack');
  if (typeof value.title !== 'string' || value.title.length > 80 || (mode === 'playable' && value.title.trim().length === 0)) issue('$.title', 'TITLE', 'Expected a title of at most 80 UTF-16 units; playable levels need a name');
  if (!record(value.dimensions)) { issue('$.dimensions', 'DIMENSIONS', 'Expected dimensions'); return issues; }
  exact(value.dimensions, ['width', 'height', 'tileSize'], '$.dimensions');
  const { width, height, tileSize } = value.dimensions;
  if (Object.hasOwn(value, 'alpineBackground') && (value.alpineBackground !== ALPINE_BACKGROUND || value.assetPackId !== 'alpine-gouache-v1' || !owns(LEVEL_THEMES, value.themeId) || LEVEL_THEMES[value.themeId as LevelThemeId].assetPackId !== 'alpine-gouache-v1' || width !== 32 || !integer(height, 12, 512))) {
    issue('$.alpineBackground', 'ALPINE_BACKGROUND', 'Mountain modules require their declared version, an Alpine theme, width 32 and height 12–512');
  }
  if (!integer(width, limits.minWidth, limits.maxWidth) || !integer(height, limits.minHeight, limits.maxHeight) || width > Math.floor(limits.cells / height) || tileSize !== 32) {
    issue('$.dimensions', 'DIMENSIONS', `Expected integer dimensions at least 16 × 12, at most ${limits.cells} cells, and tileSize 32${officialAssetPack ? '; official regions are at most 512 × 48' : ''}`); return issues;
  }
  const cells = width * height;
  const terrain = value.terrain;
  const checkLayer = (layer: unknown, kinds: readonly string[], path: string) => {
    if (!Array.isArray(layer) || layer.length !== cells) { issue(path, 'TILE_COUNT', `Expected ${cells} row-major cells`); return; }
    for (let index = 0; index < layer.length && issues.length < V2_LIMITS.issues; index++) if (!kinds.includes(layer[index] as string)) issue(`${path}[${index}]`, 'TILE_KIND', 'Unknown tile');
  };
  checkLayer(terrain, TERRAIN_KINDS, '$.terrain');
  if (!record(value.decorations)) issue('$.decorations', 'TYPE', 'Expected decoration layers');
  else {
    exact(value.decorations, ['back', 'front'], '$.decorations');
    checkLayer(value.decorations.back, DECORATION_KINDS, '$.decorations.back');
    checkLayer(value.decorations.front, DECORATION_KINDS, '$.decorations.front');
  }
  const boundedArray = (array: unknown, max: number, path: string): unknown[] => {
    if (!Array.isArray(array) || array.length > max) { issue(path, 'COUNT', `Expected at most ${max} entries`); return []; }
    return array;
  };
  const rectangle = (item: Record<string, unknown>, path: string): item is Record<string, unknown> & GridRect => {
    const valid = integer(item.x, 0, width - 1) && integer(item.y, 0, height - 1) && integer(item.width, 1, width) && integer(item.height, 1, height) && item.x + item.width <= width && item.y + item.height <= height;
    if (!valid) issue(path, 'BOUNDS', 'Expected a positive integer rectangle inside the map');
    return valid;
  };
  // A summed-area table turns a long rail's entire swept rectangle into one
  // occupancy query. It is built once per validation, never once per entity.
  const stride = width + 1;
  const solid = new Uint32Array(stride * (height + 1));
  const solidOrLedge = new Uint32Array(solid.length);
  if (Array.isArray(terrain) && terrain.length === cells) {
    for (let y = 0; y < height; y++) {
      let rowSolid = 0; let rowBlocked = 0;
      for (let x = 0; x < width; x++) {
        const tile: unknown = terrain[y * width + x];
        rowSolid += Number(tile === 'solid'); rowBlocked += Number(tile === 'solid' || tile === 'oneWay');
        const index = (y + 1) * stride + x + 1;
        solid[index] = solid[index - stride]! + rowSolid;
        solidOrLedge[index] = solidOrLedge[index - stride]! + rowBlocked;
      }
    }
  }
  const terrainCount = (table: Uint32Array, x: number, y: number, w: number, h: number) =>
    table[(y + h) * stride + x + w]! - table[y * stride + x + w]! - table[(y + h) * stride + x]! + table[y * stride + x]!;
  const channelMap = new Map<string, LevelChannel>();
  for (const [index, channel] of boundedArray(value.channels, V2_LIMITS.channels, '$.channels').entries()) {
    const path = `$.channels[${index}]`;
    if (!record(channel)) { issue(path, 'TYPE', 'Expected channel'); continue; }
    exact(channel, ['id', 'source', 'fallback'], path);
    if (!identifier(channel.id)) issue(`${path}.id`, 'ID', 'Expected a stable identifier');
    else {
      if (channelMap.has(channel.id)) issue(`${path}.id`, 'DUPLICATE_ID', 'Duplicate channel ID');
      channelMap.set(channel.id, channel as unknown as LevelChannel);
    }
    if (!owns(CHANNELS, channel.source)) issue(`${path}.source`, 'CHANNEL_SOURCE', 'Unknown derived channel');
    else if (channel.fallback !== CHANNELS[channel.source as ChannelSource].fallback) issue(`${path}.fallback`, 'FALLBACK', 'Expected the declared equivalent control');
  }
  const entityMap = new Map<string, LevelEntity>();
  const usedChannels = new Set<string>();
  const occupied = new Map<string, string>();
  let spawns = 0;
  let goals = 0;
  for (const [index, entity] of boundedArray(value.entities, limits.entities, '$.entities').entries()) {
    const path = `$.entities[${index}]`;
    if (!record(entity)) { issue(path, 'TYPE', 'Expected entity'); continue; }
    exact(entity, ['id', 'kind', 'definitionVersion', 'x', 'y', 'width', 'height', 'rotation', 'parameters', 'binding', 'activation', 'track'], path);
    if (!identifier(entity.id)) issue(`${path}.id`, 'ID', 'Expected a stable identifier');
    else {
      if (entityMap.has(entity.id)) issue(`${path}.id`, 'DUPLICATE_ID', 'Duplicate entity ID');
      entityMap.set(entity.id, entity as unknown as LevelEntity);
    }
    if (!owns(COMPONENTS, entity.kind)) { issue(`${path}.kind`, 'COMPONENT_KIND', 'Unknown component'); continue; }
    const definition: ComponentDefinition = COMPONENTS[entity.kind as ComponentKind];
    if (typeof entity.definitionVersion !== 'number' || !definition.supportedVersions.includes(entity.definitionVersion)) issue(`${path}.definitionVersion`, 'DEFINITION_VERSION', 'Unsupported component version');
    if (entity.rotation !== 0) issue(`${path}.rotation`, 'ROTATION', 'This component supports only its authored orientation');
    if (entity.kind === 'playerSpawn') spawns++;
    if (entity.kind === 'goal') goals++;
    const boundsValid = rectangle(entity, path);
    const footprintValid = integer(entity.width, definition.width[0], definition.width[1]) && integer(entity.height, definition.height[0], definition.height[1]);
    if (!footprintValid) issue(path, 'FOOTPRINT', 'Dimensions do not match the component definition');
    const checkTerrain = (x: number, y: number, w: number, h: number, location: string) => {
      if (definition.terrain === 'any') return;
      const table = definition.terrain === 'empty' ? solidOrLedge : solid;
      if (terrainCount(table, x, y, w, h)) issue(location, 'TERRAIN_OCCUPANCY', 'Component footprint intersects incompatible terrain');
    };
    if (boundsValid && footprintValid) {
      const sweep = entity.kind === 'foldingBridge'
        ? { x: entity.x, y: entity.y - entity.width, width: entity.width, height: entity.width + entity.height }
        : entity;
      if (sweep.y < 0) issue(path, 'SWEEP_BOUNDS', 'The upright bridge and its complete folding area must remain inside the map');
      else checkTerrain(sweep.x, sweep.y, sweep.width, sweep.height, path);
      if (sweep.y >= 0 && definition.occupancy === 'exclusive') {
        let collision = false;
        for (let dy = 0; dy < sweep.height; dy++) for (let dx = 0; dx < sweep.width; dx++) {
          const cell = `${sweep.x + dx},${sweep.y + dy}`;
          collision ||= occupied.has(cell);
          occupied.set(cell, String(entity.id));
        }
        if (collision) issue(path, 'OCCUPANCY', 'Exclusive component footprints overlap');
      }
    }
    if (!record(entity.parameters)) issue(`${path}.parameters`, 'TYPE', 'Expected parameter object');
    else {
      exact(entity.parameters, Object.keys(componentParameters(entity.kind as ComponentKind, Number(entity.definitionVersion))), `${path}.parameters`);
      for (const [name, parameter] of Object.entries(componentParameters(entity.kind as ComponentKind, Number(entity.definitionVersion)))) {
        const current = entity.parameters[name];
        const valid = parameter.type === 'integer' ? integer(current, parameter.min, parameter.max) : parameter.type === 'boolean' ? typeof current === 'boolean' : typeof current === 'string' && parameter.values.includes(current);
        if (!valid) issue(`${path}.parameters.${name}`, 'PARAMETER', 'Parameter does not match its declared type or range');
      }
    }
    const travelling = entity.kind === 'ferryPlatform' || entity.kind === 'tiltElevator';
    let travellingArea: GridRect | undefined;
    if (definition.sources.length) {
      const channel = typeof entity.binding === 'string' ? channelMap.get(entity.binding) : undefined;
      const compatibleSource = entity.kind === 'windField'
        ? channel?.source === 'audioLevel' || channel?.source === (entity.definitionVersion === 2 && record(entity.parameters) && entity.parameters.axis === 'horizontal' ? 'tiltX' : 'tiltY')
        : channel !== undefined && definition.sources.includes(channel.source);
      if (!channel || !compatibleSource) issue(`${path}.binding`, 'BINDING', 'Expected a compatible declared channel');
      else usedChannels.add(channel.id);
      if (isMovingMarkedShore(entity as unknown as LevelEntity) || isWindFieldControl(entity as unknown as LevelEntity)) {
        if (entity.activation !== null) issue(`${path}.activation`, 'ACTIVATION', 'Version 2 control regions are automatic and require null activation');
      } else if (!record(entity.activation)) issue(`${path}.activation`, 'ACTIVATION', 'Sensor components require an explicit activation area');
      else {
        exact(entity.activation, ['x', 'y', 'width', 'height'], `${path}.activation`);
        if (rectangle(entity.activation, `${path}.activation`) && travelling) {
          travellingArea = entity.activation as unknown as GridRect;
          if (boundsValid && (travellingArea.y >= entity.y || travellingArea.y + travellingArea.height < entity.y || travellingArea.x + travellingArea.width <= entity.x || travellingArea.x >= entity.x + entity.width)) issue(`${path}.activation`, 'ACTIVATION_DECK', 'The travelling activation area must reach the deck from above and overlap its width');
        }
      }
    } else if (entity.binding !== null || entity.activation !== null) issue(path, 'UNEXPECTED_BINDING', 'This component has no sensor input');
    const track = boundedArray(entity.track, V2_LIMITS.trackPoints, `${path}.track`);
    if (definition.track === 'none') {
      if (track.length) issue(`${path}.track`, 'TRACK', 'This component does not support a track');
    } else {
      if (track.length < 2) issue(`${path}.track`, 'TRACK', 'Expected at least two track points');
      let previous: GridPoint | undefined;
      let travelDirection = 0;
      for (const [pointIndex, point] of track.entries()) {
        const pointPath = `${path}.track[${pointIndex}]`;
        if (!record(point)) { issue(pointPath, 'TYPE', 'Expected track point'); continue; }
        exact(point, ['x', 'y'], pointPath);
        if (!boundsValid || !footprintValid || !integer(point.x, 0, width - entity.width) || !integer(point.y, 0, height - entity.height)) { issue(pointPath, 'TRACK_BOUNDS', 'Track footprint must remain inside the map'); continue; }
        if ((definition.track === 'horizontal' && point.y !== entity.y) || (definition.track === 'vertical' && point.x !== entity.x)) issue(pointPath, 'TRACK_AXIS', 'Track must follow its declared axis');
        if (pointIndex === 0 && (point.x !== entity.x || point.y !== entity.y)) issue(pointPath, 'TRACK_ANCHOR', 'Track starts at the entity anchor');
        if (travellingArea) {
          const ax = travellingArea.x + point.x - entity.x; const ay = travellingArea.y + point.y - entity.y;
          if (ax < 0 || ay < 0 || ax + travellingArea.width > width || ay + travellingArea.height > height) issue(pointPath, 'TRACK_ACTIVATION_BOUNDS', 'The travelling activation area must remain inside the map along the full track');
        }
        if (previous) {
          if (point.x === previous.x && point.y === previous.y) issue(pointPath, 'TRACK_SEGMENT', 'Adjacent track points must differ');
          if (travelling) {
            const direction = Math.sign(definition.track === 'horizontal' ? point.x - previous.x : point.y - previous.y);
            if (direction && travelDirection && direction !== travelDirection) issue(pointPath, 'TRACK_DIRECTION', 'Vehicle tracks must progress in one direction without reversing or overlapping');
            if (direction) travelDirection = direction;
          }
          if (point.x === previous.x || point.y === previous.y) {
            checkTerrain(Math.min(previous.x, point.x), Math.min(previous.y, point.y), Math.abs(point.x - previous.x) + entity.width, Math.abs(point.y - previous.y) + entity.height, pointPath);
          }
        }
        previous = { x: point.x, y: point.y };
      }
    }
  }
  if (spawns > 1 || (mode === 'playable' && spawns !== 1)) issue('$.entities', 'SPAWN_COUNT', 'Playable levels require exactly one spawn; drafts allow at most one');
  if (goals > 1 || (mode === 'playable' && goals !== 1)) issue('$.entities', 'GOAL_COUNT', 'Playable levels require exactly one goal; drafts allow at most one');
  if (mode === 'playable') for (const id of channelMap.keys()) if (!usedChannels.has(id)) issue('$.channels', 'UNUSED_CHANNEL', `Remove unused channel ${id}`);

  const linkIds = new Set<string>();
  const destinations = new Set<string>();
  const fanOut = new Map<string, number>();
  const graph = new Map<string, string[]>();
  for (const [index, link] of boundedArray(value.links, V2_LIMITS.links, '$.links').entries()) {
    const path = `$.links[${index}]`;
    if (!record(link)) { issue(path, 'TYPE', 'Expected signal link'); continue; }
    exact(link, ['id', 'from', 'output', 'to', 'input'], path);
    if (!identifier(link.id)) issue(`${path}.id`, 'ID', 'Expected a stable identifier');
    else if (linkIds.has(link.id)) issue(`${path}.id`, 'DUPLICATE_ID', 'Duplicate link ID');
    else linkIds.add(link.id);
    const from = typeof link.from === 'string' ? entityMap.get(link.from) : undefined;
    const to = typeof link.to === 'string' ? entityMap.get(link.to) : undefined;
    if (!from || !to || !owns(COMPONENTS, from.kind) || !owns(COMPONENTS, to.kind)) { issue(path, 'LINK_TARGET', 'Both endpoints must identify existing components'); continue; }
    const outputs = COMPONENTS[from.kind].outputs;
    const inputs = COMPONENTS[to.kind].inputs;
    if (!owns(outputs, link.output) || !owns(inputs, link.input)) issue(path, 'LINK_PORT', 'Unknown source or target port');
    else if (outputs[link.output] !== inputs[link.input]) issue(path, 'SIGNAL_TYPE', 'Connected ports must have the same signal type');
    const destination = `${to.id}:${String(link.input)}`;
    if (destinations.has(destination)) issue(path, 'FAN_IN', 'A target port accepts only one source');
    destinations.add(destination);
    fanOut.set(from.id, (fanOut.get(from.id) ?? 0) + 1);
    if (fanOut.get(from.id)! > V2_LIMITS.fanOut) issue(path, 'FAN_OUT', 'A source component supports at most eight links');
    graph.set(from.id, [...(graph.get(from.id) ?? []), to.id]);
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cyclic = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const next of graph.get(id) ?? []) if (cyclic(next)) return true;
    visiting.delete(id); visited.add(id); return false;
  };
  if ([...entityMap.keys()].some(cyclic)) issue('$.links', 'SIGNAL_CYCLE', 'Signal links must form an acyclic graph');
  return issues;
}

export function parseLevelV2(value: unknown, mode: ValidationMode = 'draft'): LevelDocumentV2 {
  const issues = validateLevelV2(value, mode);
  if (issues.length) throw new LevelValidationError(issues);
  return structuredClone(value) as LevelDocumentV2;
}

/** Offline stage authoring only; public snapshots retain ordinary V2 limits. */
export function parseOfficialGlowwormRegion(value: unknown): LevelDocumentV2 {
  const issues = validateWithLimits(value, 'playable', 'glowworm-gouache-v1');
  if (issues.length) throw new LevelValidationError(issues);
  return structuredClone(value) as LevelDocumentV2;
}

/** Offline 5-3 authoring only. Public/editor callers still use parseLevelV2. */
export function parseOfficialRoundDoorRegion(value: unknown): LevelDocumentV2 {
  const issues = validateWithLimits(value, 'playable', 'round-door-gouache-v1');
  if (issues.length) throw new LevelValidationError(issues);
  return structuredClone(value) as LevelDocumentV2;
}

/** Upgrade a mutable authoring copy. Never use this to rewrite a stored snapshot. */
export function upgradeV1ToV2(value: unknown, title = 'Untitled fold'): LevelDocumentV2 {
  const source = parseLevelV1(value);
  return parseLevelV2({
    schemaVersion: 2, rulesVersion: RULES_VERSION, assetPackId: ASSET_PACKS[0], title,
    dimensions: source.dimensions, terrain: source.terrain,
    decorations: { back: Array(576).fill('none'), front: Array(576).fill('none') },
    channels: [], links: [],
    entities: source.objects.map((object, index) => ({ id: `legacy-${index}`, ...object, definitionVersion: 1, width: 1, height: 1, rotation: 0, parameters: componentDefaults(object.kind, 1), binding: null, activation: null, track: [] })),
  }, 'playable');
}
export function createLevelV2(title = 'Untitled fold'): LevelDocumentV2 { return upgradeV1ToV2(createEmptyLevelV1(), title); }

/** Deterministic source-before-target order; independent ties use stable IDs. */
export function signalEvaluationOrder(level: LevelDocumentV2): readonly string[] {
  const degree = new Map(level.entities.map(entity => [entity.id, 0]));
  const outgoing = new Map<string, string[]>();
  if (degree.size !== level.entities.length) throw new LevelValidationError([{ path: '$.entities', code: 'DUPLICATE_ID', message: 'Duplicate entity IDs' }]);
  for (const link of level.links) {
    if (!degree.has(link.from) || !degree.has(link.to)) throw new LevelValidationError([{ path: '$.links', code: 'LINK_TARGET', message: 'Unknown signal endpoint' }]);
    degree.set(link.to, degree.get(link.to)! + 1);
    outgoing.set(link.from, [...(outgoing.get(link.from) ?? []), link.to]);
  }
  const ready = [...degree.keys()].filter(id => degree.get(id) === 0).sort();
  const result: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    result.push(id);
    for (const target of outgoing.get(id) ?? []) {
      degree.set(target, degree.get(target)! - 1);
      if (degree.get(target) === 0) { ready.push(target); ready.sort(); }
    }
  }
  if (result.length !== degree.size) throw new LevelValidationError([{ path: '$.links', code: 'SIGNAL_CYCLE', message: 'Signal links must form an acyclic graph' }]);
  return result;
}

export interface RuntimeSupport {
  readonly schemaVersions: readonly number[];
  readonly rulesVersions: readonly string[];
  readonly assetPacks: readonly string[];
  readonly components: Readonly<Record<string, number | readonly number[]>>;
  /** An aggregate runtime must explicitly review each pack instead of unioning its components. */
  readonly componentsByAssetPack?: Readonly<Record<string, Readonly<Record<string, number | readonly number[]>>>>;
  readonly alpineBackgrounds?: readonly AlpineBackground[];
}
/** Mandatory publication/playtest gate, separate from editable document validity. */
export function validateSnapshotV2(value: unknown, runtime: RuntimeSupport): readonly ValidationIssue[] {
  const issues = [...validateLevelV2(value, 'playable')];
  if (issues.length) return issues;
  const level = value as LevelDocumentV2;
  if (!runtime.schemaVersions.includes(2) || !runtime.rulesVersions.includes(level.rulesVersion) || !runtime.assetPacks.includes(level.assetPackId)) issues.push({ path: '$', code: 'RUNTIME_VERSION', message: 'The selected runtime cannot execute this format, rules version or asset pack' });
  if (level.alpineBackground && !runtime.alpineBackgrounds?.includes(level.alpineBackground)) issues.push({ path: '$.alpineBackground', code: 'RUNTIME_BACKGROUND', message: 'Update the app: this runtime does not implement the requested Alpine background version' });
  const components = runtime.componentsByAssetPack ? runtime.componentsByAssetPack[level.assetPackId] ?? {} : runtime.components;
  for (const [index, entity] of level.entities.entries()) {
    const supported = components[entity.kind];
    const implemented = typeof supported === 'number' ? supported === entity.definitionVersion : supported?.includes(entity.definitionVersion) === true;
    if (!Object.hasOwn(components, entity.kind) || !implemented) issues.push({ path: `$.entities[${index}]`, code: 'RUNTIME_COMPONENT', message: `Runtime does not implement ${entity.kind} version ${entity.definitionVersion}` });
  }
  return issues;
}
