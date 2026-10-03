# Deployment implementation checkpoint

Date: 3 October 2026, Pacific/Auckland. Branch: `feat/105-public-deployment`.
Base commit: `a49b8d2a9fb37037b7e9aa5de61d008a2a3d1475`.
This evidence concerns the local proposed working tree, not a published release.

> **Historical boundary (3 October 2026, Pacific/Auckland):** This record covers
> the deployment worktree and source revisions named at each checkpoint. Its
> disposable and live database results report seven applied migrations. The
> 4 October combined deployment-integration source requires eight migrations;
> this record does not verify that source or its eighth migration. Fresh checks
> for the combined source are recorded separately under
> `docs/evidence/2026-10-04-deployment-integration/`. No result for those checks
> is claimed here.
>
> **Privacy:** Local Flutter SDK paths in historical command renderings are
> redacted as `<local-flutter-sdk>`; this is a placeholder, not a literal path.
> Test outcomes and their historical scope are unchanged.

macOS/Apple Silicon; Node 24.20.0, npm 11.19.0, Flutter 3.47.2, Dart 3.13.2.
The installed project skills were read from the primary checkout; no skill was
installed/copied into this worktree. A dedicated PostgreSQL 16 test cluster was
created under this worktree's ignored cache on port 55439, leaving the existing
55437 cluster alone. No production data or provider credentials were used.
The dedicated test cluster was stopped after verification.

## Commands and outcomes

| Command | Result |
| --- | --- |
| `npm ci` | Passed. An initial install warned about optional macOS `fsevents`; no blanket script approval was granted. |
| `npm audit --audit-level=high` | Passed: zero known vulnerabilities in the final dependency graph. |
| `npm install-scripts ls` | Final inspection reported no packages with unreviewed install scripts. |
| `flutter pub get --enforce-lockfile` in `apps/mobile` | Passed with the committed lockfile. |
| `SWAYBOUND_FLUTTER_SDK=<local-flutter-sdk> npm run check` | Passed: art checks, lint, typecheck, 356 Web tests, 16 API unit tests, 63 contract tests, 7 service-manager tests and full builds. |
| `npm run db:migrate:test --workspace @journalocracy/api` | Passed; all seven migrations applied to the isolated test DB, including encrypted mail outbox. |
| `npm run test:integration --workspace @journalocracy/api` | Passed: 98 tests across nine files. Includes existing accounts/drafts/versions/playtest/publishing/public-play cases and production-mail signup, email replacement, password recovery, replay rejection, neutral responses, interrupted delivery, concurrent leases, expiry/obsolete links and trusted-proxy boundaries. External send calls were replaced with a fake provider. |
| `SWAYBOUND_FLUTTER_SDK=<local-flutter-sdk> npm run test:desktop-playtest --workspace @journalocracy/web` | Passed: 38 Dart runtime checks and compiled JS bridge covering 20 V2 maps, 17 mechanisms, two live vehicles, completion/lifecycle/error boundaries, cavern, alpine and round-door fixtures. |
| `flutter analyze --no-pub` in `apps/mobile` | Passed, no issues. |
| `flutter test --no-pub` in `apps/mobile` | Passed: 983 tests; three skips (one Web-only case under the native runner, opt-in campus screenshot export and private-device diagnostic files). These are not three failed tests or physical-device proof. |
| `node apps/web/scripts/issue50-browser-journey.mjs` | Chromium and WebKit passed: authoring, component edit/resize/save, rendered runtime, fixed phone snapshot plus synthetic report, independent review and immutable public version. Blocked-runtime negative control passed. |
| `node apps/web/scripts/identity-browser-check.mjs` | Chromium and WebKit passed: all three registration methods, both login identifiers, first-email binding, username/password changes, stable draft ownership and captured-mail recovery. |
| `node apps/web/scripts/saved-versions-browser-check.mjs` | Chromium and WebKit passed: fixed versions, preview/runtime, cancel, restore, named backup, independent duplication and incomplete feedback. |
| `node apps/web/scripts/authorization-browser-check.mjs` | Chromium and WebKit passed: anonymous/author/admin roles, role changes and expired sessions. |
| `node apps/web/scripts/deployment-browser-check.mjs` | Chromium and WebKit passed against the actual production Web build served by Fastify: same-origin API, hosted account copy, editor import/save/direct-refresh and rendered content-hashed Dart runtime. Local HTTP and disposable username accounts were used. |
| `npm run test:responsive --workspace @journalocracy/web` | Chromium and WebKit passed. |
| `npm run test:project-navigation --workspace @journalocracy/web` | Chromium and WebKit passed: direct links, history, clipboard, recovery/leave guards, session retry, wrong-account denial and authoring validation. |
| Clean source export: `npm ci`, `flutter pub get --enforce-lockfile --directory apps/mobile`, `SWAYBOUND_FLUTTER_SDK=<local-flutter-sdk> npm run build` | Passed in a new temporary directory containing only proposed tracked/unignored source files. No `.env.local`, `node_modules`, generated Prisma client or compiled Dart output was copied. This is a clean proposed-source build, not a container/merged-commit test. |
| `git diff --check` | Passed at this checkpoint. |

