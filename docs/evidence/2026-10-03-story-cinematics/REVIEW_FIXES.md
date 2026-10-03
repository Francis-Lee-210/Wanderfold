# Local changes after phone review — 3 October 2026

This is the chronological review/install record. Its earlier local-only and
pending-acceptance statements describe those points in time; see
[final acceptance](FINAL_ACCEPTANCE.md) for user sign-off, removal of the temporary
test save, complete validation and the authorised publication status.

Base HEAD: `2071374`. The user approved the remaining presentation and requested
only these three changes. They were initially left uncommitted and uninstalled.
The user subsequently requested installation; the resulting build and install
record is below. No commit was made.

1. **Snow White, step 3/4:** removed the foreground mountain cutting across the
   lower-left arm. The sleeve now continues naturally from glove to bottom edge,
   in front of the scenery. Palette, first cyan well, approaching snowflake and
   eleven empty wells are retained. Edited with built-in image_gen. The
   [versioned source](../../../art/story-cg/production/masters/cg04/cg04-snowflake-v3.png),
   [exact prompt and input hash](../../../art/story-cg/production/prompts/cg04-snowflake-v3.json)
   and original source remain available. The exporter copies the selected result
   into `apps/mobile/assets/art/story-cg/cg04/s04-white-02-snowflake.png`.
2. **First-review autoplay pacing (superseded below):** page overview holds change from 2.6 to 2.2 seconds;
   ordinary panels from 4.5 to 3.8; detail shots from 6.0 to 5.1; final spread
   from 7.5 to 6.4. Hold times are about 15% shorter. The 0.9-second camera
   transition, manual reading, pause and explicit final action are unchanged.
3. **Replay placement:** Before 5-1 / The Open Book appears only in Chapter 4.
   Chapter 5 begins its replay strip with the story after 5-1. Eligibility and
   the first automatic playback at actual 5-1 entry remain unchanged.

## Verification

Run from repository root with Flutter 3.47.2 / Dart 3.13.2:

```bash
python3 scripts/story-cg/build-art.py --check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --concurrency=4
STORY_CAPTURE_DIR="$PWD/art/story-cg/production/review" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/story/story_widget_test.dart --plain-name 'production artwork and controls'
git diff --check
```

- Export check passed: 6 stories, 38 PNGs, 30 independent shots.
- Static analysis passed with no issues.
- Full mobile suite passed: 1001 tests; 3 existing platform/opt-in tests skipped.
- Production capture passed: 32 screenshots at 16:9, 19.5:9, 20:9 and 21:9.
  The four new snowflake captures show the corrected arm; 16:9 and 21:9 were
  visually inspected, including sleeve continuity and all twelve palette wells.
- The existing campaign widget test now checks that Chapter 4 retains the
  Before 5-1 button and Chapter 5 omits it.
- Whitespace and local review-gallery link checks passed.

The [gallery](../../../art/story-cg/production/review/index.html) includes the new
four-ratio Snow White captures. This revision remains local and uncommitted;
physical-phone acceptance is left to the user's review.

## Installation requested after the local review

On 3 October 2026 the user explicitly requested installing these fixes on their
iPhone. The ordinary `lib/main.dart` application was built and installed without
uninstalling the app, replacing saves or resetting the journey:

```bash
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
xcrun devicectl device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device <paired-iPhone> nz.ac.auckland.cs734.swaybound
```

All commands succeeded. The signed profile app is 719.0 MB and was installed and
launched on the paired iPhone 16 Pro. All 38 bundled CG images match the current
export hashes; the bundled catalogue matches the working tree exactly and includes
the new 3800 ms ordinary-panel holds. This is the uncommitted working tree based
on `2071374`, including the sleeve repair, faster holds and Chapter 4-only replay
entry. No code changed after the prior passing test run. Installation and launch
are verified; physical playback comfort and final acceptance remain user review.

## Subsequent pacing adjustment — superseded locally below

The user clarified that **detail shots**, previously 6 seconds, should hold for
**2.5 seconds**, while ordinary panels should hold for **3.5 seconds**.
That intermediate working tree used 2.6-second full-page overviews, 3.5-second ordinary
panels, 2.5-second detail shots and a 7.5-second final spread. The 0.9-second camera
transition is unchanged and additional to panel hold time.

