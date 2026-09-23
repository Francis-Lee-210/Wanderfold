# Mobile QR and Android startup evidence — 2026-09-08

This milestone adds the in-app QR route, tests actual independently encoded PNG
pixels and establishes Android emulator installation/cold launch. It does not
complete the full Swaybound Goal.

## Source and checks

[verification.json](verification.json) identifies the base commit, exact changed
source/lock/fixture hashes, installed APK hash and runtime process identities.
All listed source files match the working tree and source-only checkout
`/tmp/swaybound-qr-clean.oui7icm_`. Personal iOS signing is unchanged; that fresh
checkout uses the tracked signing baseline instead.

From each checkout's `apps/mobile`, using
`/tmp/journalocracy-flutter-3.47.2/bin/flutter`:

| Command | Main | Source-only |
| --- | --- | --- |
| `pub get --offline` | Initial targeted `pub add zxing2:0.2.4` | Passed |
| `analyze --no-pub` | Passed | Passed |
| `test --no-pub` | 228 passed | 228 passed |
| `build ios --simulator --debug --no-pub` | 12.6 s | 36.1 s |
| `build apk --debug --no-pub` | 10.0 s | 32.4 s |

Android builds use Android Studio JDK 21 and the local Android SDK explicitly.
The last changes after these builds were tests/docs only; production source and
lockfiles are byte-identical to the built source. The final test addition checks
a real PNG frame through the actual `Isolate.run` decoder and camera-release
boundary. Earlier harness compilation errors and missing-brace lint findings
were corrected before the final full passes; they were not production failures.

`bash scripts/node-tool.sh node scripts/generate-mobile-qr-fixtures.mjs` generated
the committed public fixtures with Web `qrcode@1.5.4`. Its Node syntax check passed.
PNG pixels, four rotations, reduced contrast, padded BGRA/Y camera planes,
buffer reuse, malformed dimensions and unrelated payloads are exercised in Dart.
Lifecycle tests cover denial, pending initialization, stale/in-flight decoding,
explicit foreground restart and navigation cleanup. No npm dependency changed.
Backend/Web suites were not rerun for this mobile-only behavior change.

## iOS UI

Installed and launched the final production source on the existing iPhone 16e,
iOS 26.3 simulator (PID 20601). CUA operated only the actual app UI:

1. Enter workshop playtest → Scan workshop QR showed the idle page. No automatic
   capture was started.
2. Explicit Start camera produced the camera-unavailable fallback on this
   simulator, with a usable PIN return action.
3. Use PIN instead returned to the original entry, with previous report history
   retained and no pending results.

Unedited CUA screenshots (returned bytes are JPEG, named accordingly) and their
accessibility text:

- [Idle scanner](ios-scanner-idle.jpg) / [AX](ios-scanner-idle.ax.txt)
- [Camera unavailable](ios-camera-unavailable.jpg) / [AX](ios-camera-unavailable.ax.txt)
- [PIN return](ios-pin-return.jpg) / [AX](ios-pin-return.ax.txt)

These screenshots show no live credential. A real lens scan is not claimed.

## Android environment and runtime

The installed AOSP API 36 ARM64 revision 2 image could not previously be found by
`avdmanager` because `cmdline-tools/latest` resolved into Homebrew. A real 22.0
tools directory fixed its SDK-root calculation. The first project AVD boot
completed in 48,812 ms, and the pre-QR `4949b20` APK installed/started successfully
(PID 2494). That intermediate APK is not the new QR build.

CUA could not select the standalone QEMU executable as a native app. Android
Studio displayed the project AVD in Device Manager, but its row controls were
absent from the AX tree; the IDE surface then changed during interaction. No
Android screenshot/playthrough is claimed. Android Studio generated an unrelated
JVM-download configuration during import; it was preserved in
`/tmp/swaybound-android-studio-generated-jvm.properties` and excluded from source.

After verifying no Android device remained connected, restarted only the project
AVD without a window or host audio. Final boot completed in 29,241 ms. Verified
the AVD name, emulator property and completed-boot property before installation.
Installed the final QR APK successfully, then `am start -W` returned `Status: ok`,
`LaunchState: COLD`, 3,001 ms and app PID 2213. A later PID read confirmed the app
still running. The queried app-only error tail contained the platform ashmem
deprecation message; it contained no app exception. This is a bounded startup
check, not a performance or stability benchmark.

The local API port mapping was established. Android app download, full gameplay,
result delivery and QR UI still need direct UI evidence. The reproducible target
checks, startup/stop commands and sandbox/SDK diagnosis are documented in
[Android local operation](../../SWAYBOUND_ANDROID_LOCAL.md).

## Remaining scope

OS URI registration, official campaign/device labs, final paper assets/audio,
progression/settings, community publication/moderation and the remaining full
local acceptance gates continue under the active Goal. Physical QR scanning,
sensor accuracy/comfort and public deployment remain explicitly deferred stages.
No push, remote PR/Issue, merge, deployment, external message, purchase or physical
device installation occurred in this milestone.
