# Glowworm sign, ferry feedback and Android stage handoff

Owner follow-up to Issues #130 / #117 and draft PR #142, tested against the
existing branch after runtime `339487f` (documentation head `1882fdc`).

## Changes and reproduction

- Remove only Glowworm Depths `spikeUp-39` at tile (82, 23), overlapping the
  first Slide sign. The generated map preserves every other entity, terrain,
  trigger and artwork asset. The native-input matrix covers all six Slide areas
  on iOS/Android in both landscape orientations, plus entry from the removed
  stone position at the Depths sign; every traversal completes without death. Extend the exact checkpoint migration to the three
  documented prior stage hashes. All six rests and all four ferry anchors retain
  their state; unknown revisions, missing removed rows and malformed surviving
  state still fail validation. See [ADR 0002](../../adr/0002-compose-the-official-glowworm-stage-from-v2-sections.md).
- Ferry shore walking previously discarded the events returned by the ordinary
  movement simulation. Return those events so the controller delivers jump and
  landing haptics after disembarking. The three new tests failed before the fix
  (no haptic calls), then passed for natural arrival, Skip and restored arrival.
  Recording configuration, strength, mute preferences and acoustic guards stay
  unchanged.
- The owner narrowed the Android error to **complete 5-1 → Next → 5-2**.
  Route replacement creates the next native sensor listener before the old
  route finishes disposing. Independent subscriptions to the same EventChannel
  let the old cancel detach the new listener; old Stop calls could also stop
  the new capture. The channel regression reproduced the exact message
  `tiltX: Sensor operation failed. Stop and start again.` before the fix.
  Android now shares the native event subscription, lets only the current owner
  stop collection, and uses distinct wire session IDs to reject late packets
  before mapping them to each caller's local ID. Tests cover both teardown
  orders, late packets, final release/reopen and unchanged iOS calls. iOS does
  not enter the new branch; its native source and recorder configuration are
  unchanged.

## Validation

Flutter 3.47.2 / Dart 3.13.2; Node 24.20.0 / npm 11.19.0. Commands below ran from
repository root unless indicated, with
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` and
`SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin`.

| Command | Result |
| --- | --- |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. |
| From `packages/swaybound_sensors`: `flutter pub get --offline`, then `dart analyze lib` | Offline analysis cache initialized; no issues. No tracked dependency/lockfile change. |
| `bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m` | 1,315 passed; four existing opt-in skips. |
| `VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check` | Passed: asset/audio consistency, lint, types, build; 777 Web, 36 API, 76 Contracts, seven local-service tests. Existing Vite chunk-size advisory only. |
| `bash scripts/build-desktop-playtest.sh --test` | 50 shared-runtime checks and compiled JavaScript bridge checks passed. |
| `GLOWWORM_CAPTURE_DIR=/tmp/wanderfold-depths-sign-captures bash scripts/flutter-tool.sh test --no-pub test/glowworm/gouache_scene_test.dart --plain-name 'production atlases decode'` | Passed; production render inspected below. |
| `bash scripts/flutter-tool.sh build apk --profile --target-platform android-arm64 --no-pub` | Profile APK built successfully (785.1 MB). |
| `bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart` | Signed Profile app built successfully (788.0 MB). |
| `bash scripts/flutter-tool.sh test --no-pub test/glowworm/cave_slide_native_test.dart test/glowworm/terrain_layout_test.dart` | Nine passed; includes the removed-stone approach and both landscape orientations on each platform. |
| From `apps/mobile/android`: `JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home' ./gradlew :swaybound_sensors:testDebugUnitTest --console=plain` | Successful up-to-date target; unchanged native reports contain two passing tests. |
| `git diff --check` | Passed. |

The initial full suite exposed an older placement assertion that still required
stone x=82. It now explicitly verifies that this removed entity is absent while
retaining checks for the remaining stones.

## Visible result

Production `GouacheScene`, current map, normal cave lighting with six seconds of
headlamp illumination; test-owned traveller placement beside the sign. This is
an automated Flutter render, not a physical-device screenshot.

![Glowworm Depths Slide sign with its overlapping spike removed](depths-slide-sign.png)

## Device boundary and review status

The pre-fix Android process log did not retain the original exception. The
matching failure above was reproduced through the real Dart capture/session
adapters with simulated native method and event channels, not a fresh phone
reproduction. Actual haptic sensation and repeated physical 5-1 → 5-2 handoffs
still require owner testing. This report does not claim to resolve the separate
Android 2-3 unsolicited pause investigation.

This follow-up has not yet been installed. The previously installed runtime is
`339487f`. No device saves were edited. The existing PR remains a draft with its
previously documented main conflicts; this work does not merge main or rewrite
published history.
