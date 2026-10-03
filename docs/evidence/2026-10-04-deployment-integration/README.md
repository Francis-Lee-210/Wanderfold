# Deployment integration — 4 October 2026

This integration initially depended on [core PR #120](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/120), based on React Router main `fda5841`, and transplanted six deployment commits ending at `f05eb97` from PR #110. PR #120 has since merged. The current branch incorporates main `11bf919` and the consolidated PR #110 source `d7c0277` through normal merges, preserving both histories. Merge `083666b` has the same tracked tree as that deployment source. See the [current synchronization record](#github-synchronization--4-october-2026); the earlier evidence below applies to its named revisions. No production deployment was performed by this integration task.

Full combined checks ran at `04b7b24`. The later core auth repair `c4458ca` was merged into `f28626f`; its only additional production source is the optional local-mail-viewer port. The affected API was linted, typechecked, tested and rebuilt after that merge. The clean-source report distinguishes its full baseline build from the final API delta.

## Changes and compatibility

- Fastify serves the production Web build and valid Router deep links from the same origin. Missing API, asset and invalid page paths retain JSON 404 responses; hashed runtime assets have immutable cache headers.
- Production account screens use hosted-mail wording and omit Local inbox. Router/session generations, recovery guards, saved-version controls, scene/material choices and runtime profiles remain intact.
- Hosted Mobile builds select one configured HTTPS origin. QR/public links cannot change it; loopback development, certificate validation, redirect rejection and snapshot/hash checks remain enabled.
- The existing production-mail adapter queues encrypted token-bearing payloads, leases delivery jobs and handles expiry/retry/obsolete links. Integration uses a fake provider; no real recipient was contacted.
- Production database URLs require one explicit allowed `sslmode`. A reproduced first-value/last-value parsing mismatch formerly allowed a repeated parameter to disable TLS; duplicate modes now fail closed. API and Mobile consistently reject `.localhost` hosted origins.
- Eight migrations are required, including the core theme snapshot CHECK and the mail outbox. Only the dedicated `127.0.0.1:55438/swaybound_test` database was migrated here. Historical seven-migration/container/cloud records concern their named earlier revisions.
- The regenerated lock adds 17 packages for `@fastify/static@10.1.5` and moves the existing Prisma 7.10.0 CLI to runtime dependencies. No existing package version was changed or removed; root overrides and install-script approvals are unchanged. See [dependency-diff.json](dependency-diff.json).

## Actual verification

Pinned Node 24.20.0 / npm 11.19.0 and Flutter 3.47.2 / Dart 3.13.2 were used. Toolchain paths were supplied through `SWAYBOUND_NODE_BIN` and `SWAYBOUND_FLUTTER_SDK`; temporary config/cache paths avoid changing project settings.

| Command or scenario | Result | Evidence |
| --- | --- | --- |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh npm run check` | Passed: Web 762, API unit 21, Contracts 76; services, art/audio/level checks, lint, types and all builds passed. | [Full Node output](checks/node-check.txt) |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. | [Analysis](checks/flutter-analyze.txt) |
| `bash scripts/flutter-tool.sh test --no-pub --concurrency=4` | 1,162 passed, 3 existing conditional/capture skips. | [Flutter output](checks/flutter-test.txt) |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | 50 runtime checks and compiled JavaScript bridge passed. | [Desktop output](checks/desktop-playtest.txt) |
| `npm run db:migrate:test --workspace @journalocracy/api` | Eight migrations present; mail outbox applied successfully only to the test database. | [Migration output](checks/db-migration.txt) |
| `npm run test:integration --workspace @journalocracy/api` | 101/101 passed, including fake-provider production-mail lifecycle, leases, replay, neutral responses and proxy boundaries. | [API integration](checks/api-integration.txt) |
| Full and `--omit=dev` `npm audit --audit-level=high` | Zero known vulnerabilities in each graph. | [Full](checks/audit-full.txt), [Runtime](checks/audit-runtime.txt) |
| Endpoint, transport, protocol and TLS focused checks | API 8; Flutter 27; an additional 4 endpoint tests compiled with a fictional HTTPS origin, all passed. | [Focused evidence](api-mobile/README.md) |
| Actual production Web served by Fastify | Chromium/WebKit passed hidden-inbox account pages, same-origin requests, real revision-2 save/reload and playable content-hashed Dart canvas. Six formal screenshots inspected. | [Browser proof](browser/README.md) |
| Existing author/playtest, publication and public-play HTTP checks | All passed against real isolated listeners and the dedicated test database; publication/public-play recorded 30/33 requests. | [HTTP proof](http/README.md) |
| Three-theme HTTP chain | Cave, Alpine storm and Round Door volcanic passed 74 actual requests through Saved Version, QR/PIN grants, synthetic receipts, distinct fictional reviewer and immutable public version. Draft edits preserved prior hashes/backgrounds/results. | [Theme report](theme-http-results.json) |
| Real core captured-mail journey | Both engines passed registration/verification/recovery, pre-verification denial, separate old-session revocation and retained reset confirmation. Custom mailbox guards and six invalid ports checked. | [Core auth evidence](../2026-10-04-worktree-integration/auth-flow/) |
| `npm run test:responsive --workspace @journalocracy/web` | Chromium/WebKit passed 360, 390, 768, 899, 900, 1024, 1280 and 1440 px. | [Responsive output](checks/responsive.txt) |
| Final affected API `lint`, `typecheck`, `test`, `build`; auth/deployment harness ESLint | All passed; API 21 tests after the mail-port merge. | [Lint](checks/final-api-lint.txt), [Types](checks/final-api-typecheck.txt), [Tests](checks/final-api-test.txt), [Build](checks/final-api-build.txt), [Harness](checks/final-browser-eslint.txt) |
| Clean tracked archive, production dependency resolution, Prisma CLI and YAML | Locked offline npm/Flutter resolution, full build and final API delta build passed. Separate production-only resolution/Prisma CLI passed. Ruby/Psych parsed configuration: release workflow manual-only, Render auto-deploy off, DB external allowlist empty. | [Clean source](clean-source/verification.md) |

The API commands used `node --env-file=<private-local-env> checks/db-runner.mjs run <command> --workspace @journalocracy/api`. That helper rejects any non-loopback/non-test database and overrides Host/Auth origins, capture transport and random fixture secrets. Private environment values are never written into evidence. Full suite logs have terminal control/progress whitespace normalized for Git; original stdout remains in temporary execution records.

The first sandboxed Flutter attempt failed before loading tests because local test-server sockets were denied; [original failure](checks/flutter-sandbox-failure.txt) is retained. The unchanged suite then passed with local sockets available. Clean Pub/Prisma cache permission failures and the successful isolated-cache retries are recorded in the clean-source report.

During the separate production-dependency check, one command ran in the original checkout instead of its intended temporary archive and replaced only ignored `node_modules`. The full locked dependency tree was immediately [restored](checks/root-dependencies-restored.txt); tracked source/lockfiles were unchanged. The runtime check was then repeated successfully in the correct archive. No install-script approvals were added; optional `fsevents@2.3.3` remains unapproved. See [script inspection](checks/install-scripts.txt).

The production bundle serves `desktop-runtime-019e217dc9b2f5eb.js`, 219,270 bytes, SHA-256 `019e217dc9b2f5eb8e4863b163ba9cab213d216f4e6fe32379770f2341befdb1`. Both browser response bodies and the clean build match. Raw authentication traces remain private temporary artifacts; committed observations omit credentials, cookies and capability links. Source dirty status/diffs remained byte-identical for the three originally dirty worktrees; [preservation proof](source-preservation.json).

The final HTTP suite at `f28626f` produced five passing reports. Publication,
public-play and theme chains record 137 requests with zero 429 responses;
normal authentication windows were awaited without changing counters or limits.
257 source/build fingerprints and six earlier core HTTP artifact hashes remained
unchanged. All four fixture listeners closed. Completion receipts and reviewer
accounts are synthetic; they establish protocol behavior rather than phone
gameplay or independent human approval.

## Remaining release acceptance

Docker was unavailable during the original local integration, so its combined container image and manual full-release workflow were not run here. The subsequent [upstream consolidation record](../2026-10-04-deployment-consolidation/README.md) reports a clean Linux image and disposable-database TLS/migration/container checks for its named source. Those are upstream evidence, not a local rerun or a production cutover. Live backup/restore, rollback, owner-paused mail/moderation cases and physical Android/iOS completion remain subject to the current [release guide](../../../GUIDE.md). Synthetic protocol receipts do not establish physical gameplay.

PR #122 retains its Draft review history, now with the latest main and deployment source integrated. PR #110 remains the documented release candidate. Independent non-author review and course/source/AI acknowledgement remain required. Original branches and unfinished Paper experiments are preserved for their owners.

## GitHub synchronization — 4 October 2026

Main is `11bf9199dc576a0704541db372fa9bf223391fba`. The preserved deployment
source is `d7c0277070e747b2e2fd0f594e077a7e0f341c06`. This branch received main
through `d537b15`, the public Mobile default through `a7996d3`, the consolidated
deployment source through `21fb8b4`, and the subsequent CI-only fix through
`083666b`. No force-push, source-branch rewrite or PR merge was performed.
The last merge's tree is `4091155b37141833150185f9b6fadd4dfc37e6ea`, exactly
matching the deployment source. The follow-up changes only these verification
records and the Foundation migration-count description.

All five remaining worktrees include main. The primary checkout now uses local
`main`; its original feature branch, index, tracked/untracked changes and ignored
settings are preserved in a verified private backup. All 553 prior changed
paths were already integrated or superseded; no unique work was discarded.
The piton, sensor-controls and Alpine-help worktrees retain their feature work.
No ongoing teammate edits were staged or published by this task.

The primary checkout's locked dependencies were restored before checking it.
Its full check passed 774 Web, 29 API unit, 76 contract and seven service tests;
Flutter analysis and 50 desktop-runtime checks plus the compiled JavaScript
bridge passed. A private database backup preceded the missing community
migration. All 21 original business-table fingerprints/counts remained unchanged,
and the seven new tables were empty. The documented local supervisor restart
restored API health/readiness, Web and Inbox to HTTP 200. Database and other
worktree listeners were preserved. Backup, restore instructions and exact
commands remain private under the primary checkout's ignored `.cache/backups/`.

### Deployment worktree verification

Node 24.20.0 / npm 11.19.0 and Flutter 3.47.2 / Dart 3.13.2 were selected through
the existing toolchain variables. The final full Node and browser checks ran
on `21fb8b4`. The later `083666b` merge changes CI, performance measurement and
documentation only; application source and dependencies are unchanged.

| Actual command or scenario | Result | Evidence |
| --- | --- | --- |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh npm run check` | Passed: Web 777, API unit 36, Contracts 76, local services 7; art checks, lint, types and all builds. | [Full check](main-sync/node-check.txt) |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues at `ec5aac8`. | [Analysis](main-sync/flutter-analyze.txt) |
| `bash scripts/flutter-tool.sh test --no-pub --concurrency=4` | 1,163 passed, three existing skips at `ec5aac8`. Later merges leave Mobile runtime/assets/dependencies unchanged; the additional endpoint assertions were rerun below. | [Full Mobile suite](main-sync/flutter-test.txt) |
| `npm run db:migrate:test --workspace @journalocracy/api` | Nine migrations present, none pending; dedicated loopback test database only. | [Migration check](main-sync/db-migration.txt) |
| `npm run test:integration --workspace @journalocracy/api` | 105 passed at `ec5aac8`; all API/contracts source is unchanged by later merges. Capture/fake mail and fictional accounts only. | [API integration](main-sync/api-integration.txt) |
| Endpoint and public-play protocol under default public, explicit loopback and alternate HTTPS defines | Each configuration passed ten tests on `21fb8b4`. | [Default](main-sync/endpoint-default.txt), [Local](main-sync/endpoint-local.txt), [HTTPS](main-sync/endpoint-hosted.txt) |
| `node apps/web/scripts/ui-polish-browser-check.mjs` | Chromium/WebKit each passed 35 layout cases and 26 readability samples, keyboard/dialog/recovery/permission checks. | [Output](main-sync/ui-polish.txt), [Results](main-sync/ui-polish-results.json) |
| `node apps/web/scripts/saved-versions-browser-check.mjs` | Chromium/WebKit passed actual local PostgreSQL fixed-version preview/runtime, cancellation, restore/backup, duplication and incomplete-map checks. | [Output](main-sync/saved-versions.txt) |
| `node apps/web/scripts/project-navigation-browser-check.mjs` | Chromium/WebKit passed route/session/recovery, selected-component authoring checks and title focus. | [Output](main-sync/project-navigation.txt) |
| `node --test .github/scripts/ci-scope.test.mjs apps/web/scripts/issue50-performance-summary.check.mjs` | 60 passed after the CI-only merge. | [CI delta](main-sync/ci-delta-test.txt) |
| `npm run lint --workspace @journalocracy/web`; Ruby/Psych workflow parsing | Passed after the CI-only merge. | [Web lint](main-sync/ci-delta-lint.txt) |

The database commands use the same guarded `checks/db-runner.mjs` and private
environment-file invocation documented above. Browser suites used their
suite-specific evidence-directory variables, pinned Node, and temporary outputs;
the Saved Versions suite received the private test environment with
`NODE_ENV=test` and `MAIL_TRANSPORT=capture`. All fixture listeners closed.

The endpoint matrix used `bash scripts/flutter-tool.sh test --no-pub --reporter
expanded test/workshop_endpoint_test.dart test/public_play/protocol_test.dart`,
plus `SWAYBOUND_API_ORIGIN`, `EXPECTED_WORKSHOP_API_ORIGIN` and
`EXPECTED_WORKSHOP_WEB_ORIGIN` Dart defines for each override. Local API/Web
origins were `http://127.0.0.1:3000` / `http://127.0.0.1:5173`; the alternate
HTTPS origin was `https://workshop.example.test`. No remote request was made.

The new modal implementation also passed a read-only five-file/42-test review
and real Chromium/WebKit focus probes against a temporary upstream-source
archive: forward/reverse/wrap Tab, hidden/inert/disabled controls, disabled
fieldset/legend behavior, closed/open details, nested portals and return focus.

The first consolidated full check selected an older system Dart 3.12 because
the Flutter path was omitted. Its tests passed but its desktop build failed.
The complete unchanged check then passed with both toolchains pinned; the
[original SDK failure](main-sync/node-check-old-sdk-failure.txt) is retained.
No assertion, limit or timeout was relaxed.

Two final-source captures were visually inspected and retained:

- [WebKit first-screen stage creation](main-sync/webkit-library.png)
- [Chromium Saved Versions](main-sync/chromium-saved-versions.png)

This synchronization establishes local source/runtime verification and preserves
the open PR histories. It does not repeat upstream container measurements,
deploy the service or establish a physical-phone completion.
