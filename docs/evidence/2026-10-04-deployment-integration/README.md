# Deployment integration — 4 October 2026

This branch depends on [core PR #120](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/120), based on React Router main `fda5841`. It transplants the six deployment commits ending at `f05eb97` from the preserved PR #110, then resolves the current UI/lockfile boundaries. Neither source PR was rewritten or closed. No production deployment was performed by this integration task.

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

Docker is unavailable on this machine, so the combined container image and manual full-release workflow have not been run. Historical Docker/Render checks do not validate this head. Public HTTPS, managed-database migration/TLS/backup/rollback, real mail delivery and Android/iOS release/device acceptance remain separate. The teammate's QR/PIN changes have not been supplied; physical gameplay/completion is not established by synthetic protocol receipts.

This deployment PR remains Draft for those release checks and depends on #120. After #120 is reviewed and merged, merge the latest main into this branch normally and retarget the PR; do not force-push. Independent non-author review and course/source/AI acknowledgement remain required. Original branches and unfinished Paper experiments are preserved for their owners.
