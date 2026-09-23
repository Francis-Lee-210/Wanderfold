# Complete only after landing at the exit

2026-09-09, local playtest correction on `feat/swaybound-complete-project`.

The player reported that jumping into an exit froze the traveller in midair
while the finish animation played. `LevelSimulation` previously emitted
`completed` as soon as its player hitbox overlapped the goal, and the normal
game loop then stopped physics. The renderer correctly followed that premature
completed state.

## Behavior

Airborne goal contact now records arrival and stops horizontal travel while
retaining the current vertical momentum. Normal gravity and collisions bring
the traveller down; further movement, jump and wind acceleration do not
interrupt this final landing. Completion requires grounded support and zero
vertical velocity, so a nearby-ground support probe cannot freeze the character
just above a surface. The finish sprite, sound, result panel and completion
callback start through the existing completion event only after that landing.

Pause suspends this interval. Retry and death clear pending arrival; a hazard
before landing still causes death. Walking into the exit while already on the
ground continues to complete immediately. The original movement tuning and all
map/replay files are unchanged.

When a replay ends on an airborne goal contact, its ordinary simulation may
finish the already initiated landing with empty input. Input exhaustion before
the exit still pauses without awarding a pass. No additional movement or sensor
samples are invented.

## Focused verification

[The original regression](red.txt) failed for both rising and falling contact:
the first step returned `completed` while the player was airborne. A subsequent
check also caught the support probe classifying a position 0.167 logical pixels
above the floor as grounded; requiring vertical collision to stop descent
eliminated that final gap.

[The focused suite](focused.txt) passed **30 tests**, including:

- Rising/falling contact, continued gravity, exact floor contact, held/repeated
  jump input during arrival, and one completion event.
- Pause/resume, Retry clearing arrival and hazard-before-landing precedence.
- Live keyboard jumps through the real gameplay widget and a replay truncated
  at its first airborne goal contact. The fall sprite remains active and the
  result callback/panel is absent until landing; then the finish sprite and one
  result appear.
- Existing saved campaign replays at 30/60/144 fps, unchanged historical Prism
  replays, ordinary walking completion, and exhausted clips before the exit.

Command from the repository root:

```sh
SWAYBOUND_FLUTTER_SDK=/tmp/journalocracy-flutter-3.47.2 bash scripts/flutter-tool.sh test --no-pub test/gameplay/world/level_simulation_test.dart test/gameplay/goal_landing_screen_test.dart test/gameplay/input/run_replay_test.dart test/gameplay/level_screen_test.dart
```

Flutter runs use `XDG_CONFIG_HOME=/tmp/swaybound-flutter-config`, `CI=true` and
`FLUTTER_SUPPRESS_ANALYTICS=true`. Setting `SWAYBOUND_GOAL_LANDING_CAPTURE` saves
these actual 844×390 gameplay-widget frames, using SDK Roboto and Material Icons:

- [Airborne contact](airborne-contact.png): still falling, with no result panel.
- [Landed finish](landed-finish.png): feet at the floor, finish animation and result panel.

The screenshot room is a validated V2 room with its exit moved closer to the
spawn for a repeatable single jump. These are production widget/renderer and
simulation checks, not a physical-device playtest.

## Full checks and local simulator update

- `bash scripts/flutter-tool.sh test --no-pub` — **451 passed**; [log](mobile-tests.txt).
- `bash scripts/flutter-tool.sh analyze --no-pub` — **no issues found**; [log](analyze.txt). The first analysis identified one missing test-only brace, which was corrected before this clean run.
- `bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub` — **passed**; [log](ios-build.txt).
- `git diff --check` — passed.

Before updating, the actual iPhone 16e / iOS 26.3 simulator showed the user's
completed **2-1 North Garden**, Attempt 3, with the traveller above its exit
platform; [original framebuffer](native-before.png). Installed the new build
in place with `simctl install` and launched it (PID 93542), without uninstalling
or resetting application data. The journey visibly retained **11 / 16** cleared
and **Continue · 3-4 · Shadow Theatre**. Opened the second chapter and started
**2-1 North Garden** again; the updated app is ready at its starting point for
the user's retest. This native visit confirms installation and preserved
progress; it does not claim a new manual clear of 2-1.

The shared simulation fix applies to V1/V2 levels. All work remained local; no
push, PR or deployment occurred. The personal Xcode signing edit is unchanged,
SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`.

## Verification of the separated local commit

Exported the final staged source from the Git index, retaining the preceding
terrain and sensor commits while excluding personal Xcode signing settings.

- `bash scripts/flutter-tool.sh test --no-pub`: **451 passed** in that snapshot;
  [output](commit-tests.txt).
- `bash scripts/flutter-tool.sh analyze --no-pub`: **no issues found** in that
  snapshot; [output](commit-analyze.txt).
- `git diff --cached --check` and changed Markdown local-link targets: passed.
- Runtime, test, map, asset and signing files match their fingerprints taken
  before commit separation. Only documentation/archived validation text was
  organized; no additional gameplay change was introduced.

The local commit contains only landing/completion behavior, replay-tail handling,
their regression tests and associated documentation. Cited verification outputs
are archived as normalized `.txt` files so a checkout preserves the evidence.
