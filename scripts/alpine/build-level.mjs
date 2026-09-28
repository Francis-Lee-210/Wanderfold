import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { canonicalJson, COMPONENTS, CHANNELS, componentDefaults, parseLevelV2 } from '../../packages/contracts/dist/index.js';

const root = new URL('../../', import.meta.url), check = process.argv.includes('--check');
const hash = data => createHash('sha256').update(canonicalJson(data)).digest('hex');
function output(path, data) {
  const target = new URL(path, root), text = JSON.stringify(data) + '\n';
  if (check) { if (readFileSync(target, 'utf8') !== text) throw Error(`Stale alpine level: ${path}`); }
  else { mkdirSync(new URL('.', target), { recursive: true }); writeFileSync(target, text); }
}
function map(zone, height = 64) {
  const width = 32;
  const d = { schemaVersion: 2, rulesVersion: 'swaybound-1', assetPackId: 'alpine-gouache-v1',
    themeId: `alpine-${zone === 'foothills' ? 'rain' : zone === 'upper' ? 'storm' : zone === 'cliff' ? 'cliff' : 'snow'}`,
    title: `Alpine Ascent · ${zone}`, dimensions: { width, height, tileSize: 32 },
    terrain: Array(width * height).fill('empty'), decorations: { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') }, channels: [], entities: [], links: [] };
  const route = [];
  function solid(x, y, w, h = 1) { for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) d.terrain[(y + dy) * width + x + dx] = 'solid'; }
  function entity(kind, id, x, y, options = {}) {
    const definition = COMPONENTS[kind], source = definition.sources[0];
    const binding = source ? `ch-${source}` : null;
    if (source && !d.channels.some(c => c.id === binding)) d.channels.push({ id: binding, source, fallback: CHANNELS[source].fallback });
    const e = { id, kind, definitionVersion: definition.version, x, y,
      width: options.width ?? definition.width[2], height: options.height ?? definition.height[2],
      rotation: 0, parameters: { ...componentDefaults(kind), ...options.parameters }, binding,
      activation: source ? (options.activation ?? { x: Math.max(0, x - 1), y, width: Math.min(width - Math.max(0, x - 1), (options.width ?? definition.width[2]) + 2), height: Math.min(height - y, options.height ?? definition.height[2]) }) : null,
      track: [] };
    d.entities.push(e); return e;
  }
  function ledge(x, y, w = 3, rest = false, crumble = false) {
    if (crumble) entity('crumblingLedge', `crumble-${y}`, x, y, { width: w });
    else solid(x, y, w, 1);
    route.push({ x: (x + w / 2) * 32, feet: y * 32, kind: crumble ? 'crumble' : 'ledge' });
    if (rest) entity('checkpoint', `rest-${y}`, x + 1, y - 1);
  }
  return { d, solid, entity, ledge, route };
}
function ascent(zone) {
  const m = map(zone), { entity, ledge, d } = m;
  const points = [[3,60,5,true],[10,60],[13,58],[16,56],[19,54],[22,52,5],
    [19,50],[16,48,3,false,true],[13,46],[10,44],[7,42],[3,40,4,true],
    [7,38],[16,38,4],[20,36],[23,34],[26,32,4,true],
    [23,30],[20,28],[17,26],[14,24],[11,22],[8,20],[5,18,4,true],
    [8,16],[10,14,4],[20,14,4],[24,12],[27,10],[24,8],[21,6,3]];
  for (const p of points) ledge(...p);
  entity('playerSpawn', 'spawn', 3, 59);
  entity('goal', 'exit', 22, 5);
  entity('fallZone', 'fall-risk', 0, 0, { width: 32, height: 64, parameters: { distance: 224 } });
  // One-way timber remnants form a real two-tile jump, not an invisible bridge.
  d.terrain[60 * 32 + 7] = 'oneWay';
  d.terrain[60 * 32 + 10] = 'oneWay';
  const optical = zone !== 'foothills';
  entity(optical ? 'prismBridge' : 'foldingBridge', 'crossing', 10, optical ? 36 : 38,
    { width: 6, activation: { x: 7, y: 36, width: 3, height: 2 },
      parameters: optical ? { target: -250, tolerance: 120, dwellMs: 700 } : { target: 650, dwellMs: 500 } });
  entity(optical ? 'foldingBridge' : 'prismBridge', 'high-crossing', 14, optical ? 14 : 12,
    { width: 6, activation: {x: 11, y: 12, width: 3, height: 2}, parameters: optical ? {target:650,dwellMs:500} : {target:-250,tolerance:120,dwellMs:700} });
  if (zone === 'foothills') {
    entity('rockfall', 'loose-rock', 16, 43, { width: 3, height: 12 });
  } else {
    entity('headlamp', 'torch-reach', 0, 0, { width: 32, height: 64,
      parameters: { durationMs: 18000, radius: 180 } });
    if (zone === 'snowline') entity('rockfall', 'ice-fall', 19, 25, { width: 3, height: 10 });
    else {
      entity('avalanche', 'snow-chute', 16, 43, { width: 4, height: 12,
        parameters: { warningMs: 2800, speed: 160, periodMs: 14000 } });
      entity('blizzard', 'exposed-traverse', 10, 21, { width: 12, height: 9,
        parameters: { blowsLeft: false, threshold: 380, graceMs: 1100 } });
    }
  }
  return m;
}
function cliff() {
  const m = map('cliff'), { entity, ledge } = m;
  ledge(4,60,6,true); ledge(9,58); ledge(12,56,4);
  entity('playerSpawn','spawn',4,59);
  entity('climbWall','first-wall',15,36,{width:2,height:20});
  for (const y of [53,49,45,41,37]) entity('piton',`first-pin-${y}`,15,y);
  ledge(12,36,3,true); ledge(9,34); ledge(5,32,4,true);
  entity('climbWall','second-wall',5,12,{width:2,height:20});
  for (const y of [29,25,21,17,13]) entity('piton',`second-pin-${y}`,6,y);
  ledge(7,12,3,true); ledge(10,10); ledge(13,8); ledge(16,6,5);
  entity('goal','exit',19,5);
  entity('fallZone','fall-risk',0,0,{width:32,height:64});
  entity('headlamp','torch-reach',0,0,{width:32,height:64});
  return m;
}
function scenic(zone) {
  const m = map(zone, 18), { solid, entity } = m;
  solid(0,15,32,3);
  entity('playerSpawn','spawn',3,14);
  entity('checkpoint','arrival',5,14);
  entity('goal','exit',24,14);
  return m;
}
const maps = [ascent('foothills'), ascent('snowline'), scenic('camp'), ascent('upper'), cliff(), scenic('summit')];
const copy = [
  ['foothills','Rain on the foothills','Climb the wet stone steps. Pebbles warn of falling rock; wait beneath a ledge.'],
  ['snowline','The first snow','Use a short sound to light your torch. Align the mirror to unfold the timber bridge.'],
  ['camp','A warm welcome','Approach the mountaineer and share a moment of shelter.'],
  ['upper','Above the shelter','Wait for the avalanche to clear. Sustain your voice against the blizzard, with short breathing pauses.'],
  ['cliff','A thread of safety','At the rock wall, use Up/Down to climb. Make a short sound beside a piton to secure your rope.'],
  ['summit','First light','Walk to the summit and watch the morning arrive.'],
];
const sections = maps.map((m, i) => {
  parseLevelV2(m.d, 'playable');
  const [zone, label, hint] = copy[i], file = `alpine-${zone}.region.json`;
  output(`apps/mobile/assets/levels/${file}`, m.d);
  if (['foothills','snowline','upper','cliff'].includes(zone)) output(`apps/web/public/levels/${file}`, m.d);
  return { id: `alpine-${zone}`, zone, label, hint, asset: `assets/levels/${file}`, sha256: hash(m.d), scenic: zone === 'camp' || zone === 'summit' };
});
output('apps/mobile/assets/levels/alpine-ascent.stage.json', { schemaVersion: 1, id: 'alpine-ascent',
  rulesVersion: 'swaybound-1/alpine-1', assetPackId: 'alpine-gouache-v1', sections });
output('art/alpine-ascent/production/route-anchors.json', Object.fromEntries(maps.map((m,i) => [copy[i][0], m.route])));
console.log(`${check ? 'Checked' : 'Built'} six bounded alpine regions; campaign registration unchanged.`);
