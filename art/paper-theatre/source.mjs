// Editable source of the Paper Theatre pack. Coordinates are logical pixels.
// Every exported shape is original; the generated concept board is direction,
// not a texture or a source image. Rendering never defines collision geometry.
export const palette = {
  ink: '#173E48', teal: '#176D72', tealLight: '#37888A', tealShade: '#0D555D',
  coral: '#D98086', coralShade: '#AC5865', paper: '#EEE6D9', paperShade: '#CDBBA7',
  lilac: '#AC9DC5', lilacShade: '#827494', gold: '#DAB85A', glow: '#FFF3BA',
};
const c = palette;
const command = (kind, color, ...p) => ({ kind, color, p: p.map(n => Math.round(n * 1000) / 1000) });
const rect = (color, ...p) => command('rect', color, ...p);
const poly = (color, ...p) => command('polygon', color, ...p);
const line = (color, width, ...p) => command('line', color, width, ...p);
const ellipse = (color, ...p) => command('ellipse', color, ...p);
const sprites = {};
function add(id, width, height, commands, anchor = [width / 2, height]) {
  sprites[id] = { width, height, anchor, commands: commands.flat() };
}
function grain(width, height, seed = 7, amount = 26) {
  const out = [];
  for (let i = 0; i < amount; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const x = 1 + seed % Math.max(1, width - 3);
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const y = 1 + seed % Math.max(1, height - 3);
    out.push(rect(i % 2 ? '#FFFFFF12' : '#173E480D', x, y, 1.4, .45));
  }
  return out;
}
function diamond(x, y, size, colour = c.gold) {
  return [poly(colour, x, y - size, x + size * .45, y, x, y + size, x - size * .45, y),
    poly('#FFFFFF55', x, y - size, x, y + size, x - size * .45, y)];
}

// Connected neighbours: north=1, east=2, south=4, west=8.
// An opaque base reaches every cell edge: no transparent cracks at joins.
for (let mask = 0; mask < 16; mask++) {
  const top = !(mask & 1), right = !(mask & 2), bottom = !(mask & 4), left = !(mask & 8);
  add(`solid-${mask}`, 32, 32, [
    rect(c.paper, 0, 0, 32, 32),
    poly(c.paperShade, 0, 32, 12, 14, 25, 32),
    poly('#FFFFFF45', 0, 0, 32, 0, 12, 14),
    line('#917E6A55', .55, 12, 14, 25, 32), grain(32, 32, 91),
    ...(top ? [rect(c.tealShade, 0, 0, 32, 7), poly(c.teal, 0, 0, 32, 0, 32, 4, 19, 4, 14, 10, 8, 5, 0, 5),
      line(c.tealLight, .8, 0, .5, 32, .5), line('#FFFFFF55', .55, 18, 1, 14, 8)] : []),
    ...(left ? [poly(c.tealShade, 0, 0, 3, 4, 2, 29, 0, 32), line(c.tealLight, .6, .5, 3, .5, 30)] : []),
    ...(right ? [poly(c.tealShade, 30, 4, 32, 0, 32, 32, 29, 28)] : []),
    ...(bottom ? [poly(c.coralShade, 0, 29, 9, 28, 15, 32, 22, 28, 32, 29, 32, 32, 0, 32), line(c.paperShade, .5, 0, 31.5, 32, 31.5)] : []),
  ]);
}
// Horizontal neighbours: left=1, right=2. Cap details occur only at true ends.
for (let mask = 0; mask < 4; mask++) {
  for (const [name, colour, shade] of [['ledge', c.teal, c.tealShade], ['platform', c.coral, c.coralShade]]) {
    add(`${name}-${mask}`, 32, 12, [
      rect(shade, 0, 1, 32, 7), rect(colour, 0, 0, 32, 5),
      poly(shade, 0, 5, 32, 5, 26, 11, 20, 6, 13, 10, 8, 6, 0, 7),
      line(c.paper, .8, 0, .5, 32, .5), grain(32, 10, 29, 12),
      ...(!(mask & 1) ? [poly(c.gold, 0, 0, 4, 1, 2, 8, 0, 7)] : []),
      ...(!(mask & 2) ? [poly(c.gold, 28, 1, 32, 0, 32, 7, 30, 8)] : []),
    ], [16, 0]);
  }
}
// A continuous sawtooth edge stays within the authoritative danger envelope.
// Broad folded faces read as teeth rather than a fork or a flower head.
add('spike', 32, 32, [
  poly(c.coralShade, 0, 32, 0, 23, 5.333, 0, 10.667, 23, 16, 0, 21.333, 23, 26.667, 0, 32, 23, 32, 32),
  ...[0, 10.667, 21.333].flatMap(x => [
    poly(c.coral, x, 25, x + 5.333, 0, x + 5.333, 25),
    line('#FFF3BA88', .65, x + .8, 22, x + 5.333, 1),
  ]),
  rect(c.coral, 0, 26, 32, 4),
  line(c.coralShade, 1, 0, 31.5, 32, 31.5),
]);
// Neutral paper fills only an existing gap to a backing solid face. This is a
// broad decorative fold, never another red danger area or collision surface.
add('spike-backing', 32, 16, [
  rect(c.paper, 0, 0, 32, 16),
  poly(c.paperShade, 0, 16, 11, 6, 25, 16),
  poly('#FFFFFF45', 0, 0, 32, 0, 11, 6),
  poly('#917E6A22', 29, 0, 32, 0, 32, 16, 29, 13),
  line('#917E6A55', .55, 11, 6, 25, 16),
]);