This later timing adjustment is uncommitted and has not been built or installed.
The installed build described above still uses the first-review timings.

Revalidation of those intermediate timings passed:

```bash
python3 scripts/story-cg/build-art.py --check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --concurrency=4
git diff --check
```

That export had 24 ordinary shots at 3500 ms, 5 detail shots at 2500 ms and one
final spread at 7500 ms. Export verification passed; analysis reported no issues;
the full suite again passed 1001 tests with 3 existing skips.

## Requested first-play test save

The user also requested a profile for testing gameplay-triggered CGs. The paired
iPhone's full Swaybound data directory was backed up after stopping the verified
game process. An ignored local fixture was generated with the actual campaign
and story codecs: 1-1 and 5-1 through 5-4 have no clears or resumes; other tutorial
clears remain, allowing immediate 5-1 access; every CG is unhandled. The existing
story sidecar is deliberately replaced with a valid unhandled profile so legacy
backfill cannot mark the CGs as already seen. Subsequent CGs retain normal locks
until their real gameplay boundaries. No production trigger logic was changed.

```bash
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/.tmp/cg_first_play_profile_test.dart
```

The local fixture check passed, including codec roundtrips, storage loading and
all six coordinator trigger conditions with once-only handling. Both campaign
slots and both story slots were copied to the phone. Readback matched the four
fixture files exactly and confirmed all 9 other original files were unchanged.
The app then launched successfully without playing the first CG. Physical
gameplay testing remains with the user. This operation changed saves only; it
did not install the later timing adjustment or commit any changes.

Private original files, SHA-256 manifests, the test profile, device readback and
restore instructions are retained locally under
`.tmp/story-cg-first-play/2026-10-03-1828/`. They are ignored by Git.

## Timing restored to production completion — local only

The user requested reverting all subsequent timing edits to the completed
production baseline, `2071374`, and clarified that the separately illustrated
landscape shots felt too long. The exporter and runtime catalogue now again use
the original durations: 24 landscape shots at 4500 ms, five detail landscape
shots at 6000 ms, and the final spread at 7500 ms. Full-page overviews remain
2.6 seconds and entry transitions remain 0.9 seconds, matching the baseline.

These holds apply after the separate landscape image becomes fully visible.
With normal motion, the complete step durations are 5.4, 6.9 and 8.4 seconds,
excluding loading and pauses. With reduced motion, the transition is omitted.
The final step pauses when its timer completes and waits for the explicit final
action; it does not dismiss the CG automatically.

No further speed adjustment was inferred. The restored timings are local only.
The previously installed build remains at 3.8/5.1/6.4-second holds with a
2.2-second overview. The Snow White art repair, replay placement and phone test
save remain intact. No commit or installation was performed for this rollback.

The runtime catalogue, playback controller and painter were compared byte for
byte with `2071374` and matched. `python3 scripts/story-cg/build-art.py --check`
passed. The full CG test group passed all 20 tests with:

```bash
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/story
```

## Content-width title bar — local only

The user requested shortening the top title/step badge to fit its text, while
keeping all other positions and dimensions. The existing expanded row slot now
contains a left-aligned, content-width badge. The row retains its original space,
so the close, transcript and skip controls keep their positions. Badge padding,
height, typography, safe-area spacing and bottom controls are unchanged. Long
titles retain the existing single-line overflow handling.

The existing capture test generated 32 before/after images at 16:9, 19.5:9, 20:9
and 21:9, with safe insets and 1.5x text. Pixel comparison confirmed that every
changed pixel is within the original title badge; all pixels outside it match.
The Campus Days 21:9 and longest title (Colours Along the Way) 16:9 captures
were visually inspected. The current review gallery contains the updated images;
the original comparison captures and report remain in `.tmp/cg-title-width/`.

