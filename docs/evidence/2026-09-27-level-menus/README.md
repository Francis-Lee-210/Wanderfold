# Unified gameplay menus — 27 September 2026

## Behaviour

Pause, restart choices, exit confirmation, explicit unsaved-exit confirmation,
in-game Stage guide, sensor help and completion render through one
`LevelMenuPanel`. Changing page replaces the
content immediately; there is no second dialog or outgoing pause panel. Paper
colour, ink border, offset shadow, heading and button sizing are shared. Full
restart and unsaved exit use warning-colour outlined actions.

- Opening from active play offers **Keep playing**; cancelling preserves the
  current world and resumes play.
- Opening from Pause offers **Back to pause**. A background transition or lost
  native window focus also requires an explicit **Continue** after cancellation.
- Escape and system Back cancel the current page. Unsaved-exit cancellation
  returns to its parent page. Outside taps cannot reach the controls underneath.
- A confirmed recovery still waits for native capture/audio shutdown before
  restoring the checkpoint or clearing the run. A lifecycle interruption during
  that wait keeps the restored game paused.
- Save/restore/exit operations keep the same panel visible and disable repeated
  actions, cancellation and keyboard/system Back until completion. Status and
  the return button remain outside the scrolling body.
- Failed official saves stay on the exit/restart page. Retrying save-and-leave
  completes the original exit after persistence succeeds. Full restart failure
  leaves the live checkpoint and attempt count intact until a successful retry.
- An automatic checkpoint write never prevents a player from pausing immediately.

The existing official-checkpoint persistence, workshop/public completion delivery
and native sensor ownership remain the source of truth; no storage schema or
mechanism rules were changed. Stage guide now switches within the level panel.
Settings and its own dialogs retain their existing navigation and design.

## Pause layout follow-up