function traveller(state, frame) {
  const run = state === 'run', stride = run ? Math.sin(frame * Math.PI / 3) * 4 : 0;
  const squat = state === 'landing' ? (frame ? 1 : 3) : 0;
  const airborne = state === 'jump' || state === 'fall';
  const sway = run ? Math.cos(frame * Math.PI / 3) * 1.5 : state === 'idle' ? frame * .8 : 0;
  const handY = state === 'finish' ? 17 - frame * 2 : 23;
  if (state === 'death') {
    const distance = frame * 3;
    return [poly(c.paper, 10 - distance, 10, 18 - distance, 8, 14 - distance, 15),
      poly(c.teal, 14, 19 + distance, 23, 22 + distance, 18, 31 + distance),
      poly(c.coral, 26 + distance, 25, 30 + distance, 30, 23 + distance, 33),
      diamond(26 + distance, 15, 3, c.gold)];
  }
  return [
    ellipse('#173E4820', 16, 38, 10, 1),
    line(c.ink, 2, 14, 30, 13 - stride, 37), line(c.ink, 2, 20, 30, 21 + stride, 37),
    poly(c.tealShade, 11, 13 + squat, 23, 15 + squat, 28 + sway, 34, 7 + sway, 34),
    poly(c.teal, 11, 13 + squat, 18, 15 + squat, 13 + sway, 33, 5 + sway, 34),
    poly(c.gold, 7 + sway, 32, 18, 16 + squat, 13 + sway, 34),
    poly(c.paper, 18, 15 + squat, 23, 16 + squat, 25, 33, 13, 33),
    poly(c.paperShade, 18, 16 + squat, 17, 31, 13, 33),
    poly(c.ink, 17, 8 + squat, 23, 9 + squat, 24, 14 + squat, 18, 17 + squat),
    poly(c.paper, 7, 5 + squat, 18, 1 + squat, 27, 7 + squat, 18, 16 + squat),
    poly(c.paperShade, 7, 5 + squat, 18, 1 + squat, 16, 13 + squat),
    line('#FFFFFF99', .6, 18, 1.5 + squat, 26, 7 + squat),
    line(c.paper, 2, 21, 19 + squat, 27, handY),
    line(c.ink, .7, 29, handY, 29, handY + 3),
    diamond(29, handY + 6, 5, c.gold), diamond(29, handY + 6, 3, c.glow),
    ...(airborne ? [poly(c.tealLight, 6 + sway, 29, 12, 19, 13, 31)] : []),
    ...(state === 'finish' ? [diamond(5, 12 - frame, 2), diamond(32, 6, 2)] : []),
  ];
}
export const animationFrames = { idle: 2, run: 6, jump: 1, fall: 1, landing: 2, death: 3, finish: 3 };
for (const [state, frames] of Object.entries(animationFrames)) {
  for (let frame = 0; frame < frames; frame++) add(`traveller-${state}-${frame}`, 40, 40, traveller(state, frame), [16, 38]);
}
for (const active of [false, true]) {
  add(`checkpoint-${active ? 'lit' : 'unlit'}`, 32, 32, [
    rect(c.tealShade, 12, 15, 8, 17), poly(c.teal, 8, 32, 13, 18, 19, 18, 25, 32),
    poly(c.paper, 5, 24, 16, 28, 27, 24, 23, 32, 9, 32),
    poly(c.paperShade, 5, 24, 16, 28, 16, 32, 9, 32),
    diamond(16, 13, 10, active ? c.gold : c.paperShade),
    diamond(16, 12, 6, active ? c.glow : c.paper),
  ]);
}
add('goal', 48, 64, [
  poly(c.tealShade, 2, 64, 4, 21, 13, 6, 25, 0, 39, 12, 46, 27, 47, 64, 42, 64, 39, 25, 32, 13, 25, 7, 17, 13, 10, 27, 8, 64),
  poly(c.coral, 4, 21, 13, 6, 18, 13, 10, 27), poly(c.coralShade, 13, 6, 25, 0, 18, 13),
  poly(c.coral, 25, 0, 39, 12, 32, 13), poly(c.coralShade, 39, 12, 46, 27, 39, 25),
  line(c.paper, .7, 13, 6, 18, 12), line(c.paper, .7, 25, 1, 32, 12),
  poly(c.paper, 10, 53, 24, 58, 38, 53, 34, 64, 14, 64),
  poly(c.paperShade, 10, 53, 24, 58, 24, 64, 14, 64),
  diamond(24, 38, 15), diamond(24, 38, 10, c.glow),
  diamond(14, 29, 2), diamond(34, 23, 2), grain(48, 64, 81, 24),
]);
add('gate', 32, 32, [rect(c.tealShade, 0, 0, 32, 32), rect(c.teal, 3, 0, 26, 32),
  poly(c.coral, 5, 1, 27, 7, 5, 16), poly(c.coralShade, 27, 7, 27, 23, 5, 16),
  poly(c.coral, 5, 16, 27, 23, 5, 31), line(c.paper, .7, 5, 1, 27, 7),
  line(c.gold, 1, 1, 0, 1, 32), line(c.gold, 1, 31, 0, 31, 32)]);
