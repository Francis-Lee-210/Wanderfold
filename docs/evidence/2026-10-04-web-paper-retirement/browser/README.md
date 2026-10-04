# Web Paper retirement browser evidence

## Historical results and boundaries before publication integration

These captures precede the latest-main integration at `1bd0071`; their hashes describe that captured source, not the current PR files. [New browser records](../post-main-browser/README.md) identify the publication source and retained ferry coverage separately.

| Check | Chromium + WebKit result | Retained screenshots |
| --- | --- | --- |
| Retirement guards and eight scene smoke checks | 34/34 passed | 42 |
| Retained theme authoring, previews and shared six | 42/42 passed | 114 |
| Universal traversal nine | 16/16 passed | 140 |
| Routing | Both engine runs passed, including six direct-entry/refresh routes each | 6 |
| Project navigation | Both engine runs passed | 4 |
| UI polish | Both engine runs passed: 70 layout, 54 readability and 12 interaction records | 43 |

The three detailed matrices total 92 passed scenarios and 296 screenshot references. [all-fifteen-coverage.json](./all-fifteen-coverage.json) verifies **240 kind × Scene × engine authoring cases**: 96 for the six shared kinds and 144 for the nine traversal kinds, in all eight retained Scenes and both browser engines.

The shared six are `gate`, `railPlatform`, `windField`, `stabilityBridge`, `resonanceSwitch`, and `rhythmLock`. The traversal nine are `flameVent`, `slideZone`, `compassBridge`, `fallZone`, `tiltElevator`, and four spike orientations. Every case uses actual palette search, scene icons, placement, Details selection, drag, copy/paste and exact Undo. All six shared kinds and the five parameterized traversal kinds also edit Behaviour and exactly undo it. The four fixed spike kinds expose no numeric Behaviour setting; that limit is explicit in the results.

Shared-six fixtures round-trip through actual import/export and render in the editor and compiled Dart desktop player. Actual gentle-motion input operates a typed linked gate in every Scene. The traversal matrix verifies retained-theme conversion and Undo, both runtime slide drive signs and all four flame phases in every Scene. Separate documents imported through the UI exercise real compass charge/lock and live elevator movement in Glowworm cavern, Alpine rain and Round Door pastoral, in both engines. Physics and mechanism state come from the compiled shared Dart runtime; no player/mechanism state is injected.

Retirement guards cover Paper editor/public/admin direct links, implicit V1 editor entry, hidden draft/Community/admin lists, rejected import with exact current-map preservation, untouched fictional browser recovery with exact JSON export, stale card/cache defence, blocked saved Paper preview/restore, and missing editor artwork Retry. The theme suite separately verifies creation and saved thumbnail retry. The smoke matrix's authoring edits are title/checkpoint plus exact Undo; all-fifteen authoring acceptance comes from the two separate component matrices.

All transport is intercepted fictional account/draft/public/admin/version data at loopback origins. Other traffic is blocked. No real database, account, publication, QR/PIN service, phone, deployment or physical-device acceptance is claimed. These are bounded authoring/render/input checks, not complete route completion or every hazard collision. No unhandled page errors occurred in the final matrices; the traversal matrix recorded zero layout warnings. Existing Mobile behavior is outside browser acceptance; protected byte evidence is in [mobile-art-bytes.json](../checks/mobile-art-bytes.json.gz).

## Source identity

Vite served the uncommitted working tree on `feat/137-retire-web-paper-theatre`; baseline HEAD was `3fedc6e0030866de6cbe96b4adc8afb50bb57e50`. HEAD alone does not identify the retirement changes. [source-identity.json](./source-identity.json) verified all final report hashes against the capture-time files: retirement 95 paths, retained theme 106, traversal 86, with **130 unique tested source/artwork/runtime/fixture paths**. All final before/after sets are equal, and common paths agree across reports. The compact sorted path-to-SHA-256 map digest is `5c8c0d277dd77e6e4d1081d3dbdab549cfccd4c1f7eb87f0414a4e22812fbb3c`.

The two continuations preserve earlier passing evidence only after explicit source comparisons: retirement's prior 94 production/art/runtime/fixture paths match (one harness-only change); theme's prior 104 paths match (two harness-only changes). The capture-time full source sets then matched before/after. Every matrix uses `server.watch: null` to avoid unrelated generated-file hot reloads.

## Exact historical commands

Commands were run from `apps/web`, with the repository's pinned Node helper. These invoke the documented browser script entrypoints directly after the parent rebuilt contracts and the desktop runtime; they do not claim another invocation of npm pretest build hooks.

