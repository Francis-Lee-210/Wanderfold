# Player Movement: Local Verification

Verified on 2026-09-06 for `feat/12-player-movement-and-jumping`, against the
agreed [movement design](PLAYER_MOVEMENT_DESIGN.md). Delivery is local only:
no feature push, pull request, merge, or issue closure is part of this handover.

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
