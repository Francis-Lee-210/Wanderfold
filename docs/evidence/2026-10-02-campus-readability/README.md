# Campus readability and matching Hiwa signage

**Historical / rejected visual direction:** After this version was installed,
the user requested reverting all of its new artwork except the courtyard sign.
The following describes commit `e3bf64f`, not the current visual direction.
See [the selective rollback](../2026-10-02-campus-art-rollback/README.md).

This follow-up addresses the user's phone review of pale surfaces and mechanisms,
low character contrast, and the courtyard's missing/misplaced Māori sign. See
[the separate save compatibility fix](../2026-10-02-campus-save-compatibility/README.md)
for the error on opening **Play official levels** (rollback commit `93e97ba`).

## Changes

- Courtyard v2 uses Hiwa v2 as a reference for the same building's signage:
  **UNIVERSITY OF / AUCKLAND**, then one smaller, left-aligned
  **Waipapa Taumata Rau** line inside the existing upper cream facade band.
  An earlier generated two-line Māori placement was rejected and is not bundled.
- The six material swatches now provide darker graphite/violet terrain against
  pale architecture. A narrow warm contact edge and CMYK vertical edges retain
  platform readability in both bright outdoor and dark indoor scenes.
- Bridges, ferry hull/tiller, lift frame and the three clock pieces use new
  vermilion/dark ink artwork with Ben-Day dots and cyan/magenta registration.
  Source rectangles and the clock hand's source pivot follow the generated art.
  Runtime contact geometry, transforms, tracks and all bright state cues remain.
- The same C01-A v4 sprites keep their K05 v2 scale, poses, feet and source alpha.
  Two tinted draws at (-1.6, -0.5) and (1.6, 0.5) world units strengthen the
  cyan/magenta registration underneath the original. There is no white outline.

All four new masters were edited with built-in image generation. Their original
PNG bytes, exact prompts, reference hashes and provenance are recorded in
[production sources](../../../art/campus-comic/production/sources.json).
Old masters remain immutable for provenance; the Mobile package includes only
the new versions. No Web artwork package, map edits, Chapter 5 artwork changes,
new mechanics, or CG sequences are included.

## Visual evidence

The [review gallery](../../../art/campus-comic/production/review/index.html)
contains all fourteen Flutter entry screens, five mechanisms before/after input,
the direct courtyard render, source alpha contact sheet, and the actual character
renderer on light/dark backgrounds in both travel directions. The character
motion browser preview is explicitly source-only; the Flutter contact sheet
shows the runtime registration. These are automated renders, not phone captures.

Visually checked the corrected courtyard beside Hiwa, dark/light character
edges, courtyard folding bridge, Hiwa lift/prism, north clock, moving ferry,
city silhouette and dark theatre. The clock locks toward 12; the same simulation
drives mechanism status and instructional cues.

## Commands and results

Commands ran from the repository root. Environment:
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`,
`SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin`.

| Command | Result |
| --- | --- |
| `python3 scripts/campus-comic/build-art.py --check` | 12 active byte-identical masters, 45 regions; provenance/crop checks passed. |
| `SWAYBOUND_CAMPUS_ART_CAPTURE=/tmp/campus-readability-capture bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_art_test.dart` | 5 passed; capture harness waits for Flame mounting. Generated fourteen entry screens and before/active mechanism captures. |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. |
| `bash scripts/flutter-tool.sh test --no-pub` | 930 passed, 3 skipped (two existing and one private-diagnostic opt-in). |
| `bash scripts/node-tool.sh npm run check` | Passed: local-service 7, Web 355, API 11, contracts 63; generation, lint, typecheck and production builds. Existing non-blocking Vite chunk-size warning. |
| `bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test` | Passed during the preceding save milestone: 38 Dart checks, compiled 20-map/17-station/two-vehicle bridge and cavern/Alpine/round-door coverage. Subsequent changes are confined to Mobile presentation and artwork. |
| `git diff --check` | Passed. |

## iPhone installation

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --release --no-pub
xcrun devicectl device install app --device E5D44812-63A6-5ED8-800B-9E7EF1DB6A3C apps/mobile/build/ios/iphoneos/Runner.app --json-output /tmp/campus-readability-install.json
xcrun devicectl device process launch --device E5D44812-63A6-5ED8-800B-9E7EF1DB6A3C --terminate-existing nz.ac.auckland.cs734.swaybound --json-output /tmp/campus-readability-launch.json
```

Signed Release build passed (Xcode 26.1 s, application 346.6 MB). The built
Flutter bundle contains the four new v2 PNGs with hashes matching the manifest;
the superseded courtyard v1 is absent. In-place installation and process launch
**succeeded on RIO's iPhone 16 Pro**. A read-only post-install copy confirmed
both campaign slots are byte-identical to the pre-install diagnostic copies.
No app uninstall, save reset or seeded progress was used.

Opening the campaign with the actual saves is covered by the read-only controller
diagnostic described in the save evidence; native process launch alone does not
prove the phone UI journey. Gameplay, physical sensors, subjective readability
and live QR scanning still need user testing. No real save contents are included
in the repository. Android was not rebuilt in this follow-up. Skills remain
ignored; no push, pull request or merge was performed.
