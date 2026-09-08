# Player Movement: Local Verification

This document records local validation on 2026-09-06 for `feat/12-player-movement-and-jumping`, against the agreed [movement design](PLAYER_MOVEMENT_DESIGN.md). Implementation was initially delivered locally; subsequent publication, CI results, and teammate approval are tracked in the related pull request. Local evidence below does not imply that remote checks or merge requirements have passed.

## Automated checks

Run from `apps/mobile` using Flutter 3.47.2 / Dart 3.13.2. On the verification
machine the matching executable was `/tmp/journalocracy-flutter-3.47.2/bin/flutter`;
that temporary SDK location is not a portable project requirement.

```sh
flutter test --no-pub --reporter expanded
flutter analyze --no-pub
dart format --output=none --set-exit-if-changed lib test
```

Results: **51 tests passed**, no analysis issues, and 23 Dart files already
formatted. `git diff --check` also passed.

Coverage includes fixed 120 Hz stepping and render-delta equivalence, bounded
catch-up, acceleration/deceleration, collision, full/short jump apex, exact
default Coyote Time and Jump Buffer expiry, released buffered taps, no repeated
held jump, and complete test-course traversal without solid overlap.

Mounted Flame tests verify component/physics alignment and teardown. Widget
tests use the real screen adapters and normal focus setup: Space-only jump,
reset, multi-touch/highlights, UI-button isolation, SafeArea exit/reentry,
background/native-window/focus clearing, and fresh-input requirements. Regression
tests verify that lifecycle interruption cuts a held ascent only once, with no
stale release edge on resume. Artwork tests load the real tracked player PNG
and check presentation-only alpha fitting.

From the repository root, `npm run check` passed lint, typecheck, tests, and
build for Web/API/contracts. That supplementary run used Node 26.0.0 / npm
11.12.1, not the repository's pinned Node 24.20.0 / npm 11.19.0 environment;
it does **not** certify the pinned JavaScript toolchain. This branch does not
change JavaScript source or dependencies.

## Clean local clone

A new local clone of implementation commit
`2401c52725036af04276ad2649dc9e2b922fd1ac` was created with `git clone
--no-hardlinks --single-branch --branch feat/12-player-movement-and-jumping`.
In that clone, from `apps/mobile`:

```sh
flutter pub get --offline
flutter test --no-pub --reporter expanded
flutter analyze --no-pub
git status --short
```

Dependency restoration succeeded using the machine's pub cache; all 51 tests
passed, analysis found no issues, and Git reported no changes. This verifies
tracked-file completeness and lockfile stability, not fresh network package
availability. The subsequent verification-note commit changes documentation only.

## Runtime evidence

```sh
flutter run -d AD6D9C31-ED62-4BF8-AE35-FFCE7D839D49 --debug --no-pub
```

The iOS debug build succeeded and ran on an iPhone 16e simulator with iOS 26.3.
The Foundation entry opened the test room. Visual inspection confirmed the
landscape contain viewport, background, reachable test zones and height ruler,
player feet aligned with the floor, touch controls, and updating HUD.

The [unaltered simulator capture](evidence/player-movement-test-room.png)
preserves the simulator's portrait pixel-buffer orientation; rotate the image
90 degrees clockwise to view it upright. The live Simulator window displayed
the room correctly in landscape.

Movement, jump, and multi-pointer behavior are backed by automated controller,
mounted-game, and widget tests, not inferred from a static screenshot. Desktop
automation could not complete a simulator drag, so this report does not claim
a successful manual touch playthrough. Physical-device feel, Android execution,
and a release build remain unverified; the release entry is guarded by
`kDebugMode` in source.

## Review

Separate sub-agents reviewed Standards and Spec. No hard standards violations
remain. Spec review found a duplicate lifecycle jump cut, which was fixed and
re-reviewed with passing regression tests. Remaining standards suggestions are
non-blocking: centralise the small lifecycle release calculation, derive room
dimensions from tuning, and remove unused geometry/delta helpers if their APIs
are no longer useful. None is a claim of additional implemented functionality.

AI assistance was used for implementation, placeholder images, tests, and
review. See [asset provenance](assets/PLACEHOLDER_ASSETS.md). Agent review is
not a substitute for the repository's eventual non-author teammate PR approval.

## Layout refinement after phone feedback (2026-09-06)

The initial two-row floor placed touch glyphs at the player's traversal height.
Wrapping the entire canvas in SafeArea also left a bottom strip and two layers
of side fill. A failing layout regression reproduced the original inset canvas
(`47,0` to `797,369` on an `844x390` display) before the fix.

The canvas now covers the display; only controls/input remain in SafeArea. The
floor is five rows thick and all course geometry/markers move up 96 world pixels
within the unchanged 1024x576 room. Controls move down 12 logical screen pixels.
The current full-room view is retained; following-camera work is documented only
as a future direction in the design document.

Using the same Flutter 3.47.2 SDK, from `apps/mobile`:

