# Approved mechanism revision

Implemented M01, M02, M04, M05, M07 and M08 from the
[second review](../../SWAYBOUND_MECHANISM_REVIEW_ROUND_TWO.html), following the
user's request to execute these changes and create local commits. Work stays on
`feat/swaybound-complete-project`. Other proposals remain undecided.

## What changed

| Item | Result |
| --- | --- |
| M01 | A paper ferry with a steering handle and two mooring fittings at each shore. Its activation area travels with the deck. Arrival locks the boat against held tilt. A return trip requires stepping ashore, reboarding, centring and tilting away; an in-place hop does not count as going ashore. |
| M02 | A tilt elevator with rails, floor numbers and visible stops. Only its rider controls it. Forward raises it; back lowers it; neutral stops it. Each track point catches the deck and requires fresh neutral input before continuing. |
| M04 | A dovetail receiver and integrated gold pressure clasp. The short clasp closure and rebound are presentation only; the locked deck and collision surface stay fixed. |
| M05 | W and E retain the exact left/right positions. Clasps sit below and outside those labels. The current north-target board and needle share one angle, remain perpendicular and snap together in the accepted zone. Actual quality, dwell and collision clearance determine when crossing becomes possible. |
| M07 | A mirror visibly reflects light towards a receiver connected to the bridge. Relative rotation aims the beam. After the hold, the bridge extends over 450 ms and locks permanently; collision waits until deployment finishes and the traveller is clear. |
| M08 | Compass beacon is absent from the new-placement palette and official campaign. Its contract, imported snapshots and historical behavior remain supported. |

The three new component kinds are `ferryPlatform`, `tiltElevator` and
`prismBridge`. Legacy rails, wind fields and prism wheels retain their original
definitions. This avoids changing the meaning or content identity of saved
community maps and replays.

## Modification points

- `packages/contracts/schema/component-catalogue.json`: dimensions, parameters,
  sources, ports and authoring rules; generated Dart metadata is checked for drift.
- `apps/mobile/lib/gameplay/world/transport_motion.dart`: departure, stops,
  mooring and checkpointable vehicle state. The shared world simulation still
  owns carrying and collision sweeps.
- `apps/mobile/lib/gameplay/input/ride_sensor_input.dart`: explicit native motion
  session, calibration, source priority, asynchronous cancellation and cleanup.
  `level_screen.dart` clears the old rider's touch channel on disembarking while
  preserving ordinary walking input.
- `apps/mobile/lib/gameplay/flame/paper_*.dart` and
  `apps/web/src/desktop-playtest/paper-prefabs.ts`: corresponding presentation,
  without a second physics model.
- `apps/web/desktop-runtime/engine.dart`: the same Dart simulation behind live
  desktop controls. New vehicles do not open a paused station.
- `scripts/generate-campaign-levels.mjs`: the nine migrated official maps and
  their manifest text/hashes. `--check` verifies the generated files.

## Local verification

