# Chapter 5 cave handoff, Android audio and gameplay hints

## Changes and reproduction

- CG02 previously prepared only the base 5-1 artwork. The stage adopted that
  atlas and skipped its ordinary loader, omitting the meeting sprites and
  anchors. `paintCameoProp` threw while looking up the planning board, so the
  remaining props, NPCs and traveller were never drawn. Campaign preloading and
  normal entry now share `GlowwormController.loadArtwork`, including the same
  bounded cameo images. This shared path affects both Android and iOS.
- A captured Android screenshot confirmed the cave background, floor and exit
  survived while the meeting actors/props did not. A regression test using the
  CG preload path reproduced `NoSuchMethodError` in `GouacheAssets.source` before
  the fix. Testing the ordinary controller loader alone had passed and missed
  this distinct entry path.
- Android Chapter 5 background/checkpoint playback, Echo replies and scenic
  performances no longer compete with the active game's recorder/music for
  permanent audio focus. The microphone keeps its normal interruption policy.
  Existing iOS audio categories and routing options are unchanged.
- Android gameplay hints use a bounded, compact two-line layout. Calibration
  uses a 48-pixel icon button, full labels remain available to accessibility and
  long-press tooltips, and checkpoint notices no longer push hints downward.
  Explicit platform actions stay available. iOS retains its original layout.

No sensor direction, physics, save format or app-focus/pause policy changes are
included. The separate unsolicited Take a breath investigation remains open.

## Focused verification

Commands run from the repository root with
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`:

```sh
bash scripts/flutter-tool.sh test test/glowworm/production_capture_test.dart test/gameplay/audio/game_audio_test.dart test/round_door/echo_chime_test.dart test/gameplay/gameplay_hints_layout_test.dart test/gameplay/live_microphone_gameplay_test.dart test/gameplay/folding_bridge_controls_layout_test.dart --no-pub --concurrency=2 --reporter expanded
bash scripts/flutter-tool.sh test test/easter_eggs/meeting_production_render_test.dart test/easter_eggs/meeting_test.dart test/story/story_test.dart --no-pub --concurrency=2 --reporter expanded
CAMEO_CAPTURE_DIR=/tmp/wanderfold-meeting-fixed bash scripts/flutter-tool.sh test test/easter_eggs/meeting_production_render_test.dart --no-pub --reporter expanded
```

Results: 59 audio/hint tests and 19 cave/story tests passed. The Android focus
model reproduced music becoming paused before the fix. It now covers microphone
startup, checkpoint playback, meeting entry/exit, stop/resume and scenic output.
The cave regression tests require loaded cameo images, balanced canvas state,
visible traveller pixels after NPC drawing and successful repeated entry.
Both Android and iOS platform configurations are exercised.

Android hint layouts cover widths 568, 640, 715, 844 and 1280 with text scales
1.0, 1.3 and 2.0; retry, calibration, choices and platform actions remain usable.
iOS assertions preserve its original font sizes, calibration button and stacked
checkpoint spacing.

## Visual evidence and limits

These are production-widget/scene captures with synthetic test input, not
physical-device acceptance screenshots. The cave images use the real atlas
prepared by the campaign CG handoff. The traveller is checked independently of
whether the background alone rendered.

![Android compact gameplay hint](android-hint-568.png)
![Android gameplay hint with enlarged text](android-hint-large-text.png)
![CG handoff cave using Android platform configuration](meeting-android.png)
![CG handoff cave using iOS platform configuration](meeting-ios.png)

Physical Android retesting of the new build and physical iPhone retesting remain
unverified at the time these automated captures were made. Native audio focus,
GPU rendering and phone gameplay acceptance are distinct from these tests.

## Final validation

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m --reporter expanded
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
git diff --check
```

- Static analysis: no issues.
- Full mobile suite: **1272 passed, 4 existing opt-in tests skipped** (7m11s).
- Android debug APK: built successfully.
- Whitespace check: passed.
- No iPhone build/install or physical iPhone gameplay retest was performed.
- No push, pull request or merge was performed.

## Android installation

After the user confirmed Save and leave, the debug APK was installed in place on
OnePlus PLK110 / Android 16 using:

```sh
adb -s 3B15BD010KE00000 install --no-streaming -r apps/mobile/build/app/outputs/flutter-apk/app-debug.apk
adb -s 3B15BD010KE00000 shell am start -W -n nz.ac.auckland.cs734.journalocracy_mobile/.MainActivity
```

Installation returned `Success`; launch returned `Status: ok` and `COLD`.
No uninstall or data-clear command was used. Post-update cave/music gameplay
acceptance remains for the user's playtest; successful launch does not establish
it. No phone navigation or gameplay input was sent after launching.
