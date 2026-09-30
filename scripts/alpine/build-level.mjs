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
    else if (zone !== 'cliff' && !rest && y !== 6 && y !== 14 && y !== 38) {
      for (let dx = 0; dx < w; dx++) d.terrain[y * width + x + dx] = 'oneWay';
    } else solid(x, y, w, 1);
    route.push({ x: (x + w / 2) * 32, feet: y * 32, kind: crumble ? 'crumble' : 'ledge' });
    if (rest) entity('checkpoint', `rest-${y}`, x + 1, y - 1);
  }
  return { d, solid, entity, ledge, route };
}
function ascent(zone) {
  const m = map(zone), { entity, ledge, d, route } = m;
  const points = [[3,60,5,true],[10,60],[13,58],[16,56],[19,54],[22,52,5],
    [19,50],[16,48,3,false,true],[13,46],[10,44],[7,42],[3,40,4,true],
    [7,38],[16,38,4],[20,36],[23,34],[26,32,4,true],
    [23,30],[20,28],[17,26],[14,24],[11,22],[8,20],[5,18,4,true],
    [8,16],[10,14,4],[20,14,4],[24,12],[27,10],[24,8],[21,6,3]];
  for (const p of points) {
    if (zone === 'upper' && [24,22,20,18,16].includes(p[1])) {
      if (p[1] === 24) {
        // A continuous left-rising snow slope, separated from jumping and ropes.
        entity('slope','wind-slope',6,18,{width:12,height:8,parameters:{risesRight:false}});
        route.push({x:194,feet:576,kind:'slope',slope:'wind-slope'});
        ledge(4,18,2,true);
        ledge(8,16,3);
      }
      continue;
    }
    // Keep bridge stations and rest lanterns stable; two short valley runs
    // reuse the existing dissolving rock shelves without moving the route.
    const [x,y,w=3,rest=false] = p;
    ledge(x,y,w,rest,[48,46,44,28,26].includes(y));
  }
  entity('playerSpawn', 'spawn', 3, 59);
  entity('goal', 'exit', 22, 5);
  entity('fallZone', 'fall-risk', 0, 0, { width: 32, height: 64, parameters: { distance: 224 } });
  // Thin rock shelves allow an upward jump; the open two-tile gap remains real.
  d.terrain[60 * 32 + 7] = 'oneWay';
  d.terrain[60 * 32 + 10] = 'oneWay';
  const optical = zone !== 'foothills';
  entity(optical ? 'prismBridge' : 'foldingBridge', 'crossing', 10, optical ? 36 : 38,
    { width: 6, activation: { x: 7, y: 36, width: 3, height: 2 },
      parameters: optical ? { target: -250, tolerance: 120, dwellMs: 700 } : { target: 650, dwellMs: 500 } });
  entity(optical ? 'foldingBridge' : 'prismBridge', 'high-crossing', 14, optical ? 14 : 12,
    { width: 6, activation: {x: 11, y: 12, width: 3, height: 2}, parameters: optical ? {target:650,dwellMs:500} : {target:-250,tolerance:120,dwellMs:700} });
  if (zone === 'foothills') {
    m.solid(18,43,3); // The loose rock rests on the lip, then drops beyond it.
    entity('rockfall', 'loose-rock', 16, 43, { width: 3, height: 12 });
  } else {
    entity('headlamp', 'torch-reach', 0, 0, { width: 32, height: 64,
      parameters: { durationMs: 18000, radius: 180 } });
    if (zone === 'snowline') { m.solid(25,25,3); entity('rockfall', 'ice-fall', 23, 25, { width: 3, height: 10 }); }
    else {
      m.solid(15,43,3); // Snow accumulates at the cornice above the chute.
      entity('avalanche', 'snow-chute', 16, 43, { width: 4, height: 12,
        parameters: { warningMs: 2800, speed: 160, periodMs: 14000 } });
      entity('blizzard', 'exposed-traverse', 6, 17, { width: 12, height: 10,
        parameters: { blowsLeft: false, threshold: 380, graceMs: 1100 } });
    }
  }
  return m;
}
function cliff() {
  const m = map('cliff'), { entity, ledge, route } = m;
  ledge(4,60,6,true); ledge(8,58,3);
  entity('playerSpawn','spawn',4,59);
  // Three successively higher crags. Their summits have no connecting ledges:
  // leave the first to the right, then the second to the left, using the rope.
  for (const [id,x,y,h,pins,landingX] of [
    ['first',8,44,14,[56,52,48,45],10],
    ['second',13,27,19,[40,36,32,28],12],
    ['third',8,9,20,[23,19,15,10],10],
  ]) {
    entity('climbWall',`${id}-wall`,x,y,{width:2,height:h});
    for (const py of pins) entity('piton',`${id}-pin-${py}`,id==='second'?x:x+1,py,{parameters:{ropeLength:176}});
    route.push({x:(x+1)*32,feet:y*32,kind:'wall',wall:`${id}-wall`});
    ledge(landingX,y,1);
  }
  ledge(12,7,3,true); ledge(15,5,5);
  entity('goal','exit',18,4);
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
  ['foothills','Rain on the foothills','Keep moving across cracking stones. Pebbles warn of falling rock; wait on a stable ledge before crossing.'],
  ['snowline','The first snow','Use a short sound to light your torch. Rotate the mirror until the beam meets its receiver; hold to form the light bridge.'],
  ['camp','A warm welcome','Approach the mountaineer and share a moment of shelter.'],
  ['upper','Above the shelter','Wait for the large snowball to fall, then cross. Keep moving across cracking stones. On the snow slope, sustain your voice against the wind; brief breathing pauses are safe.'],
  ['cliff','A thread of safety','Climb and clip in with a short sound. Jump right, then left between peaks. If the rope catches you, hold Up to return to the wall.'],
  ['summit','First light','Walk to the summit and watch the morning arrive.'],
];
const sections = maps.map((m, i) => {
  parseLevelV2(m.d, 'playable');
  const [zone, label, hint] = copy[i], file = `alpine-${zone}.region.json`;
  output(`apps/mobile/assets/levels/${file}`, m.d);
  return { id: `alpine-${zone}`, zone, label, hint, asset: `assets/levels/${file}`, sha256: hash(m.d), scenic: zone === 'camp' || zone === 'summit' };
});
const stage = { schemaVersion: 1, id: 'alpine-ascent',
  rulesVersion: 'swaybound-1/alpine-1', assetPackId: 'alpine-gouache-v1', sections };
