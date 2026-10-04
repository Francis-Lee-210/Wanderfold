# Web Paper Theatre retirement — verification and PR handoff

## Scope and source

Issue #137 follows merged PR #135 (`05bcb61`). The publication branch
`feat/137-web-paper-retirement` was created from `main` at `1bd0071`, including
PRs #136, #138, #139 and #141. Its implementation commit is `fca6c22`.
Main avatar PR #143 (`9e450a3`) was subsequently integrated as `3ee278f`.
The earlier local checks below identify the integrated pre-publication source;
[post-main browser checks](post-main-browser/README.md) and the [publication
verification addendum](PUBLICATION.md) identify the newly integrated source separately. The
owner subsequently authorized creating a PR. The work does not change
production data, clean up database records, or automatically convert maps.

Web offers Glowworm, Alpine and Round Door across all eight Scenes, preserving
28/29/23 components and all sixteen generalized mechanisms. New stages default
to Glowworm outdoors. Paper/V1 direct links show a Mobile-only notice before
editor, map preview or computer-play mounting. The nine exclusive components
have no Web palette, configuration, artwork or Learn entry. Non-Paper maps with
those components retain their list row with an unavailable explanation.

Web lists opt into `excludeAssetPack=paper-theatre-v1` before paging/counts,
including administrator queues. Fixed versions use their own schema/document;
the mutable draft's current theme cannot relabel history. Import, browser
recovery and restore refuse unavailable content while preserving the open map,
selection/history and original recovery. Rejected account-scoped recovery has a
separate original JSON export. Historical decoration arrays retain their bytes
without Web painting. Pixel keeps its earlier retirement and neutral geometry.

Default API results, direct authorized reads, shared parsers/catalogue order,
runtime profiles, Paper V1/V2, QR/PIN/public grants and receipt contracts remain
compatible with Mobile. Web Paper painters/atlases/fallbacks are removed;
common map rendering, compass pose and spike support have generic entry points.
Artwork errors show neutral geometry and retry. Brand colors and hand-drawn
presentation remain.

PR #141 made Sway ferry available in all retained Themes after the original
27/28/22, ten-exclusive-component plan. This follow-up preserves that merged
capability, its dedicated controls and the updated reach presentation. It
does not classify ferry as Mobile-only. Mobile and shared contracts have no
implementation diff from the publication baseline `9e450a3`.

## Initial local checks before the latest-main integration

| Check | Recorded result |
| --- | --- |
| API filter focused tests | 25 pure tests and 5 PostgreSQL integration tests passed; [scope/commands](checks/api-focused.md) |
| All API integration tests | 11 files, 118 tests passed; [log](checks/api-integration-final.txt) |
| Renderer/art focused tests | 16 files, 429 tests passed; [record](checks/art-checks.md) |
| Community/Learn/core focused tests | 34 files, 264 tests passed with one worker |
| Editor/policy/recovery focused tests | 6 files, 171 tests passed; [log](checks/focused-editor-serial.txt) |
| Final direct-player guard | 2 files, 39 tests passed; [log](checks/desktop-availability-final.txt) |
| Final retained control/configuration tests | 4 files, 98 tests passed with one worker |
| Boundary/connection/header follow-up | 3 files, 14 tests passed with one worker; [log](checks/boundary-connection-header.txt) |
| Palette/moderation query follow-up | 2 files, 12 tests passed with one worker; all three theme cases and all 21 report decisions retained |
| Phone retry/replacement confirmation | 35 tests passed; completed unavailable attempts clear, unknown retries retain original identity |
| Shared desktop runtime | 52 pure Dart checks plus compiled JavaScript bridge and theme journeys passed; [log](checks/desktop-runtime.txt) |
| Flutter analyze | No issues; [log](checks/flutter-analyze.txt) |
| Flutter full test | 1,289 passed, 4 existing opt-in skips; [log](checks/flutter-test-final.txt) |
| Workspace lint/typecheck | Passed; [lint](checks/lint-final.txt), [types](checks/typecheck-final.txt) |
| Complete repository `check` | Exit 0: Web 94 files / 1,217 tests, API 14 files / 63 tests, contracts 81 tests; all resource checks, lint, types and workspace builds passed; [log](checks/full-check-final.txt) |
| Clean source export | Offline locked installs and all workspace builds passed without original dependencies/cache/build output; [record](checks/clean-source-build.json), [build log](checks/clean-source-build.txt) |
| Chromium/WebKit retirement matrix | 34/34 passed, all 95 source/art/runtime hashes matched; interrupted attempt retained; [results](browser/browser-results.json) |
| Retained themes and six shared mechanisms | 42/42 scenarios passed, 96 kind × Scene × engine authoring cases; [results](browser/theme-authoring/browser-results.json.gz) |
| Nine traversal component browser matrix | 16/16 Scene × engine scenarios passed; with the shared-six suite, all fifteen kinds cover 240 kind × Scene × engine authoring cases; [results](browser/universal-components/browser-results.json.gz) |
| Web routing, project navigation and UI polish | Chromium and WebKit passed the documented script entrypoints; [exact commands, screenshots and limits](browser/README.md) |
| Actual HTTP fixed-version chain | 8 supported Scenes and Paper V1/V2 passed; 295 requests, 30 synthetic receipts, scoped cleanup confirmed; [commands and limits](http/README.md), [results](http/results.json) |

