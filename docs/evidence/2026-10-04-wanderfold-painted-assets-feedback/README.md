# Wanderfold: third owner feedback pass

Issue: https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/117

Branch: `feat/117-wanderfold-mobile-ui`. Baseline: `fba4dc2`.
The owner permits local commits and continuing in-place iPhone test delivery,
with no push, pull request or merge.

## Scope and evidence boundaries

- Actual generated gouache signs, separate animated latch housings/pins, painted
  operation glyphs, Slide! boards and safety rope. Only the three **v2** sheets
  ship; the first generated set was repainted following owner style rejection.
  [Prompts and references](../../../art/chapter-cues/prompts.md),
  [production details](../../../art/chapter-cues/README.md).
- All four Chapter 5 handover paths audited. 5-1 and 5-2 automatic capture/art
  switches no longer use user pause state. 5-3 Sky Tower story handoff now uses
  its story gate. 5-4 already used a busy gate; strengthened its visible-menu
  regression. Actual pause/background, failure and save recovery remain intact.
- Quieter irregular airy wind, less dense light rain, CC0 crowd cheering only
  in Auckland, no scenic walking/sandboarding sounds, sea-only Te Paki, white
  Sky Tower title/Attempt and the warm transparent sunrise endpoint.
  **Milford Sound is intentionally unchanged**, following owner correction.
- Three superseded WAVs removed: **581,370 bytes**. Exact paths, reasons and
  recovery hashes: [retired-third-pass.json](../../../art/audio/chapter5/retired-third-pass.json).
  Required generation input is retained in `art/audio/chapter5/sources/`.
- Source mixes and peak/RMS comparisons are recorded in
  [third-pass-mix.json](../../../art/audio/chapter5/third-pass-mix.json).
  These measurements do not establish perceived loudness on the phone.

## Visual review

Captured through production painters/widget tests, not concept mockups:

- [Volcanic bridge](volcanic-bridge.png): painted station sign, correctly planted
  hinge hardware, no far-end latch floating over an open gap.
- [Snow bridge locked](snow-bridge-locked.png): final inserted pin and ready sign.
- [Echo and companions](echo.png): matching basalt signs and painted symbols.
- [Slide context](slide.png): the actual compact instruction and matching tilt
  icon; the cave's normal headlamp mask remains enabled in this capture.
- [Painted signs](../../../apps/mobile/assets/art/chapter-cues/cue-signs-v2.png):
  the production sprite sheet includes all four material variants of Slide!.
- [Sunrise](sunrise.png): warm halo without a transparent-black fringe.
- [Climbing safety rope](safety-rope.png): the real climb, clip and jump path,
  with the painted tether attached to its physical piton.
- [Cue-state and rope detail](painted-cues.png): runtime crops, cross/check states
  and fibre tile assembly. This close-up is a painter inspection, not a level.

New sheets add 8 MiB to applicable image packs. The shipped decoded image budgets
are **23.56 MiB village, 27.96 MiB threshold, 31.30 MiB causeway**, still below the
pre-optimization 90/96/66 MiB baselines. Threshold does not load the new cues.
One batched Debug CPU recording reported 1041/242/598 microseconds per painter
frame respectively. It is not comparable phone FPS evidence and does not prove
an improvement; physical Profile frame pacing remains owner acceptance.

## Validation

From the repository root, using Flutter 3.47.2 / Dart 3.13.2 at
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` and Node 24.20.0 at
`SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin`:

```sh
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m
VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test
ALPINE_CAPTURE_DIR=/tmp/wanderfold-painted-alpine-final bash scripts/flutter-tool.sh test --no-pub --concurrency=1 --timeout=2m test/alpine/scene_capture_test.dart test/glowworm/gouache_scene_test.dart test/round_door/scene_capture_test.dart
git diff --check
```

- Static analysis: **No issues found**.
- Complete Mobile suite: **1,048 passed, four conditional skips** (including
  the opt-in painter workload). Scene captures: **10 passed**. Focused tests
  cover the raster state change, retained/reduced-motion latch frame, actual
  climb/clip/jump rope, automatic handovers and explicit pause interruption.
- Root Node checks: **375 Web, 11 API and 63 Contracts tests passed**, plus
  local-service, art, audio, level, lint, typecheck and production-build checks.
  The three new masters and 32 source rectangles pass the art validator.
- Desktop: **38 runtime checks passed**, followed by successful compilation
  and the Chapter 5 JavaScript bridge smoke checks.

The first complete Mobile run caught an old 20-image assertion after adding
three cue sheets; it now expects 23. An unchanged multi-scene renderer hit the
default 30-second test limit; its separate run passed in approximately 32 seconds
and the final complete run used a bounded two-minute allowance. No assertions
were removed. The first default-parallel Node run hit two unchanged Web tests'
five-second limits; the complete two-worker rerun passed without Web edits or
test-timeout changes. Other local CI work was active during verification; the
precise contribution of contention to those timeouts was not measured.

## Native package and iPhone delivery

```sh
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
codesign --verify --deep --strict --verbose=2 apps/mobile/build/ios/iphoneos/Runner.app
python3 docs/evidence/2026-10-04-wanderfold-painted-assets-feedback/audit-native-packages.py
xcrun devicectl device install app --device DEVICE_ID apps/mobile/build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device DEVICE_ID nz.ac.auckland.cs734.swaybound
```

Both final builds and the signature check passed. The package audit verified
**58 current WAVs, three v2 PNGs and the cue manifest** byte-for-byte in both
iOS and Android. None of the **17 retired WAVs** (14 in the previous pass and
three here) remains in either package. Exact source/package hashes are saved in
[native-package-audit.json](native-package-audit.json).

The Profile app was installed **in place** and successfully launched on the
owner's **iPhone 16 Pro, iOS 26.6.1 (23G83)**. Both device commands returned
success. Identity remains `nz.ac.auckland.cs734.swaybound`, Wanderfold 1.0.0 (1).
No uninstall, save clearing or direct save edit occurred. Native installation
and launch do not establish final artwork approval, perceived audio balance,
microphone coexistence or measured phone frame pacing. Android was built and
package-audited; no physical Android playtest is claimed.

## Local rollback checkpoints

- `4da2e3b`: gouache masters/crops, painted cues/rope, scene loading and 5-1/5-2
  automatic handovers, sunrise and Sky Tower presentation.
- `fff73d9`: quieter weather, credited Auckland crowd, sea-only Te Paki, scenic
  movement-sound removal and Sky Tower story handoff.
- The following `chore(assets): retire unused scenic sounds and record delivery`
  commit contains the three retired exports, recovery inventory and evidence.

Revert a selected logical checkpoint for a complete feature rollback; prefer a
focused corrective commit when only one scene needs revision. Revert all three
newest-to-oldest to return to `fba4dc2`. Avoid a broad hard reset that would discard
unrelated uncommitted work. None of these commits has been pushed.