`node --check` passed for `deployment-browser-check.mjs`,
`authorization-browser-check.mjs` and `project-navigation-browser-check.mjs`
under `apps/web/scripts/`. The attempted Node YAML check could not load the
uninstalled `yaml` module. The already installed Python PyYAML 6.0.3 parsed both
`render.yaml` and `.github/workflows/release-check.yml` successfully; checks also
confirmed manual-only workflow dispatch, disabled Render auto-deploy and an
empty database external-access allowlist. This is syntax/field inspection, not
Render schema validation or a successful GitHub Actions execution.

Browser binaries were installed into the ignored `.cache/playwright` directory;
commands used `PLAYWRIGHT_BROWSERS_PATH` pointing there. Tests used separate
loopback listeners: journey 3038/5198, identity 3034/5194, versions 3006/5190 and
production bundle 3039. Evidence paths were redirected into the worktree cache;
historical screenshots written by older harnesses were copied into the current
cache and their original tracked versions restored. New harness overrides allow
future release runs to avoid overwriting historical evidence.

## Observed production bundle

The Vite build emits `desktop-runtime-cdd1cb7091c3b898.js` (208.92 kB uncompressed).
The main JavaScript bundle is approximately 707 kB uncompressed; Vite reports its
existing large-chunk warning. These sizes are not network transfer, concurrency
or browser-memory measurements. No chunk-size warning was suppressed.

- [Hosted account entry](chromium-account.png): current account actions retained,
  no Local Inbox link, hosted inbox/recovery wording.
- [Chromium editor after save/reload](chromium-editor.png).
- [Shared Dart browser playtest](chromium-playtest.png).
- [WebKit editor](webkit-editor.png).
- [Production-bundle browser results](results.json).

Screenshots use disposable fixtures. No live mail links, passwords, PINs,
payment information or personal recipient addresses are included.

## Not established by this checkpoint

- Docker/container build, image inspection/runtime smoke and remote release CI.
- Actual Render account/billing, managed DB/TLS/proxy behavior or a public URL.
- Owned-domain DNS verification, real recipient delivery, bounce/suppression recovery.
- Real Android/iOS external-network QR/PIN gameplay, physical sensors, offline
  completion/reconnect receipt and mobile release signing/build acceptance.
- Cloud restart/redeploy persistence, backup/restore and rollback drills,
  compression/caching across redeploy and measured capacity/transfer budgets.

See [GUIDE.md](../../../GUIDE.md) for the owner account gate and remaining
all-feature release acceptance. The issue remains open.

## Local Linux container check

This later checkpoint supersedes the original Docker-unavailable limitation.
Docker Desktop 4.93.0 / Engine 29.8.1 was installed by the owner. A clean
`git archive HEAD` of `268f3c9` was extracted into an ignored temporary build
directory. The initial image build failed because Dockerfile omitted the local
`packages/swaybound_sensors` Pub dependency. Only the corrected Dockerfile was
copied into that archive for the successful rebuild; application source and
lockfiles were unchanged.

The following were executed using Docker's installed CLI on macOS. All database
credentials, usernames and authentication material in these checks were
disposable local fixtures. No real mail was queued or sent.

