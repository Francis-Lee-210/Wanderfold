# Main synchronization and revalidation — Issues #107 and #113

Verified locally on 2026-10-03 after fetching `origin/main`; a second fetch after
the checks confirmed the same remote main revision:
`29b2f2e7eb5c82a0f8db96b2e4dc13294e36fe41`.

## Branches and preservation

| Branch | Previous base | Current base | Result |
| --- | --- | --- | --- |
| `refactor/107-react-router-navigation` | `a49b8d2` | `29b2f2e` | Advanced by 27 upstream commits; all uncommitted migration and security changes retained. |
| `fix/113-npm-security-advisories` | `29b2f2e` | `29b2f2e` | Already current; all uncommitted security changes retained. |

Before synchronization, every changed/untracked file was copied to a separate
local backup and verified by SHA-256; binary patches and original branch state
were also saved. Neither branch had unique commits or staged changes. The router
branch was advanced with `git reset --keep` after preserving the two overlapping
files, then their conflict-free three-way results were restored. This created
no commit or Git merge. The first attempt was refused by Git's stale index stat
metadata, restored the original local files, and succeeded after refreshing the
two files' index entries; no work was discarded.

Only two local paths overlapped upstream edits, and both combined without conflict:

- `apps/web/src/editor/WorkshopBoundary.test.tsx`: retain the router-aware render
  helper plus main's existing 15-second timeout/comment for the dense map case.
  No assertion or timeout was changed to obtain this revalidation pass.
- `docs/FOUNDATION_MAINTENANCE_NOTES.md`: retain router/security dependency notes
  plus main's persistent-runner cache guidance.

All other original local files remained byte-for-byte identical after the sync,
including both npm lockfiles and every API implementation file. All upstream
mobile/story/art/CI changes are part of the new base, with no local edits to them.
Only this evidence and links to it were added after validation. At this verification checkpoint, both branches had zero commits ahead of main
and all requested changes were unstaged. No commit, push, merge, pull request,
issue comment, or deployment had been performed. These are historical validation
statements; the associated issues and PRs track subsequent delivery.

## Fresh commands and results

Environment: macOS ARM64, Node 24.20.0, npm 11.19.0, Flutter 3.47.2 / Dart 3.13.2,
PostgreSQL 16, Playwright 1.63.0, Chromium build 1243 and WebKit build 2359.
`SWAYBOUND_FLUTTER_SDK` selected the existing pinned SDK. The complete npm check
used `VITEST_MAX_WORKERS=2`, consistently with the earlier evidence.

| Command (repository root) | Router branch | Security branch |
| --- | --- | --- |
| `npm ci` | Pass | Pass |
| `npm install-scripts ls` | Exit 0; existing optional fsevents notice | Exit 0; same notice |
| `bash scripts/flutter-tool.sh pub get --offline --enforce-lockfile` | Pass | Pass |
| `VITEST_MAX_WORKERS=2 npm run check` | Pass | Pass |
| Included Web tests | 369 / 50 files | 355 / 49 files |
| Included API unit tests | 11 / 7 files | 11 / 7 files |
| Included Contracts / local-services tests | 63 / 7 | 63 / 7 |
| Included lint, type checks, art/fixture checks and all workspace builds | Pass | Pass |
| `node --test .github/scripts/ci-scope.test.mjs` | 54 passed | 54 passed |
| `npm audit --json --audit-level=high` | Zero known vulnerabilities | Zero known vulnerabilities |
| `npm audit --json --audit-level=high --omit=dev` | Zero known vulnerabilities | Zero known vulnerabilities |
| `npm run db:migrate:test --workspace @journalocracy/api` | Pass | Pass |
| `npm run test:integration --workspace @journalocracy/api` | 95 / 8 files | 95 / 8 files |
| `git diff --check` | Pass | Pass |

A fresh source-only router snapshot copied 4,093 tracked and intentional
untracked files, without node_modules, Dart package metadata or generated
runtime/build output. In that snapshot, `npm ci`,
`bash scripts/flutter-tool.sh pub get --offline --enforce-lockfile` and
`npm run build` all passed, including freshly generated Prisma source and
compiled Dart runtime. The security branch's source baseline did not change;
its fresh-worktree check is in the earlier security evidence, and its real
installation/full-check/database/browser checks were repeated above.

