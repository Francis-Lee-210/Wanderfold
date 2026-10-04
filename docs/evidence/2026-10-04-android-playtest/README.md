# Android playtest follow-up

Issue #130 follow-up on `fix/130-mobile-scene-polish`. Preserve campaign/story
saves, map definitions, native direction mapping and platform identities.

## Reproduced causes and changes

- Independent Android callbacks can deliver newer gravity/gyro measurements
  before an older fused quaternion. The previous extractor kept only one sample
  per source and rejected that dependency as being in the future, even though a
  valid preceding sample had just been discarded. This repeatedly invalidated
  rotation, heading and stability. A maximum of 16 samples within 100 ms now
  retains the latest preceding dependency on Android. iOS keeps the original
  single-sample dependency policy. Future and expired measurements remain
  invalid; reset, pause and reorientation clear history as before.
- The pre-fix interleaved callback regression failed for both 25-degree and
  full-circle rotation. Native-boundary gameplay tests now send offset timestamps
  through the real session/extractor and verify uninterrupted prism alignment,
  unfolding/locking and stationary player coordinates. This reproduces an input
  dropout cause, not a measurement of the user's complete physical jitter report.
- The Android audio backend gives each player its own focus client. A death
  effect using permanent focus can pause the music player permanently; the game
  still believes its loop is active after respawn. Effects now use no independent
  focus request, while background music keeps its normal focus policy. The
  regression models the installed `audioplayers_android` 5.3.0 focus-loss behavior:
  it failed before the change and checks four deaths, checkpoint, mechanism, gate
  and completion cues plus stop/resume afterward. It also asserts that the iOS
  effect and music contexts remain identical.
  This follows [Android audio-focus ownership guidance](https://developer.android.com/media/optimize/audio-focus).
- The user subsequently confirmed that Forward/back tilt and the calibration
  tests worked. They also confirmed vibration after enabling Android touch
  feedback. A read-only check changed from `haptic_feedback_enabled=0` to `1`.
  No direction reversal or haptic-policy override was introduced in this follow-up.

## Responsive menus

These layout changes are enabled only on Android; iOS retains its existing
chapter CG strip, Settings page, Controls inspectors, theme and pause layout.
Sizing uses logical window constraints, safe insets and text scaling, with no
Android model detection and no global font-scale clamp. The known PLK110 display
reported 1272×2772 physical pixels with density 620 (about 715×328 logical pixels
in landscape). This is one reproduction sample, not the layout's only target.

- Short landscape screens use a chapter rail with all current-chapter stage
  cards in the remaining area. CG replay moves to an independent Story gallery;
  the existing replay/unlock/save coordinator remains authoritative.
- Controls allocates button widths from text scale instead of a 3:2 footer
  split. Save/Undo/Back stay on one line. If the preview is too short for inline
  inspectors, Joystick/Action open the existing adjustment dialogs.
- Settings groups Controls, Audio and haptics, and Motion and sensors. Landscape
  groups share horizontal space. Nested Settings routes keep gameplay paused and
  preserve immediate audio/motion writes and the separate Controls draft.
- App bars, Home subpage spacing and short pause panels use compact dimensions.
  Consecutive pause actions use two columns while retaining reading order and
  a full-width primary action. Prose and large-text layouts retain scrolling.

Automated matrix: 640×288, 715×328, 844×390, 960×432 and 1280×800, each at text
scales 1.0, 1.3 and 2.0 with side/bottom safe insets. Tests check complete default
stage-card visibility, separated story navigation, single-line Controls footer
labels and bounds, Settings entry visibility, pause actions, and no layout errors.
Larger accessibility text may scroll instead of shrinking or clipping controls.
Existing narrow-screen and story replay/save tests cover additional cases. An
explicit iOS widget test verifies the original theme, settings, inline sliders
and chapter CG strip.

These are production-widget renders with test-owned progress, not phone captures:

![Short landscape journey](journey-short.png)
![Compact Controls preview](controls-compact.png)
![Settings categories](settings-short.png)
![Compact pause actions](pause-compact.png)

## Verification

Commands run from the repository root with
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`:

```sh
bash scripts/flutter-tool.sh test test/sensors/sensor_features_test.dart --no-pub --reporter expanded
bash scripts/flutter-tool.sh test test/gameplay/motion_mechanisms_native_gameplay_test.dart --no-pub --plain-name 'raw attitude' --reporter expanded
bash scripts/flutter-tool.sh test test/presentation/responsive_menus_test.dart test/sensors test/gameplay/audio --no-pub --concurrency=2 --reporter expanded
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m --reporter expanded
bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
```

Focused feature extraction: 13 passed. Native-boundary prism gameplay: 2 passed.
Combined sensors/audio/responsive check: 116 passed, including the 15-case Android
layout matrix and explicit iOS layout regression. Static analysis: no issues.
Final complete mobile suite: 1,250 passed, 4 existing opt-in skips (4m 7s).
The first combined audio/UI run exposed the old Settings navigation in an existing
lifecycle test; that test now follows the Audio and haptics category and returns
through both routes while verifying paused gameplay and saved values.

The initial APK build ran out of disk while copying its generated output. Only
ignored, regenerable build output in this worktree was removed; no source assets
were deleted. The next build succeeded. The full test run affected by that disk
exhaustion was stopped and restarted after the build finished.

Android installation used `adb -s <connected-device> install --no-streaming -r
apps/mobile/build/app/outputs/flutter-apk/app-debug.apk` and returned `Success`.
`adb -s <connected-device> shell am start -W -n
nz.ac.auckland.cs734.journalocracy_mobile/.MainActivity` returned `Status: ok`
with a cold launch. App data was retained. On the connected PLK110 (Android 16),
Settings, Controls and the chapter selector were inspected: Controls footer labels
fit, chapter buttons remained visible, and the separate gallery entry was present.
Device interaction stopped once the user was playing; no gameplay acceptance is
claimed from this inspection.

## Device acceptance boundary

Preserve app data during the update. Installation and foreground launch do not
establish physical sensor comfort, audible music continuity, or universal Android
compatibility. Recheck 2-2 prism alignment and character stability, repeated death
and respawn with music enabled, checkpoint and other short-effect playback, and
the menus at the user's chosen display/font size. Calibration direction and haptics were reported working by the user before
this new build. iOS has not been rebuilt or physically retested in this follow-up.
