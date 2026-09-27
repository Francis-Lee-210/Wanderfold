# Checkpoint recovery and restart confirmation — issue #39

The mobile restart icon, keyboard R and Pause → Restart options now open a
choice before changing the current run. Return to checkpoint restores the most
recent saved player anchor and mechanism snapshot. It retains visited
checkpoints and elapsed time, counts another attempt and adds no death. Before
the first checkpoint, the return action is disabled.

Restart entire level is the explicit confirmation to reset this run’s
checkpoints and mechanisms. Cancelling preserves the world and the previous
playing/paused state. An interruption by app backgrounding or native focus loss
requires Continue. Restoration waits for native capture and audio shutdown and
rejects held/stale input. Repeated actions cannot start another restoration.

Leaving unfinished play also asks for confirmation. Completed-stage records
remain saved. Checkpoint persistence after leaving the level or terminating
the app is deferred; no cross-session resume is claimed.

## Visual evidence

These screenshots render the actual Flutter/Flame widget tree with a fixture
native device. They are not physical-phone captures. Small-screen screenshots
show the recovery content scrolled to the full restart action; the title,
scrollbar and Cancel stay available.

| State | Screenshot |
| --- | --- |
| Recovery choices, 844×390 | [Restart options](checkpoint-recovery-options.png) |
| Exit confirmation, 844×390 | [Leave level](checkpoint-exit-confirmation.png) |
| Recovery, 568×320 | [Small landscape](checkpoint-recovery-small-1.0.png) |
| Recovery, 568×320 and 1.8× text | [Large text](checkpoint-recovery-small-1.8.png) |
| Exit, 568×320 | [Small exit dialog](checkpoint-exit-small-1.0.png) |
| Exit, 568×320 and 1.8× text | [Large-text exit dialog](checkpoint-exit-small-1.8.png) |

## Verification

From `apps/mobile`:

```sh
flutter analyze --no-pub
flutter test --no-pub --reporter expanded
```

- Analysis: no issues.
- Full suite: 665 passed, 1 existing skip. The skipped station test requires
  `kIsWeb`; this change introduces no skip.
- Two new simulation tests check no-checkpoint behaviour, most recent checkpoint
  selection, actual mechanism rollback, attempts/deaths/time, stale-input
  rejection and protection against undoing a completed level.
- Eleven new widget cases cover the restart icon and keyboard R, cancel,
  checkpoint return versus full reset, the Pause entry, background interruption,
  exit and system Back, delayed sensor shutdown, repeated actions, audio stop
  failure, small screens and enlarged text. Existing campaign, replay, audio,
  playtest and movement tests exercise the updated flow.

From the repository root:

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
node --test .github/scripts/ci-scope.test.mjs
git diff --check
```

- Shared desktop runtime: 34 checks passed. JavaScript compilation and compiled
  bridge checks passed: 21 V2 maps, 19 stations and 2 live vehicles.
- CI scope policy: 53 passed.
- Whitespace/diff check: passed.

Reproduce the six screenshots from `apps/mobile`:

```sh
SWAYBOUND_SENSOR_CAPTURE=/tmp/swaybound-checkpoint-ui \
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter \
flutter test --no-pub --reporter expanded test/gameplay/level_recovery_test.dart
```

All 11 screenshot-enabled widget cases passed. No native device build or
physical iPhone playthrough was performed for this change.