The pause panel removes the duplicate **Tap to hold controls** switch. Configure
it through **Settings**; the existing preference and touch behaviour are retained.
Its actions now read **Continue → Restart options → Stage guide → Settings →
Return to journey** (or the current route's return label). Continue remains filled;
the other actions use matching outlined icon buttons. Stage guide and Settings
still depend on the run's supplied instructions/preferences owner. The **Local map**
text is last, with its existing 11-pixel ink-colour style and hash unchanged.

The pause page uses tighter gaps and 44-logical-pixel button touch targets. All
five actions and Local map fit together in the 844 × 390 Firstlight Quay capture;
smaller viewports, large text or extra save-status messages retain scrolling.
The same compact spacing and 44-pixel action targets now apply to the other
level menus and campaign dialogs as well.

The existing tap-to-hold widget flow now opens Settings, changes the preference,
returns to Pause, and verifies direction switching, input release and completion.
The focused layout/settings run of `level_v2_screen_test.dart`,
`level_recovery_test.dart`, `preferences_widget_test.dart` and
`audio_lifecycle_test.dart` passed **33 tests**. The final full-suite total below
also includes this follow-up.

## Other menus

The shared paper frame now also backs campaign stage guides, journey information,
start-from-beginning confirmation, journey reset confirmation and unavailable
checkpoint warnings through `LevelMenuDialog`. These retain their existing
confirmation values and controller actions. Long pre-stage guides use a wider
520-pixel reading area; other panels use 400 pixels, bounded by the viewport.
All share the paper background, ink border, offset shadow, heading, compact gaps,
44-pixel action targets and outlined return buttons. Destructive actions retain
warning-colour outlines. The full-width completion actions and save-retry buttons
follow the same theme. Settings implementation files were not changed.

In-game Stage guide replaces the pause content, keeps the simulation stopped,
and returns to Pause on its button, Escape or system Back. Sensor help snapshots
its message before closing capture and also returns to Pause; reading it does
not grant permission or start the camera. Guide body text scrolls independently
of its return/start controls, including at enlarged text sizes. Numbered rows
preserve the original briefing text and the campaign reading-area key.

Focused verification for this follow-up:

- `flutter test --no-pub test/gameplay/level_recovery_test.dart test/gameplay/live_colour_camera_test.dart test/campaign/campaign_widget_test.dart test/campaign/checkpoint_resume_widget_test.dart --reporter expanded` — **39 passed**.
- `flutter test --no-pub test/campaign/campaign_layout_test.dart --reporter expanded` — **3 passed** (844 × 390, 568 × 320, enlarged text).
- Screenshot capture reran the recovery, checkpoint and live-colour files with
  Flutter SDK fonts — **35 passed**. These are fixture-backed widget checks,
  not physical camera acceptance.

## Scrollbar placement follow-up

The scrolling viewport now reaches the inside of the paper frame. Its body
keeps the original 24-pixel horizontal inset, leaving a separate right gutter
for the 4-pixel scrollbar. Pause buttons and guide text keep their existing
width and alignment; pinned footer actions keep the same inset. This shared
layout also applies to the other paper menus, while Settings is unchanged.

Pause and in-game guide captures now wait for the scrollbar animation before
capturing the frame. The refreshed small-landscape screenshots show default
and 1.8 text sizes. The existing menu/campaign-layout checks passed **17 tests**:

```sh
flutter test --no-pub test/gameplay/level_recovery_test.dart test/campaign/campaign_layout_test.dart --reporter expanded
```

Static analysis and the full suite in the Validation section were rerun after
this change. These are widget-test checks; the author-reported physical-device
verification below is recorded separately.

## Validation

Run from `apps/mobile` using `/Users/rione1/flutter/bin/flutter`:

- `flutter analyze --no-pub` — no issues.
- `flutter test --no-pub --reporter expanded` — **731 passed, 1 skipped**.
  The skipped mechanism-station test is guarded by `skip: !kIsWeb`.
- `git diff --check` from the repository root — passed.

The full run includes 14 recovery/menu widget tests and 11 official-checkpoint
widget tests, plus audio lifecycle, native sensor, replay, workshop/public result
and campaign regressions. Focused checks also exercised the updated controls in
`test/playtests/playtest_page_test.dart`,
`test/gameplay/ride_controls_widget_test.dart` and
`test/gameplay/audio/audio_lifecycle_test.dart`.

Regression checks cover a single visible panel, active-play and paused origins,
Escape/system Back, repeated callbacks, outside taps, background/focus changes,
delayed sensor shutdown, audio-stop failure and retry, delayed writes, disk
failure and retry, explicit unsaved exit, and immediate pause during automatic
saving. Small landscape choices remain reachable at 568 × 320 and text scale 1.8.

The ignored `apps/mobile/build/level-menu-full-tests.log` records the full local
run. Screenshots use the actual widget/Flame tree, fixture sensor/audio/storage
boundaries and Flutter SDK fonts. The local QA room is synthetic;
`firstlight-checkpoint-exit.png` uses the bundled Firstlight Quay level. These are
widget-test screenshots, not recordings of the physical iPhone run.

### Author-reported physical-device verification

On 27 September 2026, the author confirmed that all implemented mobile fixes
and UX improvements on this branch had been tested on the physical iPhone
before requesting the commit and pull request. This includes the current menu
and scrollbar changes. This is author-reported manual verification, separate
from the automated results and fixture screenshots above. Android device
verification was not reported. The earlier evidence documents retain their
original per-change verification scope.

## Screenshots

| State | Evidence |
| --- | --- |
| Official pause, all five actions | [Firstlight Quay](firstlight-pause-menu.png) |
| Fixture pause without Settings | [Normal landscape](pause-menu.png) |
| Restart choices | [Normal landscape](checkpoint-recovery-options.png) |
| Exit without official persistence | [Confirmation](checkpoint-exit-confirmation.png) |
| Official checkpoint exit | [Normal landscape](official-checkpoint-exit-1.0.png), [large text](official-checkpoint-exit-1.8.png) |
| Bundled Firstlight Quay | [Save and leave](firstlight-checkpoint-exit.png) |
| Continued checkpoint, large text | [Actions and Local map](official-checkpoint-resumed-actions-1.8.png) |
| Small-screen Pause | [Default text](pause-menu-small-1.0.png), [1.8 text](pause-menu-small-1.8.png) |
| Small-screen restart | [Default text](checkpoint-recovery-small-1.0.png), [1.8 text, scrolled](checkpoint-recovery-small-1.8.png) |
| Small-screen exit | [Default text](checkpoint-exit-small-1.0.png), [1.8 text](checkpoint-exit-small-1.8.png) |
| Delayed save, large text | [Pinned saving status](leave-menu-saving-large-text.png) |
| Failed save | [Retry in the same menu](leave-menu-save-failed.png) |
| In-game stage guide | [Firstlight Quay](firstlight-stage-guide.png), [fixture](stage-guide-in-game.png) |
| Small-screen stage guide | [Default text](stage-guide-small-1.0.png), [1.8 text](stage-guide-small-1.8.png) |
| Campaign stage guide | [Continue and return actions](campaign-stage-guide.png) |
| Hardware help | [Camera permission guidance](camera-help-menu.png) |
| Journey information | [Information and reset entry](journey-information-menu.png) |
| Journey reset | [Explicit reset confirmation](reset-journey-menu.png) |
| Saved-stage restart | [Start from beginning confirmation](restart-saved-stage-menu.png) |
| Unsaved exit | [Explicit confirmation](leave-unsaved-menu.png) |
| Completion | [Light restored](level-completed-menu.png) |

To regenerate menu screenshots:

```sh
SWAYBOUND_FLUTTER_SDK=/path/to/flutter \
SWAYBOUND_SENSOR_CAPTURE="$PWD/../../docs/evidence/2026-09-27-level-menus" \
flutter test --no-pub test/gameplay/level_recovery_test.dart
```

The campaign screenshot cases are in
`test/campaign/checkpoint_resume_widget_test.dart`; this file also captures
checkpoint notices and campaign selectors, which are outside this change.
