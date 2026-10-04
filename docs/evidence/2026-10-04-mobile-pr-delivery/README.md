# Mobile follow-up delivery and PR preparation

Date: 2026-10-04 (Pacific/Auckland).
Branch: `fix/130-mobile-scene-polish`.
Verified runtime revision: `339487f5022099ad093ae8e4f5814b4f4d44c15d`.
The final documentation commit records delivery without changing that runtime.

## Scope and rollback

The branch was created from then-current main
`44d3d2cf3246f15b941a03441b3b69964577dc47`, after PR #127 had merged.
Its 17 implementation commits retain separate rollback boundaries for artwork
loading/recovery, white overlays and campaign entry, Android motion/input,
responsive menus, audio routing/calibration/loudness, the entrance spike and
checkpoint migration, iOS recording haptics, and six-zone slide readiness.

Related Issues: #130 and #117. The later owner feedback in this thread expands
the initial Issue #130 scope. Keep those issues open through review and device
acceptance. Publication is explicitly authorized after the local testing phase;
merging is not part of this delivery.

## Final checks

Flutter commands use `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` (Flutter
3.47.2 / Dart 3.13.2). Node commands use
`SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin`
(Node 24.20.0 / npm 11.19.0).

| Command / scenario | Result |
| --- | --- |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. |
| `bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m` | 1,305 passed; four existing opt-in tests skipped. |
| `bash scripts/flutter-tool.sh test --no-pub test/sensors/media_sensor_device_test.dart test/gameplay/feedback_test.dart test/glowworm/production_capture_test.dart test/gameplay/audio/game_audio_test.dart test/glowworm/glowworm_page_test.dart --concurrency=2 --timeout=2m` | 42 passed after the final import-only cleanup. |
| `VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check` | All asset/audio checks, lint, typechecks and builds passed; 777 Web, 36 API, 76 Contracts and seven local-service tests passed. The existing Vite chunk-size advisory remains. |
| `bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test` | 50 shared-runtime checks and the compiled JavaScript bridge checks passed. |
| From `apps/mobile/android`: `JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home' ./gradlew :swaybound_sensors:testDebugUnitTest --console=plain` | Successful, up-to-date native target; its unchanged reports contain two passing tests and no failures. |
| `bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart` | Passed using the existing development signing identity. |
| `bash scripts/flutter-tool.sh build apk --profile --target-platform android-arm64 --no-pub` | Passed. |
| `git diff --check origin/main...HEAD`; `git diff --check` | Passed. |

These results validate this branch's runtime revision, not a combined tree with
the later main commits. Hosted PR checks, real network/DB-backed browser
acceptance and an integrated-main retest remain separate verification steps.
No dependency, lockfile or toolchain change is part of this branch.

## Device delivery

Both new Profile packages were installed in place and launched on 2026-10-04:

- Android: `adb install --no-streaming -r` returned `Success`;
  `adb shell am start -W -n nz.ac.auckland.cs734.journalocracy_mobile/.MainActivity`
  returned `Status: ok`, `LaunchState: COLD`.
- iPhone: `xcrun devicectl device install app` confirmed
  `nz.ac.auckland.cs734.swaybound`; `device process launch` confirmed launch.
- Before and after each installation, both alternating `campaign-v1` progress
  files were read and compared byte for byte. All four comparisons were equal.
  Backups remain local outside Git; no player data, device screenshot, private
  identifier or signing material is included in this record.

No uninstall, data clear, save edit or gameplay input was performed. Successful
installation/launch does not establish slide usability, haptic strength,
microphone comfort, acoustic isolation, perceived loudness or native frame time.
Those remain the owner's device-test acceptance items. The separate Android
2-3 unsolicited Take a breath investigation remains unresolved; pause-menu
policy was not changed by these fixes.

## Latest-main compatibility

At PR preparation, origin/main was
`551ba97` (11 commits ahead of this branch's common ancestor).
`git merge-tree --write-tree --name-only HEAD origin/main` reported content
conflicts in:

- `apps/mobile/lib/gameplay/glowworm/cavern_mechanics.dart`
- `apps/mobile/lib/gameplay/glowworm/gouache_scene.dart`
- `docs/adr/0004-alpine-ascent-and-reusable-themes.md`

This was a merge simulation: neither branch nor working files were changed.
Publish the verified branch as a draft PR with these conflicts disclosed.
Conflict resolution, testing the combined source and independent review are
required before merge readiness.

## Evidence index

- [Scene rendering, image recovery, overlays and campaign entry](../2026-10-04-mobile-scene-polish/README.md)
- [Android tilt direction](../2026-10-04-android-tilt/README.md)
- [Android motion, audio and responsive menus](../2026-10-04-android-playtest/README.md)
- [Cameo handoff, audio focus and compact hints](../2026-10-04-mobile-cave-audio-hints/README.md)
- [Sound triggers, music balance, prisms and compact audio notice](../2026-10-04-mobile-sound-followup/README.md)
- [Recording haptics and six-zone slide entry](../2026-10-04-mobile-haptics-slide/README.md)

Those dated records distinguish widget captures and synthetic sensor scenarios
from physical-device observations. Historical intermediate counts and pending
installation statements are superseded by this final delivery record.
