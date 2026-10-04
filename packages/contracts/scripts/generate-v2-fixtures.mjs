import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { LEVEL_THEMES, SHARED_THEME_COMPONENTS, ALPINE_BACKGROUND, alpineModuleLayout, createLevelV2, CHANNELS, COMPONENTS, COMPONENT_KINDS, RULES_VERSION, ASSET_PACKS, TERRAIN_KINDS, DECORATION_KINDS, V2_LIMITS, componentDefaults, componentParameters, isMovingMarkedShore, isWindFieldControl, canonicalJson, canonicalHash, parseLevelV2 } from '../dist/index.js';

// Run explicitly after reviewing an intentional format change. Tests consume the
// committed files and never rewrite expected values during a test run.
const document = {
  schemaVersion: 2, rulesVersion: RULES_VERSION, assetPackId: ASSET_PACKS[0], title: 'Component catalogue fixture',
  dimensions: { width: 96, height: 64, tileSize: 32 },
  terrain: Array(96 * 64).fill('empty'),
  decorations: { back: Array(96 * 64).fill('none'), front: Array(96 * 64).fill('none') },
  channels: [], entities: [], links: [],
};
// Historical catalogue identity remains fixed; new mechanics have additive fixtures.
const additiveKinds = ['flameVent', 'rockfall', 'avalanche', 'blizzard', 'climbWall', 'piton', 'fallZone', 'slope','slideZone','headlamp','lightSwarm','glowThread','sideCurrent','crumblingLedge','lowArch','fixedLamp', 'foldingBridge', 'compassBridge', 'ferryPlatform', 'tiltElevator', 'prismBridge'];
for (const [index, kind] of COMPONENT_KINDS.filter(kind => !additiveKinds.includes(kind)).entries()) {
  const definition = COMPONENTS[kind];
  const x = 2 + index % 7 * 12;
  const y = 2 + Math.floor(index / 7) * 12;
  const source = kind === 'windField' ? 'tiltY' : definition.sources[0];
  const binding = source ? `ch-${source}` : null;
  if (source && !document.channels.some(channel => channel.id === binding)) document.channels.push({ id: binding, source, fallback: CHANNELS[source].fallback });
  // Keep the shared legacy fixture on version 1; version 2 has separate checks.
  document.entities.push({ id: `component-${kind}`, kind, definitionVersion: 1, x, y,
    width: definition.width[2], height: definition.height[2], rotation: 0,
    parameters: componentDefaults(kind, 1), binding,
    activation: source ? { x, y: y + 4, width: 4, height: 3 } : null,
    track: definition.track === 'none' ? [] : [{ x, y }, { x: x + (definition.track === 'horizontal' ? 5 : 0), y: y + (definition.track === 'vertical' ? 5 : 0) }],
  });
}
document.links = [
  { id: 'prism-opens-gate', from: 'component-prismWheel', output: 'active', to: 'component-gate', input: 'open' },
  { id: 'resonance-toggles-gate', from: 'component-resonanceSwitch', output: 'pulse', to: 'component-gate', input: 'toggle' },
  { id: 'compass-enables-wind', from: 'component-compassBeacon', output: 'active', to: 'component-windField', input: 'enabled' },
];
parseLevelV2(document, 'playable');
const components = document.entities.map((valid, index) => {
  const invalid = structuredClone(valid);
  const first = Object.entries(componentParameters(valid.kind, valid.definitionVersion))[0];
  let code;
  if (first) {
    const [name, definition] = first;
    invalid.parameters[name] = definition.type === 'integer' ? definition.max + 1 : definition.type === 'boolean' ? 'true' : 'unknown';
    code = 'PARAMETER';
  } else {
    invalid.width = COMPONENTS[valid.kind].width[1] + 1;
    code = 'FOOTPRINT';
  }
  return { kind: valid.kind, index, valid, invalid, code };
});
const indexOf = kind => document.entities.findIndex(entity => entity.kind === kind);
const invalid = [
  { name: 'unknown-rules', path: ['rulesVersion'], value: 'future', code: 'RULES_VERSION' },
  { name: 'oversize-map', path: ['dimensions', 'width'], value: Math.floor(V2_LIMITS.cells / document.dimensions.height) + 1, code: 'DIMENSIONS' },
  { name: 'fractional-anchor', path: ['entities', 0, 'x'], value: 0.5, code: 'BOUNDS' },
  { name: 'missing-channel', path: ['entities', indexOf('railPlatform'), 'binding'], value: 'missing', code: 'BINDING' },
  { name: 'wrong-source', path: ['entities', indexOf('railPlatform'), 'binding'], value: 'ch-audioPulse', code: 'BINDING' },
  { name: 'missing-fallback', path: ['channels', 0, 'fallback'], value: 'none', code: 'FALLBACK' },
  { name: 'missing-station-area', path: ['entities', indexOf('colourLens'), 'activation'], value: null, code: 'ACTIVATION' },
  { name: 'diagonal-rail', path: ['entities', indexOf('railPlatform'), 'track', 1, 'y'], value: 20, code: 'TRACK_AXIS' },
  { name: 'duplicate-id', path: ['entities', 1, 'id'], value: document.entities[0].id, code: 'DUPLICATE_ID' },
  { name: 'unknown-link-target', path: ['links', 0, 'to'], value: 'missing', code: 'LINK_TARGET' },
  { name: 'pulse-to-held', path: ['links', 1, 'input'], value: 'open', code: 'SIGNAL_TYPE' },
  { name: 'unsupported-transform', path: ['entities', 0, 'rotation'], value: 90, code: 'ROTATION' },
];

