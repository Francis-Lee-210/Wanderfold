# Folding bridge: a flat board must be able to lock

2026-09-09, local follow-up after removing the redundant gate in stage 1-4.

The player reported that the lowered bridge would not lock. A regression using
the actual campaign map and normal `LevelSimulation.step` reproduces it: hold
equivalent right tilt at 1000 for 180 ticks while standing on the marked shore.
The board reaches `foldProgress == 1`, but `locked` remains false.

The cause was inconsistent input rules. The pose saturated at a horizontal
board for large positive tilt, while locking accepted only 650 ± 100. Full
right tilt therefore displayed a flat bridge indefinitely without engaging its
clasp. The deterministic reproduction directly isolates this condition; no
additional hardware instrumentation was needed.

## Correction

For this newly added, unpublished folding component, directed tilt at or above
`target - tolerance` lowers the board to its stop and starts the lock dwell once
it is horizontal. Stronger tilt remains valid. The default lower bound is 550;
the default dwell is 500 ms, after the board's smooth lowering motion.

Both left and right folds use the same rule. The station's gold slider interval
extends to full tilt in its configured direction, and the instructions describe
lowering, waiting for the gold clasp, then releasing. The completed bridge stays
solid after releasing input. Retry clears it; checkpoint restoration preserves
the captured lock state. The map hash, historical replays, six-cell gap and
movement tuning are unchanged by this correction.

## Regression evidence

- [Red test](red.txt): `holding full right tilt locks the flat bridge and survives releasing input` failed on the original lock condition after confirming the board was flat.
- [Focused tests](focused.txt): **23 passed** across campaign, mechanism, station feedback and playable level widgets.
- Both fold directions lock at 550, 650, 750, 751 and 1000 directed input.
- Wrong direction, zero, below-threshold, missing, brief, cancelled and unreliable input retain the relevant incomplete-state checks.
- Every normalized input origin completes the safe-station route at full tilt; the live-input route releases input, crosses and finishes without a death.
- The production widget sets its actual equivalent slider to 1000, displays the gold **Bridge locked — safe to cross / No more tilt needed** cue, retains that cue after stopping input, and restores the initial action on Retry.
- [Widget capture](locked.png): actual gameplay widget and campaign map at 844×390. This is equivalent-input evidence, not a physical sensor measurement.

Focused command from the repository root:

```sh
SWAYBOUND_FLUTTER_SDK=/tmp/journalocracy-flutter-3.47.2 bash scripts/flutter-tool.sh test --no-pub test/campaign/prism_crossing_test.dart test/gameplay/world/folding_bridge_test.dart test/gameplay/station_feedback_widget_test.dart test/gameplay/level_v2_screen_test.dart
```

The capture run additionally sets `SWAYBOUND_GATELESS_CAPTURE` to a temporary
output directory. Flutter runs use the local test configuration documented in
the parent report. No physical device, PR, push or deployment is involved.

## Full local validation and simulator update

- `bash scripts/flutter-tool.sh test --no-pub` — **445 passed**; [log](mobile-tests.txt).
- `bash scripts/flutter-tool.sh analyze --no-pub` — **no issues found**; [log](analyze.txt).
- `bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub` — **passed**; [log](ios-build.txt).
- `dart run tool/record_prism_replay.dart --check`, from `apps/mobile` — the existing live-input recording and parsed replay still finish in **723 ticks, seven steps, zero deaths**, with unchanged map hash `48eb75f0153e520a71930ae18d8284a487daa5733fb005de93777c73fe8dc029`; [log](replay.txt).
- `git diff --check` — passed.

Updated the existing iPhone 16e / iOS 26.3 simulator application in place using
`simctl install`, without uninstalling or resetting application data, then
launched it (PID 89816). The journey visibly retained **11 / 16** cleared and
**Continue · 3-4 · Shadow Theatre**. Opened 1-4 through its updated guide and
observed the starting shore in the actual simulator; [framebuffer](simulator-start.png).
No control preferences were changed during this update. The full-tilt lock and
release-to-cross checks above were deterministic runtime and widget tests;
this final native visit did not replay that interaction or claim physical
sensor validation.

The personal Xcode signing edit remains untouched, SHA-256
`2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`.
