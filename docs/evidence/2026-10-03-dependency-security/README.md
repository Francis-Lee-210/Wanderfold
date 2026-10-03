# Dependency security fix — Issue #113

> Later verification: both branches now use main `29b2f2e`; see the
> [main synchronization and fresh checks](../2026-10-03-main-sync/README.md).
> The source baselines and results below describe the earlier run.

Verified locally on 2026-10-03 for [Issue #113](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/113).
At this verification checkpoint, all changes were uncommitted. No commit, push,
merge, pull request or deployment had been performed. These statements describe
the pre-publication checkpoint; the issue and associated PR track delivery.

## Source boundaries

Two worktrees were verified separately:

| Checkout | Branch and base | Purpose |
| --- | --- | --- |
| Security | `fix/113-npm-security-advisories`, freshly fetched main `29b2f2e7eb5c82a0f8db96b2e4dc13294e36fe41` | Independently reviewable dependency fix; new managed worktree with clean npm/Flutter setup. |
| Combined | `refactor/107-react-router-navigation`, base `a49b8d2a9fb37037b7e9aa5de61d008a2a3d1475` plus the existing uncommitted #107 migration | The same dependency fix with the actual React Router implementation and its regression harnesses. |

The original 153 Web source/test files were hashed before this fix and remained
byte-for-byte identical afterward. The two worktrees resolve identical records
for the affected dependencies. API application and contract source are unchanged
by this fix. New main work was not merged into the existing router branch.

## Version changes

| Package | Before | After | Instances changed |
| --- | --- | --- | ---: |
| fastify | 5.12.1 | 5.12.5 | 1 |
| fast-uri | 3.1.6 / 3.1.7 | 3.1.8 | 5 |
| fast-uri | 4.1.3 | 4.2.1 | 1 |
| undici | 8.10.1 | 8.11.2 | 1 |
| brace-expansion | 5.0.9 | 5.0.12 | 1 |

Only these nine lockfile package records change version. Fastify's direct API
declaration is updated; no other direct dependency, override, major-version
constraint, toolchain pin or install-script approval changes. See the complete
[dependency delta](dependency-changes.json).

The updates address the existing Fastify authentication/validation and HTTP/2
findings, fast-uri authority/host handling findings, Undici connection/cache/
WebSocket findings and brace-expansion denial-of-service findings. Representative
maintainer advisories: [Fastify](https://github.com/fastify/fastify/security/advisories/GHSA-p68q-wchp-6fh7),
[Fastify HTTP/2](https://github.com/fastify/fastify/security/advisories/GHSA-4mh8-r7rc-xpvc),
[fast-uri](https://github.com/fastify/fast-uri/security/advisories/GHSA-hrr3-gc8f-f4qj),
[Undici](https://github.com/nodejs/undici/security/advisories/GHSA-w293-vg96-wgc3),
[brace-expansion](https://github.com/juliangruber/brace-expansion/security/advisories/GHSA-q2hr-2g5m-vwhr).

## Installation and complete checks

Environment: macOS ARM64, Node 24.20.0, npm 11.19.0, Flutter 3.47.2 / Dart 3.13.2,
PostgreSQL 16, Playwright 1.63.0 with Chromium build 1243 and WebKit build 2359.

The combined checkout ran these targeted update commands:

```sh
npm install --workspace @journalocracy/api --save-exact fastify@5.12.5
npm update brace-expansion fast-uri undici
npm ci
```

The new security checkout generated its lockfile with the equivalent
`--package-lock-only --ignore-scripts` install/update commands, followed by a real
`npm ci`. It had no copied node_modules or generated runtime. In its
`apps/mobile`, `flutter pub get --offline --enforce-lockfile` resolved the locked
packages needed to compile the shared Dart runtime. No mobile lockfile changed.
The fresh checkout's full build is the clean-source installation/build check.

| Command | Security checkout | Combined checkout |
| --- | --- | --- |
| `npm ci` | Pass | Pass |
| `npm install-scripts ls` | Exit 0; existing optional fsevents warning | Exit 0; same warning |
| `VITEST_MAX_WORKERS=2 npm run check` | Pass: 355 Web tests / 49 files | Pass: 369 Web tests / 50 files |
| Included API unit tests | 11 passed / 7 files | 11 passed / 7 files |
| Included Contracts and local-services tests | 63 + 7 passed | 63 + 7 passed |
| Included lint, type checks, generated art/fixture checks and all npm workspace builds | Pass, including fresh shared Dart compilation | Pass, including shared Dart compilation |
| `npm audit --json --audit-level=high` | Exit 0, zero known vulnerabilities | Exit 0, zero known vulnerabilities |
| `npm audit --json --audit-level=high --omit=dev` | Exit 0, zero known vulnerabilities | Exit 0, zero known vulnerabilities |
| `git diff --check` | Pass | Pass |

`npm ci` and script inspection identify the pre-existing optional
`fsevents@2.3.3` install script as unreviewed. It was not newly introduced or
approved; the existing restrictive allowScripts policy remains unchanged.
This warning is distinct from the security audit, which is now clear.

Both complete check runs succeeded on their first execution after the upgrades,
using two Vitest workers. No test assertion, timeout or application source was
changed to obtain these results.

## Real database and browser regression

The security checkout ran:

```sh
npm run db:migrate:test --workspace @journalocracy/api
npm run test:integration --workspace @journalocracy/api
```

Both passed; integration produced **95 passing tests in 8 files**. The dedicated
test PostgreSQL instance used loopback port 55439 and database `swaybound_test`.
`TEST_DATABASE_URL` selected only that instance; fresh `BETTER_AUTH_SECRET` and
`PLAYTEST_PIN_HMAC_SECRET` values were generated in memory. Existing migrations
were applied explicitly. The test cluster was stopped after all journeys.

Every browser command below ran against the **combined checkout**, passed in
**both Chromium and WebKit**, and used fresh evidence directories. This proves
compatibility with #107 rather than claiming that the independent security
branch already contains React Router.

| Command, from repository root | Boundary and verified behavior |
| --- | --- |
| `node apps/web/scripts/identity-browser-check.mjs` | Real API/PostgreSQL: registrations, both login identifiers, account edits, private draft retention and captured-mail recovery. |
| `node apps/web/scripts/account-authoring-browser-check.mjs` | Real API/PostgreSQL: signed-out preservation, export, explicit owner import, cancellation, persistence, project refresh and deduplicated opening. |
| `node apps/web/scripts/saved-versions-browser-check.mjs` | Real API/PostgreSQL: immutable preview/runtime, cancellation, restore, named backup, independent duplication and incomplete-map feedback. |
| `node apps/web/scripts/issue50-browser-journey.mjs` | Real API/PostgreSQL and compiled runtime: authoring, fixed snapshot, independent review and immutable public version. Phone-client reports are synthetic. |
| `node apps/web/scripts/authorization-browser-check.mjs` | Intercepted API: anonymous/author/admin states, role change and session expiry. |
| `node apps/web/scripts/project-navigation-browser-check.mjs` | Intercepted API and injected storage failures: direct links, history, delayed/cancelled/failed recovery, explicit leave, session retry and wrong-account denial. |
| `node apps/web/scripts/router-browser-check.mjs` | Intercepted API: single-document account/community/profile/version/Learn navigation, filters, hashes, Back/Forward, sign-out, direct entry, refresh and invalid links. |
| `node apps/web/scripts/password-browser-check.mjs` | Password confirmation, visibility, login compatibility and responsive reset. |
| `node apps/web/scripts/responsive-browser-check.mjs` | Existing responsive layouts in both engines. |
| `node apps/web/scripts/learn-browser-check.mjs` | Desktop/mobile Learn, retained editor state and actual compiled-runtime help/pause lifecycle. |

All browser commands used `PLAYWRIGHT_BROWSERS_PATH` pointing to the existing
task-local browser cache. API/database journeys used the isolated test database.
Screenshot output used fresh `EVIDENCE_DIR` directories, or
`SAVED_VERSIONS_EVIDENCE_DIRECTORY`, `ISSUE50_EVIDENCE_DIRECTORY` and
`LEARN_EVIDENCE_DIRECTORY` for those scripts. Historical screenshots were kept.

## Evidence and limits

- [Installation, full-check and integration transcripts](validation.txt).
- [Full and production audit results for both checkouts](audit-results.json).
- [Browser result transcript](browser-results.txt) and [command exits](regression-results.json).
- [Community after client navigation and sign-out](chromium-community.png).
- [WebKit public version after real independent approval](webkit-approved-version.png).

All screenshot identities and content are fictional local test data. The
screenshots were visually inspected. Physical-phone sensors, hosted deployment,
external email delivery and every operating system were not tested. Passing
dependency audits reports the advisories known at verification time; it is not a
proof that the application has no security issues. The prior migration audit
remains historical evidence; this record establishes its dependency resolution.

## Pre-publication audit refresh

Before publishing the independent security branch, `git fetch origin main`
confirmed the same base `29b2f2e`. Both `npm audit --json --audit-level=high` and
`npm audit --json --audit-level=high --omit=dev` were rerun and returned exit 0
with zero findings at every severity. The package delta remains exactly the
nine records listed above, with no added or removed package records.
[Audit refresh metadata](publication-audits.json) records this verification.
The previous installation, complete checks, integration and browser results
apply to the same manifest/lockfile contents; no product files changed afterward.