| Command or assertion | Result |
| --- | --- |
| `docker build --platform linux/amd64 --progress plain --tag wanderfold:deploy-candidate "$container_source"` | Passed after copying the local sensor package before locked Pub resolution. API, Web and the shared Dart JS runtime compiled. Existing Vite large-chunk warning remains. |
| `docker image inspect wanderfold:deploy-candidate` (selected non-secret fields) | Linux amd64, user `node`, 304,557,968 bytes; image ID `sha256:202b8c619cb5c1ce896c94c77d692838661a360c9b77a5e0405ddbed87a29a03`. |
| `docker run --rm --platform linux/amd64 --entrypoint node wanderfold:deploy-candidate node_modules/prisma/build/index.js --version` | Prisma 7.10.0, Node 24.20.0, Linux x64 schema engine available in the runtime image. |
| Runtime `pg.Client` against an isolated PostgreSQL 16.15 container with a self-signed test certificate | Bare `sslmode=require` rejected with `DEPTH_ZERO_SELF_SIGNED_CERT`; `require&uselibpqcompat=true` connected using TLSv1.3; `verify-full` connected using TLSv1.3 with the explicit local test CA. These results verify the pinned driver, not Render's live connection. |
| `docker run --rm --platform linux/amd64 --network wanderfold-deploy-check --env-file .cache/deployment-container/runtime.env --entrypoint node wanderfold:deploy-candidate node_modules/prisma/build/index.js migrate deploy --config deploy/prisma.config.ts` | All seven migrations applied to the disposable database over TLS. |
| `docker run -d --platform linux/amd64 --name wanderfold-deploy-app --network wanderfold-deploy-check --memory 512m --cpus 0.5 -p 127.0.0.1:3040:10000 --env-file .cache/deployment-container/runtime.env wanderfold:deploy-candidate` | Production process started as UID 1000. Database used a separate 256 MB / 0.1 CPU container with no host port. |
| `node .cache/deployment-container/http-smoke.mjs` (one-off local HTTP assertions) | Passed: readiness; page/deep routes; JSON 404s; Host rejection; username-only signup/sign-in; Secure, HttpOnly and SameSite=Lax cookie attributes; map save/conflict; Saved Version; fixed PIN/QR snapshots; synthetic result receipt/idempotency; unauthenticated denial; immutable JS cache. The harness uses `node:http` to preserve the canonical Host header. |
| Runtime application-tree inspection | Flutter absent; no `.env`, `.local`, `.key`, `.pem` or Git files found under `/app` outside dependency directories. No production secrets were passed to the build. |
| `docker restart wanderfold-deploy-app`, followed by owner-scoped HTTP reads | Existing session/account, revision-two draft, Saved Version, revision-one snapshot and one synthetic report survived restart. |
| `SELECT count(*) FROM mail_outbox` in the disposable test database | Zero; the placeholder Resend key was never used to contact a recipient. |

The original test harness first hit local sandbox network denial, then a Host
header mismatch because Node `fetch` did not preserve the supplied Host. A
`node:http` harness fixed that test-client issue; no application Host protection
was weakened. A subsequent optional-header mistake in the harness was corrected
before the passing run.

These checks do not establish browser HTTPS cookie transport, actual gameplay,
provider mail delivery, cloud capacity, managed-database recovery or Render
proxy attribution. The full earlier local regression evidence remains separate
from these production-image protocol checks.

## Follow-up repository verification

No test assertion or timeout was relaxed. Default-concurrency full checks hit
the same two 5-second Web test timeouts in `WorkshopBoundary.test.tsx` and
`WorkshopGuide.test.tsx`; stopping the disposable containers did not resolve
them. Both files passed all nine tests with:

```sh
npm run test --workspace @journalocracy/web -- src/editor/WorkshopBoundary.test.tsx src/learn/WorkshopGuide.test.tsx --maxWorkers=1
```

A two-worker full check still hit one boundary-test timeout. The subsequent
`VITEST_MAX_WORKERS=1 SWAYBOUND_FLUTTER_SDK=<local-flutter-sdk> npm run check`
passed art validation, lint, typechecking, all 356 Web tests, 16 API unit tests,
63 contract tests and seven local-service tests. Its build stage was blocked
by the local sandbox denying a Dart telemetry-cache timestamp write, so that
invocation exited 1 and is not recorded as an uninterrupted full-check pass.

