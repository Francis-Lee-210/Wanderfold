import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../apps/mobile/assets/art/chapter-cues/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', root)));
assert.equal(Object.keys(manifest.files).length, 3);
assert.deepEqual(readdirSync(root).filter(n => n.endsWith('.png')).sort(),
  Object.values(manifest.files).map(f => f.file).sort());
for (const file of Object.values(manifest.files)) {
  const png = readFileSync(new URL(file.file, root));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), file.width);
  assert.equal(png.readUInt32BE(20), file.height);
  assert.equal(png[25], 6, 'Generated artwork must preserve RGBA.');
  assert.equal(createHash('sha256').update(png).digest('hex'), file.sha256);
}
for (const [name, frame] of Object.entries(manifest.sprites)) {
  const file = manifest.files[frame.asset];
  assert.ok(file, name);
  const [x, y, w, h] = frame.rect;
  assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 &&
    x + w <= file.width && y + h <= file.height, name);
}
for (const material of ['timber', 'limestone', 'snow', 'obsidian']) {
  for (const state of ['waiting', 'ready', 'slide', 'housing', 'pin']) {
    assert.ok(manifest.sprites[`cue-${material}-${state}`]);
  }
}
assert.ok(manifest.sprites['cue-rope']);
assert.ok(manifest.sprites['cue-piton']);
console.log(`Verified 3 original gouache masters and ${Object.keys(manifest.sprites).length} bounded sprite frames.`);
