# Publication verification

## Source and owner direction

The feature branch was created from main `1bd0071`. Implementation is `fca6c22`,
browser selector integration is `615305f`, and integration with avatar main
`9e450a3` is `3ee278f`. The publication commit only adds these evidence records.
PR #135 is merged (`05bcb61`). PRs #141 and #143 are preserved: universal ferry,
updated reaches, and opt-in author avatar projections work with Paper filtering.
The retained palette counts are 28/29/23; nine exclusive components retire.

During publication the owner asked to avoid repeatedly testing untouched
features. Repeated full repository and browser matrices were stopped or not
started. No passing result below is substituted for an interrupted or failed run.

## Current changed-path checks (`3ee278f`)

| Check | Result | Record |
| --- | --- | --- |
| Root `bash scripts/node-tool.sh npm run typecheck` | Passed all workspaces | [types](checks/post-avatar-typecheck.txt) |
| API direct Vitest, filter + input tests, `--maxWorkers=1` | 25/25 passed | [focused tests](checks/post-avatar-api-filter-unit-final.txt) |
| API scoped ESLint and combined avatar/filter query probe | Passed | [lint](checks/post-avatar-api-scoped-lint.txt), [probe](checks/post-avatar-api-query-projection.txt) |
| Web direct Vitest: `api.test.ts`, `WebRetirement.test.tsx`, `CommunityModeration.test.tsx`, `--maxWorkers=1` | 20/20 passed | [focused tests](checks/post-avatar-web-filter-focused.txt) |
| Conflict markers / `git diff --check` | None / passed | Checked before merge commit and publication |
| Current in-app browser | Glowworm cavern canvas and exactly three actual Theme choices verified; no draft writes | [observations](checks/post-avatar-in-app-smoke.json) |
| Actual clean Git clone and offline `npm ci` | Passed; 7,160 tracked files; lockfiles unchanged; removed Web paths absent; temporary clone removed | [identity/result](checks/post-avatar-clean-clone-result.json), [cleanup](checks/post-avatar-clean-clone-cleanup.json) |

The initial API-focused run failed one fixture projection after the avatar
merge; only the mock was aligned with the actual author relation, with assertions
unchanged. [Original failure](checks/post-avatar-api-filter-unit.txt) is retained.

The latest complete `check` repetition was interrupted at owner direction after
resource checks and Web/API lint, during Web types. It never reached its full
unit-test/build phase. The separate root typecheck above passed. See
[interruption status](checks/post-avatar-full-check-status.json) and
[partial transcript](checks/post-avatar-full-check.txt).
Clean-clone Flutter dependency resolution and builds were not started following
the same direction; this actual clone proves tracked structure/install only.

## Previously completed checks, with their source boundary

Before the avatar integration, the complete check on `fca6c22` / main `1bd0071`
passed: Web 99 files / 1,299 tests, API 16 files / 83 tests, contracts 84 tests,
all lint, type, resource and workspace-build phases. API integration separately
passed 11 files / 129 tests on the same source. [Full check](checks/post-main-full-check.txt),
[API integration](checks/post-main-api-integration.txt).

The corresponding renderer focus passed 490 tests in 17 files, and availability,
palette, Learn and controls focus passed 55 tests. Routing, project navigation
and UI polish passed Chromium and WebKit on `fca6c22`; the retirement repetition
was incomplete because of File-menu selector drift. These reports are not
labelled as final-avatar-source matrices. [Browser source and boundaries](post-main-browser/README.md).

Earlier retirement/theme/traversal browser matrices, desktop runtime, actual
HTTP fixed-version/QR/PIN/public receipts and full source-export build remain
identified under [the original evidence record](README.md). They were not
repeated after the owner narrowed scope. HTTP receipts are synthetic, not real
phone gameplay or human moderation.

## Mobile preservation and observed test failures

The final source and main `9e450a3` have identical `apps/mobile`,
`packages/contracts` and `art/wanderfold-mobile-ui` Git trees; no Mobile source,
test, contract or artwork is changed by this PR. The four avatar contract changes
since `1bd0071` are inherited from main. Generator byte preservation and the
original protected-art comparisons remain separate in the original record.
[Immutable source comparisons and commands](checks/post-main-mobile-compatibility.json).

Flutter analyze passed. The repeated full Mobile suite recorded **1,295 passed,
4 existing opt-in skips, 2 failed**, exit 1. The isolated motion file then passed
all 5 tests. The folding bridge isolated file still failed at line 167
(expected 0, actual null), in landscape 3 rather than landscape 1 from the full
run. The unchanged files and logs do not establish the cause; there is no claim
that Mobile full tests passed, nor that these failures were verified against a
separate main checkout. No Mobile patch or assertion relaxation was made.
No further native/full/baseline repetitions were run after owner direction.