```sh
EVIDENCE_DIR=/Users/LITC/.codex/worktrees/web-paper-retirement/project-implementation-journalocracy/docs/evidence/2026-10-04-web-paper-retirement/browser/routing bash ../../scripts/node-tool.sh node scripts/router-browser-check.mjs
PROJECT_NAVIGATION_EVIDENCE_DIRECTORY=/Users/LITC/.codex/worktrees/web-paper-retirement/project-implementation-journalocracy/docs/evidence/2026-10-04-web-paper-retirement/browser/project-navigation bash ../../scripts/node-tool.sh node scripts/project-navigation-browser-check.mjs
UI_POLISH_EVIDENCE_DIRECTORY=/Users/LITC/.codex/worktrees/web-paper-retirement/project-implementation-journalocracy/docs/evidence/2026-10-04-web-paper-retirement/browser/ui-polish bash ../../scripts/node-tool.sh node scripts/ui-polish-browser-check.mjs
WEB_PAPER_RETIREMENT_RESUME_REPORT=/Users/LITC/.codex/worktrees/web-paper-retirement/project-implementation-journalocracy/docs/evidence/2026-10-04-web-paper-retirement/browser/interrupted-attempt/browser-results.json bash ../../scripts/node-tool.sh node scripts/web-paper-retirement-browser-check.mjs
THEME_AUTHORING_RESUME_REPORT=/Users/LITC/.codex/worktrees/web-paper-retirement/project-implementation-journalocracy/docs/evidence/2026-10-04-web-paper-retirement/browser/theme-authoring/first-attempt/browser-results.json THEME_AUTHORING_EVIDENCE_DIRECTORY=/Users/LITC/.codex/worktrees/web-paper-retirement/project-implementation-journalocracy/docs/evidence/2026-10-04-web-paper-retirement/browser/theme-authoring bash ../../scripts/node-tool.sh node scripts/theme-authoring-browser-check.mjs
UNIVERSAL_COMPONENTS_EVIDENCE_DIRECTORY=/Users/LITC/.codex/worktrees/web-paper-retirement/project-implementation-journalocracy/docs/evidence/2026-10-04-web-paper-retirement/browser/universal-components bash ../../scripts/node-tool.sh node scripts/universal-components-browser-check.mjs
bash ../../scripts/node-tool.sh node scripts/retained-browser-fixture.check.mjs
```

The three earlier passing routing/project-navigation/UI-polish suites were preserved and were not repeated after the parent clarified the verification boundary. UI polish verifies the new neutral **Create phone playtest** confirmation before fresh creation, including save-then-create. Required theme coverage ran after retirement continuation, then traversal coverage ran after theme coverage.

Final scoped lint passed (exit 0):

```sh
bash ../../scripts/node-tool.sh node ../../node_modules/eslint/bin/eslint.js scripts/account-browser-fixture.mjs scripts/retained-browser-fixture.mjs scripts/retained-browser-fixture.check.mjs scripts/ui-browser-fixture.mjs scripts/router-browser-check.mjs scripts/project-navigation-browser-check.mjs scripts/ui-polish-browser-check.mjs scripts/issue50-browser-journey.mjs scripts/theme-authoring-browser-check.mjs scripts/theme-preview-browser-checks.mjs scripts/universal-components-browser-check.mjs scripts/web-paper-retirement-browser-check.mjs scripts/large-map-browser-check.mjs scripts/spike-attachment-browser-check.mjs scripts/editor-material-browser-check.mjs scripts/editor-material-playhere-check.mjs scripts/map-browser-fixtures.mjs scripts/map-browser-utils.mjs scripts/map-boundary-browser-check.mjs src/desktop-playtest/renderer.test.ts
```

Syntax preflight passed for eleven affected scripts via the pinned Node `--check`: retained fixture/helper check, generic map fixture/utils/boundary, two material harnesses, retained theme/preview, traversal and retirement harness. A separate six-document preflight parsed `blankMap`, `farEdgeMap(64,48)`, `denseByteMap`, `boundaryMap`, `foldingMap` and `paintedCropMap`, asserting explicit Glowworm appearance and supported kind membership. No additional old browser suites were launched. The exact syntax preflight command was:

```sh
bash ../../scripts/node-tool.sh node --input-type=module - <<'JS'
import { execFileSync } from 'node:child_process'
const paths = ['retained-browser-fixture.mjs', 'retained-browser-fixture.check.mjs', 'map-browser-fixtures.mjs', 'map-browser-utils.mjs', 'map-boundary-browser-check.mjs', 'editor-material-browser-check.mjs', 'editor-material-playhere-check.mjs', 'theme-authoring-browser-check.mjs', 'theme-preview-browser-checks.mjs', 'universal-components-browser-check.mjs', 'web-paper-retirement-browser-check.mjs']
for (const path of paths) execFileSync(process.execPath, ['--check', 'scripts/' + path])
console.log('Syntax preflight passed for ' + paths.length + ' affected browser scripts.')
JS
```

The exact six-document preflight command was:

```sh
bash ../../scripts/node-tool.sh node --input-type=module -e "import assert from 'node:assert/strict'; import * as c from '../../packages/contracts/dist/index.js'; import * as f from './scripts/map-browser-fixtures.mjs'; for(const d of [f.blankMap(c),f.farEdgeMap(c,64,48),f.denseByteMap(c),f.boundaryMap(c),f.foldingMap(c),f.paintedCropMap(c)]){ c.parseLevelV2(d); assert.equal(d.assetPackId,'glowworm-gouache-v1'); for(const e of d.entities) assert.ok(c.THEME_AUTHORING_COMPONENTS[d.assetPackId].includes(e.kind),e.kind); } console.log('Six retained synthetic Web map fixtures parse and contain only supported theme kinds.');"
```


