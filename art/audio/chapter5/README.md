# Chapter 5 soundscape and checkpoint scores

The owner's 4 October 2026 iPhone review requires scene-appropriate ambience and checkpoint music. `scripts/chapter5-feedback/build-audio.py` is the editable original score and route source. It exports twelve quiet 24-second regional soundscapes and twenty-eight 1.65-second checkpoint melodies, plus the Dart routing table and PCM/hash manifest. All synthesis uses standard-library Python: deterministic filtered noise, oscillator partials, pitch-shaped birds/drops and original short note sequences. There are no third-party samples, recordings, downloaded music or external sound generators. Codex authored the scores for Wanderfold under the owner's request.

All 28 Chapter 5 regions select a named bundled loop and a distinct checkpoint melody. Explicit four-note scores choose a register, melodic direction and soft/plucked/bell timbre for each scene; the exporter rejects identical checkpoint PCM. `checkpointScores` in the manifest records the notes and timbres. This replaces the initial six-variant formula, which accidentally repeated some cues across unrelated regions. Existing dedicated alpine rain/wind/shelter, scenic coast/geothermal/city/night, round-door meadow/ash/feast and the accordion/guitar duet stay byte-identical. Waipoua is birds and leaf air without a musical pad. The orchard, portal, volcanic crossing, rescue, return, upper mountain, cliff and sunrise receive distinct treatments. The existing cave water source retains its six droplets but reduces broadband rushing water; its new peak is -25.19 dBFS and RMS -38.44 dBFS.

```sh
python3 scripts/chapter5-feedback/build-audio.py
python3 scripts/chapter5-feedback/build-audio.py --check
bash scripts/node-tool.sh node art/glowworm-cavern/p2-audio/generate.mjs --check
bash scripts/node-tool.sh npm run check:chapter-audio
```

New exports are 22.05 kHz mono PCM16 RIFF/WAVE. Generated boundary samples are zero; peaks stay below 0.2 full scale. `manifest.json` records actual duration, SHA-256, peak, RMS and seam data. The original cave remains 44.1 kHz stereo under its existing generator. Ordinary chapter 1–4 music/effects and all level/stage hashes are untouched.

Pause, native focus loss, Settings, restarts and disposal stop output through the existing awaited owner. Alpine and round-door continuous music remains suppressed during native microphone listening. One bounded checkpoint exception uses a preloaded player on the same recording route: it only seeks/resumes, without restarting capture or switching global context. A 240-tick guard rejects that melody's onset and acoustic/queued tail; fresh voice returns after the guard. Haptic pulses have a separate short 30-tick guard. Motion remains available, and stale suppressed pulses cannot become later echo triggers. Music/effect switches and volume remain authoritative.

PCM/export checks, injected-player/guard tests and native build/start evidence do not prove speaker balance, real acoustic isolation or subjective music quality. Those remain owner iPhone audition checks.
