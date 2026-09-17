# Folding Crossing: remove the misleading second puzzle

2026-09-09, local follow-up on `feat/swaybound-complete-project`.

A subsequent playtest found that full tilt lowered the board without locking
it. See [the locking correction and its validation](bridge-lock/README.md).

The player identified the tall frame connected to the bridge as an unexplained
second mechanism. That object was an automatically opened gate, added to stop
an ordinary jump from skipping the original four-cell gap. Once opened, its
frame and cord remained visible. The nearby prompt also continued asking for
tilt after the bridge was already locked.

## Change

Stage 1-4 now has one operated object: a six-cell folding bridge across a
six-cell river. The gate and its link are removed from this stage. Movement and
jump tuning are unchanged. The bridge still lowers progressively, locks after
alignment, and stays traversable after releasing input. Checkpoints and the
single low block before the exit remain.

When the bridge is ready, the level shows a non-interactive gold cue:
**Bridge locked — safe to cross / No more tilt needed**. Retry restores the tilt
instruction. If another unfinished mechanism is also nearby in a custom map,
it takes precedence over a completed folding bridge so its station stays
accessible. Other kinds of gates and their rules are unchanged.

The campaign guide and replay now identify map hash
`48eb75f0153e520a71930ae18d8284a487daa5733fb005de93777c73fe8dc029`.
The preceding local map/replay with hash `606fe2e91ccc…` are preserved in
[previous-map.json](previous-map.json) and [previous-replay.json](previous-replay.json).
Historical Prism Crossing fixtures and replays remain unchanged.

## Verification

Two focused regressions failed before the change: without the extra gate, the
old river was crossed with a full-speed jump at takeoff delay 19; the solved
bridge had no crossing-ready cue. See [the initial regression log](red.txt).

The revised reachability test checks 65 takeoff times, from before the lip
through coyote time. No unaided jump reaches the far checkpoint; each attempt
recovers at the safe shore. Directed station routes for every normalized input
origin can lock the bridge, wait without a countdown, cross and finish. Invalid,
brief and cancelled input does not form a crossing. Retry and checkpoint
restoration retain their intended behavior.

The production live-input recorder and parsed run replay both finish in 723
fixed-step ticks, seven input steps and zero deaths. The shared TypeScript
validator accepts the map and computes the same hash as Dart, the campaign
manifest and the replay: [cross-client validation](contracts.txt).

Commands run from the repository root, with
`SWAYBOUND_FLUTTER_SDK=/tmp/journalocracy-flutter-3.47.2`:

- `bash scripts/flutter-tool.sh test --no-pub` — **441 passed**; [full mobile tests](mobile-tests.txt).
- `bash scripts/flutter-tool.sh analyze --no-pub` — **no issues found**; [analysis](analyze.txt).
- `bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub` — **passed**; [build](ios-build.txt).
- `dart run tool/record_prism_replay.dart --check`, from `apps/mobile` — [deterministic replay](replay.txt).
- `git diff --check`.

The focused test/capture run sets `SWAYBOUND_GATELESS_CAPTURE` and
`SWAYBOUND_MECHANISM_CAPTURE` to an existing output directory and runs
`test/gameplay/level_v2_screen_test.dart`, `test/campaign/prism_crossing_test.dart`
and `test/presentation/paper_mechanisms_test.dart`. **16 passed**; [focused tests](focused.txt).
Widget screenshots explicitly load the SDK's Roboto and Material Icons fonts.
The ordinary regression run retains the test engine's default font.

The final build was installed in the existing iPhone 16e / iOS 26.3 simulator
without uninstalling or resetting data. The journey retained **11 / 16** cleared
and **Continue · 3-4 · Shadow Theatre**. Opened 1-4, read the updated guide and
observed the wider river and absent gate/cord in the actual simulator. The app
was observed at the new stage's starting shore, Attempt 1, before the subsequent
locking report and correction. This native check does
not claim a manual clear or a physical sensor reading. The pre-existing personal
Xcode signing edit was unchanged (SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`).

## Images

- [Reported frame](reported-gate.png): the player's supplied screenshot.
- [Updated simulator](simulator-new-level.png): actual simulator framebuffer
  after installing and opening the revised stage.
- [Upright bridge](upright.png): production gameplay widget and actual map,
  at 844×390 after walking onto the shore.
- [Locked bridge](locked.png): the same widget after equivalent tilt, with the
  real locked bridge, updated cue, and no gate or cord.
- [Bridge in motion](folding-turning.png): production replay and renderer.

Widget/replay captures are not physical-sensor evidence. This revision requires
no native-sensor input to verify its map layout and guidance. Physical input
comfort remains a separate playtest. No PR, push or deployment was performed.
