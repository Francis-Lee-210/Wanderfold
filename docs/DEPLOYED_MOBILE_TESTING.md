# Android and iOS testing against Wanderfold

The deployed Web workshop and API share **https://wanderfold.app**. Android and
iOS use that origin by default in this deployment branch. These instructions
apply to `main` after the deployment changes are merged; the current unmerged
main revision does not yet include them.

The API base path is `/api/v1`; configure only the origin, without that path.
No database password, Resend key or server secret belongs in a mobile build.

## Obtain the matching source

After merge, clone the whole repository:

```text
git clone --branch main https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy.git
cd project-implementation-journalocracy
git rev-parse HEAD
cd apps/mobile
flutter --version
flutter pub get --enforce-lockfile
flutter devices
```

For an existing clean main checkout, use `git pull --ff-only` first. Preserve
local changes and personal signing configuration. Record the commit used for
the build. Keep Flutter 3.47.2 / Dart 3.13.2 and the committed lockfile; do not
copy only `apps/mobile`, which needs `packages/swaybound_sensors`.

## Android

Use Flutter with the Android SDK and an authorized physical phone. Replace
`DEVICE_ID` with the intended target from `flutter devices`:

```text
flutter run --profile --target lib/main.dart -d DEVICE_ID
```

For an emulator, use `flutter run --target lib/main.dart -d DEVICE_ID` in debug
mode instead. Emulator results are separate from physical-device acceptance.

For an installable test APK:

```text
flutter build apk --release --target lib/main.dart
```

The output is `build/app/outputs/flutter-apk/app-release.apk`. Install it on the
intended test device using Android tooling. This is a test distribution, not
Play Store publication. Do not uninstall or clear app data as a routine update;
Android requires compatible package identity and signing for an in-place update.

## iPhone

Use a Mac with Xcode, your Apple signing account/team, and a trusted iPhone with
Developer Mode enabled. Follow the personal signing instructions in the
[mobile README](../apps/mobile/README.md). From `apps/mobile`:

```text
flutter run --profile --target lib/main.dart -d DEVICE_ID
```

Alternatively, generate the configuration using Flutter, then open
`ios/Runner.xcworkspace` and run the full Runner app on the intended iPhone.
Keep signing identities and local signing files private. Retain the installed
bundle identity and data when updating; this flow does not require TestFlight
or App Store publication.

Both platform commands intentionally omit `SWAYBOUND_API_ORIGIN`. A fresh build
uses Wanderfold. Remove stale IDE launch arguments or retained Flutter/Xcode
configuration that explicitly supplies a different origin, then rebuild. A Git
pull or server deployment cannot change an already installed app's endpoint.

## Public test journey

1. Open the public Web workshop, sign in and save a valid Working Draft.
2. Create Phone playtest and use **Enter workshop playtest** in the app. Check
   both QR and PIN entry separately, including the camera-permission fallback.
3. Confirm the title, saved revision and content hash; play the exact Level
   Snapshot to completion and verify its matching result appears on Web.
4. Test **Published stages** and an Approved Version's fixed link separately.
   Finish an issued run offline, reconnect and verify pending delivery.
5. Recheck the existing offline campaign, settings, progress, pause/resume and
   relevant device interactions. Public API access must not replace the bundled
   offline path or discard saved progress.

Use mobile data or another external network for public-network evidence. Public
testing needs no local API, local PostgreSQL, shared Wi-Fi or `adb reverse`.
Record platform, OS, build SHA and observed result; omit device IDs, live
capability tokens, passwords and personal inbox addresses from shared evidence.
The owner's iPhone success is recorded in [DEPLOYMENT_ISSUES.md](../DEPLOYMENT_ISSUES.md);
unperformed Android or individual scenario checks remain unverified.

The owner has scheduled Android installation and physical testing after the PR
is submitted and its checks pass. The final build from `main` is tested after
merge. The successful APK compilation does not replace those device checks.

## Explicit local development

To connect to an isolated loopback workshop, rebuild with:

```text
flutter run --dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000 -d DEVICE_ID
```

Use the actual API port if different. Android needs the existing ADB reverse
mapping; the iOS Simulator can reach the Mac's loopback service. A physical
iPhone's loopback address refers to the phone itself, not the Mac. Use the public
build for the normal physical-phone test. Local browser Origin remains
`http://127.0.0.1:5173`.

A different hosted environment requires an explicit canonical HTTPS origin:

```text
flutter run --dart-define=SWAYBOUND_API_ORIGIN=https://YOUR_CANONICAL_HOST -d DEVICE_ID
```

Empty values, remote HTTP origins, credentials, paths, query strings and fragments
are rejected. QR codes and public links cannot change the configured destination.
TLS certificate validation, redirect rejection, payload/hash checks and result
queues remain active. Never point destructive automated fixtures at production.