- `flutter test --no-pub --reporter expanded`: **54 tests passed**.
- `flutter analyze --no-pub`: no issues.
- `dart format --output=none --set-exit-if-changed lib test`: 24 files, no changes.
- `git diff --check`: passed.

New assertions cover edge-to-edge canvas geometry, unchanged full-world camera
resolution, SafeArea-relative simultaneous movement/jump, glyph clearance below
the floor on two landscape screen sizes, five ground rows, and traversal of the
raised course. The original movement and lifecycle suites still pass.

The iPhone 16e / iOS 26.3 simulator build ran successfully. Visual inspection
confirmed five ground rows, a bottom edge with no external strip, uniform side
fill, and controls below the player/obstacles. See the [unaltered new simulator
capture](evidence/player-movement-five-row-floor.png); like the earlier capture,
its pixel-buffer orientation needs a 90-degree clockwise rotation for viewing.
A separate read-only sub-agent review found no concrete blockers in layout,
input mapping, focus, relative obstacle geometry, or scope. Physical thumb
comfort on the user's phone is still awaiting another playtest.

No dependency, platform-signing, or movement-physics change is included in this
refinement. Existing user-local Xcode signing changes are preserved separately.
No GitHub operation was performed.

## Physical iPhone playtest (2026-09-06)

The author confirmed manual testing of the movement test build on a physical iPhone 16 Pro. This is separate from the iPhone 16e simulator validation and Android APK build evidence above/below. An iOS version and an exhaustive scenario checklist were not recorded, so this is not presented as a complete device acceptance test or certification of every layout revision.

Additional coverage needs help from teammates on other iPhone models and Android devices. Suggested checks are installation/launch, simultaneous movement and jump, screen fit and safe insets, and whether thumbs obscure the player or platforms. Report the device model, OS version, build/commit when known, and observations in the PR. Android device launch remains unverified until those results are available.

This author-reported playtest supplements the earlier historical notes that physical-device testing was pending; broader device coverage and the latest layout's comfort across hand sizes still need validation.

## Android Debug APK build (2026-09-06)

Built from local commit `ecfbed4` using Flutter 3.47.2 / Dart 3.13.2 and the Android Studio-bundled JDK 21. From `apps/mobile`:

    flutter build apk --debug --no-pub

Result: `build/app/outputs/flutter-apk/app-debug.apk` was generated successfully, approximately 145 MiB. It is a debug build so the Movement Test Room entry remains available.

Android SDK Build Tools 36.0.0 `aapt dump badging` reported:

- Application ID: `nz.ac.auckland.cs734.journalocracy_mobile`.
- Version: `1.0.0` / version code `1`.
- Minimum SDK: API 24; target SDK: API 36.
- Native ABIs: `armeabi-v7a`, `arm64-v8a`, and `x86_64`.
- The application is debuggable and has a launchable MainActivity.

`apksigner verify --verbose` passed with APK Signature Scheme v2. Archive inspection confirmed that the player, terrain, and background PNG assets are included.

SHA-256: `cf25d6be403023b77d2a3c484399f2bd0100522faf798bd0817d33bbb8015820`.

This is build/package verification only, not an Android device installation or launch test. The generated APK remains ignored by Git. No game source or personal iOS signing configuration was changed by this build.

## PR #13 review follow-up (2026-09-07)

The four Copilot comments were addressed without changing movement tuning or
the accepted test-room layout:

- Collision queries now look up local tile coordinates rather than scanning
  every solid. Strict overlap filtering still excludes edge-only contact.
  Three new tests cover exact boundaries, tiny overlaps, negative coordinates,
  empty/distant worlds, and 1,500 seeded queries compared with a full-scan
  reference across three tile sizes. These verify result equivalence, not a
  measured device frame-rate improvement.
- Removing the 400 ms pump and leaving one normal pump failed the title
  assertion. Two normal pumps rendered the title, but an iOS transition left
  the exit control off-screen. The test now renders the route, then advances
  frames until its animation completes (with a 120-frame bound), explicitly
  checks that the exit control is hit-testable, and tests both Android and iOS
  platform variants. This is widget-test coverage, not new device testing.
- Room width, height, floor row and floor height are derived from `GameTuning`;
  marker rendering consumes the derived floor height. A regression test keeps
  the accepted 1024x576 room and floor at y=416, alongside course traversal and
  existing layout tests.
- Asset documentation now calls this the first playable movement slice instead
  of using the earlier planning label "Slice B".

Final local checks from `apps/mobile`, using Flutter 3.47.2 / Dart 3.13.2:

- `flutter test --no-pub --reporter expanded`: **59 tests passed**.
- `flutter analyze --no-pub`: no issues.
- `dart format --output=none --set-exit-if-changed lib test`: 25 files, no changes.
- Repository `git diff --check`: passed.

No visual redesign, new device playtest, Android APK rebuild, or release build
is claimed for this follow-up. Earlier screenshots and APK evidence refer to
their recorded revisions. JavaScript source and dependencies are unchanged;
the latest remote CI results and teammate review remain tracked in PR #13.
