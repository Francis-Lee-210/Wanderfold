# Universal transports and reach presentation

Issue [#140](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/140)
adds ordinary-map Sway ferry support across four authoring packs and nine scenes,
preserves Tilt elevator, and implements the selected **A: flow traces and dust**
reach presentation on Web and Flutter. Both reach boundaries remain visible
throughout play; selection adds a separate editor outline.

## Source and verification boundary

- Implementation and browser capture: `9ac8d076ecbeb7984ad9b322ff40c55318280bb5`,
  including the clean merge of main `aeb7713a227f1dbbb710e10411abea949f40b8fd`.
- Main integration: `618d246fcabf8a34842c4846fc63cb3974039ac2`, including the
  subsequent clean merge of main's independent mail work at
  `551ba9778dfb352d28863c204bc8d4cd6399f3e5`.
  The [post-build source audit](browser/final-source-audit.json) confirms all
  93 browser source/art/runtime files and 29 native source/art files still
  match the original capture after this merge and the final build.
- Browser server: this branch's isolated Vite service at
  `http://127.0.0.1:49786`. The existing service on 5173 was not used or changed.
  The harness closes its service after capture.
- [Browser report](browser/browser-results.json) records the capture commit,
  source/art/compiled-runtime hashes before and after the run, exact fixtures,
  and observations from the real editor and shared Dart runtime. Account and
  draft endpoints are intercepted fictional fixtures; these browser checks do
  not establish network persistence or production acceptance.
- [Flutter provenance](flutter/render-provenance.json) records 18 original
  renderer captures and their image hashes. All 29 recorded source/art files
  match the implementation commit. This is a post-capture hash audit; the
  original capture timestamp was not recorded and is not inferred from Git.
- API integration uses the dedicated loopback `swaybound_test` database with
  synthetic accounts and captured mail. It verifies HTTP snapshot, PIN/QR-link
  and public-version capability gates, separately from browser fixtures.
- No physical iOS/Android installation, camera QR scan, motion-sensor test,
  microphone test, merge or production deployment was performed.

## Verification commands and results

Commands ran from the repository root through its pinned toolchain wrappers.
The local cached Prisma engine path below supplies the installed engine without
changing dependency versions. `VITEST_MAX_WORKERS=2` matches the repository CI
setting; no test timeout, quarantine or skip was introduced.

| Check | Result | Transcript |
| --- | --- | --- |
| Full `npm run check` after the main merge | Passed: Web 101 files / 1310 tests; API unit 15 files / 75 tests; contracts 84; local services 7; art/audio checks, lint, typecheck and builds | [root-check.txt](checks/root-check.txt) |
| Desktop Dart runtime and compiled JavaScript bridge | Passed: 52 runtime checks, 15 bundled V2 maps plus 4 retained experiments, 17 stations and both live vehicles | [desktop-runtime.txt](checks/desktop-runtime.txt) |
| API integration | Passed: 10 files / 124 tests | [api-integration.txt](checks/api-integration.txt) |
| Flutter analysis | Passed: `No issues found!` | Analyzer result reported by the Mobile worker; no analyzer transcript retained |
| Full Flutter tests | Passed: 1297 tests; 4 existing opt-in/platform skips | [flutter-test.txt](checks/flutter-test.txt) |
| Chromium and WebKit scene acceptance | Passed: all 18 scene/browser combinations; zero failures and layout warnings; 93 source/art/runtime hashes unchanged | [browser-results.json](browser/browser-results.json) |
| Native scene capture | Passed: 2 renderer tests; 18 PNGs | [render-provenance.json](flutter/render-provenance.json) |

```sh
VITEST_MAX_WORKERS=2 \
PRISMA_SCHEMA_ENGINE_BINARY='/Users/LITC/.cache/prisma/master/0edf323efd1d98336f3f0a68684b56f689b900d3/darwin-arm64/schema-engine' \
bash scripts/node-tool.sh npm run check

bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web

PRISMA_SCHEMA_ENGINE_BINARY='/Users/LITC/.cache/prisma/master/0edf323efd1d98336f3f0a68684b56f689b900d3/darwin-arm64/schema-engine' \
VITEST_MAX_WORKERS=2 \
bash scripts/node-tool.sh node \
  --env-file='/Users/LITC/Documents/COMPSCI 734/3-Assignment/project-implementation-journalocracy/.env.local' \
  docs/evidence/2026-10-04-deployment-integration/checks/db-runner.mjs \
  run test:integration --workspace @journalocracy/api

bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub

UNIVERSAL_COMPONENTS_SCOPE=transport-reaches \
bash scripts/node-tool.sh node apps/web/scripts/universal-components-browser-check.mjs

SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" \
UNIVERSAL_SCENE_CAPTURE_DIR="$PWD/docs/evidence/2026-10-04-universal-transports-reach-art/flutter" \
bash scripts/flutter-tool.sh test --no-pub \
  test/gameplay/universal_theme_traversal_test.dart \
  --name 'shared transport fixture|cave ferry feedback'
```

The four Flutter skips are the Web-only station test on the native test runner,
the opt-in campus evidence export, private device-diagnostic input, and the
opt-in Round Door paint profile. The final root suite includes main's updated
editor UI. The subsequent Paper Canvas draw-observer correction changes only
the browser harness; its syntax and scoped ESLint checks passed before the
complete browser rerun. Flutter and runtime product sources did not change.

The first post-mail-merge API run had an intermittent existing concurrent
capacity failure: 107 successes rather than 128. Its aggregate-only output
did not record rejected reasons, so the root cause is unconfirmed. The
[focused original case](checks/api-capacity-focused.txt) passed. The test now
asserts every rejection is `409 / PLAYTEST_RESULT_LIMIT` before checking the
128 successes and persisted rows. The final full two-worker suite passed all
124 tests. No production change, lower concurrency, longer test timeout or
weaker capacity assertion was used. The [initial failure transcript](checks/api-integration-initial-failure.txt)
is retained. This assertion-only addition followed the final full root check;
its scoped lint and full API TypeScript checks also passed:

```sh
bash scripts/node-tool.sh npm exec --workspace @journalocracy/api -- eslint test/integration/playtests.test.ts
bash scripts/node-tool.sh npm exec --workspace @journalocracy/api -- tsc -p tsconfig.json --noEmit
```

## Acceptance coverage

For each scene and browser, the harness searches for the ferry and elevator,
checks theme icons, places ferries at widths 2 and 8, edits speed, drags,
copies/pastes, checks exact undo and JSON round trips, and switches theme while
preserving the entities. It runs ferry V1/V2 through neutral preparation,
outbound travel, docking, required reboarding and return travel, exercises a
legal carried-player obstruction, and regresses elevator preparation, movement
and docking. Live V2 Marked Shore bounds follow the platform and match its width.

Reach probes cover Left, Right and Both; minimum dimensions; overlapping
regions; a large reach under a moving camera; and a real rightward slide owner.
The cave probe enables the headlamp and checks cues above the dark layer.
Pixel/geometry tests separately check the complete fine boundary, selected
outline, gold ownership, uncluttered interiors, world anchoring and visible-cell
iteration. Real Canvas observers forward all original calls and record sprite
roles and sizes: each ferry cap stays 24 × 28 px and the middle expands from
16 × 28 to 208 × 28 px at widths 2–8. Paper's vector sprites use cached canvases,
which are explicitly observed in both editor and player.

The additive fixture's canonical hash is
`aee225008283814095559fcc3bcd12f78c2d279ce2afed95118cf08ac21d39bf`.
Contract, API and Dart checks retain V1/V2 vehicle profiles, historical fixture
hashes, rightward slide V1, falling-distance rules, malformed-track/future-version
rejection and retired Pixel boundaries. API tests cover immutable Saved Versions,
snapshot download, PIN/QR links and public grants across all nine scenes. No
schema, parameter, channel, HTTP or persistence-format migration is required.

## Reach before and after

These are actual frozen Paper journey/hazard painters from main `a4adbad4`
and current painters, using the same transport fixture rectangles, neutral
runtime and 2048 × 768 Canvas viewport. The harness checks that seven reused
dependencies are byte-identical to the baseline. This controlled painter
comparison is separate from the real player captures.

| Before: chevrons and arrows | After: flow traces and dust |
| --- | --- |
| ![Before](browser/paper-reach-before-a4adbad4.png) | ![After](browser/paper-reach-after.png) |

## Scene gallery

The complete run captured 398 PNGs. The repository retains 70 review frames
covering all nine scenes in both browsers, four reach presentation families,
2–8-cell ferry widths, representative transport states and the controlled
before/after comparison. [Capture retention](browser/capture-retention.json)
records the hash, size and retention flag for every original frame. Repeated
full-page/lifecycle captures are intermediate artifacts archived locally;
their original capture paths remain in the unmodified report and do not all
refer to retained repository files. No assertion or source record was removed.

The browser overview includes the actual editor, palette, ferry/elevator and
both reaches. Native overviews show the complete 2048 × 768 world at half scale;
the fixture's Left, Right, Both and fall rectangles are fully visible. Native
preview captures additionally exercise the selected editor presentation.

| Scene | Chromium editor | WebKit editor | Flutter runtime |
| --- | --- | --- | --- |
| Paper Theatre | [Screenshot](browser/chromium-paper-theatre-transport-reaches-editor.png) | [Screenshot](browser/webkit-paper-theatre-transport-reaches-editor.png) | [Screenshot](flutter/paper-transport-fixture.png) |
| Glowworm outdoors | [Screenshot](browser/chromium-glowworm-outdoor-transport-reaches-editor.png) | [Screenshot](browser/webkit-glowworm-outdoor-transport-reaches-editor.png) | [Screenshot](flutter/glowworm-outdoor-transport-fixture.png) |
| Glowworm cave | [Screenshot](browser/chromium-glowworm-cave-transport-reaches-editor.png) | [Screenshot](browser/webkit-glowworm-cave-transport-reaches-editor.png) | [Screenshot](flutter/glowworm-cave-transport-fixture.png) |
| Alpine rain | [Screenshot](browser/chromium-alpine-rain-transport-reaches-editor.png) | [Screenshot](browser/webkit-alpine-rain-transport-reaches-editor.png) | [Screenshot](flutter/alpine-rain-transport-fixture.png) |
| Alpine snow | [Screenshot](browser/chromium-alpine-snow-transport-reaches-editor.png) | [Screenshot](browser/webkit-alpine-snow-transport-reaches-editor.png) | [Screenshot](flutter/alpine-snow-transport-fixture.png) |
| Alpine storm | [Screenshot](browser/chromium-alpine-storm-transport-reaches-editor.png) | [Screenshot](browser/webkit-alpine-storm-transport-reaches-editor.png) | [Screenshot](flutter/alpine-storm-transport-fixture.png) |
| Alpine cliff | [Screenshot](browser/chromium-alpine-cliff-transport-reaches-editor.png) | [Screenshot](browser/webkit-alpine-cliff-transport-reaches-editor.png) | [Screenshot](flutter/alpine-cliff-transport-fixture.png) |
| Round Door pastoral | [Screenshot](browser/chromium-round-door-pastoral-transport-reaches-editor.png) | [Screenshot](browser/webkit-round-door-pastoral-transport-reaches-editor.png) | [Screenshot](flutter/round-door-pastoral-transport-fixture.png) |
| Round Door volcanic | [Screenshot](browser/chromium-round-door-volcanic-transport-reaches-editor.png) | [Screenshot](browser/webkit-round-door-volcanic-transport-reaches-editor.png) | [Screenshot](flutter/round-door-volcanic-transport-fixture.png) |

The dedicated [dark-cave Flutter capture](flutter/glowworm-cave-ferry-reaches-beyond-lamp.png)
uses a 64 px lamp radius while the ferry and full reach boundaries remain readable
beyond its illuminated area.

## Art provenance

Paper keeps its procedural paper boat. Glowworm reuses the existing `boat-v2`
wooden hull and `boat-atlas-v1` mooring. Alpine uses wet-wood and snow-covered
platforms; Round Door uses pastoral wood and volcanic dark wood with metal trim.
The new source masters have native RGBA transparency and were generated with
Image Gen. Prompt text, source identity, hashes and reviewed body/dock crop
rectangles are tracked in the existing production directories:

- [Alpine source record](../../../art/alpine-ascent/production/sources.json),
  [prompt](../../../art/alpine-ascent/production/prompts/ordinary-ferries-v1.txt).
- [Round Door source record](../../../art/round-door-journey/production/sources.json),
  [prompt](../../../art/round-door-journey/production/prompts/ordinary-ferries-v1.txt).
- [Glowworm reuse/crop record](../../../art/glowworm-cavern/production/ferry-crops.json).
- [Source-pixel and unchanged-export audit](checks/art-provenance.json).

The original masters and client PNG bytes are identical. Existing sprite/file
entries remain unchanged. The three-part bodies retain a 28 px height starting
at the collision/deck position, with fixed caps and a stretchable middle;
berth posts are independently positioned at both track endpoints. New atlases
are loaded only when their ferry roles are present.
