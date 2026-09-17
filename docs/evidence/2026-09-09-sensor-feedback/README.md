# Sensor feedback and lower-edge terrain — 2026-09-09

Local working changes on `feat/swaybound-complete-project`, based on `09530f4`.
No push, PR, deployment, dependency addition, or physical-device acceptance is
part of this result. See [the interaction design](../../SWAYBOUND_SENSOR_INTERACTION.md)
for module boundaries and player-facing behavior.

Follow-up: [the gate-removal revision](../2026-09-09-folding-crossing-simplification/README.md)
supersedes this report's four-cell bridge and linked door. Its `previous-map.json`
and `previous-replay.json` preserve the exact local version described below.

## Result

- Stage 1-4 is **Folding Crossing**. An upright, hinged paper board follows
  rightward tilt, aligns with the far shore, then locks after a short hold.
  The four-tile bridge remains flat after release and opens its linked gate.
  The lesson removes the former timed-bridge/prism combination.
- Existing sensor objects expose their actual input and progress through
  pointers, folds, bellows, petals, shutters, beat teeth, light, and timer marks.
  Paper cords show which gate an object controls. The station keeps the actual
  level visible next to its input, with concrete action and result text.
- Solid columns at the authored map's bottom continue to the camera's visible
  lower edge. Empty bottom cells and real pits remain open. This is rendering
  only; existing collisions, ground heights, jumps, and camera tuning are intact.

`foldingBridge` is an additive, versioned component shared by contracts, mobile
runtime and editor. The editor reserves its complete sweep and exposes hinge
direction and length. Existing component behavior and the two historical Prism
Crossing movement replays are retained. The old approved V2 map is now also a
test fixture; its hash is not silently reused by the revised lesson.

## Automated verification

Commands below run from the repository root. Flutter used
`SWAYBOUND_FLUTTER_SDK=/tmp/journalocracy-flutter-3.47.2`,
`XDG_CONFIG_HOME=/tmp/swaybound-flutter-config`, `CI=true`, and
`FLUTTER_SUPPRESS_ANALYTICS=true`.

| Command | Observed result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Passed: lint, types, generated artifacts, 83 Web tests, 6 API tests, 35 contracts tests, and production builds |
| `bash scripts/flutter-tool.sh test --no-pub` | 439 passed |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues found |
| `bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub` | Built `apps/mobile/build/ios/iphonesimulator/Runner.app` |
| `git diff --check` | Passed |

Logs: [mobile tests](mobile-tests.txt), [mobile analysis](mobile-analyze.txt),
[Node checks](node-check.txt), [iOS build](ios-build.txt).

The new production-map replay is
`apps/mobile/assets/replays/prism-crossing-folding.json`, bound to content hash
`606fe2e91ccc3cc0c4795b990f4bb09fd2c1c6c153566ad10e11b9aa4bed92a5`.
It reaches the exit in 723 fixed-step ticks, with zero deaths, using ordinary
movement and normalized tilt input. Regression coverage includes the 30/60/144
FPS game loop, both historical Prism replays, locking after release, collision
materialization, restart/checkpoint state, and invalid editor placement.

Station tests use actual widgets and the production renderer. They verify
visible controls at 844×390, 640×360, and 568×320; the smallest layout also has
side/bottom safe areas and 2× text. Valid but incorrect input cannot offer a
completed result. Previewing a linked door does not mutate the parent level.
Backgrounding invalidates the preview and does not restart capture. A one-tick
resonance strike remains confirmable without repeating its pulse.

An initial full-suite run exposed overflow with the test font on the smallest
layout. Button labels and direction captions were bounded/wrapped, then the
entire suite passed. The final evidence capture run additionally loads the SDK's
Roboto and Material Icons fonts; it also passed all four feedback tests.

## Simulator observations

Device: existing iPhone 16e, iOS 26.3,
`AD6D9C31-ED62-4BF8-AE35-FFCE7D839D49`.
The update used `simctl install`, without uninstalling or resetting app data.

1. Before and after updating, the journey showed **11 / 16** cleared and
   **Continue · 3-4 · Shadow Theatre**.
2. Entered Firstlight Quay in the new build and observed the paper ground
   continuing behind the controls to the lower edge.
3. Entered the revised 1-4. Its upright board, gate cord, and contextual
   “Tilt right to lower the bridge” prompt were visible. Used the existing
   tap-to-hold option temporarily to walk onto the marked shore, then opened
   **Control · Folding bridge**. The player, board and gate stayed visible beside
   the input control. Starting equivalent input displayed the direct slider.
4. Pointer automation returned `noWindowsAvailable`; later, its simulator
   accessibility/screenshot surface became stale. A `simctl` framebuffer capture
   established that the cached window image was not the current device screen.
   The simulator window was reopened. No successful native slider-to-lock/Keep
   result or native full clear is claimed from this attempt; those behaviors are
   covered by the automated tests and replay above.
5. Restored **Tap to hold controls** to its original **off** value through Settings
   and verified the stored value. Left the app at the journey with **11 / 16**
   cleared and the same **3-4** continue destination. No clear records were added
   by this native check.

The pre-existing personal Xcode signing edit was preserved byte-for-byte.
Its SHA-256 remains
`2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`.

## Images and their provenance

| Image | Capture source |
| --- | --- |
| [Simulator: Firstlight ground](simulator-firstlight-ground.png) | Actual iPhone simulator framebuffer, updated app |
| [Simulator: progress retained](simulator-progress-retained.png) | Actual simulator framebuffer after the final Settings restoration |
| [Ground before/after](terrain-before-after.png) | Production terrain renderer using actual camera bounds, with and without the fix |
| [Mechanism feedback](mechanism-feedback.png) | Production mechanism-renderer test capture |
| [Board turning](folding-turning.png), [board locked](folding-locked.png) | Actual production 1-4 replay and renderer at different states |
| [Station 844](station-844.png), [station 640](station-640.png), [station 568](station-568.png) | Actual station widget captures, final code; the smallest uses 2× text and safe areas |

These are implementation captures, not concept art. Renderer/widget images are
not labelled as native-device playtests. No microphone, camera, compass,
barometer, proximity, or physical motion quality was established by this local
simulator revision; physical comfort and sensor behavior still require a phone.

## Verification when separating the local commits

The final sensor/folding changes were exported from the Git index on top of the
independent terrain commit. This snapshot excludes the subsequent goal-landing
change and the personal Xcode signing edit.

- `bash scripts/flutter-tool.sh test --no-pub` in that snapshot: **445 passed**;
  [output](commit-mobile-tests.txt).
- `bash scripts/flutter-tool.sh analyze --no-pub` in that snapshot: **no issues
  found**; [output](commit-mobile-analyze.txt).
- `bash scripts/node-tool.sh npm run check` in the working repository, whose Node
  package sources match the index: **passed**, including 83 Web tests, 6 API
  tests, 35 contracts tests, generated-file checks and production builds;
  [output](commit-node-check.txt).
- `git diff --cached --check` and all changed Markdown local-link targets:
  passed. Cited terminal logs are archived as normalized `.txt` evidence so
  they remain available after checkout; ordinary local `.log` files stay ignored.

No runtime source, map, asset or signing file was changed during this commit
separation. The final six-cell bridge and full-tilt locking behavior are described
in the follow-up reports linked at the top of this document.
