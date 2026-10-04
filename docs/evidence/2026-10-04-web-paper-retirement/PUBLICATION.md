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