The first complete check stopped at two Web lint diagnostics (unused policy
argument and synchronous state update inside an availability effect). Both were
fixed and workspace lint/typecheck rerun passed. First focused editor runs
exposed legacy Paper fixtures; retained fixtures now preserve the same geometry,
signal, input and history coverage. Three tests exceeded the default five-second
limit during simultaneous Flutter/browser runs; a one-worker rerun passed.
Initial records remain under `checks/` rather than being replaced by success.

The subsequent [default-worker run](checks/full-check-default-workers.txt)
completed all API/contracts workspace tests but stopped before build because
Web had two additional legacy boundary fixtures and twelve five-second UI test
timeouts. The boundary cases now use a supported theme and import preserved
decoration data rather than authoring new Paper decoration. Their assertions
and byte-ceiling checks remain. The affected boundary/connection/header cases
passed unchanged in a one-worker follow-up after the fixture fix. The three
theme palette cases are now parameterized, and moderation queries are scoped to
each report card; all existing checks remain under the default timeout.

`VITEST_MAX_WORKERS=2` was already documented and declared by CI, but the Web
Vitest configuration did not consume it. It now reads that optional setting;
the default, isolation, assertions and per-test timeouts are unchanged. The
coordinated complete check uses that existing CI worker budget:

```sh
VITEST_MAX_WORKERS=2 \
SWAYBOUND_TEST_ENV_FILE='/Users/LITC/Documents/COMPSCI 734/3-Assignment/project-implementation-journalocracy/.env.local' \
PATH='/Users/LITC/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin:'"$PATH" \
  bash scripts/node-tool.sh node docs/evidence/2026-10-04-universal-components/checks/db-runner.mjs npm run check
```

The initial Mobile suite had one unchanged Round Door capture exceed its
30-second timeout while other suites were active. Its standalone rerun passed
in 11 seconds. Full `flutter test --concurrency=2 --timeout=2m` then passed every
non-opt-in test. No Mobile source/test change was used to obtain that result.

Commands use the pinned Node/Flutter wrappers documented by the repository.
Database suites use the guarded `db-runner.mjs` from the universal-component
evidence and private `SWAYBOUND_TEST_ENV_FILE`; no credentials are recorded.
The current dedicated database was verified read-only as
`127.0.0.1:55438/swaybound_test`. The earlier HTTP guard's stale-port refusal
occurred before connection or fixture creation. Database suites and the HTTP
journey run sequentially and remove only their synthetic fixtures.

The first guarded HTTP run completed six Scenes before a 15-second request
timeout; its route and cause were not captured. Scoped cleanup succeeded. The
final harness preserved that record, added redacted route diagnostics and used
a 30-second request budget. The complete rerun passed without API changes.

## Mobile and source preservation

[Byte comparison](checks/mobile-art-bytes.json.gz) retains the initial generator
snapshot of all 1,102 protected paths, then appends the final current-tree check.
The final result is **1,101 unchanged paths**: 1,020 Mobile files, 80 shared Paper
master/source/export files and the brand source. The one intentional difference
is this task's `art/paper-theatre/README.md` documentation update. No runtime or
artwork byte changed. The unchanged set's before/after sorted hash-map aggregate
is `ffbf7fad5d58d3f8fa0f45ced9c3b2c7c07a3cb9d78d9f5a536617ab86dce219`.
Shared contracts and Mobile have no implementation diff from the integrated baseline.
Paper generation now checks 78 Mobile/shared sprites and 80 retained exports,
with no Web output target. Sources and attribution remain in
`art/paper-theatre/README.md`.

The clean source check copied 3,397 tracked or non-ignored new implementation
files into a fresh temporary directory, excluding private environment files,
dependencies, caches, build output and evidence. Offline `npm ci`, offline
Flutter dependency resolution and every workspace build passed using the pinned
toolchains. Both lockfiles stayed identical and the generated desktop runtime
matched the verified workspace hash. No Web Paper asset file was present. The
directory was removed afterwards. At the time of this export the feature was
uncommitted, so this is a pre-commit source-export check, not a claim about a
cloned feature commit. The guarded full check inherits `NODE_ENV=test`; this separate build
also verifies the ordinary production environment.

## Local preview and in-app review

[Browser evidence](browser/README.md) records the 92 detailed scenarios, all
240 component authoring cases, source identity and selected Chromium/WebKit
screenshots. Earlier interrupted/failed attempts and the limited preflight of
historical standalone harnesses remain explicitly separate from passing checks.

```sh
UI_PREVIEW_PORT=5218 UI_PREVIEW_API_PORT=5219 UI_PREVIEW_SCENE=glowworm-cave \
  bash scripts/node-tool.sh node apps/web/scripts/ui-polish-preview.mjs
```

Open [the isolated preview](http://127.0.0.1:5218/). It uses fictional transport
data and browser recovery under a separate origin. Existing services and the
real application database remain untouched. The in-app browser verified:

- creation defaults and the three Theme choices;
- Folded wind search and allowed scene settings;
- computer play, nearby controls, pause and return;
- fresh phone replacement confirmation, fictional QR/PIN and version-labelled
  synthetic result presentation;
- a hash-checked fixed Saved Version preview and its existing actions.

The open preview tab remains a local review deliverable. HTTP receipts in this
record are synthetic protocol checks, and browser APIs are explicitly fictional
fixtures. Neither proves native phone sensors, camera scanning, human gameplay
completion, production hosting or external delivery. Physical-device acceptance
remains a separate step.
