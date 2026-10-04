# Wanderfold: fifth owner feedback pass

Issue: https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/117

Branch: `feat/117-wanderfold-mobile-ui`. Baseline: `957a5d0`.
Local commits and continuing in-place iPhone test delivery are authorized;
no push, pull request or merge is permitted.

## Changes and measurement boundary

- Calibrated all 29 unique background/performance files: 28 Chapter 5 scene
  routes (one shared file), the Chapters 1–4 loop and the Napier performance.
  An integrated loudness profile replaces the previous arbitrary per-backend
  levels. The former background gain was 0.25 in 5-1/5-2, 0.23 in 5-4 and 1 in
  ordinary/scenic playback, in addition to differences in source audio.
- The target is -46 LUFS at master volume 100%, preserving approximately the
  preceding Foothills mix. First Snow receives an additional -2 dB listening
  trim. The resulting digital predictions span -48 to -46 LUFS. Master volume
  scales all of them together. The exact source values, old/new gains and
  predictions are recorded in [loudness-comparison.json](loudness-comparison.json).
- Source audio alone does not explain the owner's First Snow report: its
  integrated loudness is 0.39 LU below Foothills. Native routes differ because
  First Snow also uses microphone voice processing. The trim responds to the
  owner's reported listening result; it is not a measured hardware correction.
  No speculative native audio-session changes were made.
- Calibration applies to start/resume, both sides of crossfades and Napier's
  separate performance player. Existing capture loops refresh their volume
  without restarting. Capture background gain is independent of checkpoint
  feedback gain. Music/Sound effects toggles, master mute, pause cancellation
  and suppression of music during 5-4 rescue listening are preserved.
- All **69 runtime WAVs are byte-identical to `957a5d0`**, including twelve
  individual scenic interaction phrases and the Napier duet. There are no
  composition, asset deletion, map, checkpoint or save-schema changes.
- Waipoua's Attempt label now inherits its title's flat white color. The
  [actual ScenicPage capture](waipoua.png) uses production art and fonts.
  It is a software-rendered widget capture, not a physical phone screenshot.

Measurements use FFmpeg's EBU R128 `loudnorm` input values with `dual_mono=true`
for mono material intended for stereo playback, as described in the
[official documentation](https://ffmpeg.org/ffmpeg-filters.html#loudnorm).
No normalization filter is applied to the PCM. The committed JSON contains
measurement-tool version and SHA-256 hashes. The stdlib-only check rejects
stale files/routes/gains, non-finite measurements and amplification above 1.
FFmpeg is required only for intentional remeasurement, not for CI or playback.

## Validation commands

From the repository root, with
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` and
`SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin`:

```sh
python3 scripts/chapter5-feedback/balance-backgrounds.py --measure
python3 scripts/chapter5-feedback/balance-backgrounds.py --check
SCENIC_TRANSITION_CAPTURE_DIR=/tmp/wanderfold-fifth-captures bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m test/gameplay/audio/game_audio_test.dart test/alpine/regional_audio_test.dart test/glowworm/production_capture_test.dart test/scenic/scenic_page_test.dart
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m
VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check
git diff --check
```

- Targeted tests: **19 passed**. Checks cover calibrated crossfade midpoint and
  endpoints, master-volume changes, independent effects, performance seek,
  cancelled playback, all six Alpine regions, existing cave-loop volume
  refresh without restart, and the real Waipoua Attempt text color.
- Static analysis: **No issues found**.
- Full Mobile suite: **1,054 passed, four conditional skips**.
- Root checks: **375 Web, 11 API and 63 Contracts tests passed**, plus seven
  local-service checks, lint/typecheck, production builds and all deterministic
  art/audio/level checks. The existing non-fatal Web bundle-size warning remains.
- `git diff --check`: passed. No dependency or lockfile changes.
- Clean tracked-file export of `fd83557`: the loudness check passed using
  `/usr/bin/python3` and `PATH=/usr/bin:/bin`, with no FFmpeg available. This
  verifies that normal checking needs only the committed files and stdlib.
  Export paths were `scripts/chapter5-feedback/balance-backgrounds.py`,
  `art/audio/chapter5/background-loudness.json`,
  `apps/mobile/lib/gameplay/audio` and `apps/mobile/assets/audio`.

The initial formatting invocation incorrectly passed `dart` to the Flutter
wrapper and exited without edits. Formatting then succeeded with the installed
SDK's `dart format` on the eleven changed Dart files. No checks were disabled.

## Native delivery and rollback

```sh
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
codesign --verify --deep --strict --verbose=2 apps/mobile/build/ios/iphoneos/Runner.app
python3 - <<'PYCODE'
from pathlib import Path
script = Path('docs/evidence/2026-10-04-wanderfold-scene-audio-refinement/audit-native-packages.py')
source = script.read_text().replace('2026-10-04-wanderfold-scene-audio-refinement/native-package-audit.json', '2026-10-04-wanderfold-background-balance/native-package-audit.json')
exec(compile(source, str(script), 'exec'), {'__file__': str(script.resolve())})
PYCODE
xcrun devicectl device install app --device DEVICE_ID apps/mobile/build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device DEVICE_ID nz.ac.auckland.cs734.swaybound
```

Signed iOS Profile and Android Debug builds passed. Strict iOS signature
verification passed with system trust-store access. The reusable previous-pass
package audit was run with only its output path redirected to this evidence
folder. Its [result](native-package-audit.json) confirms 69 current WAVs, three
existing cue PNGs, their manifest and three level documents byte-for-byte in
both packages; all 18 previously retired WAVs remain absent. The iOS AOT and
Android package hashes identify these newly compiled builds.

The Profile app was installed **in place** and successfully launched on the
owner's **iPhone 16 Pro, iOS 26.6.1 (23G83)**. Both device commands returned
`success`. The bundle identity remains `nz.ac.auckland.cs734.swaybound`,
Wanderfold 1.0.0 (1). No uninstall, save clearing or direct save editing occurred.
Android has build/package verification only. Listening at a fixed phone volume,
especially Foothills → First Snow, remains owner acceptance; successful launch
is not physical audio validation.

Use functional local commit `fd83557` for a whole-pass rollback or a focused gain
adjustment to preserve all other scene levels. Audio files/maps are unchanged,
so this pass adds no checkpoint-version migration. Do not reset or clear saves.


Local checkpoints: `fd83557` contains the complete functional change and related
regressions; the following documentation commit records the English guide,
production-widget capture, loudness comparison and native delivery evidence.
No push, pull request or merge occurred.
