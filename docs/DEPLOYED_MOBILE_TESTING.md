# Install Mobile and test against Wanderfold

**Recommended for players and assessors:** use the native Mobile app with the
existing Web/API deployment at **https://wanderfold.app**. Fresh Android and iOS
builds default to this origin. You do not need to run PostgreSQL or the API on
your computer. The website is the React authoring/community app, not a Flutter
Web build of the mobile game.

[README](../README.md) · [Detailed test cases and expected results](WEB_MOBILE_TEST_GUIDE.md)
· [Local development alternative](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md)

## Obtain matching source and tools

Use the final `main` revision containing **#142 and #145**; see the
[version baseline](WEB_MOBILE_TEST_GUIDE.md#version-and-source-baseline) for the
inspected sources and their integration boundary. Use that same revision for
any local Web/API build. The public website and an already installed app may
update at different times.

Use Git, Flutter **3.47.2** with Dart **3.13.2**, and the appropriate platform
toolchain. Android needs the Android SDK and an authorized phone or emulator;
iOS needs a Mac, Xcode and, for a physical phone, your own signing team. Confirm
requirements with `flutter doctor -v`; resolve issues for the platform you will
use. Clone or download the whole repository because Mobile uses the sibling
`packages/swaybound_sensors` package.

| Target | Prepare before running |
| --- | --- |
| Physical Android phone | Android SDK/platform tools, USB debugging, a USB data connection and authorization of the computer on the phone |
| Android emulator | Android tooling and a started emulator; use debug mode |
| Physical iPhone | macOS/Xcode, a trusted and unlocked phone with Developer Mode, and your own valid signing team |
| iOS Simulator | macOS/Xcode and a started simulator; use debug mode |

For a first installation, obtain the pinned Flutter version from the
[official SDK archive](https://docs.flutter.dev/install/archive) and follow the
[manual SDK/PATH setup](https://docs.flutter.dev/install/manual). Then complete
the official [Android setup](https://docs.flutter.dev/platform-integration/android/setup)
or [iOS setup](https://docs.flutter.dev/platform-integration/ios/setup) for your
computer. Keep this repository's pinned Flutter version when following those
platform instructions. An editor's Flutter plugin alone does not install the SDK.

If you do not already have the repository:

```sh
git clone --branch main https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy.git
cd project-implementation-journalocracy
```

If you already downloaded it, open a terminal at that repository's root instead.
In a Git clone, record `git rev-parse HEAD` there. For a ZIP, record the source
commit shown on GitHub and its download date instead; the ZIP has no Git history.
Then prepare the app:

```sh
cd apps/mobile
flutter --version
flutter doctor -v
flutter pub get --enforce-lockfile
flutter devices
```

For an existing clean `main` checkout, update with `git pull --ff-only` before
building; stop if it fails and preserve local changes and signing. Prefer the
final combined main build for assessment. If explicitly reviewing the integrated
#145 source before merge, use the revision in the shared baseline and record it
as a PR build. Rebuild and reinstall to get newer Mobile behavior; pulling source alone
does not replace the app on the phone.

## Android

Enable USB debugging, connect the intended phone and accept its computer
authorization prompt. If `flutter doctor -v` reports missing Android licences,
review the prompts from `flutter doctor --android-licenses`, then run the doctor
again. Start an emulator first if that is your chosen target. Replace
`DEVICE_ID` below with its ID from `flutter devices`:

```sh
flutter run --profile --target lib/main.dart -d DEVICE_ID
```

Use debug mode for an emulator:

```sh
flutter run --target lib/main.dart -d DEVICE_ID
```

To build an installable test APK from `apps/mobile`:

```sh
flutter build apk --release --target lib/main.dart
adb devices
adb -s ANDROID_SERIAL install -r build/app/outputs/flutter-apk/app-release.apk
```

`ANDROID_SERIAL` comes from `adb devices`; choose the intended device explicitly.
Alternatively transfer that APK to the test phone and use Android's package
installer, approving installation for that source if needed. Record the build
SHA with any distributed APK. This is test installation, not Play Store release.
The repository's release build currently uses its configured test signing;
store publication needs a separate signing/distribution process.

Expected: installation succeeds, the launcher opens **Wanderfold**, and the
landscape Home loads. Compatible identity/signing is required for `install -r`.
If Android reports a signing conflict, do not uninstall or clear data casually:
that can remove progress. Resolve the matching build/signing path first.

## iPhone

Use a trusted, unlocked iPhone with Developer Mode enabled and a valid Xcode
signing team. From `apps/mobile`, select your local team under Runner's
**Signing & Capabilities** in `ios/Runner.xcworkspace` when needed; preserve the
existing application identity and keep personal signing edits private.

From `apps/mobile`, open the workspace on your Mac:

```sh
open ios/Runner.xcworkspace
```

Select the **Runner** app target and your local team in **Signing & Capabilities**.
Wait for Xcode to resolve signing for the selected phone, then return to the
terminal. Refresh `flutter devices` and use the phone's ID:

```sh
flutter run --profile --target lib/main.dart -d DEVICE_ID
```

For an iOS Simulator, select its ID and omit `--profile`. Simulator launch is
useful for UI checks but is not physical sensor acceptance. A source build does
not require TestFlight or App Store publication. See the [Mobile README](../apps/mobile/README.md)
for platform-specific details.

## Confirm the destination

The commands intentionally omit `SWAYBOUND_API_ORIGIN`. Their default is
`https://wanderfold.app`. Remove stale IDE launch arguments or retained build
configuration specifying another origin, then rebuild. A Git pull or server
redeploy cannot update an already installed app's compiled destination.

For this recommended route, use the normal build commands without an override.
QR codes and public links do not redirect the app to another service. If the
website is unavailable, use the separate [local fallback instructions](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#connect-the-app-to-the-local-api);
they explain the supported local destination and how to switch back afterward.

## Permissions and a successful first launch

Expected: Wanderfold opens in landscape with **Play Official Levels**, **Workshop**,
**Settings** and **More**. Choose **Play Official Levels** and wait through the
two-second foreground sound/headphones notice. On a fresh journey, watch or
explicitly skip the opening story, then select **1-1 · Firstlight Quay → Start
stage** to confirm movement, jumping, a checkpoint and completion. Try
**1-2 · Sway Channel** with a comfortable steady grip before tilting the ferry.

Allow microphone access when a sound puzzle requests it and camera access when
you choose QR scanning. The six-digit PIN works without camera access. On a
listening mark, stay as quiet as possible during **Keep quiet 2s / Stay quiet for
2 s**, until the input is ready. Initial measurement uses
two seconds of usable input. When music is playing with microphone capture,
keep quiet while it becomes softer, returns over about 400 ms, and is measured
again. **Stay quiet while music returns.** is still preparation; do not begin
the sound action yet. Some Chapter 5 regions hold movement during this process.
If loud speaker pickup prevents readiness, lower volume or use headphones and
retry. Follow the [stage-specific table](MOBILE_WALKTHROUGH.md#exactly-when-to-stay-quiet).

On Android, the book icon in **Your journey** opens **Story gallery**. On iOS,
replay is in the journey's story strip. Replay does not unlock unfinished stages.
Use the [complete walkthrough](MOBILE_WALKTHROUGH.md) for normal progression.

If permission was denied, enable it for Wanderfold in the phone's app/privacy
settings and follow the game's retry hint. A persistent sensor error may require
leaving/reopening the stage or restarting the game and recalibrating. Preserve
your saves; use the [ordered recovery steps](WEB_MOBILE_TEST_GUIDE.md#sensor-permissions-and-recovery)
if it recurs.

## First Web-to-Mobile test

1. Play the first bundled campaign stage without signing in; then verify offline
   play, movement, pause/resume and saved progress.
2. Open the website on a computer and create/sign in to an account. Follow the
   [beginner map recipe](WEB_MOBILE_TEST_GUIDE.md#build-your-first-playable-stage):
   **My stages → Glowworm gouache / outdoors → Create stage**, paint a floor and
   place Traveller start/Exit light. Wait for **Ready**, save and note the revision.
   Finish it with **Play → On this computer**, then **Return to editor**.
3. Select **Play → On phone → Create playtest**, review the saved revision and
   confirm **Create phone playtest**. Keep the Web panel open.
4. On Mobile, open the Workshop menu and **Enter workshop playtest**. Scan the QR
   with **Scan workshop QR**, or enter the six-digit PIN and tap **Load playtest**.
   Confirm the title/revision, then choose **Play verified snapshot**.
5. Reach Exit light, then select **Refresh results** on Web. Expected:
   **Client-reported pass** for the exact snapshot. A displayed PIN or downloaded
   stage alone is not a completed round trip.
6. Follow the [full Web/Mobile guide](WEB_MOBILE_TEST_GUIDE.md) for permissions,
   sensor calibration, fixed public versions, pending results and expected failures.

Public-network tests can use mobile data or a different network from the computer.
No shared Wi-Fi, local database or ADB reverse mapping is needed. Record what was
actually tried, including device/OS, mode, source SHA and hosted version when
known. Do not infer every Android/iPhone scenario from an earlier owner's test.

The first test deliberately uses a retained Web theme. Paper Theatre is now
Mobile-only; its absence from Web does not remove the official campus campaign.
See [compatibility and old snapshots](WEB_MOBILE_TEST_GUIDE.md#content-compatibility)
if using an older map or a retired Slide component.


## Installation and connection troubleshooting

| Symptom | Next step |
| --- | --- |
| `flutter` is not found or its version differs | Install/select Flutter 3.47.2, make its `bin` available in this terminal, then confirm `flutter --version` |
| `pubspec.yaml` or a sibling package cannot be found | Keep the full repository and run plain Flutter commands inside `apps/mobile` |
| Package download fails | Check access to package services and retry `flutter pub get --enforce-lockfile`; a website outage and an unavailable package service are separate problems |
| No device is listed | Start the emulator/simulator or reconnect the physical phone; check USB authorization/trust and rerun `flutter devices` |
| Android reports `unauthorized` | Unlock the phone and approve its computer authorization; rerun `adb devices` |
| `adb` is not found | Use the Android SDK's platform-tools executable or add that directory to this terminal's PATH |
| Profile mode is unsupported | Use debug mode for an emulator/simulator; reserve profile mode for a supported physical phone |
| iPhone signing fails | Recheck the Runner target's team and selected device in Xcode, and resolve its signing diagnostic before retrying |
| App opens but the public PIN cannot load | Confirm network access, session validity and that the installed build is using the public service |
| The deployed website is unavailable | Play the offline campaign, then follow the [local Web/Mobile fallback](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#choose-the-fallback-you-need) |

For bug reports, include device/OS, source version, build mode, stage and exact
error. The [result template](WEB_MOBILE_TEST_GUIDE.md#record-the-result) separates
what you expected from what you actually observed.
