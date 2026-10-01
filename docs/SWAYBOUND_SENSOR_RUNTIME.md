# Sensor runtime: motion, in-memory media and coarse location

This is a partial implementation of the [nine-family plan](SWAYBOUND_SENSOR_CAPABILITIES.md), not completion of the multisensor campaign. Physical measurements and comfort remain deferred to user-led device testing.

## Current implementation

The private `packages/swaybound_sensors` Flutter plugin implements public iOS/Android motion, magnetic, pressure and proximity APIs, plus Android ambient light, one-shot coarse location and passive authorization checks. `MediaSensorDevice` adds microphone PCM capture through the pinned Flutter plugins. All nine protocol family identities are reported, with camera marked retired/unimplemented for gameplay; iOS general ambient light remains **unavailable/restricted**. Probing, opening the app, importing a level and entering Sensor Studio do not request permission. In ordinary gameplay, an eligible gold mark or carrier starts already authorized input; tap the compact yellow hint when a system access request is needed. Sensor Studio and the retained diagnostic station keep their explicit permission-then-Start workflow. Startup failure, permission and data quality are distinct from hardware presence.

The bridge owns motion acquisition instead of combining `sensors_plus` with an overlapping motion manager. It needs passive checks, acquisition clocks, calibrated magnetic quality, fused attitude and lifecycle cancellation. `sensors_plus` was reviewed first; its public streams alone do not express this complete contract. The initial path dependency changed no hosted versions. Media subsequently added `record: 7.1.1` and `camera: 0.12.1`, with no upgrades to existing locked versions; see [dependency provenance](SWAYBOUND_MEDIA_DEPENDENCIES.md).

## Responsibilities

- Plugin Dart library: device interface, capability/permission metadata and bounded native packets, independent of game rules.
- Swift/Kotlin: public API availability, units, boot timestamps, session generation, stream registration and foreground shutdown.
- `lib/sensors/sensor_features.dart`: pure tilt calibration, pulse cooldown, combined stability, quaternion-relative rotation, magnetic heading, pressure ballast, lux and near-then-far release.
- `media_features.dart`: bounded PCM-window extraction. `media_channel_processor.dart`: scalar-only noise/pitch calibration and audio pulse hysteresis. `sensor_signal.dart`: readiness, quality, confidence and saturation shared by these processors.
- `media_sensor_device.dart`: one foreground recorder owner, permission recheck, callback-clock mapping, cancellation and resource release. Stop invalidates pending initialization immediately.
- `sensor_session.dart`: serialized ownership, clock mapping, old-session rejection, freshness, pending pulse consumption and `WorldInputFrame` output.
- `synthetic_sensor_device.dart`: labelled scenarios with no native access, using the same feature processor.
- `sensor_lab_page.dart`: stationary diagnostics showing signal, required hardware, quality, collection state and all nine capabilities.

The native/synthetic `takeFrame()` boundary is implemented. `LevelScreen` uses one native gameplay owner and one yellow instruction for all eligible sensor kinds. Equivalent sliders, dials and pulses remain Web author controls. The retained diagnostic station supports native, synthetic, equivalent and replay selection; see [station transaction and replay format](SWAYBOUND_STATIONS_AND_REPLAY.md). Sensor Studio is a separate diagnostic page, not one of the four device-lab levels.

## Input semantics

The short `readClock()` handshake maps acquisition time into the app's monotonic clock; a handshake over 500 ms fails closed. Slow resource initialization is outside this clock measurement. Future packets beyond measured uncertainty and old/out-of-order packets are rejected. Start, stop, ownership changes and disposal invalidate earlier async work. Denied input stays denied until explicit restart/probe; explicit access-required status persists without turning into stale data or opening a stream. Terminal capture faults stop the session and show interrupted until an explicit restart. A malformed event stream stops capture.

`clearInput()` is the scalar input invalidation boundary. It discards values, calibration and queued pulses, rejecting callbacks acquired before its time barrier. Pulse sequences remain monotonic. A pulse is consumed once even if an idle reading arrived before the game frame. A grip orientation change clears output and requires recentering. No callback automatically restarts capture after backgrounding.

**Media differs from timestamped motion:** the plugins expose PCM callbacks without sensor acquisition timestamps. Media uses callback receipt, mapped conservatively to the boot clock; a multi-window PCM callback backdates its earlier windows by sample count. No claim of physical capture latency is made. The diagnostic station closes capture before returning to the room. Live gameplay instead captures while the selected mark/deck remains eligible, closes on departure, pause, focus loss, death, retry or disposal, and may start available input again after re-entry in active play. First access always requires the yellow hint; no late callback revives an invalidated owner. Clearing scalar state alone cannot flush buffers held inside a platform plugin. Stationary Studio recenter already stops/restarts the owner.