const id = { type: 'string', pattern: '^[A-Za-z][A-Za-z0-9_-]{0,63}$' };
const int = (minimum, maximum) => ({ type: 'integer', minimum, maximum });
const object = properties => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const point = object({ x: int(0, V2_LIMITS.maxWidth - 1), y: int(0, V2_LIMITS.maxHeight - 1) });
const rect = object({ ...point.properties, width: int(1, V2_LIMITS.maxWidth), height: int(1, V2_LIMITS.maxHeight) });
const layer = kinds => ({ type: 'array', minItems: V2_LIMITS.minWidth * V2_LIMITS.minHeight, maxItems: V2_LIMITS.cells, items: { enum: kinds } });
const entities = COMPONENT_KINDS.flatMap(kind => {
  const definition = COMPONENTS[kind];
  const versions = definition.parametersByVersion || isMovingMarkedShore({ kind, definitionVersion: 2 }) || isWindFieldControl({ kind, definitionVersion: 2 }) ? definition.supportedVersions : [null];
  return versions.map(definitionVersion => {
    const parameters = Object.fromEntries(Object.entries(componentParameters(kind, definitionVersion ?? definition.version)).map(([key, parameter]) => [key,
      parameter.type === 'integer' ? int(parameter.min, parameter.max) : parameter.type === 'boolean' ? { type: 'boolean' } : { enum: parameter.values }]));
    return object({ id, kind: { const: kind }, definitionVersion: definitionVersion === null ? { type: 'integer', enum: definition.supportedVersions } : { const: definitionVersion }, ...point.properties,
      width: int(definition.width[0], definition.width[1]), height: int(definition.height[0], definition.height[1]), rotation: { const: 0 },
      parameters: object(parameters), binding: definition.sources.length ? id : { type: 'null' },
      activation: definition.sources.length && !isMovingMarkedShore({kind, definitionVersion}) && !isWindFieldControl({kind, definitionVersion}) ? rect : { type: 'null' },
      track: { type: 'array', minItems: definition.track === 'none' ? 0 : 2, maxItems: definition.track === 'none' ? 0 : V2_LIMITS.trackPoints, items: point },
    });
  });
});
const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema', $id: 'urn:swaybound:level:v2',
  $comment: 'Authoring structure only. Runtime validation also checks the total-cell budget, exact layer counts, UTF-16 title length, occupancy, activation/track map bounds, channel compatibility, references, link topology and byte limits. Playable and runtime-support gates are separate.',
  ...object({ schemaVersion: { const: 2 }, rulesVersion: { const: RULES_VERSION }, assetPackId: { enum: ASSET_PACKS }, title: { type: 'string', maxLength: 80 },
    dimensions: object({ width: int(V2_LIMITS.minWidth, V2_LIMITS.maxWidth), height: int(V2_LIMITS.minHeight, V2_LIMITS.maxHeight), tileSize: { const: 32 } }), terrain: layer(TERRAIN_KINDS), decorations: object({ back: layer(DECORATION_KINDS), front: layer(DECORATION_KINDS) }),
    channels: { type: 'array', maxItems: V2_LIMITS.channels, items: { oneOf: Object.entries(CHANNELS).map(([source, definition]) => object({ id, source: { const: source }, fallback: { const: definition.fallback } })) } },
    entities: { type: 'array', maxItems: V2_LIMITS.entities, items: { oneOf: entities } },
    links: { type: 'array', maxItems: V2_LIMITS.links, items: object({ id, from: id, output: { type: 'string', maxLength: 32 }, to: id, input: { type: 'string', maxLength: 32 } }) },
  }),
};
schema.properties.themeId = { enum: Object.keys(LEVEL_THEMES) };
schema.properties.alpineBackground = { const: ALPINE_BACKGROUND };
schema.allOf = [
  ...Object.entries(LEVEL_THEMES).map(([theme, definition]) => ({
    if: { required: ['themeId'], properties: { themeId: { const: theme } } },
    then: { properties: { assetPackId: { const: definition.assetPackId } } },
  })),
  {
    if: { required: ['alpineBackground'], properties: { alpineBackground: {} } },
    then: {
      required: ['themeId'],
      properties: {
        assetPackId: { const: 'alpine-gouache-v1' },
        themeId: { enum: Object.keys(LEVEL_THEMES).filter(theme => LEVEL_THEMES[theme].assetPackId === 'alpine-gouache-v1') },
        dimensions: { type: 'object', properties: { width: { const: 32 }, height: int(12, 512) } },
      },
    },
  },
];
const folding = structuredClone(document);
folding.title = 'Folding bridge contract fixture';
folding.entities.push({ id: 'folding', kind: 'foldingBridge', definitionVersion: 1,
  x: 50, y: 50, width: 4, height: 1, rotation: 0,
  parameters: componentDefaults('foldingBridge'), binding: 'ch-tiltX',
  activation: { x: 45, y: 49, width: 4, height: 2 }, track: [] });
