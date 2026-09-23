# System-link entry evidence — 2026-09-08

This milestone follows `edebb43` on `feat/swaybound-complete-project`. Source and installed-artifact identities are recorded in [verification.json](verification.json); the commit containing this evidence supplies the matching source. The full project Goal remains active.

## Automated and build checks

All Flutter commands used `/tmp/journalocracy-flutter-3.47.2/bin/flutter` (Flutter 3.47.2 / Dart 3.13.2). Main commands ran from `apps/mobile`; source-only commands ran from `/tmp/swaybound-links-clean.rk47kw5s/apps/mobile`. Android used `JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home'` and `ANDROID_HOME='/Users/LITC/Library/Android/sdk'`.

| Check | Main workspace | Source-only copy |
|---|---|---|
| `flutter pub get --offline` | Existing unchanged lock/dependencies | Passed |
| `flutter analyze` | No issues, 3.2 s | No issues, 3.6 s |
| `flutter test test/playtests/link_entry_test.dart --reporter expanded` | 15 passed | Included in full suite |
| `flutter test --reporter expanded` | 243 passed | 243 passed |
| `flutter build ios --simulator --debug` | Passed, Xcode 10.7 s | Passed, Xcode 33.7 s |
| `flutter build apk --debug` | Passed, Gradle 13.4 s | Passed, Gradle 52.7 s |

The source-only copy contains tracked source plus the new inbox/test, without generated dependencies, private environment files or personal signing. Its Xcode project uses the tracked `HEAD` baseline. All six changed production/test/platform files plus both Pub manifest/lock files match the tested main source. The personal Xcode project SHA-256 remains `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`, excluded from this commit. `plutil -lint` and `git diff --check` also passed.

The new tests exercise real app navigation via the platform navigation channel, both Android/iOS route variants, initial-route bootstrap, duplicate/latest pending links, background deferral, retained scanner/PIN state, an actual mounted Flame game and explicit snapshot mismatch/verification. Public fixture tokens contain 43 repeated A/B/C characters and are not issued grants.

Detailed local command outputs remain in `/tmp/swaybound-links-{focused,analyze,tests,ios,android}.log` and `/tmp/swaybound-links-clean-{pub,analyze,tests,ios,android}.log`. No dependency version or lockfile changed. Root Web/API suites were not rerun for this mobile-only milestone.

## Actual iOS UI

The installed main build ran on iPhone 16e / iOS 26.3, simulator `AD6D9C31-ED62-4BF8-AE35-FFCE7D839D49`, bundle `nz.ac.auckland.cs734.swaybound`, final observed PID `27446`. Each action was operated and inspected through CUA. The screenshot API returned JPEG bytes; these files preserve them without edits.

1. Terminated only the old app process, installed the new simulator build, then invoked `xcrun simctl openurl` with the public A fixture. iOS displayed its Open confirmation. After confirming, the app showed the correct prefilled link and **Load playtest**, with no automatic game or camera start: [cold screenshot](ios-cold-prefill.jpg), [accessibility state](ios-cold-prefill.txt).
2. Returned Home and opened **Begin · The first fold**. While the actual level was visible, delivered the public B fixture through `simctl openurl`. The same game page stayed visible instead of a playtest route: [retained game](ios-game-retained.jpg), [accessibility state](ios-game-retained.txt).
3. Chose **Exit level**. The waiting B link then opened the prefilled Local playtest page: [deferred entry](ios-deferred-prefill.jpg), [accessibility state](ios-deferred-prefill.txt).
4. Delivered B again. The page stayed unchanged; a single Back returned Home, with no duplicate route.
5. Delivered `swaybound://play/session?token=not-a-token`. Home displayed a generic link notice. Dismiss removed it and preserved Home: [invalid-link screenshot](ios-invalid-link.jpg), [accessibility state](ios-invalid-link.txt).

The displayed result history belongs to earlier completed milestones. No real grant was resolved and no new result was submitted during this native entry check; it is not a new editor-to-completion acceptance run.

## Actual Android process/intent check

Reverified `emulator-5554` as the AOSP API 36 ARM64 emulator, installed the exact APK listed in `verification.json` (`adb install -r`: Success), and force-stopped only the project package for a cold check. Sent a package-scoped `VIEW` + `BROWSABLE` intent with the public A link. Android resolved `.MainActivity`, reported `Status: ok`, `LaunchState: COLD`, total time **3,516 ms**.

PID was **2339**. A second `VIEW` intent using public B returned `Status: ok` and reported delivery to the currently running top-most instance; PID remained **2339**. Its inspected last 100 error-level log lines contained only the platform ashmem deprecated-pinning message. This is process/filter evidence, not Android screen inspection. The emulator remained headless; Android page interaction, snapshot loading and result delivery are still unverified here.

No physical device installation, physical sensor operation, release-mode UI check, public-domain association, remote operation or deployment occurred. See [system-link maintenance notes](../../SWAYBOUND_SYSTEM_LINKS.md) for behaviour, module ownership and remaining limits.
