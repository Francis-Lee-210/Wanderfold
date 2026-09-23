# Camera continuity and mechanism feedback

Local follow-up on `feat/swaybound-complete-project`, after `37f90fd`.
No push, pull request or deployment. Personal Xcode signing settings are excluded.

## Camera regression

The full-screen viewport change in `593bb80` snapped the camera every time
`LevelGame.onGameResize` ran. Flame's `GameWidget` invokes this callback during
same-size widget rebuilds, including a thumb release. A mid-jump rebuild therefore
replaced the eased position with the target even though no game time had passed.

The mounted `LevelScreen` regression presses jump, advances twelve 60 Hz frames,
then releases the thumb and rebuilds with zero elapsed time. Before the fix:

| Canvas | Camera Y before release | Camera Y after release | Unwanted jump |
| --- | ---: | ---: | ---: |
| 844 × 390 | 145.871536 | 87.600006 | 58.271530 world units |
| 568 × 320 | 145.499695 | 87.228165 | 58.271530 world units |

Both cases failed the same-position assertion. `onGameResize` now compares the
canvas dimensions before forwarding to Flame. It still forwards every resize,
but only an initial or changed layout resets zoom, anchor and follow position.
Same-size rebuilds retain the camera position. Actual viewport resizing and
manual restart retain their intended repositioning. No movement physics or
camera easing constants changed.

Validation from the repository root (using the prepared pinned SDK):

```sh
arch -arm64 bash scripts/flutter-tool.sh test --no-pub \
  test/gameplay/camera_follow_continuity_test.dart \
  test/gameplay/fullscreen_thumb_controls_test.dart \
  test/gameplay/level_screen_test.dart \
  test/preferences/preferences_widget_test.dart --reporter expanded
```

The initial focused run passed all 17 tests. The camera test also checks the
rest of the jump through apex/landing, same-size rebuild continuity, full-screen
dimensions and zoom after a genuine resize. Each simulated 60 Hz follow step
in this short jump moves less than ten world units.

After integration, `arch -arm64 bash scripts/flutter-tool.sh test --no-pub
--reporter expanded` passed **620 tests**, with the existing browser-only test
skipped. `arch -arm64 bash scripts/flutter-tool.sh analyze --no-pub` reported
**No issues found**. These include the mechanism-audio changes recorded below.

## Dynamic capture

[Camera jump recording](camera-jump.mp4) contains 82 consecutive rendered frames
from the production `LevelScreen`/Flame tree at 844 × 390 and 60 fps. The thumb
is pressed after ten settling frames and released after twelve jumping frames.
The smaller 568 × 320 canvas passes the same test. This is an automated widget
capture of the actual game renderer, not an iPhone frame-pacing measurement.

Recreate frames without adding them to the repository:

```sh
SWAYBOUND_SENSOR_CAPTURE=/tmp/swaybound-camera-frames \
SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" \
  arch -arm64 bash scripts/flutter-tool.sh test --no-pub \
  test/gameplay/camera_follow_continuity_test.dart --reporter expanded
ffmpeg -y -framerate 60 \
  -i /tmp/swaybound-camera-frames/844/frame-%03d.png \
  -c:v libx264 -crf 21 -pix_fmt yuv420p -movflags +faststart \
  docs/evidence/2026-09-15-camera-and-mechanism-audio/camera-jump.mp4
```

On the phone, repeat a held jump, release it in midair, and move the other thumb
between left/right while airborne. The scenery should continue following
smoothly instead of stepping when a control changes. Physical frame pacing and
comfort remain user acceptance checks.

## Mechanism success sound

`LevelSimulation` emits a `mechanismActivated` event when a bridge becomes
usable, a discrete sensor condition completes, or a ferry/elevator docks.
`LevelScreen` maps this edge to `SoundCue.mechanismSuccess`. Continuous wind,
rail and pressure motion are not completion events. Held success does not repeat;
a timed mechanism can sound again after expiry and a fresh completed trigger.
Initial state, restart and checkpoint restoration do not invent success cues.
A source activation and its linked gate opening on the same tick share one cue.

The original 0.75-second ascending pair previously reserved for the removed
station-result page is now used in ordinary gameplay. It is renamed to
`mechanism-success.wav`, without changing the waveform or adding a duplicate.
The [editable score and audio rules](../../../art/audio/README.md) describe
asset regeneration and the existing audio backend.

Microphone success waits for the complete native capture shutdown barrier.
Campaign microphone latches release input after success. A deliberately
non-latching author mechanism continues capturing and retains at most one cue
until the player leaves its mark. Pause, death, restart, focus loss or route
exit discard queued feedback. This prevents the app's confirmation from feeding
its own microphone condition. Existing sound-effects and volume settings apply.

| Verification | Result |
| --- | --- |
| `arch -arm64 bash scripts/flutter-tool.sh test --no-pub test/gameplay/audio test/gameplay/folding_bridge_native_gameplay_test.dart test/gameplay/live_microphone_gameplay_test.dart` | Mounted native tilt and raw PCM microphone assertions passed, including exactly one success, no partial-input sound, source/gate deduplication, delayed native close and pause cancellation. Two new transport fixtures initially had invalid whole-map activation areas; their corrected moving areas passed the targeted seven-event-test rerun and the full suite. |
| `arch -arm64 bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | 620 passed, one existing browser-only skip. |
| `arch -arm64 bash scripts/flutter-tool.sh analyze --no-pub` | No issues found. |
| `arch -arm64 bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test` | 34 pure Dart runtime checks; compiled JavaScript bridge passed 21 V2 maps, 19 stations, two vehicles, movement-to-goal, lifecycle and error cases. |
| `arch -arm64 bash scripts/node-tool.sh node art/audio/generate.mjs --check` | Eight cues / 18 files verified; mobile and Web preview bytes match. |
| Independent WAV decode | Mono PCM16, 44.1 kHz, 33,075 frames, 0.75 s; first/last samples zero; peak 5,898 PCM units; SHA-256 `3ba27cdab5cf1379601debb802a1a180b3496c8067d53892891244e3128a6c70`. |

Injected players and capture devices verify triggering and ownership, not
physical speaker output. On iPhone, enable Sound effects and audible volume,
then lock the 1-4 bridge: expect one brief rising confirmation and no repetition
while keeping the tilt. For a microphone latch, expect the same cue after it
locks and capture closes. Check both against the phone's mute/audio route.

## Local iPhone package

`arch -arm64 bash scripts/flutter-tool.sh build ios --profile --no-pub`
succeeded (Xcode build: 42.5 s; app: 33.6 MB). The packaged
`flutter_assets/assets/audio/mechanism-success.wav` is present and has the
same SHA-256 as the source asset. `xcrun devicectl device install app`
successfully installed `nz.ac.auckland.cs734.swaybound` on the paired iPhone
16 Pro at 00:20 NZ time on 15 September 2026. Installation is separate from
physical gameplay or audible playback acceptance.

`arch -arm64 bash scripts/flutter-tool.sh build ios --debug --config-only
--no-codesign --no-pub` then restored the normal generated Xcode Debug settings.
The pre-existing personal `Runner.xcodeproj/project.pbxproj` changes were
preserved byte-for-byte and are not part of these commits.
