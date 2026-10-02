# Scenic journey verification

2026-10-02, macOS, Flutter 3.47.2 / Dart 3.13.2, Node 24.20.0 / npm 11.19.0. Related: [implementation](../../SWAYBOUND_SCENIC_IMPLEMENTATION.md), [design guide](../../SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md), Issue #91.

This record separates automated checks, diagnostic rendering, browser inspection and unperformed physical-device acceptance.

## Commands and results

Commands run from the repository root with:

```bash
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
export SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin
```

| Command | Result |
| --- | --- |
| `python3 scripts/scenic/build-art.py --check` | PASS: 27 byte-identical masters, 123 sprites, prompt/reference hashes, source dimensions and transparent atlases. |
| `python3 scripts/scenic/build-audio.py --check` | PASS: ten deterministic original loops and four movement cues. |
| `bash scripts/node-tool.sh node scripts/scenic/build-level.mjs --check` | PASS: ten bounded ordinary V2 documents and campaign identity. |
| `bash scripts/flutter-tool.sh analyze` | PASS: no issues. |
| `bash scripts/flutter-tool.sh test test/scenic test/gameplay/audio test/campaign` | PASS: 185 tests before the final contact/curtain pass. |
| `bash scripts/flutter-tool.sh test test/scenic` with motion capture variables below | PASS: 13 tests, including actual production artwork and 630 motion frames. |
| `bash scripts/flutter-tool.sh test --concurrency=2` | PASS: 963 tests, one existing skip; no assertion or timeout failures. |
| `bash scripts/node-tool.sh npm run check` | Asset checks, lint, typecheck, 7 service tests, 8 API tests and 63 contract tests passed. Default-concurrency Web tests hit the existing 5-second timeout; the script therefore stopped before its build step. |
| `bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- --maxWorkers=2` | PASS: 49 files, 353 tests, unchanged 5-second test timeout. |
| `bash scripts/node-tool.sh npm run build` | PASS: Web, API and contracts production builds, run separately after the timed-out aggregate command. |
| `bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test` | PASS: 38 runtime checks and compiled JavaScript bridge checks, including prior Chapter 5 stages. |
| `bash scripts/scenic/build-preview.sh` | PASS: isolated browser Profile build; normal mobile platform configuration unchanged. |
| `bash scripts/flutter-tool.sh build ios --profile --no-codesign --target lib/main.dart` | PASS: normal app, unsigned iOS Profile compilation. No device install or measured device run is claimed. |

The complete mobile suite subsequently passed at concurrency 2, including the original round-door capture, without changing its 30-second limit. The first broad run overlapped native compilation, PNG motion export, Flutter tests and Node checks. The old round-door screenshot test exceeded its 30-second timeout; teardown then produced a disposed-image assertion. Three Web tests initially timed out; a later default-concurrency run narrowed this to the pre-existing dense-boundary fixture. Bounded-concurrency verification preserves test assertions and timeout limits. No unrelated Web implementation or test was changed.

## Behaviour coverage

- The deterministic full route uses directional input, boards and disembarks all three transports, commits all ten scene views, incurs zero deaths and only completes at the hill exit. Travel is longer than 500 seconds before optional moments; this is simulation evidence, not a human playtime measurement.
- Idle, reverse and jumping at safe boundaries cannot enter a hazard. Maps reject unsafe terrain/entity changes.
- Pause freezes vehicle travel, optional moments and loading curtains. A late decoded scene cannot resume or replace the paused world. Restart and disposal reject stale decode callbacks.
- Loading failure retains the last committed scene, provides retry and stays paused. Failed writes are reported and serialized. Audio-stop failure still pauses and writes the checkpoint.
- Schema 1/2 legacy access, resume-only validation, invalid unrelated resumes, fresh unlock order, exact old round-door hash and damaged two-slot recovery are covered. No new 5-3 completion is fabricated.
- The normal campaign opens ScenicPage, saves and returns to the journey. 844×390, 667×375 and 1194×834 widget layouts cover keyboard movement, background pause, explicit resume and cleared held input. Continuing from pause may briefly decelerate prior momentum; a held direction is not revived.
- Real decoded production assets render every region and opaque loading cover. Decoded images for one region remain below the 48 MiB test budget; transition prefetch may temporarily retain two regions. This is an image allocation bound, not total device memory profiling.

## Visual evidence

These PNGs are direct `ScenicScene` renders, not concept art or edited screenshots. They cover the head-direction correction, water contact, sea reveal, supported lookout and preserved Auckland compositions. The user still owns the final aesthetic and gameplay acceptance.

![Forest](forest.png)
![Dune before the sea reveal](dunes.png)
![Sea reveal](dunes-sea-reveal.png)
![Surfing](beach.png)
![Rowing](milford.png)
![Queenstown lookout](queenstown-moment.png)
![Milford supported lookout](milford-moment.png)
![Tekapo](tekapo.png)
![Auckland terrace and people retained](street.png)
![Enclosed observation deck](tower.png)
![Opaque wave cover](beach-cover.png)

[42-second motion inspection](scenic-motion-review.mp4): scripted traversal excerpts of all ten views with real animation frames and covers, 15 fps, 1280×720. Captured during the final contact review, before the last decorative mist/star/confetti curtain detail pass. It does not represent a complete player run, touch usability, audio review or native frame-rate measurement.

To reproduce a current capture (allow several minutes for PNG export):

```bash
SCENIC_CAPTURE_DIR="$PWD/.tmp/scenic-scenes" \
SCENIC_MOTION_DIR="$PWD/.tmp/scenic-motion" \
bash scripts/flutter-tool.sh test test/scenic/scene_capture_test.dart
ffmpeg -framerate 15 -i .tmp/scenic-motion/%05d.png \
  -c:v libx264 -pix_fmt yuv420p -crf 23 -movflags +faststart \
  .tmp/scenic-motion-review.mp4
```

The final isolated browser Profile preview was reloaded after rebuilding, and its real forest scene, paper pause menu, fixed Continue footer, readable HUD and controls were inspected. It is left paused for the user. The following is a browser screenshot; the earlier PNGs are painter captures.

![Final browser Profile preview](browser-forest.jpg)

## Outstanding acceptance

No physical iPhone/Android full playthrough, frame-time/thermal/memory trace or listening test is claimed. The unsigned native build proves compilation only. User testing should concentrate on boarding/landing, moment contact, regional pacing, image framing, sound balance, interruption/relaunch, and the final handoff to 5-4. The editor and three standalone narrative CG sequences are outside this delivery.