parseLevelV2(folding, 'playable');
const compass = structuredClone(document);
compass.title = 'Compass bridge contract fixture';
compass.entities.push({ id: 'compass-bridge', kind: 'compassBridge', definitionVersion: 1,
  x: 50, y: 46, width: 8, height: 8, rotation: 0,
  parameters: componentDefaults('compassBridge'), binding: 'ch-heading',
  activation: { x: 45, y: 49, width: 4, height: 2 }, track: [] });
parseLevelV2(compass, 'playable');
const travelling = structuredClone(document);
travelling.title = 'Travelling vehicle and prism bridge contract fixture';
for (const [kind, x, y] of [['ferryPlatform', 6, 50], ['tiltElevator', 27, 50], ['prismBridge', 45, 48]]) {
  const definition = COMPONENTS[kind];
  travelling.entities.push({ id: `new-${kind}`, kind, definitionVersion: 1,
    x, y, width: definition.width[2], height: definition.height[2], rotation: 0,
    parameters: componentDefaults(kind, 1), binding: `ch-${definition.sources[0]}`,
    activation: kind === 'prismBridge' ? { x: x - 3, y: y + 1, width: 3, height: 2 }
      : { x, y: y - 2, width: definition.width[2], height: 2 },
    track: kind === 'ferryPlatform' ? [{ x, y }, { x: x + 6, y }]
      : kind === 'tiltElevator' ? [{ x, y }, { x, y: y - 6 }] : [],
  });
}
parseLevelV2(travelling, 'playable');
const movingShores = structuredClone(travelling);
movingShores.title = 'Automatic moving Marked shores';
for (const entity of movingShores.entities) {
  if (['railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator'].includes(entity.kind)) {
    entity.definitionVersion = 2;
    entity.activation = null;
  }
}
parseLevelV2(movingShores, 'playable');
const windControls = structuredClone(document);
windControls.title = 'Folded wind field controls';
const horizontalWind = windControls.entities.find(entity => entity.kind === 'windField');
horizontalWind.definitionVersion = 2;
horizontalWind.binding = 'ch-tiltX';
horizontalWind.activation = null;
windControls.entities.push(
  { ...structuredClone(horizontalWind), id: 'vertical-wind', x: 6, y: 50, parameters: { ...horizontalWind.parameters, axis: 'vertical' }, binding: 'ch-tiltY' },
  { ...structuredClone(horizontalWind), id: 'voice-wind', x: 18, y: 50, binding: 'ch-audioLevel' },
);
parseLevelV2(windControls, 'playable');
const travellingInvalid = [
  ['ferry-reverses', 'ferryPlatform', { track: [{ x: 6, y: 50 }, { x: 12, y: 50 }, { x: 8, y: 50 }] }, 'TRACK_DIRECTION'],
  ['elevator-reverses', 'tiltElevator', { track: [{ x: 27, y: 50 }, { x: 27, y: 46 }, { x: 27, y: 48 }] }, 'TRACK_DIRECTION'],
  ['detached-boarding-area', 'ferryPlatform', { activation: { x: 6, y: 50, width: 3, height: 2 } }, 'ACTIVATION_DECK'],
  ['elevator-area-above-map', 'tiltElevator', { track: [{ x: 27, y: 50 }, { x: 27, y: 0 }] }, 'TRACK_ACTIVATION_BOUNDS'],
  ['ferry-area-outside-map', 'ferryPlatform', { activation: { x: 5, y: 48, width: 90, height: 2 } }, 'TRACK_ACTIVATION_BOUNDS'],
  ['prism-wrong-channel', 'prismBridge', { binding: 'ch-heading' }, 'BINDING'],
  ['prism-wrong-height', 'prismBridge', { height: 2 }, 'FOOTPRINT'],
].map(([name, kind, patch, code]) => {
  const index = travelling.entities.findIndex(entity => entity.kind === kind);
  const valid = structuredClone(travelling.entities[index]);
  return { name, kind, index, valid, invalid: { ...structuredClone(valid), ...patch }, code };
});
const cavern = structuredClone(document);
cavern.title = 'Glowworm additive component fixture';
cavern.assetPackId = 'glowworm-gouache-v1';
cavern.entities = cavern.entities.filter(e => ['playerSpawn','goal'].includes(e.kind));
cavern.links = [];
for (const [i, kind] of ['slope','slideZone','headlamp','lightSwarm','glowThread','sideCurrent','crumblingLedge','lowArch','fixedLamp'].entries()) {
  const d = COMPONENTS[kind], x = 2 + i % 3 * 30, y = 14 + Math.floor(i / 3) * 16;
  const source = d.sources[0];
  cavern.entities.push({id: `cavern-${kind}`, kind, definitionVersion: 1, x, y,
    width: Math.min(d.width[2], 24), height: Math.min(d.height[2], 12), rotation: 0,
    parameters: componentDefaults(kind, 1), binding: source ? `ch-${source}` : null,
    activation: source ? {x, y, width: 24, height: 12} : null, track: []});
}
cavern.channels = cavern.channels.filter(c => cavern.entities.some(e => e.binding === c.id));
parseLevelV2(cavern, 'playable');
const slideControls = await Promise.all(['left', 'right', 'both'].map(async direction => {
  const document = structuredClone(cavern);
  document.title = `Directional slide ${direction}`;
  const slide = document.entities.find(entity => entity.kind === 'slideZone');
  slide.definitionVersion = 2;
  slide.parameters = { ...componentDefaults('slideZone', 2), direction };
  parseLevelV2(document, 'playable');
  return { document, canonical: canonicalJson(document), sha256: await canonicalHash(document) };
}));
const alpine = structuredClone(document);
alpine.title = 'Reusable alpine mechanisms';
alpine.assetPackId = 'alpine-gouache-v1';
alpine.themeId = 'alpine-snow';
for (const kind of ['rockfall', 'avalanche', 'blizzard', 'climbWall', 'piton', 'fallZone']) {
  const d = COMPONENTS[kind], source = d.sources[0];
  alpine.entities.push({ id: `alpine-${kind}`, kind, definitionVersion: 1,
    x: 64, y: 0, width: d.width[2], height: d.height[2], rotation: 0,
    parameters: componentDefaults(kind), binding: source ? `ch-${source}` : null,
    activation: source ? { x: 63, y: 0, width: 4, height: 4 } : null, track: [] });
}
parseLevelV2(alpine, 'playable');
const flame = structuredClone(document);
flame.title = 'Reusable flame vent'; flame.assetPackId = 'round-door-gouache-v1'; flame.themeId = 'round-door-volcanic';
flame.entities.push({id:'flame-vent',kind:'flameVent',definitionVersion:1,x:64,y:14,width:1,height:3,rotation:0,parameters:componentDefaults('flameVent'),binding:null,activation:null,track:[]});
parseLevelV2(flame,'playable');
const themeDocuments = await Promise.all(Object.entries(LEVEL_THEMES).map(async ([themeId, definition]) => {
  const themed = { ...createLevelV2(`Workshop ${themeId}`), themeId, assetPackId: definition.assetPackId };
  if (definition.assetPackId === 'alpine-gouache-v1') themed.alpineBackground = ALPINE_BACKGROUND;
  parseLevelV2(themed, 'playable');
  return { document: themed, canonical: canonicalJson(themed), sha256: await canonicalHash(themed) };
}));
// Additive execution fixtures keep the original empty theme documents and
// historical canonical identities untouched. All six mechanisms are linked
// and sensor-bound exactly as authored ordinary maps would be.
const sharedThemeDocuments = await Promise.all(Object.entries(LEVEL_THEMES).map(async ([themeId, definition]) => {
  const width = 32, height = 64, count = width * height;
  const themed = {
    ...createLevelV2(`Shared mechanisms ${themeId}`), themeId, assetPackId: definition.assetPackId,
    dimensions: { width, height, tileSize: 32 },
    terrain: Array.from({ length: count }, (_, index) => Math.floor(index / width) >= 61 ? 'solid' : 'empty'),
    decorations: { back: Array(count).fill('none'), front: Array(count).fill('none') },
    channels: [], entities: [], links: [],
  };
  if (definition.assetPackId === 'alpine-gouache-v1') themed.alpineBackground = ALPINE_BACKGROUND;
  const positions = { playerSpawn: [2, 60], goal: [29, 60], checkpoint: [28, 60],
    gate: [16, 58], railPlatform: [6, 60], windField: [20, 58],
    stabilityBridge: [12, 60], resonanceSwitch: [4, 60], rhythmLock: [19, 60] };
  for (const kind of ['playerSpawn', 'goal', 'checkpoint', ...SHARED_THEME_COMPONENTS]) {
    const d = COMPONENTS[kind], [x, y] = positions[kind], source = d.sources[0];
    const binding = source ? `shared-${source}` : null;
    if (source && !themed.channels.some(channel => channel.id === binding)) themed.channels.push({ id: binding, source, fallback: CHANNELS[source].fallback });
    const moving = isMovingMarkedShore({ kind, definitionVersion: d.version });
    const wind = isWindFieldControl({ kind, definitionVersion: d.version });
    themed.entities.push({ id: `shared-${kind}`, kind, definitionVersion: d.version, x, y,
      width: d.width[2], height: d.height[2], rotation: 0, parameters: componentDefaults(kind), binding,
      activation: source && !moving && !wind ? { x: Math.max(0, x - 1), y: 58, width: 3, height: 3 } : null,
      track: d.track === 'none' ? [] : [{ x, y }, { x: x + 3, y }],
    });
  }
  themed.links = [
    { id: 'shared-shake-toggle', from: 'shared-resonanceSwitch', output: 'pulse', to: 'shared-gate', input: 'toggle' },
    // Keep each signal independently observable: a held false gate.open
    // would close the shake-toggled gate on the following fixed tick.
    { id: 'shared-rhythm-wind', from: 'shared-rhythmLock', output: 'active', to: 'shared-windField', input: 'enabled' },
  ];
  parseLevelV2(themed, 'playable');
  return { document: themed, canonical: canonicalJson(themed), sha256: await canonicalHash(themed) };
}));
const outputs = {
  '../fixtures/v2/theme-shared-mechanisms.json': sharedThemeDocuments,
  '../fixtures/v2/theme-authoring.json': themeDocuments,
  '../fixtures/v2/alpine-modules.json': [12, 17, 31, 64, 65, 512].map(height => ({ height, placements: alpineModuleLayout(height) })),
  '../fixtures/v2/slide-controls.json': slideControls,
  '../fixtures/v2/wind-controls.json': {document:windControls,canonical:canonicalJson(windControls),sha256:await canonicalHash(windControls)},
  '../fixtures/v2/moving-shores.json': {document:movingShores,canonical:canonicalJson(movingShores),sha256:await canonicalHash(movingShores)},
  '../fixtures/v2/flame-vent.json': {document:flame,canonical:canonicalJson(flame),sha256:await canonicalHash(flame)},
  '../fixtures/v2/alpine.json': { document: alpine, canonical: canonicalJson(alpine), sha256: await canonicalHash(alpine) },
  '../fixtures/v2/glowworm.json': { document: cavern, canonical: canonicalJson(cavern), sha256: await canonicalHash(cavern) },
  '../fixtures/v2/canonical.json': [
    { title: '折纸 · 😀\n"Light"\u2028', enabled: true, value: 1000, unused: null },
    { '\ue000': 1, '😀': 2, a: -0, array: [false, -1000, { z: 0, a: 1 }] },
  ].map(value => ({ value, canonical: canonicalJson(value) })),
  '../fixtures/v2/catalogue.json': { document, canonical: canonicalJson(document), sha256: await canonicalHash(document) },
  '../fixtures/v2/components.json': components,
  '../fixtures/v2/folding-bridge.json': { document: folding, canonical: canonicalJson(folding), sha256: await canonicalHash(folding) },
  '../fixtures/v2/compass-bridge.json': { document: compass, canonical: canonicalJson(compass), sha256: await canonicalHash(compass) },
  '../fixtures/v2/travelling-mechanisms.json': { document: travelling, canonical: canonicalJson(travelling), sha256: await canonicalHash(travelling) },
  '../fixtures/v2/travelling-invalid.json': travellingInvalid,
  '../fixtures/v2/invalid.json': invalid,
  '../schema/level-v2.schema.json': schema,
  '../schema/component-catalogue.json': { version: 1, channels: CHANNELS, components: COMPONENTS },
};
function pretty(value, depth = 0) {
  const pad = '  '.repeat(depth);
  const next = '  '.repeat(depth + 1);
  if (Array.isArray(value)) {
    if (value.every(item => item === null || typeof item !== 'object')) {
      if (value.length <= 32) return JSON.stringify(value);
      const rows = [];
      for (let i = 0; i < value.length; i += 32) rows.push(next + value.slice(i, i + 32).map(item => JSON.stringify(item)).join(','));
      return '[\n' + rows.join(',\n') + '\n' + pad + ']';
    }
    return '[\n' + value.map(item => next + pretty(item, depth + 1)).join(',\n') + '\n' + pad + ']';
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value);
    if (!entries.length) return '{}';
    return '{\n' + entries.map(([key, item]) => next + JSON.stringify(key) + ': ' + pretty(item, depth + 1)).join(',\n') + '\n' + pad + '}';
  }
  return JSON.stringify(value);
}
for (const [path, value] of Object.entries(outputs)) {
  const url = new URL(path, import.meta.url);
  const text = pretty(value) + '\n';
  if (process.argv.includes('--check')) {
    if (readFileSync(url, 'utf8') !== text) throw new Error(`Generated fixture differs: ${path}`);
  } else writeFileSync(url, text);
}
// A compiled copy of authoring metadata, not a declaration of runtime support.
// Dart validators and property adapters use the same catalogue as TypeScript.
const dartPath = new URL('../../../apps/mobile/lib/levels/generated/component_catalogue_data.dart', import.meta.url);
const catalogueData = JSON.stringify({ version: 1, rulesVersion: RULES_VERSION, assetPacks: ASSET_PACKS, limits: V2_LIMITS, terrainKinds: TERRAIN_KINDS, decorationKinds: DECORATION_KINDS, channels: CHANNELS, components: COMPONENTS });
if (catalogueData.includes("'''")) throw new Error('Catalogue contains the Dart raw-string delimiter. Update the generator escaping.');
const dartText = '// GENERATED by packages/contracts/scripts/generate-v2-fixtures.mjs.\n// Authoring metadata only; compiled gameplay support is registered separately.\nconst componentCatalogueJson =\n    r\'\'\'' + catalogueData + "''';\n";
if (process.argv.includes('--check')) {
  if (readFileSync(dartPath, 'utf8') !== dartText) throw new Error('Generated Dart catalogue differs.');
} else {
  mkdirSync(new URL('.', dartPath), { recursive: true });
  writeFileSync(dartPath, dartText);
}
console.log(process.argv.includes('--check') ? 'V2 generated artifacts match.' : 'Wrote V2 schema, catalogue and fixtures.');
