# Chapter 5 soundscape and interaction scores

The owner's fourth iPhone review on 4 October 2026 supersedes earlier weather,
cave-water and generic Interact mixes. There are still 28 named background
routes and 17 checkpoint phrases for hazardous stages. Scenic 5-3 saves silently;
only accepted Interact input emits one scene/action-specific 1.65-second phrase
and one haptic. The twelve action identities and original note sequences are
explicit in the generator and manifest. Repeated input during that action is
silent. The existing Napier duet is unchanged.

Musical scores are original deterministic synthesis by Codex for Wanderfold. Auckland now uses a quiet CC0 crowd-cheering recording, credited in [sources/README.md](sources/README.md), with no sea or traffic mixed in. Editable sources and PCM/hash metrics remain in the repository:

- `scripts/alpine/build-audio.py`: distinct minor-key adventure music in rain/snow scenes (shared `scores.py`), with no rain/wind layer, plus the retained warm fireside melody.
- `scripts/scenic/build-audio.py`: spaced gentle Auckland cheers; Sky Tower piano; Rotorua's relaxing score without a noise bed; Te Paki sea texture only, without sand or a music pad. Napier and Tekapo retain the previous musical terms while reducing only the water layer. The accordion/guitar duet is byte-identical.
- `scripts/chapter5-feedback/build-audio.py`: adventure scores on exposed ridges; unchanged broad summit harmonies/melody; calm cave depths/river phrases with only sparse droplets, no flowing water; twelve distinct accepted-Interact phrases; existing other regional scores. Lantern Feast selects the exact same file as the 5-3 orchard.
- `scripts/round-door/build-audio.py`: existing meadow/ash loops and a two-second lyrical echo answer after successful activation. Approach and mechanism locks are silent.
- `art/glowworm-cavern/p2-audio/generate.mjs`: six softened droplets, sustained harmony and a spacious felt-key melody; no noise source or flowing-water layer. This entrance track also serves the optional meeting cave. Current peak is -26.93 dBFS, RMS -40.39 dBFS and maximum 50 ms RMS rise 5.00 dB; see its own manifest.

```sh
python3 scripts/chapter5-feedback/build-audio.py --check
python3 scripts/alpine/build-audio.py --check
python3 scripts/round-door/build-audio.py --check
bash scripts/node-tool.sh npm run check:chapter-audio
```

New mono exports use 22.05 kHz PCM16 WAV; the original cave remains 44.1 kHz stereo. The Chapter 5 manifest verifies deterministic bytes, finite bounded samples, zero loop boundaries and unique checkpoint/interaction PCM. Napier/Tekapo retain the exact original musical formula; their final mixed PCM necessarily changes with the lower water level.

Alpine ambience now uses the established recording-compatible route during microphone listening, beginning before sound-floor calibration. Music controls this bed independently from Sound effects. Continuous rescue music in 5-4 remains suppressed. Checkpoint phrases and echo answers use preloaded players and never restart capture or change the global context. The checkpoint guard lasts 240 ticks, echo guard 288 ticks (2 s phrase + 400 ms tail), and haptic guard 30 ticks. Motion stays available. Pause/death/disposal cancels output; suppressed pulse sequences cannot later become player claps.

The cleanup inventory in `retired-exports.json` records safely removed superseded runtime WAVs and their recovery hashes. Artwork masters, Web exports, retained surfing/rowing/fireworks cues and story catalogue assets are retained. The third-pass inventory records removal of scenic footsteps and both retired sand exports. `retired-fourth-pass.json` records the generic Interact WAV replaced by the twelve authored phrases. Spike artwork is retained. Automated PCM, injected-player, rendering and native build checks do not establish acoustic isolation, instrument realism, speaker balance or physical frame pacing; those require owner device review.


## Background playback balance (fifth owner pass)

All 28 Chapter 5 background routes, Chapters 1–4's shared loop and the Napier
performance use one calibrated music gain table. Source PCM and composition
remain unchanged, including all twelve scene/action interaction phrases.
`background-loudness.json` records SHA-256 hashes and integrated loudness for
29 unique files. The measurement uses FFmpeg's EBU R128 `loudnorm` input values,
with `dual_mono=true` to compare mono files intended for stereo playback with
existing stereo files. See the [official measurement documentation](https://ffmpeg.org/ffmpeg-filters.html#loudnorm).

The common digital target is -46 LUFS at master volume 100%, close to the former
Foothills mix. First Snow has an additional -2 dB listening trim in response to
the owner's iPhone feedback. Its source alone measures 0.39 LU quieter than
Foothills; the file measurement does **not** explain the reported increase.
Foothills uses an ambient audio session, while First Snow also records through
voice processing. Hardware route behavior and spectral perception are not
measured here. The trim is an initial listening adjustment, not a verified
hardware correction. Review the two scenes at a fixed iPhone volume.

Calibration attenuates the original files, preserves dynamics, and applies at
start/resume, both ends of crossfades, performance playback and existing-loop
volume refresh. The player's master volume scales the result. Capture background
volume is separate from checkpoint/effect volume. Music-off, pause cancellation,
rescue listening suppression and Sound effects behavior are preserved.

```sh
# After intentionally changing any background PCM, remeasure (authoring only):
python3 scripts/chapter5-feedback/balance-backgrounds.py --measure
# CI/fresh checkout: Python stdlib only, no FFmpeg dependency:
python3 scripts/chapter5-feedback/balance-backgrounds.py --check
```

The check rejects changed PCM, missing routes, stale Dart gains, non-finite
measurements and gains above 1. FFmpeg is only needed to update the committed
measurement profile; no new runtime/package dependency is introduced.