Fast data expires after 500 ms. Pressure has a 3 s lifetime and ambient light 5 s. These slow values produce a bounded derived hold with a current simulation tick while retaining the acquisition time in status; this is not a new hardware measurement. Unchanged Android on-change sensors can become stale under this conservative policy; physical testing must precede any explicit long-lived environmental-sample alternative. No-events startup becomes stale after 3 s, or 15 s for the one-shot location source.

Prototype thresholds: 0.6 s steady neutral pose; 3° dead zone; ±15° tilt; ±25° relative rotation; at least 0.8 s stability window; rest-armed motion pulses with 800 ms cooldown; magnetic quality ≥500/1000 and plausible strength; proximity near for 150 ms–5 s then release. Pressure averages stationary samples relative to 1013.25 hPa for environmental ballast, not centimetre movement. Lux remains distinct from camera luminance. These are starting values, not measured accuracy or comfort claims.

Media uses 16 kHz mono PCM16, 50 ms windows, digital RMS with DC removal, clipping rejection and bounded normalized autocorrelation for 70–700 Hz humming. Two seconds of quiet samples establish a median noise floor; constant/zero buffers never mean trustworthy silence. Audio level spans 0–24 dB above that floor, with a 12 dB onset, 6 dB rearm and 150 ms pulse cooldown. Even a suppressed onset must fall below the rearm threshold before another beat can count; a held sound never becomes a delayed beat. This permits the catalogue's shortest 200 ms target interval and its minimum 50 ms tolerance. The rhythm mechanism still enforces each map's beat count and timing: stages 4-3 and 4-4 retain two beats at 500 ± 200 ms. A stable half-second hum establishes pitch centre 500; one octave up/down maps to 1000/0. Confidence survives into the world frame. Gaps and bad input clear calibration.

Camera colour and brightness gameplay is retired. Camera ROI extraction,
calibration, synthetic pixels and live gameplay preview have been removed.
Legacy packet/channel names remain readable but produce no gameplay output;
`MediaSensorDevice` cannot request camera access or start a camera family.
The independent `lib/playtests/qr_capture.dart` and `qr_decoder.dart` camera capture and decoder retain the pinned
camera package and OS permission keys. See [QR operation](SWAYBOUND_MOBILE_QR.md).

## Microphone gameplay feedback

The yellow gameplay hint shows sampled calibration progress (`Keep quiet · 1.5s`), the map's required beat count and interval, recognized beats, early-beat/timeout feedback, and mechanism completion. Noise-floor and pitch-reference phases carry typed status metadata rather than parsing diagnostic English. The countdown advances only with valid samples; missing samples cannot complete it. During noise calibration, a window above RMS 0.1 immediately reports `Too noisy · find quiet` and resets the quiet window. Clipped/missing audio and interrupted/stale capture have separate messages. Bellows show sustained-sound charge rather than beat counts; a completed bellows linked to an open gate shows `Door open`.

Rhythm mistakes come from the same fixed-step judge that controls the mechanism. They remain visible for up to 1.2 seconds and yield immediately to newer progress, completion, or an input fault. Recalibrate is a separate button beside the hint, stacked below it at larger text sizes. It closes the old microphone owner before opening a new session, discards its calibration and queued input, and resets the unfinished attempt through empty simulation input. Completed latches, player position and visited checkpoints remain intact. The button is disabled during startup/calibration and absent for completed latched mechanisms or unavailable permission/hardware. Leaving the mark, pausing, backgrounding or disposal still invalidates pending capture work.

## Coarse location

The native adapter accepts a single foreground fix with age 0–30 s and reported horizontal accuracy 0–10 km, then immediately releases the collector. It rejects invalid coordinates before deriving a version-1 seed: one-degree latitude/longitude cells, dateline wrap and polar clamp, then `(37 * row + 53 * column) % 1001`. Coordinates never cross the Flutter channel or enter maps, reports or replay data. The seed has many geographic collisions and is decorative; it is not a cryptographic privacy guarantee. The system may return a recent cached fix rather than the newly simulated/physical position.

The region event is stamped at the **seed derivation transaction**. Physical fix age is validated independently in Swift/Kotlin before emission. The seed packet has a bounded 15-second delivery window so that a combined media startup does not drop the only result. Session-generation/clear barriers still apply, and the original derivation time is retained; delayed delivery does not renew the five-minute hold. The app keeps the derived seed for at most five minutes with an explicit current-tick hold, then marks it stale; stop, pause and recenter clear it. This is one selected environment value, not a continuous position stream. Synthetic fixtures emit one seed (734 or 267) per start through the same typed boundary.

