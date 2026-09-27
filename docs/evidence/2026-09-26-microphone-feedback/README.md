# Microphone gameplay feedback — issue #39

The gameplay hint now uses sampled calibration progress and the mechanism's
fixed-step beat judgement. Recalibrate closes the old capture before opening a
new session. It clears the unfinished attempt while retaining completed
mechanisms, visited checkpoints and player position.

## Visual evidence

These are renders of the actual Flutter/Flame gameplay tree, with generated
PCM16 input and a fixture recorder/clock. They are not physical-device captures.
Gameplay is locked to landscape in `lib/main.dart`; layout tests cover 568×320
at normal and 1.8× text size, and 844×390 at 1.8× text size.

| State | Screenshot |
| --- | --- |
| Quiet calibration, button disabled | [Calibration](calibration.png) |
| First of two recognized beats | [Beat progress](first-beat.png) |
| An early second beat | [Too fast](too-fast.png) |
| Completed rhythm, button hidden | [Complete](complete.png) |
| Small landscape with 1.8× text | [Large text](large-text.png) |

## Verification

From `apps/mobile`:

```sh
flutter analyze --no-pub
flutter test --no-pub --reporter expanded
```

- Analysis: no issues.
- Full suite: 652 passed, 1 skipped. The existing skipped station test requires
  `kIsWeb`; it is not a new skip.
- Coverage includes PCM calibration/beat progress, too-fast and timeout
  feedback/recovery, bellows charge, stale/interrupted audio, duplicate
  recalibration taps, old-capture shutdown, disposal during restart, retained
  completed mechanisms/checkpoints, and small-screen/large-text layouts.
- The earlier official 4-3/4-4 PCM rhythm tests remain included: 300/500/700 ms
  accepted; 250/750 ms rejected with recovery; sustained audio cannot supply
  two beats.

From the repository root:

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
node --test .github/scripts/ci-scope.test.mjs
git diff --check
```

- Shared desktop runtime: 34 checks passed; JavaScript compilation and compiled
  bridge checks passed, covering 21 maps, 19 stations and 2 live vehicles.
- CI scope policy: 53 passed.
- Whitespace/diff check: passed.

Reproduce the visual captures from `apps/mobile`:

```sh
SWAYBOUND_SENSOR_CAPTURE=/tmp/swaybound-microphone-hud \
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter \
flutter test --no-pub --reporter expanded test/gameplay/live_microphone_gameplay_test.dart
```

Physical iPhone microphone response, background noise and capture latency remain
unverified. No native device build or physical playthrough was performed for
this change.
