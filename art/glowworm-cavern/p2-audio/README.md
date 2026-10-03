# Peaceful cave music and droplets

The fourth owner review on 4 October 2026 replaces all continuous water with
soft sustained harmony, a spacious felt-key melody and six light droplets in
this 32-second stereo loop. It serves both the cave entrance and the optional
meeting cave. Depths and ferry use the corresponding calm tracks in the
[Chapter 5 soundscape routes](../../audio/chapter5/README.md), also without a
flowing-water layer. The Music setting controls cave backgrounds independently
from Sound effects.

`generate.mjs` contains the full deterministic score and synthesis. No recordings,
external samples or downloaded audio are used. The existing legacy export name
`apps/mobile/assets/audio/glowworm-cave-water.wav` is retained for route and
prototype compatibility; its content is now music and droplets only.

```sh
bash scripts/node-tool.sh node art/glowworm-cavern/p2-audio/generate.mjs
bash scripts/node-tool.sh node art/glowworm-cavern/p2-audio/generate.mjs --check
```

The manifest records source/export hashes, 44.1 kHz stereo PCM16, zero loop seam,
peak **-26.93 dBFS**, RMS **-40.39 dBFS**, and maximum 50 ms RMS rise over the
median **5.00 dB**. The existing 6 dB transient budget is preserved; softened
droplets meet it without changing the validation limit. These are waveform
metrics, not microphone false-trigger or perceived-loudness measurements.

The original 28 September water-only audition and its owner-reported speaker
coexistence acceptance remain historical [P2 evidence](../../../docs/evidence/2026-09-28-glowworm-p2/README.md).
They do not establish acceptance of this revised score. Listen on the iPhone
with Music enabled at the usual volume, checking both quiet listening and
ordinary short player sounds while moving/tilting. Native installation and
injected-player checks do not substitute for this acoustic review.
