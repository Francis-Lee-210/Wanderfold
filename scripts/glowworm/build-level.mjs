import { readFileSync, writeFileSync } from 'node:fs';
import { COMPONENTS, CHANNELS, componentDefaults, canonicalHash, parseOfficialGlowwormRegion } from '../../packages/contracts/dist/index.js';

const root = new URL('../../apps/mobile/assets/levels/', import.meta.url);
const checking = process.argv.includes('--check');
const sections = [];
function write(url, text) {
  if (checking) {
    if (readFileSync(url, 'utf8') !== text) throw new Error(`Generated level drift: ${url.pathname}`);
  } else writeFileSync(url, text);
}

// Four continuous authored regions. Only trusted offline loading opts into
// 512 x 48, 128-entity bounds; ordinary V2/editor/public maps stay unchanged.
function region(name, width, floor = 24) {
  const height = 36;
  const d = {
    schemaVersion: 2, rulesVersion: 'swaybound-1', assetPackId: 'glowworm-gouache-v1',
    title: `Glowworm · ${name}`, dimensions: { width, height, tileSize: 32 },
    terrain: Array(width * height).fill('empty'),
    decorations: { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') },
    channels: [], entities: [], links: [],
  };
  const floors = Array(width).fill(floor);
  const add = (kind, x, y, w = COMPONENTS[kind].width[2], h = COMPONENTS[kind].height[2], parameters = {}, activation = null) => {
    const def = COMPONENTS[kind], source = def.sources[0], binding = source ? `ch-${source}` : null;
    if (source && !d.channels.some(c => c.id === binding)) d.channels.push({ id: binding, source, fallback: CHANNELS[source].fallback });
    const e = { id: `${kind}-${d.entities.length}`, kind, definitionVersion: kind === 'slideZone' ? 1 : def.version, x, y, width: w, height: h, rotation: 0,
      parameters: { ...componentDefaults(kind, kind === 'slideZone' ? 1 : def.version), ...parameters }, binding,
      activation: source ? (activation ?? { x, y: Math.max(0, y - 2), width: w, height: Math.min(h + 2, height - Math.max(0, y - 2)) }) : null, track: [] };
    d.entities.push(e);
    return e;
  };
  const gap = (x, w) => { for (let i = x; i < x + w; i++) floors[i] = height; };
  const rise = (x, w, h) => {
    const low = floors[x];
    add('slope', x, low - h, w, h, { risesRight: true });
    for (let i = x + w; i < width; i++) floors[i] = low - h;
  };
  const descend = (x, w, h) => {
    const top = floors[x];
    add('slope', x, top, w, h, { risesRight: false });
    for (let i = x; i < width; i++) floors[i] = top + h;
  };
  const slide = (x, w) => {
    const y = Math.min(...floors.slice(x, x + w)) - 5, h = Math.min(12, height - y);
    add('slideZone', x, y, w, h, {}, { x, y, width: w, height: h });
  };
  const swarm = x => add('lightSwarm', x, floors[x] - 2, 2, 2, { travel: 360, durationMs: 24000, radius: 320 },
    { x: x - 5, y: floors[x] - 5, width: 14, height: 5 });
  const silk = (x, y = floors[x] - 4, h = 3, clearance = 0) => add('glowThread', x, y, 1, h, { clearance });
  const stone = x => add('spikeUp', x, floors[x] - 1, 1, 1);
  const arch = (x, w = 6) => {
    slide(x - 6, w + 12);
    add('lowArch', x, floors[x] - 3, w, 3);
    silk(x + 2, floors[x] - 5, 5, 18);
  };
  const crumble = (x, w, islands = false) => {
    const y = floors[x]; gap(x, w);
    for (let i = 0; i < w; i += 3) add('crumblingLedge', x + i, y, Math.min(islands ? 2 : 3, w - i), 1, { warningMs: 1100 });
  };
  const rest = x => add('checkpoint', x, floors[x] - 1);
  const lamp = x => add('fixedLamp', x, floors[x] - 1, 1, 1, { radius: 220 });
  const lighting = () => {
    for (let x = 0; x < width; x += 120) {
      const w = Math.min(120, width - x);
      add('headlamp', x, 0, w, height, { durationMs: 6000 }, { x, y: 0, width: w, height });
    }
  };
  const finish = () => {
    add('playerSpawn', 2, floors[2] - 1);
    add('goal', width - 3, floors[width - 3] - 1);
    for (let x = 0; x < width; x++) for (let y = floors[x]; y < height; y++) d.terrain[y * width + x] = 'solid';
    return d;
  };
  return { d, floors, add, gap, rise, descend, slide, swarm, silk, stone, arch, crumble, rest, lamp, lighting, finish };
}
async function save(r, id, zone, label, hint, checkpoint) {
  const d = r.finish(), asset = `glowworm-${id}.region.json`;
  // Remove only the outdoor pointed stones, after assigning stable entity IDs.
  // Keep every surviving entity ID stable for validated checkpoint migration.
  if (zone === 'pasture') d.entities = d.entities.filter(e => e.kind !== 'spikeUp');
  // This stone overlaps the final painted Slide sign at the cave entrance.
  if (zone === 'entrance') d.entities = d.entities.filter(e => e.id !== 'spikeUp-27');
  // The first depths Slide sign also overlaps a pointed stone at tile 82.
  if (zone === 'colony') d.entities = d.entities.filter(e => e.id !== 'spikeUp-39');
  parseOfficialGlowwormRegion(d);
  write(new URL(asset, root), JSON.stringify(d) + '\n');
  sections.push({ id, asset, hash: await canonicalHash(d), zone, label, hint, checkpoint });
}

const a = region('Outside the cave', 252, 30);
a.rise(8, 12, 3); a.gap(27, 2); a.rise(32, 10, 3); a.stone(50); a.rest(55);
a.descend(64, 14, 3); a.slide(60, 30); a.gap(81, 4);
a.rise(100, 12, 4); a.gap(122, 6);
a.add('foldingBridge', 122, 23, 6, 1, {}, { x: 118, y: 21, width: 4, height: 2 });
a.rise(140, 12, 4); a.gap(161, 3); a.gap(177, 8);
a.add('compassBridge', 177, 15, 8, 8, {}, { x: 173, y: 17, width: 4, height: 2 });
a.descend(202, 16, 5); a.slide(197, 40); a.gap(223, 5);
// Isolated flat-ground jumps, away from slope joins and bridge controls.
for (const x of [94, 168, 241]) a.stone(x);
await save(a, 'outside', 'pasture', 'Outside the cave',
  'Climb from the sheep trail to the ridge. At gold arrows, hold neutral, then tilt right to slide. Lower the folding bridge; turn away from north then return to lock the compass crossing.', 1);

const b = region('The cave entrance', 260);
b.lighting(); b.rest(5); b.lamp(7); b.gap(20, 2); b.stone(30); b.gap(43, 3);
b.swarm(53); b.silk(60); b.gap(73, 3); b.arch(89, 6); b.swarm(104); b.gap(114, 3); b.stone(125);
b.rest(131); b.swarm(135); b.crumble(145, 8); b.rise(164, 10, 2); b.gap(181, 3); b.silk(190);
b.swarm(197); b.descend(201, 8, 2); b.gap(219, 3); b.arch(232, 5);
for (const x of [66, 158, 224]) b.stone(x);
await save(b, 'entrance', 'entrance', 'The cave entrance',
  'Calibrate quietly at the lantern, then make short sounds for light. Small fixed glowworms mark the roof; the larger guiding swarm flies ahead. Walk under silk, slide below hanging stone, and cross cracking ledges promptly.', 2);

const c = region('The cave depths', 336);
c.lighting(); c.rest(5); c.swarm(12); c.crumble(20, 6); c.silk(33); c.stone(44);
c.gap(58, 8); c.lamp(51); c.lamp(70);
c.add('prismBridge', 58, 22, 8, 3, { target: -250, tolerance: 75, dwellMs: 350 }, { x: 54, y: 22, width: 4, height: 2 });
c.swarm(76); c.arch(90, 7); c.swarm(108); c.gap(116, 3); c.stone(126); c.silk(140);
c.crumble(151, 8, true); c.rest(168); c.swarm(173); c.arch(187, 5); c.gap(211, 3); c.stone(223);
c.swarm(232); c.crumble(245, 8); c.silk(261); c.rise(273, 10, 2); c.gap(291, 3);
c.swarm(296); c.descend(302, 8, 2); c.silk(317); c.lamp(329);
for (const x of [38, 82, 201, 322]) c.stone(x);
await save(c, 'depths', 'colony', 'The cave depths',
  'Combine light, slide passages and short jumps. On the mirror mark, rotate like a steering wheel to align the beam; let the wooden bridge extend before crossing. Rest at the lantern before the final sequence.', 4);

const f = region('The underground river', 128);
f.gap(10, 107);
for (let x = 111; x < 117; x++) f.d.terrain[24 * 128 + x] = 'oneWay';
f.rest(5);
await save(f, 'river', 'ferry', 'The underground river',
  'Walk onto the ferry and tilt gently right. Stop beside the waiting guide. Once he takes over, enjoy the cave; after arrival, walk right onto the shore.', 6);

const manifest = { schemaVersion: 2, id: 'glowworm-cavern', rulesVersion: 'swaybound-1/cavern-1', assetPackId: 'glowworm-gouache-v1', title: '5-1 · Glowworm Cavern', scenicSeconds: 105, sections };
write(new URL('glowworm-cavern.stage.json', root), JSON.stringify(manifest, null, 2) + '\n');
const campaign = JSON.parse(readFileSync(new URL('campaign.json', root)));
const index = campaign.levels.findIndex(l => l.id === manifest.id);
if (index < 0) throw new Error('Existing Chapter 5-1 campaign entry required');
campaign.levels[index] = { ...campaign.levels[index], contentHash: await canonicalHash(manifest),
  briefing: [
    'Explore four connected regions: the hillside, cave entrance, deep cavern, and underground river. Six rest lanterns preserve progress.',
    'At gold arrows, hold neutral then tilt right to slide. Short sounds light your headlamp and wake larger guiding swarms. Avoid silk and pointed stone; move promptly over cracking ledges.',
    'Lower and lock the two outdoor bridges. In the depths, align the mirror beam to extend a wooden crossing. Board the final ferry; after the guide takes over, enjoy the voyage and walk ashore to finish.',
  ] };
write(new URL('campaign.json', root), JSON.stringify(campaign, null, 2) + '\n');
console.log(`Validated four regions (${sections.map((_, i) => [252, 260, 336, 128][i]).join('/')} cells); stage hash ${await canonicalHash(manifest)}`);