add('wind-up', 32, 32, [poly('#173E4880', 13, 28, 13, 18, 17, 12, 17, 8, 12, 12, 18, 3, 24, 12, 19, 8, 19, 13, 15, 19, 15, 28), line('#EEE6D980', .6, 13, 28, 13, 18)]);
add('wind-right', 32, 32, [poly('#173E4880', 4, 13, 14, 13, 20, 17, 24, 17, 20, 12, 29, 18, 20, 24, 24, 19, 19, 19, 13, 15, 4, 15), line('#EEE6D980', .6, 4, 13, 14, 13)]);

// A compass bridge is one reusable eight-cell mechanism. Its six paper parts
// are composed by both clients; only the locked central deck has collision.
const compassCx = 128, compassCy = 134;
function compassRing(radius, thickness, colours) {
  return Array.from({ length: 64 }, (_, i) => {
    const a = i * Math.PI / 32, b = (i + 1) * Math.PI / 32;
    const point = (r, angle) => [compassCx + Math.sin(angle) * r, compassCy - Math.cos(angle) * r];
    return poly(colours[i % colours.length], ...point(radius, a), ...point(radius, b), ...point(radius - thickness, b), ...point(radius - thickness, a));
  });
}
const compassLetters = {
  N: [[0, 14, 0, 0, 10, 14, 10, 0]],
  E: [[10, 0, 0, 0, 0, 14, 10, 14], [0, 7, 8, 7]],
  S: [[10, 0, 0, 0, 0, 7, 10, 7, 10, 14, 0, 14]],
  W: [[0, 0, 2, 14, 6, 7, 10, 14, 12, 0]],
};
add('compass-bridge-ring', 256, 256, [
  compassRing(118, 3, [c.tealShade]),
  compassRing(115, 12, [c.paper, c.paper, c.paperShade, c.paper]),
  compassRing(103, 2, [c.teal]),
  ...Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8;
    return line(c.tealShade, 1, compassCx + Math.sin(a) * 105, compassCy - Math.cos(a) * 105,
      compassCx + Math.sin(a) * 112, compassCy - Math.cos(a) * 112);
  }),
  ...[['N', 128, 25], ['E', 237, compassCy], ['S', 128, 243], ['W', 19, compassCy]].flatMap(([letter, x, y]) => [
    ellipse(c.paper, x, y, 13, 13),
    ...compassLetters[letter].flatMap(points => points.slice(2).filter((_, i) => i % 2 === 0).map((_, i) =>
      line(c.ink, 2, x - 5 + points[i * 2], y - 7 + points[i * 2 + 1], x - 5 + points[i * 2 + 2], y - 7 + points[i * 2 + 3]))),
  ]),
]);
add('compass-bridge-needle', 24, 128, [
  poly(c.gold, 12, 0, 24, 73, 12, 86, 0, 73),
  poly(c.glow, 12, 0, 12, 86, 0, 73),
  poly(c.tealShade, 0, 86, 12, 128, 24, 86, 12, 73),
  line(c.paperShade, .7, 12, 1, 23, 72),
], [12, 86]);
add('compass-bridge-deck', 256, 12, [
  rect(c.tealShade, 0, 0, 256, 12),
  ...Array.from({ length: 8 }, (_, i) => [
    poly(c.teal, i * 32, 0, i * 32 + 32, 0, i * 32 + 16, 12),
    poly(c.tealLight, i * 32, 0, i * 32 + 16, 12, i * 32, 12),
  ]).flat(),
  line(c.paper, 1, 0, .5, 256, .5),
], [128, 6]);
add('compass-bridge-hub', 32, 32, [
  ellipse(c.tealShade, 16, 16, 16, 16), ellipse(c.gold, 16, 16, 13, 13),
  ellipse(c.teal, 16, 16, 9, 9), ellipse(c.glow, 16, 16, 3, 3),
]);
for (const locked of [false, true]) add('compass-bridge-clasp-' + (locked ? 'closed' : 'open'), 16, 24, [
  rect(c.tealShade, 2, 15, 12, 9),
  ...(locked ? [rect(c.gold, 1, 1, 14, 21), ...diamond(8, 12, 5, c.glow)] : [
    poly(c.paperShade, 1, 16, 1, 8, 5, 8, 5, 16), rect(c.paper, 1, 16, 14, 5),
  ]),
]);

