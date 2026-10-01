# Campus comic integration verification

Date: 2026-10-02. Local feature branch only. No push, PR or merge.

This is historical milestone evidence. The later [review corrections](../2026-10-02-campus-comic-review/README.md) supersede its fifteen-stage count, retained brightness gameplay, mechanism art and character outline.

## Art integration milestone

All fifteen official tutorial stages use the approved campus comic direction.
The character uses C01-A v4, a 56-world-unit reference height (13% of the reference
viewport), measured foot anchors, and the selected halftone silhouette edge.
Hiwa includes the English and Māori signs. North Garden uses a clock whose
12 o'clock target retains the existing north-heading input and lock rules.

`CampusAppearance` is passed only through the official campaign entry. The
adapter reuses `LevelPaperScene`, state-driven mechanism painting and Chapter 5's
`GouacheAssets` loader. It adds texture cropping, world-scale tiling, character
pose selection and single, aspect-preserving landmark panoramas. Simulation and
movement code are unchanged. Public levels, experiments and Chapter 5 keep their
existing rendering paths. No Web editor art package was added.

At this milestone all fifteen map files are byte-identical to the immutable
[P0 baseline](../2026-10-02-campus-comic-baseline/README.md), including hashes,
terrain, entities, links and channels. Colour removal is a separate milestone.

### Commands and results

Commands run from the repository root with Flutter 3.47.2 / Dart 3.13.2:

```sh
python3 scripts/campus-comic/build-art.py --check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_CAMPUS_ART_CAPTURE=../../art/campus-comic/production/review/p2 bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_art_test.dart --reporter expanded
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/campaign/campaign_layout_test.dart test/campaign/campaign_widget_test.dart --reporter expanded
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded
```

- Export validation: 10 original masters / 38 named regions, all hashes valid.
- Analysis: no issues.
- Art tests: 4 passed, including actual image decoding, alpha checks and all
  fifteen entry screens at 844 × 390 with safe-area insets.
- Campaign route/layout widgets: 8 passed. Tests wait for asset loading before
  exercising checkpoint navigation and provide test-only native plugin stubs.
- Complete Mobile suite: 951 passed, 2 opt-in captures skipped.
- All fifteen map bytes match P0, checked against its stored SHA-256 values.

[Review gallery](../../../art/campus-comic/production/review/index.html) includes
the original-atlas animation viewer and real widget screenshots in `p2/`.
Automated inputs and simulated safe areas do not prove physical-device sensor
behaviour, performance or comfort. iOS/Android build and final route evidence
will be recorded below after the separate colour-removal change. The user waived
real-phone save backup; no real-phone save was accessed.

Raw command logs are local ignored files alongside this record. The commands,
counts and committed screenshots are the portable verification evidence.

## Colour retirement milestone

3-3 is now Campus Walk, 4-1 is Campus Lift, and 4-4 retains lift, prism and rhythm.
The four colour lenses, four dependent colour gates, hue channels and their
links have been removed. All other entity records, terrain, tracks and settings
are unchanged. The [map delta](map-delta.json) records before/after hashes and
removed IDs. Twelve of fifteen maps remain byte-identical to P0. North Garden's
guide now explains 12 (north) without changing its map hash.

The new delta tests compare every retained field against P0, complete Campus
Walk with movement only, cold-resume at its checkpoints, and load old saves.
All fifteen old clears survive; only the three changed maps' resumes are dropped
with the existing start-again warning. An unchanged Windridge resume survives.
Legacy colour input rejection/acceptance tests still run against the frozen
Colour Garden, protecting public content support. Shadow Theatre's brightness
channel and complete route remain covered.

Additional commands and results:

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_colour_retirement_test.dart test/campaign/homeward_light_test.dart test/campaign/echo_theatre_test.dart test/campaign/checkpoint_resume_test.dart --reporter expanded
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh npm ci
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh npm run build --workspace @journalocracy/contracts
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh node scripts/generate-campaign-levels.mjs --check
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/node-tool.sh npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded
git diff --check
```

- Focused colour/routes/resume suite: 50 passed.
- Reproducible authored maps: all eight generated maps and manifest verified.
- Root `npm run check`: passed local-service, art, Chapter 5, lint, typecheck,
  test and build checks; Web 353 tests and API 8 tests passed, contracts passed.
- Desktop runtime: passed 21 map comparisons, 19 mechanism stations, two live
  vehicles, compiled movement/lifecycle, and all three Chapter 5 routes.
- Mobile analysis: no issues. Complete suite: **956 passed, 2 opt-in skipped**.
- Asset hash/export verification and `git diff --check`: passed.

The final art capture used the same art test command with output directory
`../../art/campus-comic/production/review/final`; it passed and produced all fifteen
screens. The review gallery now points to these final screens and hashes. P2
screens remain as the pre-colour-removal art checkpoint. Gallery was opened in
the in-app browser: character motion, image loading and console errors checked
(none). This browser viewer is for art review, not a second game runtime.

Local rollback milestones so far: `76a01a8` approved concept record, `47551f2`
production masters/atlas, `68ae6c6` runtime art integration with original maps.
`02c6781` records colour retirement independently. Use individual reverts
or inspect a commit in a separate worktree; avoid discarding later unrelated work.

## Native build and launch checks

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub
xcrun simctl install 08CFE468-074B-454F-89EF-B5789C15E585 apps/mobile/build/ios/iphonesimulator/Runner.app
xcrun simctl launch 08CFE468-074B-454F-89EF-B5789C15E585 nz.ac.auckland.cs734.swaybound
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build apk --debug --no-pub
```

- iOS build: passed (Xcode build 77.5 seconds). iPhone 17 Pro / iOS 26.5
  simulator launched the full app. Opened the official journey and Firstlight
  Quay, checked the comic scene, pause/continue, leave confirmation and return
  to the journey. The initial launch compiled shaders before the first screen.
- North Garden and Campus Lift also loaded through the official menu. A copy
  of P0's synthetic fifteen-clears fixture enabled these entries; the simulator's
  preceding progress files were preserved and restored afterwards. Updated
  stages still displayed as cleared. This was not a manual full playthrough.
- [Native captures and orientation-aware viewer](ios-simulator/index.html)
  show the courtyard, clock bridge and Hiwa bilingual sign. Original simulator
  PNGs remain unmodified; the viewer rotates the hardware buffer with CSS.
- Android debug APK: passed (`assembleDebug`, 315.5 seconds). Local output:
  `apps/mobile/build/app/outputs/flutter-apk/app-debug.apk`, approximately 459 MiB,
  SHA-256 `e976d4e6308cb0c5af7e79e8d17c5216e932c4402fe52d4a413e75d600c86bf6`.
  The existing SDK accepted platform 35 under its already-installed licence.
  No Android device/AVD is configured, so Android launch remains unverified.
- Android created a local `.kotlin/` build cache; it is now ignored alongside
  `.gradle/`. Binaries, caches, skills and installer metadata are not committed.

Remaining acceptance: user review of the artwork and full iPhone play;
real camera/microphone/heading/tilt comfort; release/profile loading, memory and
frame timings on physical devices; Android launch/device behaviour. No real-phone
save was read, copied or overwritten. No Web editor, Chapter 5 content or CG
implementation was added. These open device checks are not represented as passes.
