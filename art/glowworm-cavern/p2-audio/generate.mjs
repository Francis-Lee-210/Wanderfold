// Original procedural cave soundscape. No recordings or third-party samples.
// Run from any cwd with Node; --check verifies the committed export exactly.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root = new URL('../../../', import.meta.url);
const target = new URL('apps/mobile/assets/audio/glowworm-cave-water.wav', root);
const manifestFile = new URL('manifest.json', import.meta.url);
const rate = 44100, seconds = 32, frames = rate * seconds;
let seed = 0x51ca7e;
function random() {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return (seed >>> 0) / 0x100000000 * 2 - 1;
}
const noise = Float64Array.from({length: frames}, random);
const left = new Float64Array(frames), right = new Float64Array(frames);
// Two circular passes settle the filters, including the loop boundary.
for (let channel = 0; channel < 2; channel++) {
  let low = 0, mid = 0, air = 0;
  const out = channel ? right : left;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < frames; i++) {
      const n = noise[(i + channel * 149) % frames];
      low += .026 * (n - low); mid += .13 * (n - mid); air += .42 * (n - air);
      const t = i / rate;
      // No beat or harmony: steady rushing water with slow depth changes.
      const swell = 1 + .05 * Math.sin(2 * Math.PI * t / seconds) + .025 * Math.sin(6 * Math.PI * t / seconds);
      out[i] = (low * .24 + mid * .08 + (air - mid) * .01) * swell;
    }
  }
}
const drops = [2.8, 7.9, 13.5, 20.4, 26.6, 29.4];
for (let k = 0; k < drops.length; k++) {
  // A softened droplet and progressively darker echoes, never a sharp click.
  for (const [delay, gain] of [[0, 1], [.09, .25], [.19, .15], [.33, .08], [.53, .04]]) {
    for (let j = 0; j < rate * .46; j++) {
      const t = j / rate;
      const envelope = (1 - Math.exp(-t / .008)) * Math.exp(-t / (.046 + delay * .05));
      const frequency = 1150 + k * 83;
      const phase = 2 * Math.PI * (frequency * t - 130 * t * t);
      const plip = .065 * gain * envelope * (Math.sin(phase) + .18 * Math.sin(phase * 1.7));
      const index = (Math.floor((drops[k] + delay) * rate) + j) % frames;
      left[index] += plip * (k % 2 ? .65 : 1);
      right[index] += plip * (k % 2 ? 1 : .65);
    }
  }
}
let peak = 0;
for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
const gain = .055 / peak;
const bytes = Buffer.alloc(44 + frames * 4);
bytes.write('RIFF', 0); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write('WAVEfmt ', 8);
bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(2, 22);
bytes.writeUInt32LE(rate, 24); bytes.writeUInt32LE(rate * 4, 28); bytes.writeUInt16LE(4, 32);
bytes.writeUInt16LE(16, 34); bytes.write('data', 36); bytes.writeUInt32LE(frames * 4, 40);
let squares = 0, sum = 0, actualPeak = 0, step = 0;
const rmsWindows = [];
let windowPower = 0;
const previous = [0, 0], first = [0, 0];
for (let i = 0; i < frames; i++) {
  for (let channel = 0; channel < 2; channel++) {
    const v = Math.round((channel ? right : left)[i] * gain * 32767);
    bytes.writeInt16LE(v, 44 + i * 4 + channel * 2);
    const f = v / 32768;
    if (!Number.isFinite(f) || Math.abs(f) >= 1) throw new Error('Invalid PCM');
    sum += f; squares += f * f; windowPower += f * f;
    actualPeak = Math.max(actualPeak, Math.abs(f));
    if (i > 0) step = Math.max(step, Math.abs(v - previous[channel])); else first[channel] = v;
    previous[channel] = v;
  }
  if ((i + 1) % 2205 === 0) { rmsWindows.push(Math.sqrt(windowPower / 4410)); windowPower = 0; }
}
const seam = Math.max(...first.map((v, i) => Math.abs(v - previous[i])));
const rms = Math.sqrt(squares / (frames * 2));
const median = [...rmsWindows].sort((a, b) => a - b)[rmsWindows.length / 2];
const riseDb = 20 * Math.log10(Math.max(...rmsWindows) / median);
if (seam > step || riseDb > 6) throw new Error('Loop seam or transient budget exceeded');
const sha = data => createHash('sha256').update(data).digest('hex');
const round = v => Number(v.toFixed(6));
const manifest = JSON.stringify({
  id: 'glowworm-cave-water-quiet-v2', authorship: 'Original procedural synthesis by Codex for this project; no external samples',
  date: '2026-10-04', file: 'apps/mobile/assets/audio/glowworm-cave-water.wav',
  sourceSha256: sha(await readFile(fileURLToPath(import.meta.url))), sha256: sha(bytes),
  sampleRate: rate, channels: 2, pcmBits: 16, seconds, bytes: bytes.length,
  peakDbFS: round(20 * Math.log10(actualPeak)), rmsDbFS: round(20 * Math.log10(rms)),
  dcOffset: round(sum / (frames * 2)), max50msRiseOverMedianDb: round(riseDb),
  seamStepPcm: seam, maxAdjacentStepPcm: step, dropTimesSeconds: drops,
  evidenceBoundary: 'Waveform metrics only; speaker/microphone feedback and auditory quality require device audition.'
}, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (!(await readFile(target)).equals(bytes) || (await readFile(manifestFile, 'utf8')) !== manifest) throw new Error('Generated audio differs');
  console.log('PASS: cave water export, manifest, loop boundary and transient budget');
} else {
  await writeFile(target, bytes); await writeFile(manifestFile, manifest);
  console.log(`Wrote ${fileURLToPath(target)}; 32 s, stereo, peak ${round(20 * Math.log10(actualPeak))} dBFS`);
}
