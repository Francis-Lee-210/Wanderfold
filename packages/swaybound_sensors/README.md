# Swaybound sensor bridge

Private Flutter path dependency, outside the npm workspaces. The mobile application locks its version. iOS uses the existing Swift Package Manager integration in Flutter 3.47.2; this package does not supply a CocoaPods route. Android uses the parent application's AGP 9.1.0, built-in Kotlin, Java 17 and API 36.

`SensorDevice` exposes read-only capability probing, explicit permission-only requests, one foreground collection session, a typed event stream, a short clock handshake and stop/dispose. `SensorReading` validates the bounded binary-channel payload. The package is independent of the level schema; the application owns calibration, feature thresholds, world-input timestamps and UI.

Implemented: accelerometer, gyroscope, magnetometer, pressure, proximity and Android ambient light. iOS ambient light reports unavailable/restricted. The bridge checks microphone/camera availability and requests their access explicitly; the app-owned `MediaSensorDevice` acquires their memory streams using pinned record/camera packages. Optional location performs one foreground fix and emits only a coarse region seed. Derived attitude, gravity and brightness are not extra hardware families.

Units: down-pointing gravity in g; gravity-removed acceleration m/s²; angular rate rad/s; quaternion x/y/z/w; field µT; pressure hPa; illuminance lux; binary near/far. Motion acquisition timestamps use native monotonic boot microseconds. The coarse seed is stamped at the derivation transaction, after independently checking that its source fix is at most 30 seconds old; it is not a new GPS measurement. Quarter turns specify the screen transform. Physical cross-platform coordinate alignment remains a device acceptance item.

`quarterTurns` describes the shared device-to-screen transform, not the raw
Android `Surface` enum. Android display rotations `0, 90, 180, 270` map to
`0, 3, 2, 1`: Android reports the compensating graphics rotation. The iOS
`UIInterfaceOrientation` mapping remains unchanged. Native gravity stays in
device axes; Android still negates its gravity sensor once to match the
down-pointing contract. Do not invert tilt signals again in Dart or change
mechanism targets to compensate. Positive tilt means right or forward; the
elevator maps forward to world-up.

The native `ScreenRotationTest` and Mobile
`test/sensors/platform_orientation_test.dart` share physical-pose vectors in
`android/src/test/resources/screen-orientation-v1.csv`. They cover all four
rotations, both tilt axes, both directions, neutral return and ordinary/Chapter 5
feature processing. Run `./gradlew :swaybound_sensors:testDebugUnitTest` from
`apps/mobile/android`, then the Mobile test. These are simulated coordinate
checks; physical-device comfort and sensor delivery still need device testing.

iOS owns one `CMMotionManager` and `CMAltimeter`. Fusion may internally use gyro data to improve gravity when only tilt is selected. The fallback uses filtered accelerometer and raw gyro/magnetic streams; raw magnetic quality stays below the gameplay acceptance threshold. Missing fused attitude is not replaced by indefinite gyro integration. Proximity availability is checked by enabling it only on explicit start, because it may darken the display. The application supplies `NSMotionUsageDescription` before pressure collection.

Android registers each requested sensor type once, uses gravity/linear acceleration/game rotation vector when present, and preserves acquisition timestamps and magnetic accuracy. Native activity pause/detach stops listeners. No background collection service, location history, raw-media files or coordinate network calls exist. Android stores only permission-requested booleans in private preferences. Core Location and Android LocationManager may use system location providers; the app does not implement network positioning or claim every fix is direct GNSS.

Android route replacement shares one Dart broadcast subscription per native
channel. A new device takes ownership on Start; only that owner can Stop the
bridge. Process-unique native session IDs reject delayed packets before mapping
back to the caller's session ID. Thus the old route's asynchronous disposal
cannot detach or stop the next stage. The final subscriber still cancels the
native stream; iOS retains its original per-device lifecycle. Mobile
`test/sensors/native_sensor_handoff_test.dart` reproduces both teardown orders
through the real Dart adapters and simulated native method/event channels.

Run the mobile application's `flutter analyze`, `flutter test`, iOS simulator build and Android debug build. To analyze this library separately, run `flutter pub get --offline` then `dart analyze lib` here. The generated library lock and caches are ignored. See [runtime semantics and limits](../../docs/SWAYBOUND_SENSOR_RUNTIME.md).

## Optional coarse region

`CoarseRegion` is a small portable Swift/Kotlin conversion module; `OneShotCoarseLocation` owns platform permission state, cancellation, a 15-second deadline and exactly one accepted fix. iOS requests When In Use only with 3 km desired accuracy. Android declares only ACCESS_COARSE_LOCATION, uses getCurrentLocation on API 30+ and cancellable bounded updates on API 24–29. No fine/background access is requested; location/camera/microphone features remain optional in the final merged manifest.

Coordinates are discarded after conversion to one-degree cells and a version-1 decorative seed in 0–1000. Out-of-range/non-finite coordinates, negative or over-10-km accuracy, and negative or over-30-second age are rejected. Quality is 1000 through 5 km accuracy and 600 through 10 km. Many cells share a seed; this reduces precision but is not a cryptographic anonymity guarantee. No travel, real-world destination or progress restriction depends on location. The session holds the derived seed for at most five minutes and clears it on stop/recenter/lifecycle changes. The existing Region Star equivalent input is the gameplay fallback; native gameplay selection remains to connect.

The two native converters consume the same 21 public synthetic boundary fixtures in `test/coarse-region-v1.csv`. Run the Kotlin test from `apps/mobile/android` with `./gradlew :swaybound_sensors:testDebugUnitTest`. Its exact test-only dependency is [JUnit 4.13.2](https://github.com/junit-team/junit4/tree/r4.13.2), with Hamcrest Core 1.3 transitively; neither ships in the app runtime. JUnit uses [EPL 1.0](https://github.com/junit-team/junit4/blob/r4.13.2/LICENSE-junit.txt). Swift needs no test dependency:

```sh
swiftc -module-cache-path /tmp/swaybound-location-swift-cache \
  packages/swaybound_sensors/ios/swaybound_sensors/Sources/swaybound_sensors/CoarseRegion.swift \
  packages/swaybound_sensors/test/CoarseRegionCheck.swift \
  -o /tmp/swaybound-coarse-region-check
/tmp/swaybound-coarse-region-check packages/swaybound_sensors/test/coarse-region-v1.csv
```

These checks do not invoke device location. Native simulator evidence is recorded separately from physical positioning tests.
