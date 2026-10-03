# React Router publication verification — Issue #107

Verified on 2026-10-03 after PR #115 merged into main
`d1270631f8209fd68169ffc4c94b9299b0618d00`. GitHub reported both #115 checks
(`CI checks` and `auth-flow`) successful. The user authorized commit, push and
PR creation for `refactor/107-react-router-navigation`; merge is not authorized.

## Source synchronization and scope

The unpublished router branch had no unique commits. Before advancing it, all
94 changed/untracked files and the binary diff were backed up and hashed.
The three overlapping tracked paths were inspected before advancing the branch
with `git reset --keep`; no Git merge or remote history rewrite was performed.

The Foundation notes' adjacent insertions needed inspection during a temporary
three-way comparison. The local candidate retained every upstream line and
added only the React Router row and paragraph, so both topics were preserved.
The lockfile retained the exact tested combination. The API manifest now equals
main. Sixteen previously untracked security/main-sync evidence files were
replaced by their published upstream versions, including their publication
clarifications and whitespace cleanup. All other 78 original changed/untracked
files were byte-for-byte preserved during synchronization.

Relative to main, the lockfile adds only `react-router@8.4.0`,
`@remix-run/route-pattern@0.22.1` and `cookie-es@3.1.1`. No existing package
version changes and no package is removed. The three packages retain upstream
MIT licensing. API implementation, schemas, contracts, mobile source, gameplay,
CI configuration, toolchain pins and install-script approvals are unchanged.

## Fresh final checks

Commands ran from the repository root with Node 24.20.0, npm 11.19.0,
Flutter 3.47.2 / Dart 3.13.2 and Playwright 1.63.0 on macOS ARM64. Browser commands
used `PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/playwright"` and
`EVIDENCE_DIR=/private/tmp/issue107-publication-browser` to preserve historical
captures. All commands below returned exit 0.

| Command | Observed result |
| --- | --- |
| `VITEST_MAX_WORKERS=2 SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | 373 Web tests / 50 files, 11 API unit tests / 7 files, 63 Contracts tests and 7 local-services tests passed; lint, types, generated-art/fixture checks and all workspace builds passed. |
| `npm run test:routing --workspace @journalocracy/web` | Chromium and WebKit passed cross-page/history/profile/filter/hash, direct-entry/refresh, invalid-link, delayed sign-out and failure/recovery checks; verified session cleanup/broadcast. |
| `npm run test:project-navigation --workspace @journalocracy/web` | Chromium and WebKit passed project/history/recovery, cancellation, explicit leave, account denial and retained editor checks. |
| `npm run test:authorization --workspace @journalocracy/web` | Chromium and WebKit passed anonymous/author/admin, role change and expired-session checks. |
| `node --test .github/scripts/ci-scope.test.mjs` | 54 passed. |
| `npm audit --json --audit-level=high` | Zero findings at every severity. |
| `npm audit --json --audit-level=high --omit=dev` | Zero findings at every severity. |
| `git diff --cached --check` | Passed before commit after transcript-only whitespace normalization. |

Transcripts: [full check](full-check.txt), [routing](routing.txt),
[editor navigation](project-navigation.txt), [authorization](authorization.txt),
[browser command exits](browser-results.json), [CI policy](ci-policy.txt),
[full audit](audit-full.json), [production audit](audit-production.json).
The production build retains the existing warning about a JavaScript chunk
larger than 500 kB; the build passed.

## Prior evidence and limits

The [original migration record](../README.md),
[main-sync record](../../2026-10-03-main-sync/README.md) and
[sign-out repair record](../../2026-10-03-sign-out-navigation/README.md) retain
their exact source baselines and earlier results. They include clean-source
installation/build, 95 real PostgreSQL API integration tests, broader browser
journeys and the later repair's 24 focused tests plus agent-operated Profile and
editor acceptance. The original audit findings were resolved by merged #115.

The final browser commands above use intercepted API fixtures and real browser
storage/router behavior. Real database integration, a new clean-source snapshot
and human-operated acceptance were not repeated for this publication step;
their earlier evidence is not relabeled as a new run. No product implementation
or dependency resolution changed during this synchronization. The sign-out
repair's final implementation is covered by the fresh full suite and both
browser engines above.

Hosted CI for the new PR, non-author review, hosted deep-link fallback, external
email, Windows/WSL and physical-device behavior are separate acceptance gates.
No deployment or merge was performed by this publication task.
