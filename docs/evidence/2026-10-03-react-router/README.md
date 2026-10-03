# React Router migration — local acceptance evidence

> Final publication verification: the router branch now uses main `d127063`,
> including merged PR #115. See the [final checks](publication/README.md).
> The [earlier main synchronization](../2026-10-03-main-sync/README.md) and
> the source baselines/results below remain historical checkpoints.

Date: 2026-10-03. Issue: [#107](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/107).
Branch: `refactor/107-react-router-navigation`, created from freshly fetched
`origin/main` at `a49b8d2a9fb37037b7e9aa5de61d008a2a3d1475`.
At this verification checkpoint the changes were uncommitted, and no commit,
push, merge or pull request had been created. These statements describe that
earlier checkpoint, not subsequent delivery. This is not hosted CI or deployment
evidence.

## Implementation and retained behavior

- React Router 8.4.0 Data Mode now owns route matching and browser history.
  Workshop, account settings, password recovery, project links, Community,
  public author profiles, moderation and Learn retain their existing URLs.
  Ordinary internal links stay in the same document; external links and explicit
  new-tab actions retain their original behavior.
- The existing account-bound clients and API authorization remain in place.
  Community resource/query changes create fresh request and form lifetimes;
  late responses cannot populate another resource. Sign-out invalidates earlier
  session requests. Authentication callback queries are consumed and removed
  without reusing a previous password-reset token on later navigation.
- Editor navigation uses `useBlocker` with the existing browser-recovery flush.
  Failed recovery retains the current model; explicit discard applies once.
  During blocked Back/Forward the router restores the current URL immediately.
  **Keep editing** cancels the pending leave, including its later completion.
  This replaces the old transient URL behavior while retaining recovery and
  cancellation. Same-project hash/query navigation retains the model and undo
  history; an explicit reload/restore still replaces the editor state.
- Working Draft/Saved Version persistence, shared Dart gameplay, phone-playtest
  protocols and publication/review APIs were not rewritten. Maps are not placed
  in browser-history state; history carries only a navigation token.

The lockfile adds only `react-router@8.4.0`,
`@remix-run/route-pattern@0.22.1` and `cookie-es@3.1.1`. A comparison with the
baseline lockfile found no changes to existing package versions.

## Environment and full checks

macOS ARM64; Node 24.20.0; npm 11.19.0; Flutter 3.47.2 / Dart 3.13.2;
Playwright 1.63.0 with Chromium build 1243 and WebKit build 2359.
The API journeys used an isolated PostgreSQL 16 cluster at loopback port 55439
and the disposable `swaybound_test` database. Existing migrations were applied;
the cluster was stopped after testing. Credentials were generated for the runs,
and mail was captured locally. No real account or remote database was used.

Commands below were run from the repository root unless a directory is stated.

| Command | Result |
| --- | --- |
| `npm ci` | Passed in the worktree and a clean source snapshot. |
| `npm install-scripts ls` | Exit 0. Final worktree listing: no unreviewed install scripts. Clean install initially warned about existing optional `fsevents@2.3.3`; no script approval or policy change was made. |
| `VITEST_MAX_WORKERS=2 npm run check` | Passed: all lint/type checks, generated art/fixture checks, 7 local-service tests, 369 Web tests in 50 files, 11 API unit tests in 7 files, 63 Contracts tests, and all workspace production builds including shared Dart compilation. |
| `npm run db:migrate:test --workspace @journalocracy/api` with the isolated `TEST_DATABASE_URL` | All existing migrations applied. |
| `npm run test:integration --workspace @journalocracy/api` with isolated DB and fresh `BETTER_AUTH_SECRET` / `PLAYTEST_PIN_HMAC_SECRET` | 95 tests passed in 8 files. |
| `npm run build` in the clean source snapshot | Passed for all npm workspaces, including a newly generated desktop runtime. |
| `npm audit --audit-level=high` | Exit 1: four high findings already present on the unchanged baseline; details below. |
| `git diff --check` | Passed. |

The clean snapshot was made from Git-listed source plus intended untracked
source files, without `.git`, `node_modules`, `.cache`, local environment files,
or copied generated output. Its dependencies were installed independently with
`npm ci`; mobile packages needed by the shared runtime were resolved using
`flutter pub get --offline --enforce-lockfile` in `apps/mobile`. Final source
changes were synchronized before the final build. This is a clean-snapshot
check, not a committed clone.

The default-concurrency `npm run check` initially hit the existing dense-map
test's 5-second limit (and, during concurrent browser jobs, a guide test limit).
The successful full run used two Vitest workers with unchanged assertions and
timeouts. A newly added history test also needed to await the actual Forward
event before cleanup; that race was corrected. The existing account-authoring
browser harness expected the pre-#84 collection page after refresh; it now
asserts the established project deep link and reopened map instead.

## Browser regression matrix

Every row passed in **both Chromium and WebKit**. All browser runs used
`PLAYWRIGHT_BROWSERS_PATH=.cache/playwright`. Evidence output was redirected to
fresh `/tmp/router-…-evidence` folders to preserve earlier acceptance evidence.

| Command | Verified behavior and evidence boundary |
| --- | --- |
| `node apps/web/scripts/router-browser-check.mjs` | Account → Community → author profile → fixed version → Learn; exactly one document navigation across ordinary links, filter/hash Back/Forward, sign-out, direct entry, refresh and invalid links. Fictional intercepted API responses. |
| `node apps/web/scripts/project-navigation-browser-check.mjs` | Direct/copyable project URLs; Back/Forward; delayed, cancelled and failed recovery; one-time explicit leave; session retry; wrong-account/signed-out denial; existing validation and selected-component UI. Intercepted API/storage failures. |
| `node apps/web/scripts/authorization-browser-check.mjs` | Anonymous, author and administrator navigation, changed roles and expired sessions. Intercepted API responses. |
| `node apps/web/scripts/password-browser-check.mjs` | Registration confirmation, password visibility, login compatibility and responsive reset form. Intercepted API responses. |
| `node apps/web/scripts/responsive-browser-check.mjs` | Existing responsive behavior at 360, 390, 768, 899, 900, 1280 and 1440 px. |
| `node apps/web/scripts/learn-browser-check.mjs` | Public Learn desktop/mobile, editor state retention, contextual help and paused desktop-playtest lifecycle. Actual compiled Dart runtime. |
| `node apps/web/scripts/issue50-browser-journey.mjs` | Real API/database authoring, rendered desktop runtime, fixed snapshot, independent review, immutable public version and draft changes retaining snapshot identity. Phone-client reports are synthetic; this is not a physical-phone result. |
| `node apps/web/scripts/saved-versions-browser-check.mjs` | Real API/database fixed version preview/runtime, cancellation, restoration, named backup, independent duplication and incomplete-map feedback. |
| `node apps/web/scripts/identity-browser-check.mjs` | Real API/database registrations, both login identifiers, account edits, private draft retention and recovery through captured mail. |
| `node apps/web/scripts/account-authoring-browser-check.mjs` | Real API/database signed-out preservation, signed-in export, explicit account-owned import/cancellation, save, direct-link refresh and deduplicated opening. |

The four API/database browser commands receive `TEST_DATABASE_URL` for the
isolated database. Screenshot output overrides are `EVIDENCE_DIR` for routing,
project-navigation, authorization, password, identity and account-authoring;
`LEARN_EVIDENCE_DIRECTORY`, `ISSUE50_EVIDENCE_DIRECTORY` and
`SAVED_VERSIONS_EVIDENCE_DIRECTORY` for the corresponding other scripts.

Selected screenshots (all data is fictional/local test data):

- [Retained editor and explicit choice after injected recovery failure](guarded-navigation-chromium.png).
- [Community after client navigation and sign-out](chromium-community.png).
- [WebKit contextual guide inside the retained editor](webkit-editor-guide.png).
- [Real API/database independent approval and immutable version](webkit-approved-version.png).

Raw check results are in [validation.txt](validation.txt); browser summaries are
in [browser-results.txt](browser-results.txt). Screenshots illustrate the flows;
the assertions and command results establish their acceptance conditions.

## Existing findings and limits

`npm audit --audit-level=high` reports `brace-expansion`, `fast-uri`, `fastify`
and `undici` as high severity. Auditing the untouched `origin/main` manifests
and lockfile at the baseline SHA produced the same four package/severity
findings. None refers to the three newly added routing packages. These unrelated
updates were outstanding when this migration evidence was captured. The subsequent
[Issue #113 dependency fix](../2026-10-03-dependency-security/README.md) records
the secured combination and its new audit and regression results.

The tests establish the listed local flows, not an absolute guarantee against
every possible regression. Physical phones, hosted production refresh/fallback,
remote email delivery and every operating system were not tested. Production
hosting must continue serving the SPA entry for application deep links, as
required by the existing project URLs. No deployment configuration was changed.