Native sensor/device acceptance, production acceptance, CI and teammate review
are separate from these local checks. This PR does not merge or deploy anything.

## Evidence packaging

Selected Markdown-linked Chromium/WebKit PNGs, structured results and command
logs are included in the PR. Complete duplicate/raw capture sets remain in the
local evidence directory; their paths, sizes and SHA-256 values are recorded in
[capture-manifest.json](capture-manifest.json), with publication flags. A raw
capture path in a machine report is not a promise that its PNG is included in
Git. This keeps review artifacts bounded while preserving every local capture.

Large JSON traces are included as lossless `.json.gz` files; `gzip -dc` recovers
the exact original bytes. The manifest retains both hashes. Raw originals stay
local. Scoped `.gitattributes` preserves captured command-output whitespace.

## PR #145 focused repair

This repair follows reviewed head `8a20550` on the same feature branch. Pixel's
legacy editor now reuses the overview's neutral terrain/entity geometry at
ordinary zoom while retaining grid, selection, tracks, move and connection
overlays. Saved previews also use this path. Paper's unavailable guard remains;
no retired theme artwork is loaded and rendering does not alter documents.

Community and both Issue 50 imports now adapt their synthetic fixture to
Glowworm. Performance uses the same legacy-format Glowworm document for account
startup and import, omitting `themeId` for strict baseline `21adeadc`. Original
32×18/3-entity and 128×64/256-entity samples and the measurement protocol remain.
The harness hash includes the fixture helper, adapter, account fixture and source
JSON. Production maps, the historical source, API, Mobile and shared contracts
have no diff from `8a20550`. Documentation now matches the nine exclusive kinds
and retains universal Sway ferry, 28/29/23 unions and sixteen generalized kinds.

Only the agreed affected checks were run locally:

| Command (all Node/npm commands use `bash scripts/node-tool.sh`) | Result |
| --- | --- |
| `node node_modules/vitest/vitest.mjs run --root apps/web --maxWorkers=1 src/editor/view/map-renderer.test.ts src/editor/view/map-overview.test.ts src/editor/web-availability.test.ts` | Final affected outcome **67/67 passed**. The initial renderer test used a nonexistent fixture kind; after correcting it, only that file was repeated: **40/40 passed**. The other two files passed initially and were not repeated. |
| `npm exec --workspace @journalocracy/web -- tsc -b --pretty false` | Passed after the same fixture-kind correction. |
| `npm exec --workspace @journalocracy/web -- eslint src/editor/view/map-renderer.ts src/editor/view/map-renderer.test.ts src/editor/view/map-overview.ts src/editor/view/map-overview.test.ts` | Passed; only the corrected test file was linted again. |
| `node apps/web/scripts/retained-browser-fixture.check.mjs` | Passed: retained ferry, nine retired omissions, query exclusion and immutable source. |
| `node apps/web/scripts/issue50-performance-fixtures.check.mjs` | Passed: playable retained data, exact legacy top-level fields, unchanged sample geometry/identity and identical startup document. |
| `node /private/tmp/pr145-old-fixture-schema-check.mjs` | Both samples passed the actual strict JSON schema from `21adeadc`; a sample with `themeId` was rejected. This was a temporary local schema probe. |
| `node --check` on the five fixture scripts and the Pixel browser script | Passed. |
| Scoped recommended ESLint on those six `.mjs` files, using the temporary Node/browser globals configuration | Passed. |
| `node apps/web/scripts/pixel-legacy-browser-check.mjs` | **Chromium/WebKit 2/2 passed**: import, actual neutral spawn pixels, selection, two-cell drag, overview and fit, document comparisons and no retired art requests. |
| `git diff --check`; `git diff --exit-code 8a20550 -- apps/mobile packages/contracts apps/api docs/evidence/2026-09-08-editor/authored-map.v2.json` | Passed. |

The Pixel browser fixture initially exposed the existing separate moving-
mechanism import upgrade; the check now undoes that update before comparing
documents. Export's existing notice also overlaps the lower controls, so the
check activates zoom/fit with their normal keyboard buttons. These are qualified
harness attempts, not additional product changes or passing first attempts.

[Pixel browser results and source hashes](checks/pixel-legacy/browser-results.json)
identify the captured source. The two bounded screenshots are
[Chromium](checks/pixel-legacy/chromium-pixel-editor.png) and
[WebKit](checks/pixel-legacy/webkit-pixel-editor.png). Both were visually inspected.