iOS uses When In Use and three-kilometre desired accuracy; it never requests temporary full accuracy or Always. Android requests only ACCESS_COARSE_LOCATION: API 30+ uses cancellable getCurrentLocation and API 24–29 uses bounded updates removed after one fix. A 15-second deadline, disabled provider, permission change or acquisition error gives an explicit fallback reason. The phone Region Star lab uses this native one-shot path and reports denied or unavailable input without inventing a seed. Location never requires travel or gates the story campaign. Manual seeds remain in the Web author playtest, while the retained diagnostic station also accepts synthetic and replay input.

The bridge README contains the shared 21-case Swift/Kotlin check commands and test-dependency provenance. Mobile tests exercise access-only requests, missing data, native faults, five-minute holds, clear/generation barriers and invalid seed payloads.

## Verification and remaining work

Feature tests cover both landscape transforms, quaternion sign, missing dependencies, zero gravity, magnetic interference, pressure/lux units, pulse arming and proximity reset. Session tests cover denied permission, required hardware selection, buffering, old callbacks, stop-during-start, stale/missing data, low quality, orientation changes, stream failure, provenance and bounded holds. The movement-entry UI test scrolls into view before tapping because debug tools extend below short windows.

`test/campaign/microphone_rhythm_test.dart` feeds generated PCM16 windows through `MediaSensorDevice`, `SensorSession` and `GameplaySensorInput` into the unchanged Resonant Isles and Homeward Light maps in the ordinary `LevelSimulation` loop. It checks 300/500/700 ms accepted spacing, 250/750 ms rejection and recovery, sustained-sound rejection, linked ferry/gate activation and retained latches after capture stops. Only the recorder and clock are fixtures; earlier non-audio Homeward mechanisms use the existing route helper. These tests verify the processing-to-mechanism path, not physical microphone performance or a complete native-device playthrough.

Actual build, simulator and clean-source results are recorded in the [execution log](SWAYBOUND_EXECUTION_LOG.md) after verification. Tests and successful compilation alone do not establish physical sensor behavior.

`test/gameplay/live_microphone_gameplay_test.dart` exercises actual PCM-to-HUD calibration, progress, timing feedback, bellows completion, missing/interrupted streams, serialized recalibration, duplicate taps, cancellation during disposal, retained progress and compact/large-text layouts. Optional `SWAYBOUND_SENSOR_CAPTURE` and `SWAYBOUND_FLUTTER_SDK` variables capture the real widget/Flame tree for visual review; the microphone and clock remain fixtures.

The retained diagnostic station connects native/equivalent/synthetic/normalized replay input; see [station behavior](SWAYBOUND_STATIONS_AND_REPLAY.md). Its default native selection only probes and keeps permission separate from Start. Ordinary gameplay uses the compact native flow above. Persisted tilt/relative-rotation sensitivity applies before feature clamping, keeps full range at low sensitivity and never rescales equivalent or recorded input. See [preferences and motion mapping](SWAYBOUND_PREFERENCES.md).

Outstanding: measured delivery rates, physical media/magnetic/proximity behavior and campaign/lab device acceptance. Live microphone acquisition already gates game music and effects through complete capture closure. Android simulator installation and process launch are verified; Android UI journeys remain separate work. Synthetic audio scenarios generate actual PCM buffers for the same extraction and calibration code; they are labelled fixtures throughout.

## Primary references checked

- [Apple processed device motion](https://developer.apple.com/documentation/coremotion/getting-processed-device-motion-data), [CMAltimeter](https://developer.apple.com/documentation/coremotion/cmaltimeter), [proximity monitoring](https://developer.apple.com/documentation/uikit/uidevice/isproximitymonitoringenabled).
- [Android sensor framework](https://developer.android.com/develop/sensors-and-location/sensors/sensors_overview), [motion sensors](https://developer.android.com/develop/sensors-and-location/sensors/sensors_motion), [event timestamps](https://developer.android.com/reference/android/hardware/SensorEvent#timestamp).
- [Flutter plugins](https://docs.flutter.dev/packages-and-plugins/developing-packages), [sensors_plus publisher documentation](https://pub.dev/packages/sensors_plus). Apple Markdown endpoints could not be rendered by the browsing tool; API usage was also checked through compilation against the local iOS SDK.

- [Apple single location request](https://developer.apple.com/documentation/corelocation/cllocationmanager/requestlocation()), [Android single location request and coarse permission contract](https://developer.android.com/reference/android/location/LocationManager#getCurrentLocation(java.lang.String,%20android.os.CancellationSignal,%20java.util.concurrent.Executor,%20java.util.function.Consumer%3Candroid.location.Location%3E)).