With the installed SDK/cache accessible,
`SWAYBOUND_FLUTTER_SDK=<local-flutter-sdk> npm run build` then exited 0,
building Web, API, contracts and the shared Dart runtime. The unchanged tests
pass serially, but the default-concurrency timeout behavior remains documented
and must be considered when configuring release runners. Existing Vite chunk
warnings remain. Private command logs are kept under the ignored
`.cache/deployment-container/` directory.

## First cloud build

The owner approved saving the configuration and creating the Singapore US$7
`wanderfold` Web Service. Render's first build of `a6fe798` failed during
`flutter pub get --enforce-lockfile`, before migration or application startup.
The exact error was GNU tar's inability to restore UID 397546 / GID 5000 from
the official Flutter Gradle-wrapper archive within the provider's build user
namespace. Local Docker had not imposed that constraint.

The correction adds `TAR_OPTIONS=--no-same-owner` only to that RUN command.
Validation used `docker run --rm --platform linux/amd64 --user 0 --cap-drop
CHOWN` with a read-only disposable fixture archive carrying the same IDs.
Ordinary `tar -xzf` failed as expected; `TAR_OPTIONS=--no-same-owner tar -xzf`
passed content and owner assertions. This reproduces the ownership restriction,
not Render's exact user-namespace implementation. The subsequent provider build
must pass before claiming a live release. No application source, dependency,
lockfile or final runtime ownership changed.

The actual assigned hostname is `wanderfold.onrender.com`. DNS-only CNAMEs for
`wanderfold.app` and `www.wanderfold.app` were published to that target; public
`dig` queries returned the expected answers. Render issued the apex certificate;
`www` was still pending when this checkpoint was written. DNS/certificate setup
does not establish a running application or functional acceptance.

## Live cloud candidate and iPhone installation

Render's second deployment, source `e414475`, became Live at 19:54 NZDT on
3 October 2026. Its build includes the unchanged content-hashed Dart bridge.
The independent Prisma pre-deploy command completed before application startup.
A read-only `pg.Client` query, run in Render's Web Shell using its existing
environment without printing credentials, confirmed:

- `SELECT ssl,version FROM pg_stat_ssl WHERE pid=pg_backend_pid()` returned
  `ssl=true`, `version=TLSv1.3`.
- `SELECT migration_name,finished_at IS NOT NULL AS completed FROM
  _prisma_migrations ORDER BY migration_name` returned all seven committed
  migrations completed.

| Live check | Result |
| --- | --- |
| Render custom-domain status | `wanderfold.app` and `www.wanderfold.app`: Verified, Certificate Issued. |
| `curl --max-time 20 --silent --show-error https://wanderfold.app/api/v1/ready` and Python `urllib.request` HTTPS reads | The first probe during startup returned 502; after Render reported Live, health/readiness returned 200 with expected JSON. TLS validation stayed enabled. |
| HTTP root and HTTPS `www` with redirects disabled in the test client | Both returned 301 to `https://wanderfold.app/`. |
| `/`, `/account`, `/learn` | 200 HTML, `Cache-Control: no-cache`. |
| Missing API, missing JS asset, `/.env` | JSON 404, `Cache-Control: no-store`. |
| Anonymous `/api/v1/drafts`, including foreign Origin and forged forwarded-header probes | 401, no user data. This does not establish authenticated CSRF or client-IP attribution. |
| `/assets/desktop-runtime-cdd1cb7091c3b898.js` | 200, 208,921 bytes, immutable one-year cache. |
| `flutter build ios --profile --no-pub --target lib/main.dart --dart-define=SWAYBOUND_API_ORIGIN=https://wanderfold.app` | Exit 0; signed full-app build, approximately 609.9 MB. |
| `xcrun devicectl device install app --device <private-device-id> apps/mobile/build/ios/iphoneos/Runner.app` | Exit 0; updated existing bundle `nz.ac.auckland.cs734.swaybound`, version 1.0.0 (1). No uninstall/data-clear command was run. |

Private evidence is stored under `.cache/deployment-container/`, including
`public-readonly-smoke.json`, `public-routing-smoke.json`, `ios-public-build.log`
and `ios-install-result.json`. Provider screenshots and personal/device data are
not committed. The public registration screen was handed to the owner; actual
inbox delivery and verified sign-in were pending at this checkpoint. All
authenticated editor/account, physical-phone gameplay and cloud operational
acceptance gaps remain explicit in GUIDE.md.