| Check | Observed result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Passed: generated-art checks, lint, types, contracts, Web/API tests and production builds. Web 121, API 6 and contracts 42 tests. Vite retains its non-blocking large-chunk notice. |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | 34 runtime checks passed; compiled-JavaScript smoke passed for 21 V2 maps, 19 station kinds and two live vehicle kinds. |
| `bash scripts/node-tool.sh node scripts/generate-campaign-levels.mjs --check` | Nine authored maps and manifest hashes match. |
| `arch -arm64 /bin/bash scripts/flutter-tool.sh analyze --no-pub` | No issues found. |
| `arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | 493 tests passed. Includes all campaign maps, normal-input routes, rider lifecycle, native cancellation and rendered states. |
| `arch -arm64 /bin/bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub` | Built `Runner.app` for the local iOS Simulator. |

The local Flutter commands used `XDG_CONFIG_HOME=/tmp/swaybound-flutter-config`,
`FLUTTER_SUPPRESS_ANALYTICS=true`, `DART_SUPPRESS_ANALYTICS=true` and `CI=true`.
The project helper selects the prepared `.cache/toolchains/flutter` SDK. No
dependency or toolchain changes were needed.

The route tests drive actual movement, jumps and normalized sensor frames;
they do not teleport the traveller or directly activate mechanisms. All nine
migrated routes finish with zero deaths: Sway Channel, Foldlift Walk, Garden
Steps, Prism Observatory, Chime Relay, Colour and Lift, Needle Walk, Resonant
Isles and Homeward Light. The shared desktop engine also checks per-tick parity
against the mobile simulation across 21 maps.

Specific regressions cover holding tilt after arrival, travelling activation,
in-place hops, leaving and reboarding, reversed authored routes, ceiling
clearance, stale input, pause/retry/checkpoint barriers, native startup races,
cleanup failure recovery, prism deployment overlap, and compass-label clearance.
The mounted mobile control test travels outward, walks ashore, reboards and
begins the return trip through ordinary inputs.

## Rendered states

These PNGs come from the actual production painters, with deliberately selected
fixture states. They are not new concept illustrations or physical sensor captures.

| Mechanism | States |
| --- | --- |
| Ferry | [Moored](ferryPlatform-docked.png), [steering](ferryPlatform-steering.png) |
| Elevator | [Stopped at a floor](tiltElevator-docked.png), [travelling](tiltElevator-steering.png) |
| Folding bridge | [Upright](folding-upright.png), [clasp closing](folding-lock-start.png), [locked](folding-locked.png) |
| Compass bridge | [Aligned](compass-aligned.png), [locked with clear W/E labels](compass-locked.png) |
| Prism bridge | [Unaligned](prism-unlit.png), [deploying](prism-deploying.png), [waiting for clearance](prism-blocked.png), [locked](prism-locked.png) |

![Locked compass with unobstructed cardinal labels](compass-locked.png)

[Mounted onboard-controls capture](ferry-onboard-controls.png) comes from the
real LevelScreen in a test room; it uses the fixture's Material theme/fonts.
Regenerate all images by adding
`SWAYBOUND_REDESIGN_CAPTURE="$PWD/docs/evidence/2026-09-11-approved-mechanisms"`
and `SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter"` to the Flutter test
command above.

## Browser and Simulator observations

A temporary Vite origin at `127.0.0.1:5185` isolated verification from existing
browser drafts. In the real browser-only sketchbook, the new ferry, elevator and
prism bridge appear in the palette; compass beacon does not. Imported the
bundled Sway Channel through the file picker. It opened as an editable V2
document with passing authoring checks. Play here opened the actual compiled
runtime and rendered the ferry, moving activation marking and both sets of
shore fittings. No database save or browser crossing is claimed by that visual
inspection; route behavior is covered by the shared-runtime and widget tests.

The app was installed over the existing iPhone 16e Simulator (iOS 26.3), retaining
the visible eleven cleared-stage records. Sway Channel and Foldlift Walk appear
as updated stages. Entered Sway Channel and observed its ferry, four mooring
fittings and onboard control panel. Native UI automation did not complete a
crossing; the original tap-to-hold preference was restored. The pre-existing
personal Xcode signing edit was preserved and excluded from these commits.

## Remaining physical-device acceptance

1. In 1-2, board and explicitly choose Use phone tilt. Calibrate in the normal
   playing grip, centre briefly and tilt right. Verify carrying, stopping,
   arrival lock under continuing tilt, and deliberate reboarding for a return.
2. In 1-3, verify that comfortable forward/back movements match the on-screen
   up/down directions and that returning to neutral stops the lift.
3. In 1-4 and 2-1, verify a readable clasp closure, stable locked crossing and
   clear W/E lettering. The compass still needs a real heading-quality check.
4. In 2-3, verify that relative rotation moves the reflected beam as expected,
   that the receiver visibly causes bridge deployment, and that input may stop
   after locking.

Simulator and equivalent-input results do not establish physical motion-axis
comfort, magnetometer quality or hardware sensor performance. No push, PR or
deployment was performed.
