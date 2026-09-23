// Regenerate with the repository's pinned Node. No audio package is needed.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { cues, sampleRate } from './source.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const check = process.argv.includes('--check');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const outputs = new Map();
const round = value => Number(value.toFixed(9));
const db = value => round(20 * Math.log10(value));

function render(cue) {
  const frames = Math.round(cue.seconds * sampleRate);
  const samples = new Float64Array(frames * cue.channels);
  let rawPeak = 0;
  for (let frame = 0; frame < frames; frame++) {
    for (let channel = 0; channel < cue.channels; channel++) {
      // Finite cues include both zero endpoints. Loops exclude the repeated endpoint.
      const t = cue.loop ? frame / sampleRate : frame * cue.seconds / (frames - 1);
      const value = cue.sample(t, channel);
      if (!Number.isFinite(value)) throw new Error(`Non-finite sample: ${cue.id}`);
      samples[frame * cue.channels + channel] = value;
      rawPeak = Math.max(rawPeak, Math.abs(value));
    }
  }
  if (rawPeak === 0 || cue.peak > .25) throw new Error(`Invalid output peak: ${cue.id}`);
  const gain = cue.peak / rawPeak;
  const pcm = new Int16Array(samples.length);
  let peak = 0, square = 0, sum = 0, step = 0;
  for (let i = 0; i < samples.length; i++) {
    pcm[i] = Math.round(samples[i] * gain * 32767);
    const value = pcm[i] / 32768;
    peak = Math.max(peak, Math.abs(value)); square += value * value; sum += value;
    if (i >= cue.channels) step = Math.max(step, Math.abs(pcm[i] - pcm[i - cue.channels]) / 32768);
  }
  const boundary = Array.from({ length: cue.channels }, (_, channel) => {
    const first = pcm[channel], next = pcm[channel + cue.channels];
    const last = pcm[(frames - 1) * cue.channels + channel];
    const previous = pcm[(frames - 2) * cue.channels + channel];
    const closing = Math.round(cue.sample(cue.seconds, channel) * gain * 32767);
    return {
      firstPcm: first, lastPcm: last, periodicClosingPcm: closing,
      seamStep: round(Math.abs(first - last) / 32768),
      seamSlopeChange: round(Math.abs((next - first) - (last - previous)) / 32768),
    };
  });
  if (cue.loop) {
    if (boundary.some(b => b.firstPcm !== b.periodicClosingPcm || b.seamStep > .003 || b.seamSlopeChange > .0005)) {
      throw new Error(`Loop seam outside limits: ${cue.id} ${JSON.stringify(boundary)}`);
    }
  } else if (boundary.some(b => b.firstPcm !== 0 || b.lastPcm !== 0)) {
    throw new Error(`Sound must start and end at zero: ${cue.id}`);
  }
  if (step > .025 || peak >= .25 || Math.abs(sum / samples.length) > .001) {
    throw new Error(`Sound exceeds level, step or DC limits: ${cue.id}`);
  }
  const bytes = Buffer.alloc(44 + pcm.byteLength);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(cue.channels, 22);
  bytes.writeUInt32LE(sampleRate, 24); bytes.writeUInt32LE(sampleRate * cue.channels * 2, 28);
  bytes.writeUInt16LE(cue.channels * 2, 32); bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(pcm.byteLength, 40);
  for (let i = 0; i < pcm.length; i++) bytes.writeInt16LE(pcm[i], 44 + i * 2);
  return { bytes, metrics: {
    frames, durationSeconds: round(frames / sampleRate), channels: cue.channels,
    peak: round(peak), peakDbfs: db(peak), rms: round(Math.sqrt(square / samples.length)),
    rmsDbfs: db(Math.sqrt(square / samples.length)), dcOffset: round(sum / samples.length),
    maxAdjacentStep: round(step), boundary,
  } };
}

const manifest = {
  version: 1, sampleRate, bitsPerSample: 16, encoding: 'RIFF/WAVE linear PCM signed little-endian',
  sourceSha256: hash(await readFile(resolve(here, 'source.mjs'))),
  generatorSha256: hash(await readFile(fileURLToPath(import.meta.url))),
  provenance: 'Original Codex-authored oscillator score for the user-authorized Swaybound project. No third-party samples, recordings, external music, downloaded audio or generated-media model output.',
  transform: 'Analytic sine partials, fixed-seed texture oscillators, smooth envelopes, per-cue peak scaling, PCM16 quantization. Ambient frequencies and modulation use whole cycles in sixteen seconds.',
  cues: {},
};
for (const cue of cues) {
  const { bytes, metrics } = render(cue);
  const mobileAsset = `apps/mobile/assets/audio/${cue.id}.wav`;
  const webPreview = `apps/web/public/audio/${cue.id}.wav`;
  outputs.set(mobileAsset, bytes); outputs.set(webPreview, bytes);
  manifest.cues[cue.id] = {
    title: cue.title, description: cue.description, loop: cue.loop === true,
    ...metrics, bytes: bytes.length, sha256: hash(bytes), mobileAsset, webPreview,
  };
}
outputs.set('art/audio/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
const rows = cues.map(cue => `<article><h2>${cue.title}</h2><p>${cue.description}</p><p class="meta">${cue.id} · ${cue.seconds} s · ${manifest.cues[cue.id].peakDbfs.toFixed(1)} dBFS peak${cue.loop ? ' · loop' : ''}</p><audio controls preload="none"${cue.loop ? ' loop' : ''} src="${cue.id}.wav"></audio></article>`).join('\n');
outputs.set('apps/web/public/audio/index.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Swaybound original audio</title>
<style>body{background:#F0E8D9;color:#173E48;font:18px system-ui;max-width:760px;margin:48px auto;padding:0 24px}h1{font-size:32px}h2{font-size:21px;margin-bottom:8px}article{border-top:1px solid #CDBBA6;padding:20px 0}p{line-height:1.5}audio{width:100%;max-width:440px}.meta{font-size:14px}button{font:inherit;padding:8px 16px;border:1px solid #173E48;border-radius:6px;background:#FFF4B7;color:#173E48}</style></head>
<body><h1>Swaybound · Original audio</h1><p>Soft folded-paper feedback and a sixteen-second music loop. Start any preview yourself; only one plays at a time.</p><button type="button" id="stop">Stop all previews</button>${rows}
<script>const players=[...document.querySelectorAll('audio')];for(const current of players){current.volume=.7;current.addEventListener('play',()=>{for(const other of players)if(other!==current){other.pause();other.currentTime=0}})}document.querySelector('#stop').addEventListener('click',()=>{for(const player of players){player.pause();player.currentTime=0}});document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const player of players)player.pause()});</script></body></html>
`);
for (const [name, content] of outputs) {
  const path = resolve(root, name), expected = Buffer.from(content);
  if (check) {
    if (!(await readFile(path)).equals(expected)) throw new Error(`Audio asset drift: ${name}`);
  } else { await mkdir(dirname(path), { recursive: true }); await writeFile(path, expected); }
}
console.log(`${check ? 'Verified' : 'Generated'} ${cues.length} original cues, ${outputs.size} files.`);
for (const [id, cue] of Object.entries(manifest.cues)) console.log(`${id}: ${cue.durationSeconds}s, ${cue.peakDbfs.toFixed(1)} dBFS peak, ${cue.rmsDbfs.toFixed(1)} dBFS RMS${cue.loop ? ', periodic seam checked' : ', zero endpoints'}`);
