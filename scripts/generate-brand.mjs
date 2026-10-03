// Dependency-free deterministic SVG + supersampled PNG export of original marks.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { candidates, selectedId, background, palette } from '../art/brand/source.mjs';
import { webMark, webPalette } from '../art/brand/web-source.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const outputs = new Map();
const selected = candidates.find(candidate => candidate.id === selectedId);
if (!selected) throw new Error('Selected brand candidate does not exist');
const shape = (color, ...points) => ({ color, points });
const rect = (color, x, y, w, h) => shape(color, x, y, x + w, y, x + w, y + h, x, y + h);
function mark(candidate, x, y, size, silhouette = false) {
  return candidate.shapes.map(({ color, points }) => ({
    color: silhouette ? palette.ink : color,
    points: points.map((value, index) => (index % 2 ? y : x) + value * size / 100),
  }));
}
function icon(candidate, size) { return [rect(background, 0, 0, size, size), ...mark(candidate, 0, 0, size)]; }
function svg(width, height, shapes, title = 'Swaybound folded light') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}"><title>${title}</title>${shapes.map(({ color, points }) => `<polygon fill="${color}" points="${points.map(value => Number(value.toFixed(4))).join(' ')}"/>`).join('')}</svg>\n`;
}
const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let n = index;
  for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  let crc = 0xffffffff;
  for (const byte of body) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  const out = Buffer.alloc(data.length + 12);
  out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, out.length - 4);
  return out;
}
function png(width, height, shapes) {
  const ss = 4, w = width * ss, h = height * ss;
  const pixels = new Uint32Array(w * h);
  for (const { color, points } of shapes) {
    if (!/^#[0-9a-f]{6}$/i.test(color) || points.length < 6 || points.length % 2 || points.some(n => !Number.isFinite(n))) throw new Error('Invalid brand polygon');
    const rgb = parseInt(color.slice(1), 16);
    const scaled = points.map(value => value * ss);
    const ys = scaled.filter((_, index) => index % 2);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(h, Math.ceil(Math.max(...ys))); y++) {
      const crossings = [], scan = y + .5;
      for (let i = 0; i < scaled.length; i += 2) {
        const j = (i + 2) % scaled.length;
        const ax = scaled[i], ay = scaled[i + 1], bx = scaled[j], by = scaled[j + 1];
        if ((ay <= scan && by > scan) || (by <= scan && ay > scan)) crossings.push(ax + (scan - ay) * (bx - ax) / (by - ay));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i < crossings.length; i += 2) {
        const left = Math.max(0, Math.ceil(crossings[i] - .5));
        const right = Math.min(w, Math.ceil(crossings[i + 1] - .5));
        if (right > left) pixels.fill(rgb, y * w + left, y * w + right);
      }
    }
  }
  const scanlines = Buffer.alloc(height * (width * 3 + 1));
  for (let y = 0; y < height; y++) {
    let offset = y * (width * 3 + 1) + 1;
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0;
      for (let dy = 0; dy < ss; dy++) for (let dx = 0; dx < ss; dx++) {
        const pixel = pixels[(y * ss + dy) * w + x * ss + dx];
        r += pixel >>> 16; g += (pixel >>> 8) & 255; b += pixel & 255;
      }
      scanlines[offset++] = Math.round(r / 16); scanlines[offset++] = Math.round(g / 16); scanlines[offset++] = Math.round(b / 16);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(scanlines, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// Tiny vector captions keep previews reproducible without an installed font.
const glyphs = {
  A: ['010','101','111','101','101'], B: ['110','101','110','101','110'], C: ['011','100','100','100','011'],
  0: ['111','101','101','101','111'], 1: ['010','110','010','010','111'], 2: ['111','001','111','100','111'],
  3: ['111','001','111','001','111'], 4: ['101','101','111','001','001'], 6: ['111','100','111','101','111'],
  8: ['111','101','111','101','111'],
};
function caption(text, x, y, color = palette.ink, scale = 2) {
  return [...text].flatMap((char, index) => glyphs[char].flatMap((row, py) => [...row].flatMap((bit, px) => bit === '1' ? [rect(color, x + (index * 4 + px) * scale, y + py * scale, scale, scale)] : [])));
}
function sheet(name, width, height, shapes) {
  outputs.set(`art/brand/previews/${name}.svg`, svg(width, height, shapes));
  outputs.set(`art/brand/previews/${name}.png`, png(width, height, shapes));
}
for (const candidate of candidates) outputs.set(`art/brand/candidates/${candidate.id}.svg`, svg(100, 100, icon(candidate, 100)));
const silhouettes = [rect(palette.paper, 0, 0, 900, 200)];
const concepts = [rect(palette.paper, 0, 0, 900, 336)];
const sizes = [rect(palette.paper, 0, 0, 1024, 208), rect(palette.ink, 0, 208, 1024, 208)];
for (const [index, candidate] of candidates.entries()) {
  silhouettes.push(...caption(candidate.label, index * 300 + 34, 26, palette.ink, 3), ...mark(candidate, index * 300 + 94, 38, 128, true));
  concepts.push(...caption(candidate.label, index * 300 + 30, 20, palette.ink, 3), rect(background, index * 300 + 24, 56, 256, 256), ...mark(candidate, index * 300 + 24, 56, 256));
  for (let row = 0; row < 2; row++) {
    const top = row * 208;
    sizes.push(...caption(candidate.label, index * 340 + 12, top + 12, row ? palette.paper : palette.ink, 3));
    let x = index * 340 + 16;
    for (const size of [16, 32, 64, 128]) {
      sizes.push(...caption(String(size), x, top + 38, row ? palette.paper : palette.ink), rect(background, x, top + 66 + (128 - size) / 2, size, size), ...mark(candidate, x, top + 66 + (128 - size) / 2, size));
      x += size + 20;
    }
  }
}
sheet('01-silhouettes', 900, 200, silhouettes);
sheet('02-candidates', 900, 336, concepts);
sheet('03-small-light-dark', 1024, 416, sizes);
outputs.set('art/brand/swaybound.svg', svg(100, 100, icon(selected, 100)));
outputs.set('art/brand/swaybound-1024.png', png(1024, 1024, icon(selected, 1024)));

const iosDirectory = 'apps/mobile/ios/Runner/Assets.xcassets/AppIcon.appiconset';
const ios = JSON.parse(await readFile(resolve(root, iosDirectory, 'Contents.json'), 'utf8'));
for (const entry of ios.images) {
  const [width, height] = entry.size.split('x').map(Number);
  const scale = Number(entry.scale.replace('x', ''));
  if (width !== height || !Number.isInteger(width * scale) || !/^Icon-App-[\w.@-]+\.png$/.test(entry.filename)) throw new Error('Unexpected iOS icon declaration');
  outputs.set(`${iosDirectory}/${entry.filename}`, png(width * scale, height * scale, icon(selected, width * scale)));
}
for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  outputs.set(`apps/mobile/android/app/src/main/res/mipmap-${density}/ic_launcher.png`, png(size, size, icon(selected, size)));
}
outputs.set('apps/web/public/swaybound.svg', svg(100, 100, icon(selected, 100)));
outputs.set('apps/web/public/swaybound-32.png', png(32, 32, icon(selected, 32)));
outputs.set('apps/web/public/swaybound-180.png', png(180, 180, icon(selected, 180)));

// Web identity has its own master; mobile and legacy exports above stay intact.
const webIcon = size => [rect(webPalette.paper, 0, 0, size, size), ...mark(webMark, 0, 0, size)];
const webSvg = svg(100, 100, mark(webMark, 0, 0, 100), webMark.title);
outputs.set('art/brand/wanderfold.svg', webSvg);
outputs.set('apps/web/public/wanderfold.svg', webSvg);
outputs.set('apps/web/public/wanderfold-32.png', png(32, 32, webIcon(32)));
outputs.set('apps/web/public/wanderfold-180.png', png(180, 180, webIcon(180)));
const webSizes = [rect(webPalette.paper, 0, 0, 560, 192), rect(webPalette.ink, 0, 192, 560, 192)];
for (let row = 0; row < 2; row++) {
  let x = 24;
  for (const size of [16, 32, 64, 128]) {
    webSizes.push(...caption(String(size), x, row * 192 + 20, row ? webPalette.paper : webPalette.ink));
    const y = row * 192 + 44 + (128 - size) / 2;
    webSizes.push(rect(webPalette.paper, x, y, size, size), ...mark(webMark, x, y, size));
    x += size + 40;
  }
}
outputs.set('art/brand/previews/wanderfold-small-light-dark.svg', svg(560, 384, webSizes, 'Wanderfold 16, 32, 64 and 128 pixel icon comparison'));
outputs.set('art/brand/previews/wanderfold-small-light-dark.png', png(560, 384, webSizes));
const hash = data => createHash('sha256').update(data).digest('hex');
outputs.set('art/brand/manifest.json', JSON.stringify({
  version: 2, selected: selectedId, paletteSource: 'art/paper-theatre/source.mjs',
  sourceSha256: hash(await readFile(resolve(root, 'art/brand/source.mjs'))),
  generatorSha256: hash(await readFile(fileURLToPath(import.meta.url))),
  paletteSha256: hash(JSON.stringify(palette)),
  web: {
    selected: webMark.id,
    source: 'art/brand/web-source.mjs',
    sourceSha256: hash(await readFile(resolve(root, 'art/brand/web-source.mjs'))),
    palette: webPalette,
    svgBackground: 'transparent',
    pngBackground: webPalette.paper,
  },
  raster: '4x scanline supersampling; opaque 8-bit RGB PNG; deterministic Node zlib',
  provenance: 'Original code-authored polygon artwork. No external images, fonts, samples or AI-generated bitmap assets.',
  files: Object.fromEntries([...outputs].map(([path, data]) => [path, { sha256: hash(data), bytes: Buffer.byteLength(data) }])),
}, null, 2) + '\n');
for (const [name, content] of outputs) {
  const path = resolve(root, name), expected = Buffer.from(content);
  if (check) {
    if (!(await readFile(path)).equals(expected)) throw new Error(`Brand asset drift: ${name}`);
  } else { await mkdir(dirname(path), { recursive: true }); await writeFile(path, expected); }
}
console.log(`${check ? 'Verified' : 'Generated'} ${outputs.size} brand files; mobile ${selectedId}, Web ${webMark.id}.`);
