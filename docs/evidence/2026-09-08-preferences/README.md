# Player preferences evidence — 2026-09-08

This milestone follows `e2295d7` on `feat/swaybound-complete-project`. [verification.json](verification.json) records source hashes, installed artifacts, process identities and checks. The containing commit provides the corresponding source. The full project Goal remains active.

## Automated and build checks

Flutter commands used `/tmp/journalocracy-flutter-3.47.2/bin/flutter` (Flutter 3.47.2 / Dart 3.13.2). Main commands ran from `apps/mobile`; clean commands ran from `/tmp/swaybound-preferences-clean.btoe3qwn/apps/mobile`. Android used `JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home'` and `ANDROID_HOME='/Users/LITC/Library/Android/sdk'`.

| Check | Main | Source-only copy |
|---|---|---|
| `flutter pub get --offline` | Existing unchanged dependency set | Passed |
| `flutter analyze` | No issues, 2.8 s | No issues, 3.2 s |
| `flutter test test/preferences --reporter expanded` | 16 passed | Included in full suite |
| `flutter test --reporter expanded` | 259 passed | 259 passed |
| `flutter build ios --simulator --debug` | Passed, Xcode 10.2 s | Passed, Xcode 31.3 s |
| `flutter build apk --debug` | Passed, Gradle 11.0 s | Passed, Gradle 40.9 s |

The source-only checkout has 513 source files and uses the tracked baseline Xcode project rather than personal signing. All 16 changed/new Dart source/test files and both Pub files match the main checkout byte for byte. `dart format --output=none --set-exit-if-changed` on those 16 files reported zero changes. No dependency or lockfile changed. The user's Xcode project remains unstaged, with SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`.

The new tests exercise strict storage format, real temporary-file reopen and unreadable-original preservation, coalesced writes, read/write failure and retry, disposal, actual mounted control mapping and simultaneous pointers, narrow safe areas, camera-only effects, system Reduce Motion, haptic dispatch and silence when disabled, all sensitivity endpoints, replay scale and probe-only native selection. A camera regression was reproduced before fixing: with large raised controls and reduced following, the traveller's feet were at **201.4167 px** with a required maximum of **166 px**. The final regression keeps feet above the control overlay. Low sensitivity now applies before clamping so both ±1000 remain reachable; the early post-clamp implementation was corrected before native validation.

Detailed local outputs are `/tmp/swaybound-preferences-{focused,analyze,tests,ios,android}.log`, `/tmp/swaybound-preferences-camera-before.log` and `/tmp/swaybound-preferences-clean-{pub,analyze,tests,ios,android}.log`. Web/API tests were not rerun for this mobile-only change. To recover build space, only the generated `apps/mobile/build` directories of completed QR/station temporary checkouts were removed; their source and committed evidence remain.

## Actual iOS UI and persistence

Installed the main build on iPhone 16e / iOS 26.3, simulator `AD6D9C31-ED62-4BF8-AE35-FFCE7D839D49`, bundle `nz.ac.auckland.cs734.swaybound`. Initial process **34021** was intentionally terminated and relaunched as **34682** for the persistence check. All UI actions and visual inspection used CUA. JPEG files preserve the screenshot API bytes without editing.

1. Home → Settings. Changed all nine preferences through the UI: tap-to-hold on, Large, jump left, side inset 16, lift 24, reduced camera motion on, haptics off, sensitivity 50%, native initial station input. **Saved on this device** appeared. [Layout screenshot](ios-layout-settings.jpg) is an intermediate profile; [final sensor settings](ios-sensor-settings.jpg) and [full AX](ios-sensor-settings.txt) record the completed profile.
2. Cold restart → Settings. All nine values were restored: [screenshot](ios-restored-settings.jpg), [full AX](ios-restored-settings.txt). Read-only inspection of the app-support `swaybound/preferences.v1.json` corroborated the same profile. The restart, rather than the earlier save label alone, is the persistence evidence.
3. Home → Begin. The actual [level layout](ios-restored-game-layout.jpg) used large raised controls with Jump on the left and movement on the right. Tapping Right once held movement and completed the starter: **Light restored, 1 attempt, 38.4 seconds**, including time spent inspecting the screen. See [completion](ios-restored-controls-completion.jpg) and [AX](ios-restored-controls-completion.txt). This was the bundled starter, not a new workshop snapshot/report run.
4. Play again → rotate the simulator through portrait into the opposite landscape. After the rotation settled, the notch was on the left and the [controls and traveller remained visible](ios-opposite-landscape-layout.jpg). No physical comfort or multitouch claim follows from mouse-operated simulator actions; simultaneous pointer mapping is covered by widget tests.
5. Pause → Settings → Restore default settings → explicit Restore defaults. Returning showed [the same paused attempt](ios-reset-return-paused.jpg) with tap-to-hold off; it required Continue. Read-only file inspection confirmed every default, recorded in `verification.json`. Returned Home afterward. This reset only the QA preferences.

During the later scroll/reset sequence the native AX tree stopped exposing Flutter descendants. Coordinate actions used the freshly observed screenshot; the reset screenshot is visual evidence, while its `.txt` file contains only Simulator chrome. Earlier restored-settings, layout and completion AX captures contain actual app descendants. No claim of a successful AX assertion is made for reset.

## Actual Android process check

Reverified AOSP API 36 ARM64 `emulator-5554`, installed the exact main APK with `adb install -r` (**Success**), force-stopped only the project package, and launched `nz.ac.auckland.cs734.journalocracy_mobile/.MainActivity` using `adb shell am start -W`. Android returned **Status: ok**, **COLD**, total **3,512 ms**; `pidof` returned **2481**. The inspected last 100 error-level log lines for that PID contained only the platform ashmem deprecated-pinning message.

The emulator remained headless. This verifies installation and process startup, not Android settings interaction or persistence. Physical sensor input, haptic feel, actual game audio, release-mode UI and physical device comfort remain unverified. No remote operation, deployment or physical install occurred. See [maintenance and behavior](../../SWAYBOUND_PREFERENCES.md).
