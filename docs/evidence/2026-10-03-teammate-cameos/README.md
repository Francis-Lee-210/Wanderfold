# Teammate cameo verification — 2026-10-03

These captures use the production Flutter painters with actual decoded assets,
rendered by desktop `flutter test`. They are automated scene evidence, not a
recording of a human playthrough or a physical-device performance measurement.
Scene entry is selected through the existing inspector; orchard motion thereafter
uses normal rightward input. Banquet captures select the feast/gift timestamps.

## Visible evidence

| Scene | Phone aspect (874 × 402) | Wide (1280 × 720) |
| --- | --- | --- |
| Meeting room | [Meeting](meeting-874.png) | [Meeting](meeting-1280.png) |
| Banquet | [Banquet](banquet-874.png) | [Banquet](banquet-1280.png) |
| Brush gift | [Gift closeup](brush-gift-874.png) | Rendered and checked by the capture test |
| Orchard | [Arrival](orchard-entry-874.png), [greeting](orchard-greeting-874.png), [departure](orchard-departed-874.png) | Rendered and checked by the capture test |

[Orchard farewell animation](orchard-farewell.mp4): 6.2 seconds, 20 fps,
generated from consecutive fixed-step Flutter scene captures, with no audio.
All four encounters, left exits and the traveller's rightward route are visible.

## Commands and results

Environment: Flutter 3.47.2, Dart 3.13.2, Node 24.20.0, npm 11.19.0, Python 3,
Pillow 12.2.0. No dependency or lockfile versions changed.

From `apps/mobile`, using `/Users/rione1/flutter/bin/flutter`:

| Command | Result |
| --- | --- |
| `flutter pub get` | Passed; existing locked dependencies resolved |
| `flutter analyze --no-pub` | Passed; no issues |
| `flutter test --no-pub` | 988 passed, 3 existing opt-in/platform skips |
| `flutter test --no-pub test/campaign/campaign_widget_test.dart test/scenic/scenic_run_test.dart` | 19 passed, including actual 5-3 completion → 5-4 unlock |
| `flutter test --no-pub test/easter_eggs test/scenic/scenic_run_test.dart` with capture variables below | 20 passed after final crop/layout and lint cleanup |
| `flutter test --no-pub test/easter_eggs test/scenic/scenic_run_test.dart test/campaign/campaign_widget_test.dart test/round_door/route_test.dart` | Final focused verification: 28 passed |

The three skips are the Web-only station assertion, opt-in campus baseline
capture and private diagnostic-file compatibility check. They are not new
disabled cameo tests. Initial checks exposed a floating-point distance bound,
an already-touched goal losing its completion event, and control-flow lint
warnings; all were corrected and the relevant checks rerun successfully.

From the repository root, with the pinned Node binary on PATH:

| Command | Result |
| --- | --- |
| `npm ci --ignore-scripts` | Passed; installed the lockfile graph without changing it |
| `SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin npm run check` | Passed; generated art, lint, types, tests and builds; Web 355, API 11, contracts 63, local service helpers 7 |
| `SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run test:desktop-playtest --workspace @journalocracy/web` | Passed; 38 runtime checks and compiled JavaScript bridge scenarios |
| `node --test .github/scripts/ci-scope.test.mjs` | 53 passed |
| `python3 scripts/easter-eggs/build-art.py --check` | Passed; 8 unchanged images, 52 measured sprites, prompt/reference hashes |
| `git diff --check` | Passed |

An isolated `git archive` export of the committed cameo sources, exporter,
runtime pack and referenced cavern style painting also passed `build-art.py
--check`. It uses no image from the generator's local output folder or private
reference photographs. This checks tracked-file asset reproducibility, not a
fresh native toolchain installation. No remote CI was triggered.

## Reproduce captures

Choose new output directories so older frames cannot enter a new recording:

```bash
cd apps/mobile
CAMEO_CAPTURE_DIR=/tmp/cameo-review-stills \
CAMEO_MOTION_DIR=/tmp/cameo-review-motion \
flutter test --no-pub test/easter_eggs/scene_capture_test.dart

ffmpeg -framerate 20 -i /tmp/cameo-review-motion/%04d.png \
  -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart -an \
  /tmp/cameo-review.mp4
```

Coverage includes four spaced one-time greetings and complete off-screen exits;
ordinary and early-goal completion; paused/resumed greeting state; departed and
legacy saves; repeatable cavern entry, indefinite waiting, right return and
checkpoint recovery; capture reconfiguration; valid crop bounds; exact Pebble
bytes; missing/colliding additional packs; deferred loading; banquet/gift rendering;
the existing complete scenic and round-door route tests.

Remaining: physical iPhone/Android performance, native microphone/motion
calibration after room return, touch comfort, and the user's final judgement of
character scale and animation. These have not been claimed as passed.
