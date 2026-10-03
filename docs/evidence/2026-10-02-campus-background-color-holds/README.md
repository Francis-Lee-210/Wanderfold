# Campus background colour holds and phone framing

Historical pre-integration review record, based on `8cc75f8`. This pass was
originally left uncommitted for inspection. The subsequent official-integration
request explicitly authorizes commit, feature-branch push and a PR. It supersedes
that earlier Git restriction; see the [current delivery record](../2026-10-02-campus-official-integration/README.md).

## Change and review boundary

Eight background settings receive selective slate-blue ink colour holds,
quieter small detail and continuous colour groups behind gameplay. Bright
facades and both English/Māori university signs remain. The user subsequently
requested clearer cyan/magenta registration and rejected solid side mattes.
The final images extend the actual scenery around the original composition;
they do not use blurred copies, stretched strips, mirrored edges or flat bars.
Three separate interior panoramas replace the thin three-strip room atlas.

The central composition fits proportionally inside the display safe area.
Painted extensions fill the remainder of tested phone viewports. The requested
subject composition occupies the central 70% of each new master; the renderer
fits the central 80%, allowing additional space around landmarks. Outer scenery
visible at the screen edges varies with aspect ratio. Ordinary terrain/HUD
occlusion still applies, including platforms in front of parts of Hiwa's sign.
The background is fixed relative to the screen during camera travel, so the
landmark does not pan out of view.

Terrain, mechanisms, props, character PNGs, sole anchors, render scale, state
indicators, camera following, maps, save compatibility, camera retirement and
QR scanning remain unchanged. Presentation code changes only the campus
background rectangle and passes display-safe-area information to it. Chapter 5
and public-map appearance are not opted into this treatment.

The [gallery](../../../art/campus-comic/production/review/index.html) compares
`before-color-hold/` against `final/` using actual Flutter captures. It includes
14 stages at 844×390, 736×414, 960×432 and 1008×432: 56 entry screenshots,
10 before/active mechanism-state captures and one direct courtyard render.
These are automated renders, not phone screenshots or a user playthrough.

The built-in image-generation tool produced the masters. See
[production sources and prompts](../../../art/campus-comic/production/README.md).
Original PNG bytes, verbatim prompts, references and hashes remain local to the
repository. Intermediate generation references are excluded from the runtime.

## Verification

Commands were run from the repository root with
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`. Earlier solid-matte renders are
superseded by the final `campus-cmyk-bleed` captures.

| Command | Result |
| --- | --- |
| `python3 scripts/campus-comic/build-art.py` | 14 native PNG masters, 45 named regions exported. |
| `python3 scripts/campus-comic/build-art.py --check` | Exact-byte export, source/reference hashes and crop bounds passed. |
| `SWAYBOUND_CAMPUS_ART_CAPTURE=/tmp/campus-cmyk-bleed-capture bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_art_test.dart test/campaign/campus_backdrop_test.dart` | 11 passed; 56 entry renders across four phone profiles. Composition containment, full screen coverage, aspect ratio and camera-travel invariants passed. |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. |
| `bash scripts/flutter-tool.sh test --no-pub` | 936 passed, 3 existing/opt-in skips. |
| `SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/node-tool.sh npm run check` | Passed; Web 355, API 11, contracts 63 and local-services 7 tests; asset checks, lint, types and production builds passed. Existing Web bundle-size warning remains. |
| `bash scripts/build-desktop-playtest.sh --test` | 38 runtime checks, JavaScript compilation and compiled bridge smoke checks passed. |
| `git diff --check` | Passed. |

An initial root invocation needed the installed Node override. The first full
root check then hit the existing 5-second timeout in
`WorkshopBoundary.test.tsx` while other heavy jobs ran. Its isolated rerun
(`npm run test --workspace @journalocracy/web -- src/editor/WorkshopBoundary.test.tsx`)
passed all 7 tests, and a complete root rerun passed without source changes.
No Web test timeout or production code was changed.

Additional read-only comparisons confirmed all foreground PNG bytes, source
rectangles, anchors and the character alpha contact sheet equal `8cc75f8`.
The fourteen stage content hashes, entry positions and phases match the
preserved before captures. All 31 generation records, including superseded
references, have matching PNG, prompt, verbatim-prompt and reference hashes.
No maps, campaign/save code, QR code, simulation, Web/API/contracts, dependency
or lockfile changes appear in the diff.

Actual Flutter captures were visually inspected for all eight settings,
including both bilingual signs, the full ClockTower crown and Sky Tower tip,
light/dark rooms, ferry/clock/bridge/lift states and edge coverage. The gallery
stage selector and 21:9 selector were exercised in the in-app browser; all 22
visible image elements loaded. Final visuals remain subject to user inspection
and real-phone gameplay/performance acceptance.

## Native bundle and repository state

`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --release --no-pub`
passed: signed iOS Release, Xcode 26.6 seconds, application 352.8 MB. The built
bundle's manifest and all 14 active PNG hashes match the current exports, with
no superseded campus PNGs present. After the local gallery review, the user
requested installation on 2026-10-02. The verified Release bundle was installed
in place and launched successfully on RIO's iPhone 16 Pro. No uninstall,
save-reset, or direct device-save access was performed.

```sh
xcrun devicectl device install app --device E5D44812-63A6-5ED8-800B-9E7EF1DB6A3C apps/mobile/build/ios/iphoneos/Runner.app --json-output /tmp/campus-cmyk-bleed-install.json
xcrun devicectl device process launch --device E5D44812-63A6-5ED8-800B-9E7EF1DB6A3C --terminate-existing nz.ac.auckland.cs734.swaybound --json-output /tmp/campus-cmyk-bleed-launch.json
```

Both commands exited successfully. Before installation, the current manifest
and all active campus image hashes were compared against the signed bundle
again. Installation and launch are verified; user gameplay and visual acceptance
remain pending. Raw device-tool responses stay outside the repository.

At the end of this original review, HEAD remained `8cc75f8`, the index was empty,
and all changes were left in the working tree. Skills remained ignored and
untracked. Final asset generation used the built-in tool, not the API/CLI
fallback. Current and superseded source files remain versioned by filename.