One additional security-branch browser attempt initially timed out after 20
seconds waiting for **Create stage** following sign-in, before the Saved Versions
journey began. That failure is retained in the results and browser transcript.
A temporary diagnostic copy added only failure-time page/request logging and
passed in both engines on a fresh database. Both original, unmodified security
browser scripts were then rerun on another fresh database and passed in both
engines, with the original assertions and timeouts. The initial timeout did not
recur; its cause is unconfirmed. No product fix is claimed for that transient
observation. This was the only failed validation command.

No install-script permission, dependency resolution, toolchain version,
application implementation, test assertion or test timeout was modified during
this revalidation. The pre-existing optional `fsevents@2.3.3` script remains
unapproved; this is separate from the zero-vulnerability audit results.

## Database and browser checks

A fresh isolated PostgreSQL cluster listened only on `127.0.0.1:55440`, using
`swaybound_test` and random credentials. Secrets were generated for this run;
no real account or existing database was used. The cluster was stopped after
all checks, and fixtures cleaned up their own records/mail.

Each command below passed in **both Chromium and WebKit**. Run from the router
branch root as `node apps/web/scripts/<script>`:

| Script | Verification boundary |
| --- | --- |
| `identity-browser-check.mjs` | Real API/database: registration, login identifiers, account edits, private draft retention and locally captured recovery mail. |
| `account-authoring-browser-check.mjs` | Real API/database: signed-out preservation, export, explicit owner import/cancellation, persistence, reload and duplicate opening prevention. |
| `saved-versions-browser-check.mjs` | Real API/database: fixed versions/preview/runtime, cancellation, restore, backup, independent duplication and incomplete-map feedback. |
| `issue50-browser-journey.mjs` | Real API/database and compiled runtime: authoring, fixed snapshot, independent review and immutable public version. Phone reports remain synthetic. |
| `authorization-browser-check.mjs` | Intercepted API: anonymous/author/admin access, role change and expired session. |
| `project-navigation-browser-check.mjs` | Intercepted API/storage failures: direct links, history/recovery, session retry, account denial, explicit leave and retained editor guard. |
| `router-browser-check.mjs` | Intercepted API: one-document account/community/profile/version/Learn navigation, filters/hashes, Back/Forward, sign-out, direct entry, refresh and invalid links. |
| `password-browser-check.mjs` | Password confirmation/visibility, existing login compatibility and responsive reset. |
| `responsive-browser-check.mjs` | Account/community/editor layouts, retained editor state and overflow boundaries. |
| `learn-browser-check.mjs` | Learn navigation, retained editor state and actual compiled runtime help/pause lifecycle. |

The independent security branch additionally reran
`node apps/web/scripts/saved-versions-browser-check.mjs` and
`node apps/web/scripts/issue50-browser-journey.mjs`, both with real API/database
and both browser engines. It does not contain the router migration.

`TEST_DATABASE_URL` selected only the isolated test database;
`PLAYWRIGHT_BROWSERS_PATH` selected the existing browser cache. Fresh screenshot
paths used `EVIDENCE_DIR`, `SAVED_VERSIONS_EVIDENCE_DIRECTORY`,
`ISSUE50_EVIDENCE_DIRECTORY` and `LEARN_EVIDENCE_DIRECTORY`. Historical captures
were preserved.

## Evidence and limits

- [Command results and exit codes](results.json).
- [Installation, complete check, integration and clean-build transcripts](validation.txt).
- [Browser transcripts](browser-results.txt).
- [Full and production-only audit summaries](audit-results.json).
- [Preservation and source-state verification](source-state.json).
- [Chromium community after router navigation](chromium-community.png).
- [WebKit approved fixed version on the router branch](webkit-approved-version.png).

The two included screenshots were visually inspected. These are fresh local
results, not hosted CI, deployment, physical-phone sensing or external SMTP
verification. Mobile-only analysis/tests were not rerun; the shared Dart runtime
was rebuilt and exercised by browser journeys. Passing audits describes known
advisories at verification time, not a proof of no security issues.
