# Recording haptics and slide entry follow-up

Branch: `fix/130-mobile-scene-polish`. Starting commit: `764e96f`.
The implementation phase used local fixes and device-test packages only.
Subsequent owner-authorized publication checks and delivery are recorded in
[the PR delivery record](../2026-10-04-mobile-pr-delivery/README.md).

## Changes and audit scope

- iOS microphone capture now explicitly allows haptics during recording. The
  installed `record_ios 2.1.1` applies this preference each time capture starts;
  its default is false. This explains why jumping while recording could be
  silent while later death pulses, after capture stopped, remained available.
  The flag is enabled only on native iOS. Tests compare Android's complete
  serialized recording configuration with the preceding configuration.
  Haptic strength/timing, audio processing, audio focus and preferences remain
  unchanged. Both pitch-enabled Chapter 1–4 capture and Chapter 5 energy-only
  capture use this shared path. See [Apple's recording haptics property](https://developer.apple.com/documentation/avfaudio/avaudiosession/allowhapticsandsystemsoundsduringrecording).
- All six official Slide signs are painted with their centre 18 px before the
  authored slide rectangle. Previously, holding neutral at the sign did not
  arm the slide. Tilting there and continuing to the low arch kept it unarmed.
  The active area now includes a two-tile approach covering the full 70 px sign.
  Gameplay and the hint/icon read the same area. Authored terrain, obstacle
  clearance, slide speed and saved content hashes are unchanged.
- Missing, stale, future, calibrating, excluded or differently targeted tilt
  cannot count as neutral and arm a slide. Fresh neutral followed by sustained
  right tilt is still required. Pause clears readiness even if the traveller
  was already sliding; the existing low-ceiling crouch protection remains.
- Related checks cover Sheep Trail, Cave Entrance and Glowworm Depths; whole-stage
  versus per-region input clocks; both landscape orientations; flatter and
  raised phone poses; Chapter 1–5 sensor/mechanism, audio and haptic regressions.
  No accelerometer direction, microphone threshold or pause-menu policy changes
  are part of this follow-up.

## Reproduction and evidence boundaries

Before the haptic fix, both iOS recorder-configuration cases failed with the
native haptic flag false. Afterward they pass and issue the existing jump,
landing and mechanism feedback requests while capture remains open. These are
native-channel contract tests, not measurements of physical vibration strength.

Before the sign-range fix, the actual GlowwormController/SectionedRun test
failed at Cave Entrance's first slide on both platform configurations: neutral
at the painted sign followed by right tilt and walking never entered sliding.
The expanded tests now exercise all six official slides through production
capture and controller processing in both landscape orientations. The four
arches and two descents complete without death, capture restart or teleporting
through the obstacle. Initial placement on safe support is a fixture setup,
not proof of physical-device traversal. A separate regression exposed the old
slide state bypassing cleared readiness after pause, and passes after the fix.

The widget capture shows the production hint/icon while the player stands at
the painted sign's position. It uses real assets and fonts in normal cave
lighting; it is not a phone screenshot.

![Slide hint at the painted sign](slide-sign-hint.png)

## Verification

All Flutter commands use `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`.

- `bash scripts/flutter-tool.sh test --no-pub test/sensors/media_sensor_device_test.dart test/gameplay/feedback_test.dart test/glowworm/production_capture_test.dart test/gameplay/audio/game_audio_test.dart --concurrency=2 --timeout=2m`: 34 passed.
- `bash scripts/flutter-tool.sh test --no-pub test/glowworm/cave_slide_native_test.dart test/glowworm/device_feedback_test.dart test/glowworm/sectioned_run_test.dart test/glowworm/authored_route_test.dart --concurrency=2 --timeout=2m`: 23 passed.
- Widget capture uses `SWAYBOUND_SENSOR_CAPTURE=/tmp/wanderfold-slide-evidence` with `test/glowworm/glowworm_page_test.dart`.

- `bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m`: 1,305 passed, four existing opt-in tests skipped.
- `bash scripts/flutter-tool.sh analyze --no-pub`: no issues. Its initial run reported one redundant import; narrowing the foundation import resolved it without changing behavior.
- `bash scripts/flutter-tool.sh test --no-pub test/sensors/media_sensor_device_test.dart test/gameplay/feedback_test.dart test/glowworm/production_capture_test.dart test/gameplay/audio/game_audio_test.dart test/glowworm/glowworm_page_test.dart --concurrency=2 --timeout=2m`: 42 passed after the import-only cleanup.
- `bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart`: passed with the existing development signing identity.
- `bash scripts/flutter-tool.sh build apk --profile --target-platform android-arm64 --no-pub`: passed.
- `git diff --check`: passed.

Physical slide usability and recording-time vibration remain owner device-test
acceptance items. The recording change is isolated in local commit `258188d`;
the slide change and this evidence form a separate reversible commit.

Both Profile packages were subsequently installed and launched on the connected
Android phone and iPhone after the owner's explicit installation request. Both
alternating campaign-save slots on each device were backed up and confirmed
byte-identical before and after installation. No gameplay input was sent.
Physical acceptance remains separate from installation and launch.
