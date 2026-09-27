# Explicit colour aiming and live preview — issue #39

Colour lenses now wait for **Start aiming** in the gameplay hint before opening
the camera, even with an existing grant. The same action requests first access.
While capturing, **Stop aiming** is available and a 72-pixel circular live preview
appears to the left of the hint. Its central white box matches the half-frame
sampled by colour extraction. The preview uses the already-owned camera session,
preserves its orientation/aspect ratio, and never records photos or video.

A permanent colour match closes the camera and hides its preview. Manual stop,
leaving the activation area, mechanism selection, pause, background and route
disposal also release capture. Returning to an unfinished mark requires a fresh
Start aiming tap. A permission alert may complete the current explicit start;
an actual background transition cancels that intent. Existing colour thresholds,
dwell, latch rules, map hashes, and shadow-camera behaviour are unchanged.

## Verification

Commands run from `apps/mobile`:

```sh
flutter test --no-pub --reporter expanded test/gameplay/live_colour_camera_test.dart
flutter analyze --no-pub
flutter test --no-pub --reporter expanded
```

- Ten new camera widget cases passed, including the existing `MediaSensorDevice`
  path from injected BGRA camera pixels through feature extraction and the real
  gameplay mechanism to a linked gate. Wrong colour does not activate it; the
  correct colour meets the dwell and closes the camera.
- Cases also cover shared-controller preview identity, manual stop/restart,
  denied access, pause, background, leaving/re-entering a mark, repeated startup
  taps, late initialization, overlapping mechanism selection and route disposal.
- Existing camera permission-alert and background regressions now explicitly
  start aiming. Other sensors keep their previous startup behaviour. Existing
  microphone and mechanism-routing cases passed in the full suite.
- Static analysis: no issues. Full Flutter suite: **726 passed, 1 existing skip**
  (web-only station case).
- No native iOS/Android build or physical camera playthrough was run for this
  change. Native image orientation, texture rendering and real colour/lighting
  behaviour remain device acceptance checks.

## UI evidence

These are actual Flutter/Flame widgets with an injected camera fixture. The
preview texture is a solid-colour fixture matching the injected pixel buffer;
these are **not photographs or physical-device camera captures**. The same test
uses 844 × 390 at normal text size and 568 × 320 at text scale 1.8.

- [Before aiming](colour-camera-idle-1.0.png)
- [Wrong colour and live preview](colour-camera-blue-1.0.png)
- [Matching colour while holding](colour-camera-red-1.0.png)
- [Completed, camera and preview closed](colour-camera-complete-1.0.png)
- [Small landscape and large text](colour-camera-red-1.8.png)

Regenerate from `apps/mobile`:

```sh
SWAYBOUND_SENSOR_CAPTURE="$PWD/../../docs/evidence/2026-09-27-colour-camera-preview" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter flutter test --no-pub --reporter expanded test/gameplay/live_colour_camera_test.dart
```

On an iPhone, approach an unfinished colour lens, tap Start aiming and grant
camera access if requested. Aim the white box at the target colour until its
hold completes; check the gate/lens, preview dismissal and iOS camera indicator.
Also check Stop aiming, walking away, pause/resume and background/foreground:
capture must stay closed until the next deliberate Start aiming action.