## Preserved attempts

- [Early camera attempt](./first-attempt/README.md): available raw partial relaunch report has 18 passed and 8 failed; initial complete report was overwritten before archival and is not claimed as a complete durable record. Diagnostic placement screenshots remain.
- [Launch selector attempt](./observer-fixed-attempt/README.md): raw 9 passed / 7 failed attempt stopped after identifying stale launch wording.
- [Interrupted accepted-source run](./interrupted-attempt/README.md): raw 28/28 completed proofs preserved; six remaining WebKit Scenes completed in the final continuation.
- [Theme timing/menu attempt](./theme-authoring/first-attempt/README.md): raw 12 passed / 6 failed; pre-navigation artwork failure injection and File-menu closure corrected in the harness, then failed/remaining cases completed. No production defect or product changes resulted from these attempts.

## Historical harness limits

Only the four scripts exclusively testing retired native Paper rendering were removed. Historical docs/evidence and pure shared-Dart Paper measurement/compatibility fixtures remain intact. Generic account/UI fixtures now explicitly author Glowworm and honour appearance exclusions. Synthetic default/map-boundary/material fixture and launch-selector changes are isolated from production maps.

The standalone material, material desktop, large-map, spike-attachment, map-boundary and Issue 50 journey scripts were **not fully rerun** in this task. Their affected imports/defaults/selectors received scoped lint and the applicable syntax/fixture preflight; those checks do not prove their full journeys. Other older optional harnesses with historical selectors/fixtures are not part of this acceptance claim.

## Selected screenshots

Each row links actual shared-six authored editor art, traversal-nine editor art and a desktop player screenshot. Complete screenshot paths are in the reports and coverage JSON.

| Scene | Shared six | Traversal nine | Desktop |
| --- | --- | --- | --- |
| glowworm-outdoor | [Editor](./theme-authoring/chromium-shared-glowworm-outdoor-editor.png) | [Editor](./universal-components/webkit-glowworm-outdoor-editor.png) | [Player](./universal-components/webkit-glowworm-outdoor-desktop.png) |
| glowworm-cave | [Editor](./theme-authoring/chromium-shared-glowworm-cave-editor.png) | [Editor](./universal-components/webkit-glowworm-cave-editor.png) | [Player](./universal-components/webkit-glowworm-cave-desktop.png) |
| alpine-rain | [Editor](./theme-authoring/chromium-shared-alpine-rain-editor.png) | [Editor](./universal-components/webkit-alpine-rain-editor.png) | [Player](./universal-components/webkit-alpine-rain-desktop.png) |
| alpine-snow | [Editor](./theme-authoring/chromium-shared-alpine-snow-editor.png) | [Editor](./universal-components/webkit-alpine-snow-editor.png) | [Player](./universal-components/webkit-alpine-snow-desktop.png) |
| alpine-storm | [Editor](./theme-authoring/chromium-shared-alpine-storm-editor.png) | [Editor](./universal-components/webkit-alpine-storm-editor.png) | [Player](./universal-components/webkit-alpine-storm-desktop.png) |
| alpine-cliff | [Editor](./theme-authoring/chromium-shared-alpine-cliff-editor.png) | [Editor](./universal-components/webkit-alpine-cliff-editor.png) | [Player](./universal-components/webkit-alpine-cliff-desktop.png) |
| round-door-pastoral | [Editor](./theme-authoring/chromium-shared-round-door-pastoral-editor.png) | [Editor](./universal-components/webkit-round-door-pastoral-editor.png) | [Player](./universal-components/webkit-round-door-pastoral-desktop.png) |
| round-door-volcanic | [Editor](./theme-authoring/chromium-shared-round-door-volcanic-editor.png) | [Editor](./universal-components/webkit-round-door-volcanic-editor.png) | [Player](./universal-components/webkit-round-door-volcanic-desktop.png) |

Guard examples: [Paper direct editor](./webkit-paper-editor.png), [Paper admin](./webkit-paper-admin.png), [rejected import](./webkit-paper-import-rejected.png), [artwork retry](./webkit-artwork-retried.png). Mechanism examples: [cavern active flame](./universal-components/chromium-glowworm-cave-flame-active.png), [cavern compass](./universal-components/webkit-glowworm-cave-compass.png), [Alpine live elevator](./universal-components/webkit-alpine-rain-elevator.png).

[process-cleanup.json](./process-cleanup.json) confirms no owned browser harness process or ephemeral listener remained. The parent preview on port 5218 stayed running and was untouched. At the time of these captures, this worker performed no commit, staging, push or PR action. Subsequent publication was separately authorized by the owner.
