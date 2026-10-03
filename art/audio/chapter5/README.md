# Chapter 5 soundscape and interaction scores

The owner's second iPhone review on 4 October 2026 supersedes the first feedback pass. All 28 regions retain named scene routes. `scripts/chapter5-feedback/build-audio.py` exports twelve 24-second loops and seventeen distinct 1.65-second checkpoint phrases for hazardous 5-1, 5-2 and 5-4. Scenic 5-3 saves progress silently; only accepted Interact input plays the new 320 ms `scenic-interact.wav` and one haptic. Repeated input during an interaction does not replay feedback. Existing save envelopes and map hashes remain compatible.

All scores are original deterministic oscillator/noise synthesis by Codex for Wanderfold, with no samples, recordings, downloads or third-party music. Editable sources and PCM/hash metrics remain in the repository:

- `scripts/alpine/build-audio.py`: rain, wind, and a new warm fireside melody.
- `scripts/scenic/build-audio.py`: Auckland traffic/crowd murmur; Sky Tower piano; Rotorua's relaxing score without a noise bed; granular Te Paki sand with a very distant coast. Napier and Tekapo retain the previous musical terms while reducing only the water layer. The accordion/guitar duet is byte-identical.
- `scripts/chapter5-feedback/build-audio.py`: snowy ridge wind without music pads; broad summit harmonies/melody; quieter cave depths/river; existing other regional scores. Lantern Feast selects the exact same file as the 5-3 orchard.
- `scripts/round-door/build-audio.py`: existing meadow/ash loops and a two-second lyrical echo answer after successful activation. Approach and mechanism locks are silent.
- `art/glowworm-cavern/p2-audio/generate.mjs`: the same six cave droplets and stream structure at a further reduced -31.06 dBFS peak (previously -25.19).

```sh
python3 scripts/chapter5-feedback/build-audio.py --check
python3 scripts/alpine/build-audio.py --check
python3 scripts/round-door/build-audio.py --check
bash scripts/node-tool.sh npm run check:chapter-audio
```

New mono exports use 22.05 kHz PCM16 WAV; the original cave remains 44.1 kHz stereo. The Chapter 5 manifest verifies deterministic bytes, finite bounded samples, zero loop boundaries and unique checkpoint PCM. Napier/Tekapo retain the exact original musical formula; their final mixed PCM necessarily changes with the lower water level.

Alpine ambience now uses the established recording-compatible route during microphone listening, beginning before sound-floor calibration. Music controls this bed independently from Sound effects. Continuous rescue music in 5-4 remains suppressed. Checkpoint phrases and echo answers use preloaded players and never restart capture or change the global context. The checkpoint guard lasts 240 ticks, echo guard 288 ticks (2 s phrase + 400 ms tail), and haptic guard 30 ticks. Motion stays available. Pause/death/disposal cancels output; suppressed pulse sequences cannot later become player claps.

The cleanup inventory in `retired-exports.json` records safely removed superseded runtime WAVs and their recovery hashes. Artwork masters, Web exports, dynamic movement cues and story catalogue assets are retained. Automated PCM, injected-player, rendering and native build checks do not establish acoustic isolation, instrument realism, speaker balance or physical frame pacing; those require owner device review.
