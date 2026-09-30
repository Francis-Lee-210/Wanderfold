import { performance } from 'node:perf_hooks';
import { canonicalJson, validateLevelV2 } from '../dist/index.js';
import { largeMap, manyLongRails } from '../test/support/large-maps.mjs';

const result = [];
for (const [name, document] of [
  ['wide-512x32', largeMap(512, 32)], ['wide-1024x16', largeMap(1024, 16)],
  ['tall-16x1024', largeMap(16, 1024)], ['long-1365x12', largeMap(1365, 12)],
  ['254-long-rails', manyLongRails()],
]) {
  const times = [];
  for (let i = 0; i < 25; i++) {
    const start = performance.now(), issues = validateLevelV2(document, 'playable');
    if (issues.length) throw new Error(`${name}: ${JSON.stringify(issues.slice(0, 2))}`);
    if (i >= 5) times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  result.push({ name, cells: document.terrain.length, canonicalBytes: Buffer.byteLength(canonicalJson(document)), validationP50Ms: times[10], validationP95Ms: times[18] });
}
console.log(JSON.stringify({ node: process.version, platform: process.platform, arch: process.arch, samples: 20, warmups: 5, result }, null, 2));
