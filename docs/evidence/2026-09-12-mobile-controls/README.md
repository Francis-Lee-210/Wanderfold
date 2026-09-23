# Phone journey selection and native station feedback

## Delivered changes

The offline journey now uses compact chapter controls and selectable stage
cards. Normal landscape layouts show four stages together; large text uses a
scrolling list. The selected stage has a fixed Start action. Summary, control
instructions, completion details and unlock requirements are available through
each card's information button in a scrollable dialog. Start and Next launch
directly; the existing pause-menu Stage guide remains available. Selection does
not write progress, and returning after consecutive stages follows current
progress rather than an earlier route's suggestion.

Native station status and the next required action are outside the scrolling
instructions. If media/location authorization is required, the primary action
is **Allow microphone/camera/location**. Granting access leaves capture stopped;
the next explicit **Start input** begins collection. Waiting, centring, ready,
inadequate quality, missing input, denied access and startup interruption have
visible states. Tapping the status opens its full diagnostic reason. Failed
startup now produces an interrupted signal instead of appearing idle.

A new 568 px journey-to-game test also exposed a 5.7 px overflow in the existing
RIGHT touch-button label with wide test-font glyphs. The shared touch-button
label now fits its available width without changing its icon, hit area or full
accessibility label.

## Reproduction and verification

The station UI regression initially failed on both off-screen waiting feedback
and the off-screen microphone permission action. The tests use the actual
StationPage and NativeSensorDevice method/event-channel boundary. An added
platform-start-failure case failed until SensorSession retained interruption
state. All three now pass without scrolling to reach the required action.

Five separate tests drive the actual 1-4 through 2-4 maps from raw boundary
fixtures through MediaSensorDevice, SensorSession, feature extraction and the
station simulation. They cover gravity, magnetic vectors, gyro/quaternion input
and PCM audio. The folded bridge test also compares direct onboard motion with
the wrapped station frame by frame. All five pass. These fixtures establish
software behavior, not physical sensor accuracy.

Earlier station/selection milestone results:

| Check | Result |
| --- | --- |
| Full mobile analysis | No issues |
| Full mobile test suite, without capture environment | 504 passed |
| Campaign layout and navigation checks | 6 passed |
| Final ordinary-font layout regression | 3 passed |
| Native station UI and capture checks | 3 passed |
| iOS debug simulator build, without code signing | Passed |
| Diff whitespace check | Passed |

The full suite was rerun after the 568 px overflow fix. Final station captures
wait for the enabled-button animation to settle; source layout is unchanged.

Run from the repository root with its configured Flutter SDK:

```bash
export XDG_CONFIG_HOME=/tmp/swaybound-flutter-config
export FLUTTER_SUPPRESS_ANALYTICS=true DART_SUPPRESS_ANALYTICS=true CI=true
arch -arm64 /bin/bash scripts/flutter-tool.sh analyze --no-pub
arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub --reporter expanded
arch -arm64 /bin/bash scripts/flutter-tool.sh build ios --simulator --debug --no-codesign --no-pub
git diff --check
```

Capture the production widgets, using SDK fonts and the application's palette:

```bash
SWAYBOUND_CAMPAIGN_CAPTURE=/tmp/swaybound-campaign-capture SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub test/campaign/campaign_layout_test.dart test/campaign/campaign_widget_test.dart
SWAYBOUND_STATION_CAPTURE=/tmp/swaybound-station-capture SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub test/gameplay/native_station_page_test.dart
```

## Visual evidence

These are renders of the production Flutter widgets. The station images use
small controlled fixture rooms; they are not physical-device screenshots.

- [844 × 390 journey](journey-844x390.png)
- [568 × 320 journey](journey-568x320.png)
- [Large-text guide](journey-large-text-guide.png)
- [Waiting for native input](native-station-waiting-568x320.png)
- [Visible microphone authorization](native-station-permission-568x320.png)

## Physical-device investigation remains separate

The user reports that native ferry/elevator tilt works on an iPhone 16 Pro.
Initial read-only USB debugger inspection of the connected iPhone (iOS 18.7.8)
found the live **1-4 · Folding Crossing** game with `_stationOpen=false` and zero
live StationController, StationPage state, SensorSession or MediaSensorDevice
instances. No capture had started in that inspected state.