The full repository check, API integration, Flutter analyze/test, full theme
matrix, routing, project navigation, UI polish, desktop runtime rebuild and
local Community/Issue 50 journeys/performance were not repeated. The two failed
browser workflows will run through normal push CI. Their new results and review
remain pending at delivery; this local record does not claim them passed.
Earlier remote main CI on `8a20550` passed, including Mobile **1,297 passed,
four skipped**; this supersedes the earlier local native failure as the remote
result, without relabelling those historical local logs.

## Community recovery fixture follow-up

[Run 37194394336](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37194394336/job/111413116735)
on `b4d6661` passed the real-account Community journey, then failed two recovery
scenarios in each browser. The separate recovery harness still created 21 Paper
maps: the Web guard hid the review form and filtered every map choice.

Its documents now pass through the existing retained-fixture adapter before
snapshot metadata and hashes are created. All original recovery, account,
revision, pagination, fixed-version and narrow-layout assertions remain. The
last paginated option is selected with the combobox's normal End/Enter keys,
avoiding Chromium's pointer auto-scroll closing the long floating popup.

Only the affected browser scenarios and this script's syntax/lint were checked:

- `COMMUNITY_RECOVERY_SCENARIO_FILTER='review recovery|map 21' COMMUNITY_RECOVERY_EVIDENCE_DIR=docs/evidence/2026-10-04-web-paper-retirement/checks/community-recovery bash scripts/node-tool.sh node apps/web/scripts/community-recovery-browser-check.mjs`: both review cases passed; WebKit pagination passed; Chromium exposed the popup auto-scroll issue.
- After the keyboard adjustment, the same command with `COMMUNITY_RECOVERY_SCENARIO_FILTER='map 21'` passed pagination in both browsers. Final affected coverage is **4/4**, without repeating the passed review cases.
- `bash scripts/node-tool.sh node --check apps/web/scripts/community-recovery-browser-check.mjs` and scoped recommended ESLint passed. Lint initially identified an existing unused destructured document; the list now explicitly projects the same `id`, `author`, and `version` metadata.
- `git diff --check` passed. Application, API, Mobile and shared contracts were not changed; their tests and builds were not repeated.

The optional local scenario filter is reported in the output and fails if it
matches no checks. CI leaves it unset and still executes all recovery scenarios.
Local screenshots and intermediate logs remain diagnostic artifacts; no new
product UI or full-suite pass is claimed by this follow-up.

## Latest main conflict resolution

Merged main `e95029e` into the existing PR branch at `f35761d` without rewriting
shared history. The five conflicts were resolved with both changes in view:

- Keep Web Paper retirement and its replacement renderer tests. Main's sole
  change to the removed Paper renderer tests deleted left-slide expectations;
  it does not require restoring the deleted renderer or atlas tests.
- Keep main's V1-only rightward Slide guidance and checks, the retirement
  exclusion for Mobile-only help, and the browser harness's configuration/undo
  tracking. Preserve both the retirement and Mobile decision amendments.
- Retain main's theme-settings and sensor-panel layout updates. Its sensor
  browser fixtures still used Paper, so all four now use the existing retained
  adapter before playable validation. A focused fixture check confirms they
  remain visible, preserve every entity and leave the source map unchanged.

Local checks, performed once except the single lint correction:

- `bash scripts/node-tool.sh npm run typecheck --workspace @journalocracy/web`: passed, including the prerequisite contracts build.
- `bash scripts/node-tool.sh node node_modules/vitest/vitest.mjs run --root apps/web --maxWorkers=1 src/editor/authoring-guidance.test.ts src/desktop-playtest/renderer.test.ts src/desktop-playtest/themed-renderer.test.ts src/desktop-playtest/sensor-feedback.test.ts`: **67/67 passed**.
- The same Vitest command for `src/editor/core/editor-model.test.ts src/editor/view/Inspector.test.tsx -t 'rightward slide'`: **2 passed, 96 deliberately unselected**.
- `bash scripts/node-tool.sh node apps/web/scripts/retained-browser-fixture.check.mjs`: passed, including all four playable sensor fixtures.
- Node syntax checks and scoped recommended ESLint for the three edited scripts; repository ESLint for the three conflicted TypeScript files: passed. Script lint found an existing empty diagnostic-capture catch; its new comment explains that the original failure is retained, with no behavior change.
- `git diff --check` and the staged equivalent passed; no unresolved entries remain. `git diff --exit-code origin/main -- apps/mobile packages/contracts packages/swaybound_sensors` confirms those trees exactly match latest main.

No full repository, API, Mobile, browser matrix or desktop runtime suite was
repeated. The new source is left to normal push CI and renewed review; this
record does not claim CI completion, merge readiness or physical-device results.
