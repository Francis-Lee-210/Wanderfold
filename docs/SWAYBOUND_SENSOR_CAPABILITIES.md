# Swaybound multisensor capabilities and level-design rationale

Checked: 2026-09-07 (Pacific/Auckland). **Historical technical research and
implementation proposal, not proof of native integration or device acceptance.**
The camera-gameplay and device-lab proposals below predate their retirement.
For current supported gameplay and permissions, use the
[Mobile walkthrough](MOBILE_WALKTHROUGH.md) and [test guide](WEB_MOBILE_TEST_GUIDE.md).

This record supported the authorised full-project expansion. It did not
retroactively change the team's original `FIRST_RELEASE_MVP.md`; the
[master plan](SWAYBOUND_MASTER_PLAN_ZH.md) defined the expanded scope.

## 1. Requirements and counting

The requirement was to involve more **distinct physical sensors** in play.
Tilt, shake, steadiness and rotation can produce different mechanisms while
still relying on only two main hardware sources: accelerometer and gyroscope.

Proposed delivery targets at the time:

- **Five main-story hardware categories:** accelerometer, gyroscope, magnetometer,
  microphone and camera. Each needed an editor-authorable teaching mechanism
  completable with native phone input.
- **Three additional capability challenges:** proximity, barometer and standalone
  ambient light. Provide real adapters, detection, demonstration rooms and tests.
  Native entry depends on platform/device support; synthetic or touch input
  must not be presented as successful physical hardware use.
- **A ninth category, location/GNSS-related capability:** optional stationary
  sampling, a region seed or Easter-egg entry, not a main movement requirement.
- Touch was existing input, not an added category. Haptics, speakers and flash
  are outputs. Gravity, linear acceleration, fused attitude and camera-derived
  brightness are processed signals, not extra hardware categories.