// Mechanical signs stay distinct in shape, including when viewed in grey.
const signs = {
  compassBridge: [ellipse(c.tealShade, 16, 16, 13, 13), ellipse(c.paper, 16, 16, 11, 11), rect(c.teal, 3, 15, 26, 4), poly(c.gold, 16, 5, 20, 15, 12, 15)],
  resonanceSwitch: [ellipse(c.teal, 16, 16, 8, 8), ellipse(c.paper, 16, 16, 4, 4), line(c.ink, 1, 3, 16, 6, 16), line(c.ink, 1, 26, 16, 29, 16)],
  prismWheel: [diamond(16, 16, 12, c.teal), poly(c.coral, 16, 4, 23, 16, 16, 28)],
  compassBeacon: [ellipse(c.tealShade, 16, 16, 11, 11), ellipse(c.paper, 16, 16, 9, 9), poly(c.coral, 20, 6, 18, 19, 12, 26, 14, 13)],
  echoBellows: [poly(c.teal, 5, 8, 11, 11, 17, 8, 23, 11, 23, 24, 17, 21, 11, 24, 5, 21), line(c.paper, 1, 11, 11, 11, 23), line(c.paper, 1, 17, 9, 17, 21), line(c.ink, 2, 24, 16, 29, 16)],
  rhythmLock: [line(c.ink, 2, 12, 24, 12, 8), line(c.ink, 2, 12, 8, 24, 5), line(c.ink, 2, 24, 5, 24, 21), ellipse(c.coral, 9, 24, 4, 3), ellipse(c.coral, 21, 21, 4, 3)],
  pitchBloom: [line(c.teal, 2, 16, 28, 16, 15), poly(c.lilacShade, 16, 20, 4, 11, 11, 5, 16, 9, 22, 4, 28, 11), poly(c.lilac, 16, 20, 11, 5, 16, 9, 22, 4), line(c.paper, .7, 16, 20, 16, 9)],
  colourLens: [ellipse(c.tealShade, 16, 16, 12, 12), poly(c.coral, 16, 5, 16, 16, 6, 22, 6, 10), poly(c.gold, 16, 5, 26, 10, 26, 22, 16, 16), poly(c.lilac, 6, 22, 16, 16, 26, 22, 16, 28), ellipse(c.paper, 16, 16, 3, 3)],
  shadowGate: [ellipse(c.ink, 16, 16, 11, 11), poly(c.paper, 16, 5, 24, 8, 27, 16, 24, 24, 16, 27)],
  proximityWard: [poly(c.teal, 5, 6, 27, 6, 25, 20, 16, 29, 7, 20), poly(c.paper, 16, 9, 22, 12, 21, 20, 16, 25, 11, 20, 10, 12)],
  ambientBloom: [ellipse(c.gold, 16, 16, 7, 7), ...Array.from({ length: 8 }, (_, i) => line(c.ink, 1, 16 + Math.cos(i * Math.PI / 4) * 10, 16 + Math.sin(i * Math.PI / 4) * 10, 16 + Math.cos(i * Math.PI / 4) * 14, 16 + Math.sin(i * Math.PI / 4) * 14))],
  regionStar: [diamond(16, 16, 14, c.gold), poly(c.gold, 2, 16, 16, 10, 30, 16, 16, 22), diamond(16, 16, 6, c.glow)],
  pressureLift: [poly(c.teal, 8, 11, 16, 3, 24, 11), poly(c.coral, 8, 22, 16, 30, 24, 22), line(c.ink, 2, 16, 10, 16, 23)],
  stabilityBridge: [rect(c.teal, 3, 16, 26, 5), rect(c.gold, 6, 9, 5, 5), rect(c.gold, 21, 9, 5, 5), line(c.ink, 1, 4, 24, 28, 24)],
  quietCrystal: [diamond(16, 16, 12, c.lilacShade), poly(c.lilac, 16, 4, 16, 28, 5, 16), line(c.paper, 1, 9, 16, 23, 16), line(c.gold, 1, 5, 28, 27, 28)],
};
add('badge', 32, 32, [poly('#173E4826', 4, 4, 31, 4, 31, 31, 4, 31),
  poly(c.paper, 1, 1, 25, 1, 30, 7, 30, 30, 1, 30),
  poly(c.paperShade, 25, 1, 25, 7, 30, 7), line('#FFFFFF99', .7, 2, 1.5, 24, 1.5), grain(30, 30)]);