output('apps/mobile/assets/levels/alpine-ascent.stage.json', stage);
output('art/alpine-ascent/production/route-anchors.json', Object.fromEntries(maps.map((m,i) => [copy[i][0], m.route])));
const campaignPath = new URL('apps/mobile/assets/levels/campaign.json', root);
const campaign = JSON.parse(readFileSync(campaignPath));
const entry = { id: stage.id, chapter: 5, number: 2, kind: 'story',
  asset: 'alpine-ascent.stage.json', title: 'Alpine Ascent', contentHash: hash(stage),
  summary: 'Climb rain-worn twin peaks, share tea at a mountain camp, and reach the sunrise.',
  briefing: [
    'Climb through rain, first snow, a sheltered camp, the upper mountain, a protected cliff and the summit. Lanterns save your latest safe rest.',
    'Move promptly over consecutive cracking stones. Wait on stable ground for loose rocks and large snowballs to fall, then cross during the clear interval.',
    'Tilt to lower timber bridges; rotate to align light bridges. Short sounds light your torch. Sustain your voice only on the exposed snow slope to resist the wind.',
    'Use Up/Down on climbable walls. A short sound beside a piton secures a safety rope; jump right, then left between peaks. Reach the summit and watch the sunrise to finish.',
  ] };
const index = campaign.levels.findIndex(level => level.id === stage.id);
if (index < 0) campaign.levels.push(entry); else campaign.levels[index] = entry;
const campaignText = JSON.stringify(campaign, null, 2) + '\n';
if (check) { if (readFileSync(campaignPath, 'utf8') !== campaignText) throw Error('Stale Alpine campaign entry'); }
else writeFileSync(campaignPath, campaignText);
console.log(`${check ? 'Checked' : 'Built'} six bounded alpine regions and Chapter 5-2.`);

// A separate horizontal material example, never the official ascent geometry.
for(const theme of ['rain','snow']) {
  const d=map('snowline',18).d;
  d.dimensions.width=64;d.themeId=`alpine-${theme}`;d.title=`Alpine ${theme} · horizontal workshop`;
  d.terrain=Array(64*18).fill('empty');d.decorations={back:Array(64*18).fill('none'),front:Array(64*18).fill('none')};
  for(const [a,b] of [[0,12],[16,28],[34,47],[51,64]])for(let y=15;y<18;y++)for(let x=a;x<b;x++)d.terrain[y*64+x]='solid';
  for(let x=38;x<42;x++)d.terrain[12*64+x]='oneWay';
  for(let x=43;x<46;x++)d.terrain[10*64+x]='oneWay';
  function add(kind,id,x,y,width,height,activation) {
    const def=COMPONENTS[kind],source=def.sources[0],binding=source?`ch-${source}`:null;
    if(source&&!d.channels.some(c=>c.id===binding))d.channels.push({id:binding,source,fallback:CHANNELS[source].fallback});
    d.entities.push({id,kind,definitionVersion:def.version,x,y,width:width??def.width[2],height:height??def.height[2],rotation:0,parameters:componentDefaults(kind),binding,activation:source?activation:null,track:[]});
  }
  add('playerSpawn','spawn',2,14);add('goal','exit',61,14);add('checkpoint','rest',36,14);
  add('foldingBridge','snow-bridge',12,15,4,1,{x:10,y:12,width:2,height:3});
  add('prismBridge','snow-light-bridge',28,13,6,3,{x:25,y:12,width:3,height:3});
  add('crumblingLedge','stone-slabs',47,15,4,1);
  parseLevelV2(d,'playable');output(`apps/web/public/levels/alpine-${theme}.horizontal.json`,d);
}