Android distinguishes physical and software sensors and requires per-device
availability checks. Apple likewise requires checking capabilities before
starting Core Motion services.
[Android overview](https://developer.android.com/develop/sensors-and-location/sensors/sensors_overview),
[Apple Core Motion](https://developer.apple.com/documentation/coremotion/).

By 2026-09-08 the local branch had native bridges for motion, magnetic field,
pressure, proximity and Android ambient light, plus microphone PCM, camera
preview and local image processing. Audio/image paths had separate consent,
calibration, quality gates and in-memory fixtures. Location, replay and in-level
native-source selection remained future work; physical acceptance was not
claimed. See the [sensor runtime record](SWAYBOUND_SENSOR_RUNTIME.md).

## 2. Nine-category capability matrix

“Available integration path” means a documented API exists, **not that this
project already implemented it or every iPhone/Android device contains it**.
Record permission, hardware presence, freshness, quality and level usability
separately.

| Hardware | Gameplay signal | iOS route | Android route | Planned scope and limits |
| --- | --- | --- | --- | --- |
| Accelerometer | Gravity direction, gravity-removed acceleration, brief movement | `CMMotionManager` acceleration/device motion | `TYPE_ACCELEROMETER`, with linear acceleration/gravity fusion as needed | Main story: tilt rails and gentle resonance. Raw acceleration includes gravity and is not displacement. |
| Gyroscope | Angular velocity and rotation relative to calibrated attitude | Core Motion gyro/device motion | `TYPE_GYROSCOPE`, optionally fused rotation vector | Main story: prism turning and steady bridges. Attitude is processed output, not another motion sensor. |
| Magnetometer | Three-axis field, tilt-compensated direction and quality | Core Motion magnetic field; Core Location heading when needed | `TYPE_MAGNETIC_FIELD` with gravity | Main story: north dial/compass windmill. Use broad sectors and calibration; do not promise universally stable absolute heading. |
| Microphone | Local level envelope, beat onsets, optional fundamental frequency | `AVAudioEngine` input tap/audio samples and recording consent | `AudioRecord`, `RECORD_AUDIO` | Main story: soft-voice bellows and rhythm gates. Not a calibrated sound-pressure meter; pitch/rhythm processing is not speech recognition. |
| Camera image sensor | Dominant colour, local luminance change, covering state | `AVCaptureVideoDataOutput`, camera consent | CameraX `ImageAnalysis`, `CAMERA` | Historical main-story proposal: colour crystals and shutters. Process local frames without saving photos; image brightness is not standalone lux sensing. |
| Proximity | Near/far, or distance on some Android devices | Enable and check `UIDevice.isProximityMonitoringEnabled` / `proximityState` | `TYPE_PROXIMITY`, inspect actual range/mode | Challenge: hand-cover shield. Test iOS screen-off effects, landscape grip and sensor position physically. |
| Barometer | Pressure and, where available, relative altitude | `CMAltimeter`, capability/permission checks | `TYPE_PRESSURE` | Challenge: sampled pressure/buoyancy puzzle. Do not promise reliable platform control from lifting a phone 20 cm. |
| Standalone ambient light | Lux and relative occlusion | SensorKit has light data but requires research eligibility/entitlement; not a general live game API | `TYPE_LIGHT` where present | Primarily supported Android challenges. An iOS camera alternative must retain a distinct name, source and hardware count. |
| GNSS/location capability | Region, accuracy and sample time | Core Location while-in-use access | Foreground permission/location API | Optional stationary region seed or equally difficult bonus stage. Fused system location is not proof of direct GNSS on every callback. |

Primary references for the matrix:

- Motion: device motion supplies processed gravity, user acceleration and
  attitude; Android distinguishes hardware and derived sources.
  [Apple processed motion](https://developer.apple.com/documentation/coremotion/getting-processed-device-motion-data),
  [Android motion](https://developer.android.com/develop/sensors-and-location/sensors/sensors_motion).
- Magnetic field/proximity: some devices offer only near/far. Heading, true
  north and GPS course differ; heading quality can be invalid.
  [Android position sensors](https://developer.android.com/develop/sensors-and-location/sensors/sensors_position),
  [Apple heading/course](https://developer.apple.com/documentation/corelocation/getting-heading-and-course-information),
  [headingAccuracy](https://developer.apple.com/documentation/corelocation/clheading/headingaccuracy).
- Audio: taps deliver buffers; `AudioRecord` exposes recording samples and
  requires permission.
  [Apple audio tap](https://developer.apple.com/documentation/avfaudio/avaudionode/installtap(onbus:buffersize:format:block:)),
  [Android AudioRecord](https://developer.android.com/reference/android/media/AudioRecord).
- Images: Apple exposes video-frame delegates; CameraX supplies analysable image
  formats and a processing lifecycle.
  [Apple video output](https://developer.apple.com/documentation/avfoundation/avcapturevideodataoutput),
  [CameraX analysis](https://developer.android.com/media/camera/camerax/analyze).
- Pressure/light: check altimeter support; Android exposes pressure/light;
  SensorKit requires research approval and entitlement.
  [CMAltimeter](https://developer.apple.com/documentation/coremotion/cmaltimeter),
  [Android environment sensors](https://developer.android.com/develop/sensors-and-location/sensors/sensors_environment),
  [SensorKit configuration](https://developer.apple.com/documentation/sensorkit/configuring-your-project-for-sensor-reading),
  [ambientLightSensor](https://developer.apple.com/documentation/sensorkit/srsensor/ambientlightsensor).
- Location: both platforms require permission; accept approximate Android
  location. Location services may combine GPS, Wi-Fi and other inputs.
  [Apple while-in-use permission](https://developer.apple.com/documentation/corelocation/cllocationmanager/requestwheninuseauthorization()),
  [Android permissions](https://developer.android.com/develop/sensors-and-location/location/permissions),
  [Core Location](https://developer.apple.com/documentation/corelocation),
  [Android location updates](https://developer.android.com/develop/sensors-and-location/location/request-updates).

## 3. Mechanism catalogue and pacing

Names were design placeholders, and values were **prototype starting points,
not measured optimal settings**. Separate character movement from mechanism
input. Put actions needing voice, aiming or a free hand at safe rest points,
lock the completed state, then return to platforming.

| Mechanism | Real source/action | Effect | Author parameters / prototype baseline | Equivalent input |
| --- | --- | --- | --- | --- |
| Tilt rail | Accelerometer/gravity; small tilt around a comfortable grip | Move a platform along an authored rail | Neutral angle, about 3° dead zone, about ±15° active range, speed/easing | Bidirectional slider |
| Resonance stone | Gravity-removed acceleration; one gentle shake | One pulse toggles a mechanism | Calibrated threshold, minimum window, about 800 ms cooldown; reject repeated noise | Tap button |
| Prism wheel | Gyro/relative attitude; small rotation | Redirect light | Neutral pose, scale, about ±25° range, snapping/locking | Drag dial |
| Steady light bridge | Windowed gyro and user-acceleration stability | Charge a temporary bridge | About 1 s stability window, 1.5–2 s charge, instability grace, hold duration | Hold charge |
| Compass windmill | Magnetic field plus gravity; turn slowly into a sector | Select a route or unlock | Target sector, ±20–30° tolerance, about 0.8 s dwell, quality gate | Compass dial |
| Soft-voice bellows | Gentle voice/taps through microphone | Relative loudness inflates bellows/platform | About 2 s background sample, relative threshold, smoothing, output clamp | Airflow slider |
| Echo rhythm gate | Two or three soft beats | Sequence opens exit | Beat count, interval/tolerance, noise floor, cooldown | On-screen beat key |
| Pitch flower | Optional comfortable humming | Choose high/low resonance | Personal range, fundamental confidence, hold duration; no music theory/perfect pitch | High/low buttons |
| Colour crystal | Rear camera aimed at nearby colour or supplied card | Select a colour door | Sample region, target categories, minimum saturation, about 0.5 s stable sample, confirmation | Colour-card selection |
| Light shutter | Cover/uncover camera | Toggle light/shadow world | Baseline, relative threshold, hysteresis, about 0.4 s dwell; label Camera | Light/shadow buttons |
| Hand-cover shield | Real proximity; cover briefly then release | Store shield or toggle barrier | Near/far debounce, dwell, release trigger; safe rooms only | Shield key |
| Light-seeking flower | Real ambient-light sensor; cover/uncover | Open/close petal platforms | Lux baseline, low/high thresholds, relative change, about 0.5 s debounce; label Ambient light | Brightness slider |
| Pressure island | Real pressure; stationary environment sample | Set density/initial buoyancy, then solve with ballast | Sample duration, reference pressure, normalisation/clamp; no tiny height gesture required | Manual environment setting |
| Regional star map | Optional one-off stationary location | Region seed/decorative chart or equal-difficulty bonus | Freshness, accuracy bound, coarse region, default seed | Manual region/random seed |

The original five main categories were intended for formal content, with three
additional adapter/challenge commitments. Unstable physical interaction called
for recorded changes to pacing, thresholds or implementation, not an automatic
reduction of the historical sensor-diversity goal to motion alone.

### Combining mechanisms

1. Teach each source safely and show the active source/readiness clearly.
2. Let players acquire/lock an environmental state before jumping, for example
   sample colour → lock it → cross matching platforms.
3. Normally require no more than two simultaneous continuous inputs. Do not
   combine camera aiming, compass reading or voice with precise jumping.
4. Build varied chains: magnetic route selection → microphone inflation → tilt
   rail adjustment → jump across.
5. Provide explicit equivalents for silent settings, colour-vision differences,
   reach limitations and permission denial, with accurate source labels and no
   reduction of content access. This is the historical proposal, not a guarantee
   that every current stage offers every equivalent input.

## 4. Five technical distinctions

### 4.1 Magnetometer, heading and relative gyro rotation

A magnetometer measures a field. A compass additionally needs grip/coordinate
transforms and quality assessment. Negative Apple `headingAccuracy` indicates
invalid data, potentially from calibration or local interference.
[Apple headingAccuracy](https://developer.apple.com/documentation/corelocation/clheading/headingaccuracy).

A magnetic mechanism needs direction sectors, quality feedback and magnetic
input evidence. Turning a dial with gyro alone must not be counted as
magnetometer use. Preserve mechanism state on interference, offer recalibration
or an equivalent input and avoid suddenly dropping the character.

Do not collect GPS incidentally for compass play. If the chosen heading adapter
requires location access, record that dependency and compare the Core Motion
field route. Match `landscapeLeft` / `landscapeRight` rather than assuming a
portrait phone-top axis.

### 4.2 Camera brightness is not ambient illuminance in lux

Frame colour/luminance depends on exposure, white balance, subject and direction.
CameraX analysis/exposure controls support image-feature mechanisms, not a
standalone illuminance guarantee.
[ImageAnalysis](https://developer.android.com/media/camera/camerax/analyze),
[CameraX configuration](https://developer.android.com/media/camera/camerax/configuration).

A light/shadow door could support `cameraLuminance` and `ambientLux` adapters,
with different units, thresholds and capability labels. A camera alternative
must never be described as iPhone standalone ambient-light hardware use.

### 4.3 iOS proximity can dim or turn off the display

Apple's current `UIDevice` API requires checking whether enabling monitoring
succeeds. Its deprecated proximity property explicitly documented possible
screen-off behaviour. That old API is historical evidence of a platform risk,
not an implementation recommendation.
[Current property](https://developer.apple.com/documentation/uikit/uidevice/isproximitymonitoringenabled),
[historical property](https://developer.apple.com/documentation/uikit/uiapplication/proximitysensingenabled).

Enable only inside a brief mechanism room; suspend hazards/timers while covered,
lock the result after release and stop monitoring. Physically test display/touch
effects, sensor location, both landscape orientations, accidental palm input and
cases. If unusable on a model, show unsupported with a reason and retain an
equivalent route. Android may also provide near/far rather than continuous
centimetres.
[Android proximity](https://developer.android.com/develop/sensors-and-location/sensors/sensors_position).

### 4.4 Pressure is not an instant centimetre-scale height joystick

Apple `relativeAltitude` is relative to the first event; `CMAltimeter` requires
capability/permission checks. API existence does not establish reliable
recognition of a 20 cm lift.
[relativeAltitude](https://developer.apple.com/documentation/coremotion/cmaltitudedata/relativealtitude),
[CMAltimeter](https://developer.apple.com/documentation/coremotion/cmaltimeter).

The proposal therefore preferred environment-pressure sampling puzzles. Measure
noise, drift, update rate and changes across sessions. Keep small height gestures
experimental until repeatable separation is demonstrated; do not amplify tiny
arbitrary fluctuations into claimed lift detection. At the recorded review,
`sensors_plus` documented that iOS barometer frequency is controlled by
`CMAltimeter`, ignoring the requested interval.
[Publisher documentation](https://pub.dev/packages/sensors_plus).

### 4.5 SensorKit ambient light is not a general game API

SensorKit defines light samples but requires approved research and a dedicated
entitlement. The proposal did not treat it as a freely available real-time
interface for an ordinary App Store game.
[Configuration](https://developer.apple.com/documentation/sensorkit/configuring-your-project-for-sensor-reading),
[light data](https://developer.apple.com/documentation/sensorkit/srsensor/ambientlightsensor).

Specify Android `TYPE_LIGHT`; report native iOS ambient light as
unavailable/restricted and list camera light/shadow separately. Do not fill the
gap with private APIs.

## 5. Modules and data contracts

These were proposed responsibilities, not claims that classes with these exact
names already existed.

| Layer | Responsibility | Change example |
| --- | --- | --- |
| `SensorCapabilityProvider` | Hardware/API/permission/quality/platform detection | Missing Android barometer changes the capability result only. |
| `NativeSensorAdapter` | Subscription, units/timestamps, errors and lifecycle | Replacing a Flutter plugin does not change collision rules. |
| `SignalProcessor` | Coordinates, gravity separation, filtering, windows, baseline/confidence | Tuning the noise gate affects audio signals only. |
| `InputBinding` | Map sensor/touch/replay into canonical mechanism input | Add controls without duplicating mechanism behaviour. |
| `MechanismSystem` | Consume canonical input and update state | A shutter does not directly access camera/permissions. |
| `MechanismRegistry` | Schema/defaults/editor controls/dependencies/preview/help | One registration informs editor, validation and runtime. |
| `ReplaySource` | Synthetic or explicitly authorised trajectories using the same protocol | CI verifies mechanics without claiming physical tests. |

Levels store only allowlisted `mechanismType`, `mechanismVersion`, parameters,
connections and binding policies. They must not carry native code, scripts,
camera URLs, recording-upload destinations, coordinates or permission actions.

Canonical input can be scalar `[-1, 1]`, boolean, event or category; each sample
carries time, source, quality and calibration identity. Keep permission/quality
separate from values: zero audio must not automatically mean measured quiet,
since denied access can also yield zero samples.
[Apple recording permission](https://developer.apple.com/documentation/avfaudio/avaudioapplication/requestrecordpermission(completionhandler:)).

Suggested states: `unsupported`, `permissionRequired`, `denied`, `calibrating`,
`ready`, `degraded`, `interrupted`. A single `bool hasSensor` cannot express them.

Prefer maintained plugins where suitable: `sensors_plus` for acceleration,
gyro, magnetometer and barometer, with camera/audio isolated. Use small
Swift/Kotlin adapters for proximity, Android light or fused attitude where a
plugin lacks needed quality/lifecycle controls. The publisher documents missing
hardware handling and that Android actual intervals may differ from requests.
[Plugin documentation](https://pub.dev/packages/sensors_plus).

## 6. Permissions, local processing and cost

| Capability | Permission/configuration path | Proposed handling |
| --- | --- | --- |
| Motion/pressure | iOS `NSMotionUsageDescription`, service-specific access; Android requirements for target SDK | Subscribe only when needed; stop on pause/background; recheck quality and recalibrate on return. |
| Microphone | iOS `NSMicrophoneUsageDescription`/recording consent; Android `RECORD_AUDIO` | Explain before first sound mechanism; derive level/rhythm/pitch from short in-memory PCM buffers, then discard. No saved recordings, transcription or raw uploads. |
| Camera | iOS `NSCameraUsageDescription`; Android `CAMERA` | Shared resource ownership for QR and historical gameplay sampling; visible preview during sampling, immediate release on exit, only normalised features passed to gameplay. |
| Proximity/light | Public APIs and real device capabilities | Do not treat proximity as an ordinary button that bypasses OS display behaviour; no SensorKit research entitlement dependency. |
| Optional location | iOS while-in-use; Android foreground, approximate accepted | Request only on deliberate bonus entry; one sample, coarse local seed, no background tracking/precise-coordinate upload. |

Permission references:
[Core Motion](https://developer.apple.com/documentation/coremotion/),
[Apple media consent](https://developer.apple.com/documentation/avfoundation/requesting-authorization-to-capture-and-save-media),
[recording access](https://developer.apple.com/documentation/avfaudio/avaudioapplication/requestrecordpermission(completionhandler:)),
[AudioRecord](https://developer.android.com/reference/android/media/AudioRecord),
[CameraX architecture](https://developer.android.com/media/camera/camerax/architecture),
[Android location permission](https://developer.android.com/develop/sensors-and-location/location/permissions).

Prototype budgets: request motion around 30–60 Hz, audio features 20–30/s and
low-resolution regional image analysis 5–10/s; accept pressure at the actual
system rate. Use timestamps/latency to decide usability; requested frequency is
not measured frequency. Keep at most one pending image and drop old frames
rather than blocking rendering. CameraX and Apple provide analysis/discard
mechanisms.
[CameraX analysis](https://developer.android.com/media/camera/camerax/analyze),
[Apple delegate configuration](https://developer.apple.com/documentation/avfoundation/avcapturevideodataoutput/setsamplebufferdelegate(_:queue:)).

Reduce/pause game playback that the microphone could capture; test headphones,
calls, route changes and ambient noise. Prefer camera flow: safe room → brief
sample → confirm/lock → release camera → resume. These remained product choices
to validate.

## 7. Delivery and physical evidence

### 7.1 Complete delivery for each source

- Official API/plugin route and permission configuration.
- Real native adapter with missing/denied/interrupted handling.
- Meaningful processing tests for noise, limits, duplicates and late samples.
- Editor configuration, structural validation, help and save/load round trips.
- Teaching/challenge room completable with hardware on a supported device.
- Equivalent touch input and accurate source labelling.
- Device/OS/build, scenario, results and limitations.

### 7.2 Record evidence states separately

| State | Establishes | Does not establish |
| --- | --- | --- |
| Official documentation support | A public platform integration route | Hardware on this device or implementation in this repository |
| Code/automated checks | Tested adapter/mechanism behaviour | Good real grip, noise or lighting experience |
| Simulator/replay pass | Correct gameplay for a particular trajectory | Real hardware use or physical latency |
| Native device pass | Success for the stated device, OS, build and scenario | Universal device/environment compatibility |

Acceptance included both landscape orientations, neutral calibration, accidental
steady input, magnetic interference, quiet/noisy audio, dark/bright/mixed-colour
images, proximity/display effects, real pressure noise, absent Android light,
revoked access and pause/background recovery. Performance evidence included
frame time, input latency, temperature/sustained play and release after leaving
a mechanism.

Count the historical five main and three extra sources separately. Keep
“missing device evidence”, “platform unsupported” and “touch alternative used”
distinct rather than declaring all multisensor work complete. Location bonuses
had independent acceptance and did not gate main-story completeness.

## 8. What the research pass did and did not do

**Done:** on 2026-09-07, consulted Apple, Android and `sensors_plus` publisher
documentation online; organised nine capabilities, fourteen mechanism candidates,
platform differences, module responsibilities and verification requirements.

**Not done in that research pass:** installing dependencies, implementing
sensors, granting access, collecting raw audio/images/location, physical testing
or confirming final parameters. The designs were engineering proposals based
on those APIs, to be resolved through code and physical evidence.
