# Campus comic review corrections

## Artwork milestone

The user requested cohesive comic bodies for the remaining bridges, ferry and
clock bridge while preserving bright teaching/status cues. Two new transparent
atlases were generated with the built-in image generation tool from the existing
production props and ClockTower references. Exact prompts, original paths and
hashes are in `art/campus-comic/production/sources.json`; exported PNG bytes match
the preserved originals. The package now contains 12 masters and 45 regions.

`PaperAtlas.mechanismPart` lets the campus renderer supply body pixels inside the
existing transforms. Other renderers retain their original fallback. Ferry tilt,
lift travel, folding progress, clock rotation, contact geometry, activation marks,
departure/blocked feedback and lock/progress indicators still use the same state.
The clock uses separate rim, hand and hub artwork and still targets 12 (north).

Removed the four expanded cream character draws. The approved original sprites
already contain cyan/magenta registration and a halftone fringe; those pixels,
foot anchors and character scale are preserved.

### Verification

- `python3 scripts/campus-comic/build-art.py --check`: 12 original masters / 45
  regions, byte-identical exports and provenance hashes verified.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub`:
  no issues.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub`:
  **957 passed, 2 opt-in captures skipped**.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_CAMPUS_ART_CAPTURE=<absolute evidence directory> bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_art_test.dart`:
  entry/character captures generated; the added mechanism case initially ran the
  ferry all the way to its berth before asserting motion. After shortening that
  capture interval, the focused case and full suite passed. No simulation fix was
  needed. `mechanisms/` contains before/active states driven by actual fixed-step
  input, not fabricated views. These are automated renders, not phone sensor tests.

Representative captures:

![Clock locked at 12](mechanisms/north-garden-active.png)
![Ferry moving with its control area](mechanisms/sway-channel-active.png)
![Lift moving](mechanisms/windridge-walk-active.png)
![Bridge before locking](mechanisms/prism-crossing-before.png)

Camera retirement is a separate milestone. No push, PR or merge was performed.

## Camera retirement milestone

The user's clarification includes **both colour and brightness**. The former
camera-only 3-3 (`colour-garden`) is removed from the manifest and runtime asset
bundle. Former 3-4 retains `shadow-theatre` as **3-3 · Rhythm Theatre**: both
brightness devices, their doors/channels/links are removed; rhythm, traversal,
hazards and checkpoints remain. 4-1 and 4-4 retain their non-camera lessons.
Chapters 1–4 now contain **14 stages**, with **17 story stages** overall and four
independent experiments. The immutable P0 maps and evidence remain untouched.

`campus_colour_retirement_test.dart` compares every retained tutorial against
P0, permitting only the specified camera dependencies and changed display title.
Eleven retained maps remain byte-identical. Tests also preserve all fifteen old
clear records, Chapter 5 access and an unrelated valid resume. Removed-stage and
changed-map resumes use the existing warning/discard path. No real-phone save
was backed up, seeded, reset or migrated.

The live gameplay camera controller, ROI feature extraction/calibration,
synthetic camera pixels, aiming preview, controls, lesson text and mechanism
execution/painters are removed. The remaining enum/catalogue/packet identities
are compatibility data for reading old maps and history; simulation and shared
snapshot boundaries reject retired components. The Web palette hides them while
old drafts retain removal and undo. This is compatibility work, not a Web art
package. Active playtest fixtures were refreshed and rehashed; the historical
all-component contract fixture remains unchanged.

QR scanning is independent: `qr_capture.dart`, `qr_decoder.dart`,
`qr_scanner_controller.dart`, `qr_scanner_page.dart` and `qr_test.dart` are
unchanged. The camera package and native permission keys remain; the iOS usage
message now describes workshop QR scanning only. The ambient-light sensor lab
is a separate source and remains available on supported hardware.

### Commands and results

Commands ran from the repository root:

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/playtests/qr_test.dart --reporter expanded
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_CAMPUS_ART_CAPTURE=/Users/rione1/.codex/worktrees/576e/project-implementation-journalocracy/docs/evidence/2026-10-02-campus-comic-review bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_art_test.dart
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/node-tool.sh npm run check
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test
python3 scripts/campus-comic/build-art.py --check
git diff --check
```

- Analysis: **no issues**. Mobile: **927 passed, 2 opt-in captures skipped**.
- QR focused suite: **14 passed**, including real fixture-pixel decoding,
  ambiguous/invalid codes, camera startup failure, pending initialization cleanup,
  explicit start/background/return and PIN fallback.
- Opt-in campus captures: **5 passed**; current `screens/` and `stages.json`
  contain fourteen rooms. `mechanisms/` retains real before/active states.
- Root check: **passed** — local-service tests 7, Web tests 355, API tests 11,
  contract tests 63; lint, typecheck, generation checks and production builds
  passed. Vite retains its non-blocking large-chunk warning.
- Desktop: **38 checks passed**, plus compiled JavaScript bridge checks for 20
  bundled V2 maps, 17 supported stations, both vehicles, cavern/alpine/round-door
  input and lifecycle. Both retired camera kinds are explicitly rejected.
- Art: **12 original masters / 45 regions** verified; whitespace check clean.
- The initial retirement pass exposed old stage counts and a shared playtest
  fixture containing retired devices. Counts and the active fixture were fixed.
  A new unused-camera-channel test initially expected a runtime error; the
  existing contract rejects unused channels earlier as `UNUSED_CHANNEL`, and the
  assertion now checks that actual boundary. Final full checks passed.

### iPhone installation

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --release --no-pub
xcrun devicectl device install app --device E5D44812-63A6-5ED8-800B-9E7EF1DB6A3C apps/mobile/build/ios/iphoneos/Runner.app --json-output /tmp/campus-camera-iphone-install.json
xcrun devicectl device process launch --device E5D44812-63A6-5ED8-800B-9E7EF1DB6A3C --terminate-existing nz.ac.auckland.cs734.swaybound --json-output /tmp/campus-camera-iphone-launch.json
```

Signed Release build succeeded (Xcode 25.4 s, app 347.0 MB). In-place installation
and process launch **succeeded on RIO's iPhone 16 Pro**. Inspection of the built
Flutter asset bundle confirmed fourteen tutorials, no retired camera devices or
channels, and no `colour-garden` asset. The installation preserves the existing
app container; no save-reset command was used. Physical gameplay/sensors and
scanning a live workshop QR code still require user testing. Android was not
rebuilt or launched in this correction pass. These automated and process-launch
results are not a claim of completed physical-device acceptance.

Artwork rollback point: **95c0b91**. Camera retirement and its final verification
form the following local commit. Skills remain ignored and untracked. No push,
PR or merge was performed.