for (const [id, commands] of Object.entries(signs)) add(`sign-${id}`, 32, 32, commands);
add('grass', 32, 32, [poly(c.tealShade, 16, 32, 2, 21, 4, 11, 12, 20), poly(c.teal, 16, 32, 11, 13, 17, 2, 22, 14), poly(c.tealLight, 16, 32, 22, 15, 30, 12, 29, 24), line(c.gold, .7, 16, 32, 17, 6)]);
add('fan', 32, 32, [poly(c.lilacShade, 16, 32, 1, 14, 7, 5, 15, 3, 24, 6, 31, 16), poly(c.lilac, 16, 32, 7, 5, 15, 3), poly(c.lilac, 16, 32, 24, 6, 31, 16), line(c.paper, .7, 16, 31, 15, 4)]);
add('cloud', 64, 32, [ellipse('#173E4815', 34, 22, 27, 8), ellipse(c.paper, 15, 20, 14, 8), ellipse(c.paper, 28, 14, 16, 12), ellipse(c.paper, 47, 19, 16, 9), rect(c.paper, 12, 20, 42, 8), grain(64, 32, 42, 14)]);
add('gear', 32, 32, [ellipse(c.teal, 16, 16, 12, 12), ...Array.from({ length: 8 }, (_, i) => diamond(16 + Math.cos(i * Math.PI / 4) * 11, 16 + Math.sin(i * Math.PI / 4) * 11, 3, c.teal)), ellipse(c.paper, 16, 16, 5, 5), ellipse(c.gold, 16, 16, 2, 2)]);
add('star', 32, 32, [diamond(16, 16, 12), poly(c.gold, 5, 16, 16, 12, 27, 16, 16, 20)]);
add('backdrop', 512, 256, [
  rect(c.lilac, 0, 0, 512, 256),
  poly('#FFFFFF1C', 0, 186, 46, 159, 113, 187, 187, 132, 248, 151, 311, 111, 388, 168, 457, 130, 512, 186, 512, 256, 0, 256),
  poly('#82749438', 0, 220, 77, 198, 127, 217, 204, 171, 268, 207, 329, 168, 396, 199, 475, 182, 512, 220, 512, 256, 0, 256),
  grain(512, 256, 13, 240),
], [0, 0]);

export const pack = { id: 'paper-theatre-v1', revision: 1, logicalTile: 32, palette, animationFrames, sprites };