```bash
STORY_CAPTURE_DIR="$PWD/.tmp/cg-title-width/before" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/story/story_widget_test.dart --plain-name 'production artwork and controls'
STORY_CAPTURE_DIR="$PWD/art/story-cg/production/review" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/story/story_widget_test.dart --plain-name 'production artwork and controls'
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
/Users/rione1/flutter/bin/cache/dart-sdk/bin/dart format --output=none --set-exit-if-changed apps/mobile/lib/story/story_player_page.dart
git diff --check
```

Both capture runs passed. Analysis reported no issues, formatting needed no
changes, and whitespace validation passed. These changes remain uncommitted
and have not been installed on the iPhone.

The final full suite also passed:

```bash
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --concurrency=4
```

Result: 1002 passed, 3 existing skips (1001 repository tests plus the temporary
local save-fixture check). Afterward that private fixture was moved out of normal
test discovery to `apps/mobile/.tmp/cg-first-play-validation/test/`, so ordinary
future test runs do not depend on a private device backup. App code was unchanged.

## Requested installation of restored timing and compact title bar

Later on 3 October 2026, the user explicitly requested installing the latest
working tree on the iPhone. This supersedes the local-only installation status
in the preceding sections. The normal `lib/main.dart` profile build succeeded
(144.1 seconds in Xcode; 719.0 MB). All 38 bundled artwork hashes match the export
manifest and the bundled catalogue matches the working tree exactly, including
24 holds at 4500 ms, five at 6000 ms and the final spread at 7500 ms. The build
also includes the compact title badge, restored 2.6-second overview, sleeve repair
and Chapter 4-only Before 5-1 replay entry.

```bash
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
xcrun devicectl device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device <paired-iPhone> nz.ac.auckland.cs734.swaybound
```

Build, installation and launch all succeeded on the paired iPhone 16 Pro.
Installation updated the existing bundle without uninstalling it or copying any
save files. A subsequent container listing confirmed both campaign slots and
both story slots are still present with their pre-install modification times,
along with preferences and other saves. The user's intervening test progress
was retained; the test profile was not reset again. Physical acceptance remains
with the user. No commit, push, pull request or merge was performed.

## All landscape holds shortened by 20 percent — local only

After testing the restored version, the user requested moderately shorter holds
for every separately illustrated phone landscape shot. All thirty holds now use
80% of the production baseline: 24 ordinary shots at 3600 ms, five detail shots
at 4800 ms, and the final spread at 6000 ms. The 2.6-second complete-page preview
and 0.9-second transition are unchanged. The final spread still waits for the
explicit final action when its timer ends.

The exporter and runtime catalogue were updated together. Comparison against
`2071374` confirmed that every panel hold is exactly 20% shorter and all other
catalogue fields match; the playback controller is byte-identical to that
baseline. The export check verified all 6 stories, 38 PNGs and 30 shots. Artwork,
compact title badge, button placement and saved progress retain their current
behaviour. This adjustment has not been committed or installed on the phone;
the preceding installation record still identifies the phone's build.

Validation commands from the repository root:

```bash
python3 scripts/story-cg/build-art.py --check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --concurrency=4
git diff --check
```

All commands passed. Static analysis reported no issues; the full mobile suite
passed 1001 tests with the same 3 existing skips. Device playback comfort for
these shorter holds remains unverified until the user requests a new install.

## Requested installation of shorter landscape holds

The user subsequently requested installation. The normal profile build succeeded
(34.0 seconds in Xcode; 719.0 MB). The bundled catalogue exactly matches the local
catalogue: 24 shots at 3600 ms, five at 4800 ms and the final spread at 6000 ms.
All 38 bundled image hashes match the export manifest. The 2.6-second page preview,
0.9-second transition and compact title badge are retained.

```bash
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
xcrun devicectl device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device <paired-iPhone> nz.ac.auckland.cs734.swaybound
```

Build and installation succeeded on the paired iPhone 16 Pro. Automatic launch
was denied by iOS because the phone was locked (`FBSOpenApplicationErrorDomain`,
`Locked`). The user can unlock the phone and open Swaybound normally; installation
itself succeeded. This updates the existing app without uninstalling it, resetting
progress or copying save files. The shorter holds are now installed; the preceding
local-only status is superseded. User acceptance of the new pacing remains
pending. No commit, push, pull request or merge was performed.