The current Dart implementation was then synchronized to that debug instance.
Incremental hot reload against the old running app produced a constructor
mismatch. A full hot restart recovered the application; subsequent inspection
found the new CampaignPage, zero ErrorWidgets and no new runtime exceptions.
The existing **7 of 16** cleared-stage record remained intact. This verifies
the current running instance, not a newly installed signed application bundle.

The debugger used the campaign's normal launch method to reopen 1-4 and normal
right-direction input to move into its marked area. The same method used by the
Sensor station button then opened StationPage. Choosing Native and starting
capture on the actual device produced **tiltX: ready, quality 1000/1000**.
At the sampled instant, the relative value was zero and the bridge remained
upright. Motion permission is therefore not blocking this
observed capture. This does not establish the cause of the earlier report or
confirm physical tilt-to-bridge movement. The user has been asked to tilt and
hold the phone to verify that final response. Each input clip stops after
60 seconds; if it has stopped, Start input must be pressed again before testing.

The iOS usage-description keys and plugin registration are present. Core
Motion is started through [CMMotionManager](https://developer.apple.com/documentation/coremotion/cmmotionmanager);
absence of a separate permission dialog alone does not prove a missing motion
adapter. Microphone authorization uses Apple's
[AVCaptureDevice requestAccess](https://developer.apple.com/documentation/avfoundation/avcapturedevice/requestaccess(for:completionhandler:)).
No permission declaration or signing change was needed for these UI fixes.

Device acceptance still requires native input to reach a ready state and the
actual mechanism to respond: lower and lock 1-4's bridge, align the compass
bridges, aim 2-3's prism, and explicitly allow/start the microphone for 2-4.
The fixed status area makes the exact waiting or failure state readable.

Changes and validation remain local. Personal Xcode project/signing edits were
preserved and excluded from these commits.

## Follow-up: folding bridge tilt in ordinary gameplay

The user clarified that the failed action was tilting in the normal game,
not tilting after starting a paused sensor station. The old game created a
native input owner only for boarded ferries/elevators. At 1-4's marked shore
there was no live native owner, despite the on-screen tilt instruction.

A regression now loads the actual 1-4 map, walks normally to the shore and
uses the in-game **Use phone tilt** action. On an isolated HEAD copy, both
landscape cases failed because that action did not exist. With the fix, the
same cases pass through the actual native method/event-channel boundary,
independent monotonic clock domains, feature calibration, the running Flame
loop and the unchanged bridge simulation. Raw gravity first lowers the board
partway, then locks it. The test also pauses, sends an old-session event,
continues without automatic capture, explicitly restarts and locks the bridge.

`GameplayMotionInput` is the shared owner for the currently eligible transport or
marked-area motion mechanism. The source remains native in ordinary game input provenance.
Leaving the supported shore, pausing, losing the route, retrying or locking the
bridge releases capture. Touch controls still opens an equivalent station and
waits for the live owner to release the shared native plugin first. No map
schema, content hash, lock threshold or collision rule changes are needed.

Focused command (2 passed):

```bash
XDG_CONFIG_HOME=/tmp/swaybound-flutter-config FLUTTER_SUPPRESS_ANALYTICS=true DART_SUPPRESS_ANALYTICS=true CI=true arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub test/gameplay/folding_bridge_native_gameplay_test.dart --reporter expanded
```


## Later-stage entry audit

The same investigation was extended to all 16 story stages and four device
labs. The manifest binds 30 mechanism instances across 13 processed channels.
No level geometry, map identity or mechanism timing has changed.

| Stages | Mechanisms | Corrected entry |
| --- | --- | --- |
| 1-1 | Basic movement | No sensor entry needed |
| 1-2, 1-3 | Ferry, lift | Existing live onboard tilt retained |
| 1-4 | Folding bridge | Live phone tilt from marked shore |
| 2-1, 2-2 | Compass bridges | Live phone compass from marked area |
| 2-3 | Prism bridge | Live phone rotation from marked area |
| 2-4, 3-1, 3-2 | Bellows, rhythm locks, quiet crystal | Explicit microphone entry, access if needed, then Start |
| 3-3, 3-4 | Colour/shadow and rhythm | Explicit camera/microphone entry for the displayed mechanism |
| 4-1 | Colour and lift | Camera station and live onboard lift |
| 4-2 | Prism and timed stability bridge | Live rotation and balance; active stability does not stop capture |
| 4-3 | Rhythm and ferry | Microphone station and live onboard ferry |
| 4-4 | Lift, prism, rhythm, colour | Corresponding explicit live or stationary entry |
| Lab 1 | Proximity ward | Explicit proximity station |
| Lab 2 | Ambient bloom | iPhone native light unavailability shown; Touch controls offered |
| Lab 3 | Pressure lift | Explicit pressure sample; existing sample-then-ballast flow retained |
| Lab 4 | Region star | Manual seed primary; optional explicit device region |

The displayed mechanism and the motion owner share one selection. A paused
entry also puts that mechanism first when several activation areas overlap.
Explicit Native/Touch actions override the opposite stored input preference.
Neither walking into an area nor opening a native station requests permission
or starts collection. Microphone/camera/location access remains separate from
Start. On narrow landscape screens, the equivalent-input panel yields to the
active mechanism card; its scrollable actions stay above movement controls.
Entering or leaving a station area updates the HUD immediately instead of
waiting for the next elapsed-second refresh.

Campaign briefings and their generation source now use the same exact button
names. Historical fixture/simulator evidence above is separate from subsequent
physical-device acceptance.


### Final local software checks for the entry fix

- `arch -arm64 /bin/bash scripts/flutter-tool.sh analyze --no-pub`: no issues.
- `arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub --reporter expanded`:
  **533 passed**, one web-only component case skipped on the VM platform.
- `node --check scripts/generate-campaign-levels.mjs` and
  `node scripts/generate-campaign-levels.mjs --check`: passed; generation is stable.
- Manifest comparison confirms only briefing text changed. All 20 referenced
  level files and content hashes are unchanged.
- The native-boundary regressions cover both landscape tilt directions,
  compass alignment/lock, prism rotation/unfolding and ongoing timed stability
  sampling. Raw readings pass through the real input session and game loop.
- Fifteen actual LevelScreen station-routing cases verify explicit mode over
  the opposite saved preference, separate permission/Start, and selection of
  the displayed unsolved mechanism when activation areas overlap.
- The ordinary-font suite and the final SDK-font capture run both passed the
  568 × 320 safe-area and 1.8× text/control-layout cases. These renders were
  visually inspected: [normal text](live-motion-controls-568x320.png) and
  [large text, scrolled to actions](live-motion-controls-large-text.png).

Final capture command uses the same Flutter environment above:

```bash
SWAYBOUND_BRIDGE_CAPTURE=/tmp/swaybound-bridge-controls-final SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub test/gameplay/folding_bridge_controls_layout_test.dart --reporter expanded
```


### Signed-device installation status

A local `flutter run --machine --debug --no-pub -d <paired-device>` was started
for the connected iPhone 16 Pro using the existing team and bundle identifier.
The build reached `codesign`; inspection found the signing and system
SecurityAgent processes waiting. The computer-control tool cannot access the
protected authentication interface, so the user was asked to handle any
codesign/keychain prompt directly on the Mac. At this checkpoint the new
signed bundle has **not** been confirmed installed, and the old running phone
instance must not be used to judge this fix.

After signing completes, device acceptance is: open 1-4, stand in the marked
shore, choose **Use phone tilt**, hold the normal playing pose for centring,
then tilt right about 10–15 degrees and hold until the clasp locks. For 2-1/2-2
use **Use phone compass**; for 2-3 use **Use phone rotation**. 2-4 uses
**Open microphone controls**, optional **Allow microphone**, then **Start
input**. Physical response and comfort remain separate from raw-input fixtures.

The code/test change is local commit `82106d4`. No push, PR or deployment was
performed. The personal Xcode project/signing file was excluded and its SHA-256
remains `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`.

## Follow-up: full rotation, separate targets and live microphone

This revision addresses the subsequent phone feedback about chapter two. The
earlier results and installation checkpoint above remain historical records.

- **North Garden:** compass definition 2 follows a complete turn, including
  fast turns and the north seam. N/E/S/W remain fixed on the rim. Holding within
  the target arc for one second fills the ring; the board then settles onto the
  banks and locks. An unfinished board never becomes a walkable platform.
- **Prism Observatory:** prism definition 2 maps the default physical turn
  approximately 1:1 across the full circle. Crossing 180 degrees or changing
  the screen orientation preserves the starting reference. Light extends to
  the viewport edge and remains visible when its source is outside the viewport.
  A ray pointing away from the viewport does not reverse into it.
- **Several live mechanisms:** the pinned **Control:** row selects and
  highlights the next eligible object. Numbered marks distinguish repeated
  components. Switching stops the previous owner; press **Use** to start the
  selected object. Native samples carry the chosen entity ID, so neighbouring
  prisms using the same channel do not rotate together.
- **Microphone:** **Use microphone** now starts sound, rhythm, pitch and quiet
  mechanisms in ordinary gameplay. Permission is requested when needed; stay
  in the marked area and quiet for two seconds to calibrate, then make the
  required sound. Music and effects stop before acquisition and resume only
  after the complete capture owner closes. A permanent latch stops capture;
  pause, leaving the area, retry and focus loss also stop it. Denial and failed
  startup show an error without leaving audio muted. Touch controls retain the
  paused station workflow.
- **Campaign:** the redundant Garden Steps entry is removed from the journey.
  North Garden remains **2-1**, Prism Observatory becomes **2-2**, and Chime
  Relay becomes **2-3**. There are 15 story stages and four laboratories. Old
  progress records still resolve to an available stage; displayed numbering
  does not rewrite snapshot titles or hashes.

Compass/prism definitions 1 and 2 both remain supported by the contracts, mobile
runtime, API snapshot capabilities and desktop renderer. Only North Garden and
Prism Observatory opt into definition 2. Other authored snapshots retain their
versions. Garden Steps' original asset remains available for historical loads;
its generator entry is retired. Native gameplay and paused station acquisition
share `SensorSession`; full-circle prism normalization is chosen by the owning
component version. `WorldInputFrame.targets` applies selection at the shared
simulation boundary.

### Regression evidence

The original compass capped a quarter turn at 70 degrees, and a fast turn could
reverse while its animation caught up. The original prism mapped a 45-degree
turn to the maximum input value and lost its reference at an orientation
change. The original LevelScreen had no live microphone action and broadcast
a selected prism's input to its neighbour. These cases were reproduced as
failing tests before their fixes.

The final tests drive raw native method/event-channel readings and PCM through
the production capture, feature, gameplay and rendering paths. They cover old
and new definition versions, continuous turns, selection by actual widget taps,
stale input, denied access, full asynchronous cleanup, paused/left/retried
capture, and pulse identity after an input restart. Campaign tests cover both
completed and incomplete retired-stage saves, unlock continuity, and matching
titles across cards, guides and the launched game.

| Final check | Result |
| --- | --- |
| `flutter-tool.sh analyze --no-pub` | No issues |
| `flutter-tool.sh test --no-pub --reporter expanded` | 571 passed; one web-only test skipped |
| Contracts tests and generated fixtures | 43 passed |
| Web tests / typecheck / lint | 125 passed; typecheck and lint passed |
| API unit tests / database integration / typecheck / lint | 8 unit and 43 integration tests passed; typecheck and lint passed |
| Desktop playtest runtime and compiled JS bridge | 34 runtime checks passed; JS bridge passed |
| Web production build | Passed; existing bundle-size advisory remains |
| Campaign generator `--check` | All eight generated active stages match |
| `flutter-tool.sh build ios --debug --no-pub` | Signed device build passed |
| Local `devicectl device install app` | New bundle installed on the paired iPhone 16 Pro |
| `git diff --check` | Passed |

The full mobile suite used the Flutter environment documented above. Node
workspace checks use the pinned wrapper from the repository root:

```bash
arch -arm64 /bin/bash scripts/node-tool.sh npm run test --workspace @journalocracy/contracts
arch -arm64 /bin/bash scripts/node-tool.sh npm run test --workspace @journalocracy/web
arch -arm64 /bin/bash scripts/node-tool.sh npm run typecheck --workspace @journalocracy/web
arch -arm64 /bin/bash scripts/node-tool.sh npm run lint --workspace @journalocracy/web
arch -arm64 /bin/bash scripts/node-tool.sh npm run test --workspace @journalocracy/api
arch -arm64 /bin/bash scripts/node-tool.sh npm run typecheck --workspace @journalocracy/api
arch -arm64 /bin/bash scripts/node-tool.sh npm run lint --workspace @journalocracy/api
arch -arm64 /bin/bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api
arch -arm64 /bin/bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web
arch -arm64 /bin/bash scripts/node-tool.sh npm run build --workspace @journalocracy/web
arch -arm64 /bin/bash scripts/node-tool.sh node scripts/generate-campaign-levels.mjs --check
```

### Production render captures

These use controlled native-input fixtures and the production Flutter/Flame
tree. They are not physical-sensor accuracy evidence or screenshots of the
connected phone. The microphone calibration capture intentionally shows the
visible calibration stage; the completed capture shows the in-world latch.

- Compass turn: [east](sensor-followup/compass-v2-east.png),
  [south](sensor-followup/compass-v2-south.png),
  [west](sensor-followup/compass-v2-west.png),
  [north](sensor-followup/compass-v2-north.png).
- [Second prism selected](sensor-followup/prism-select-second.png).
- [Live microphone calibration](sensor-followup/microphone-live-calibration.png).
- [Microphone result locked in the running game](sensor-followup/microphone-live-locked.png).

Reproduce these captures with the same Flutter environment:

```bash
SWAYBOUND_SENSOR_CAPTURE=/tmp/swaybound-sensor-capture SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub test/gameplay/live_microphone_gameplay_test.dart test/gameplay/selected_mechanism_input_test.dart --reporter expanded
SWAYBOUND_REDESIGN_CAPTURE=/tmp/swaybound-rotation-capture SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub test/presentation/paper_redesigned_mechanisms_test.dart --plain-name 'v2 full rotation' --reporter expanded
```

### Remaining phone acceptance

On the newly installed version, start **Use phone compass** in 2-1 and make a
continuous turn before dwelling at north. The board should pass all four
directions without a hard stop, then settle and stay locked after the hold.
In new 2-2, start **Use phone rotation**, allow centring and rotate the phone
around its screen-normal axis. At default sensitivity a complete physical turn
should sweep a complete beam circle without a reset as the UI rotates; hold
briefly on the receiver to lock. In new 2-3, **Use microphone** must keep the
game visible, show calibration, then inflate and latch the bellows from sound.
Physical comfort, compass quality and microphone behaviour in the user's room
remain device acceptance checks. Injected fixtures do not replace them.

The installed debug process was observed on the phone. Xcode's current launch
console reached Dart JIT and the running VM service without a Flutter exception
in the inspected output. Flutter's wireless service discovery still timed out;
its discovery session was detached after this inspection. This is startup
evidence, not confirmation of the phone's visible level or sensor response.
The API integration suite used only the existing dedicated loopback test
database; the database service was stopped again after the checks.

The implementation is local commit `b7864d1`; campaign removal and renumbering
are local commit `cd50a63`. Their test evidence describes the integrated result.

All work remains local. Personal signing configuration was unchanged and is
excluded from the commits; no push, PR or deployment was performed.

## 2026-09-14 Xcode build recovery

The user's native Xcode build failed with four plugin errors:
`Unable to find module dependency: 'Flutter'`. The camera, recording, audio
playback and Swaybound sensor plugins all failed at their Flutter import.
The same failure was reproduced from the repository root, with exit code 65:

```bash
xcodebuild -workspace apps/mobile/ios/Runner.xcworkspace -scheme Runner -configuration Debug -destination 'generic/platform=iOS' -disableAutomaticPackageResolution build
```

`Generated.xcconfig` retained a `CONFIGURATION_BUILD_DIR` override pointing to
`apps/mobile/build/ios/iphoneos`. Its modification time was September 12 at
18:36, during the earlier interrupted wireless debug launch. The scheme's
pre-action prepared Flutter in that overridden directory, while the failing
Swift commands searched `DerivedData/Runner-*/Build/Products/Debug-iphoneos`.
The framework and module map existed in the first directory but not the second.

The local Flutter SDK documents the override as temporary CoreDevice launch
state and removes it in the launch operation's `finally` block. An interrupted
process leaving that cleanup unfinished is consistent with this evidence.
The shared scheme and Swift package references were intact; no plugin source
or signing change was required. Flutter regenerated its own local settings:

```bash
XDG_CONFIG_HOME=/tmp/swaybound-flutter-config FLUTTER_SUPPRESS_ANALYTICS=true DART_SUPPRESS_ANALYTICS=true CI=true arch -arm64 /bin/bash scripts/flutter-tool.sh build ios --debug --config-only --no-codesign --no-pub
```

The command exited 0 and removed the temporary override. The **identical**
`xcodebuild` command then exited 0 with `BUILD SUCCEEDED`, including signing.
An independent **Product → Build** (`⌘B`) in the user's open Xcode workspace
also completed: the activity bar read `Build Succeeded` at 22:32, and its build
record reported zero errors and zero warnings.
This red-to-green native build is the regression check for this local generated
configuration problem; the unchanged Dart/gameplay suites were not rerun.
The personal `project.pbxproj` SHA-256 remained
`2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`.
