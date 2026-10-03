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

## Public mobile default and planned main-branch cutover

The owner subsequently reported successful iPhone Phone playtest.
[DEPLOYMENT_ISSUES.md](../../../DEPLOYMENT_ISSUES.md) records that feedback with
its evidence boundaries.

The proposed mobile configuration now defaults to `https://wanderfold.app` for
both temporary playtests and public versions. Local development explicitly
selects `http://127.0.0.1:3000` through `SWAYBOUND_API_ORIGIN`; alternate canonical
HTTPS origins remain configurable. The owner requires this behavior on `main`
after merge. Current main and installed binaries are not changed by local edits.

Validation used Flutter 3.47.2 / Dart 3.13.2. Commands below run from
`apps/mobile`; the local executable was `/Users/rione1/flutter/bin/flutter`.

| Command or check | Observed result |
| --- | --- |
| `flutter analyze --no-pub` | Passed; no issues. |
| `flutter test --no-pub test/workshop_endpoint_test.dart test/playtests test/public_play --reporter expanded` | 86 tests passed. |
| `flutter test --no-pub --reporter expanded` | 985 tests passed; three existing skips. |
| `flutter pub get --enforce-lockfile` in a clean proposed-source export | Passed; the lockfile stayed identical. |
| `flutter test --no-pub test/workshop_endpoint_test.dart test/public_play/protocol_test.dart --reporter expanded` in that export | Nine passed with no API override; both transports and public links use Wanderfold. |
| The same focused command with the local flags below | Nine passed; explicit local transport and Web Origin retained. |
| The same focused command with the alternate-host flags below | Nine passed; another canonical HTTPS origin is respected. |
| `flutter build apk --release --no-pub --target lib/main.dart` in that export | Passed without an API override; APK approximately 638.5 MB. |
| `flutter build ios --profile --no-codesign --no-pub --target lib/main.dart` in that export | Passed without an API override; unsigned App approximately 609.7 MB. No device installation was performed. |

Explicit local flags used with the focused test command:

```text
--dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000
--dart-define=EXPECTED_WORKSHOP_API_ORIGIN=http://127.0.0.1:3000
--dart-define=EXPECTED_WORKSHOP_WEB_ORIGIN=http://127.0.0.1:5173
```

Alternate-host flags:

```text
--dart-define=SWAYBOUND_API_ORIGIN=https://workshop.example.test
--dart-define=EXPECTED_WORKSHOP_API_ORIGIN=https://workshop.example.test
--dart-define=EXPECTED_WORKSHOP_WEB_ORIGIN=https://workshop.example.test
```

The clean export contained tracked HEAD files, the proposed tracked-file diff
and the two intended new Markdown files. It contained no local `.env`, signing
overrides, generated Flutter configuration or existing build output. Global
tool/dependency caches were reused. The changed Dart files and mobile lockfile
were compared with the working tree. The APK contains the public default in
its ARM64, ARMv7 and x86_64 Dart binaries and declares Internet permission. The
iOS Dart binary contains the public default; its generated `DART_DEFINES` has no
API override. These are build/configuration checks, not a new physical playthrough.

`render.yaml` parsed successfully using the installed Ruby Psych parser; the
checks confirmed `branch: main`, Auto-Deploy off and database name `wanderfold`.
Initial optional Node parser attempts could not resolve `yaml` or `js-yaml`;
no dependency was installed. Changed Markdown local links and whitespace checks
passed. Native binaries and detailed logs remain outside tracked source; local
logs use `.cache/deployment-container/mobile-public-*`.

The live Render settings were read without modification: feature branch,
`e414475` live and Auto-Deploy off. GitHub PR #110 was confirmed open and draft.
No new PR, review request, commit, push, merge or provider deployment was made
for this follow-up. The [GUIDE.md cutover plan](../../../GUIDE.md#cut-over-render-only-after-the-deployment-changes-are-merged)
requires exact-main validation and a post-merge branch switch; the manual full
release workflow is not automatically enforced by Render's CI-pass option.

## Subsequent owner feedback and deferred Android testing

The owner reported password recovery and email resend passed on 3 October 2026.
These are user-reported manual acceptance results; no further provider-failure
or operational drill was executed in this documentation update. Email change
and other unreported cases remain open. The owner scheduled Android device
testing after PR submission and passing checks, with final main-source
installation checked after merge. No PR transition is authorized by this
scheduling change. The corresponding procedures and pass conditions are recorded
in [GUIDE.md](../../../GUIDE.md#how-to-test-mail-failures-and-operations).

## Supervised mail fault and live restart acceptance

On 3 October 2026, the owner authorized computer-controlled testing and signed
into the public Web application. Application source was not changed during this
test run. Existing pending mobile/default-origin changes were preserved. No
commit, push, PR transition, merge, paid resource, plan upgrade or Render branch
change was performed.

### Isolated mail failures

The existing PostgreSQL 16 cache cluster was started on loopback port 55439.
Only the dedicated `swaybound_test` database was used for fault injection. All
provider responses were faked; no production key, recipient or real email was
used. The tests did not alter the live Resend configuration.

| Command | Result |
| --- | --- |
| `npm run test --workspace @journalocracy/api -- test/resend.test.ts` | Passed: two encryption/error-classification tests. |
| `npm run db:migrate:test --workspace @journalocracy/api` | Passed: seven migrations present, none pending. |
| `npm run test:integration --workspace @journalocracy/api -- test/integration/deployment-mail.test.ts` | Passed: three integration tests, including durable retry, concurrent workers, idempotency, permanent failure and obsolete/expired payload cleanup. |
| `node --import tsx .cache/deployment-container/mail-fault-acceptance.mts` | Passed: six additional scenarios in an isolated temporary harness, detailed below. |

The temporary harness observed a 503 followed by recovery on the real worker
timer: two calls approximately 15,002 ms apart, with identical idempotency key
and request body. A persistent 429 scheduled delays of 10, 40, 160, 600 and 600
seconds, stopped after six attempts and cleared the encrypted payload. The
longer due times were advanced only in the test DB; they were not all waited out
in real time. Separate 401, 403 and 422 cases each stopped after one attempt.
The actual abort timeout fired after approximately 10,005 ms; a subsequent retry
succeeded. The harness removed only the outbox jobs it created.

These results establish isolated adapter behavior, not a real Resend outage,
email receipt, full cloud-worker crash/lease recovery, or a provider-specific
`Retry-After` policy. Private harness/log/result files remain in the ignored
`.cache/deployment-container/` directory.

### Live Web and restart checks

The live service remained on commit `e414475`. A separate, unpublished test
stage was created through the actual Web UI. A ground line, traveller start
and exit were placed, authoring checks reported Ready, and Save draft returned
database revision 2. Play here loaded the map; Pause and Continue changed the
runtime state correctly. A full gameplay completion or sensor sweep was not
established by this desktop smoke check.

A fixed Saved Version named `Deployment baseline 2026-10-03` was captured from
revision 2. The existing Render service was restarted using **Manual Deploy →
Restart service**. The Events page recorded **Service restarted by you** at
21:07 NZDT. The deployed source remained `e414475`; this was not a new build or
the planned main-branch cutover.

After reload, the signed-in owner could read the same fixed-version ID, source
revision and map preview. Editing the dedicated test stage title to
`Deployment acceptance · restart verified` then saving returned revision 3.
The original stage retained revision 2 and its prior save time. Its existing
phone snapshot and result remained readable: one attempt, 5.8 seconds, Touch,
client-reported pass, received at 20:09:13 NZDT. No original-stage edit,
replacement phone session or new synthetic phone result was submitted.

| Post-restart read | Observed result |
| --- | --- |
| `curl --max-time 20 --silent --show-error https://wanderfold.app/api/v1/ready` | Ready, mail available. |
| Python `urllib.request` HTTPS GET for health and readiness | Both 200; valid TLS, expected JSON. |
| Anonymous GET of the dedicated private draft and fixed-version API paths | Both 401 `UNAUTHENTICATED`; no private document returned. |
| Owner's fixed-version preview and project list | Fixed version retained; new save reached revision 3; original project remained revision 2. |
| Original project's Phone playtest & results panel | Existing active snapshot and prior client-reported pass retained. |

Record IDs and screenshots were kept private. This comparison used Web/API
acknowledgements and version identity, not a full database hash/count comparison.
Browser recovery also loaded the working draft, so that alone is not treated
as server-persistence evidence. The separately fetched version history, original
phone result and successful post-restart save provide the remote checks.
The old phone access QR/PIN was unavailable in this tab; its preserved result
does not establish a fresh post-restart phone join.

A subsequent Render Web Shell check used a PostgreSQL `BEGIN READ ONLY`
transaction via the existing runtime connection. It returned seven completed
migrations; two users, two drafts, one Saved Version, one phone snapshot, one
phone session and one phone result; and no publications. The original draft and
its snapshot had matching content hashes. The test draft was revision 3 while
its fixed Saved Version remained sourced from revision 2. All four mail jobs
were `sent`, with a maximum of one attempt; no pending or failed job was present
at that instant. Only counts, migration completion, record IDs and hashes were
queried, without recipient addresses, credentials or token-bearing payloads.
The private summary `live-db-after-restart.json` is reserved for restore
comparison. This is an after-restart DB observation, not a retroactive
before/after hash comparison. The Shell session was then closed.

### Backup, monitoring and remaining boundaries

Render Recovery showed a three-day point-in-time recovery window and a completed
logical `.dir.tar.gz` export dated 21:05 NZDT. Automatic download attempts did
not produce a usable file; direct navigation displayed Chrome
`ERR_BLOCKED_BY_CLIENT`. The owner was asked to manually download that export
and provide only its local path. No browser protection was disabled, cloud
recovery instance created or live database overwritten. **Local restore and
database-level comparison remain pending.**

The Metrics page showed one instance, approximately 20%–26% memory utilization
on the 512 MB plan and generally low CPU during the observed light usage, with
a short spike around restart. These are visual readings from the provider
graphs, not a load test. Response-time percentiles required a workspace upgrade;
no upgrade was selected. Alert receipt and concurrency capacity remain open.

JSON import through the automation file chooser required an unavailable local
file URL permission, so the map was authored in the UI instead. Export JSON
displayed the application's export-requested acknowledgement, but the browser
download API timed out without a verified file. Neither behavior is recorded
as a proven application defect or a passed file round trip.

Still open: live email replacement and expired/used-link cases, cookie flags,
two-account private-data isolation and authenticated foreign-Origin rejection,
trusted ingress/client-IP rate limits, moderator configuration, full existing
feature/device regression, backup restore, redeploy and rollback, alert receipt
and measured capacity. Android physical testing remains deferred until the
owner's requested PR/check gate; the final main-built installation and Render
main cutover remain after merge.

The local test cluster was stopped with `pg_ctl -D
.cache/deployment-postgres/data stop -m fast -w` after the mail checks; production
remained live. `git diff --check` and local-link validation for the edited
Markdown files passed. No application implementation changed in this test-only
follow-up, so the previously recorded full suites were not rerun.

## Deferred backup download and live cookie inspection

Later on 3 October 2026, the owner reported that manual backup download also
failed and instructed proceeding to the next acceptance step. Backup download
and isolated restoration are therefore explicitly deferred, not passed. No
further download attempt, browser protection change or cloud recovery operation
was performed in this follow-up.

The signed-in public site's cookie was inspected read-only in Chrome DevTools
under Application → Cookies → `https://wanderfold.app`. The actual
`__Secure-swaybound.session_token` row showed domain `wanderfold.app`, path `/`,
HttpOnly checked, Secure checked and SameSite `Lax`. No cookie value was printed,
stored in the evidence artifact or modified. DevTools was closed afterwards.
The sanitized result is retained privately as
`.cache/deployment-container/live-cookie-flags.json`. This supersedes the live
cookie-flags gap above; it does not establish cross-account isolation or
authenticated foreign-Origin rejection.

Account settings showed the original verified email and existing username with
no pending replacement. The change-email form was opened and handed to the
owner for the current-password and new-login-email entry and submission. The
owner was asked to pause before following the verification email so pending
identity and unchanged stage ownership can be checked first. No replacement
request, verification, sign-in or ownership result is claimed before it occurs.

## Owner-authorized unused test-account cleanup

The change-email attempt returned `That email is unavailable` because the
owner's second test address already belonged to an earlier registration. A
read-only production inspection found one unverified email-only account, one
login record and no sessions, drafts, author profile, pending email change,
password-reset record, report, review or publication action. This was an
existing-account collision, not evidence of a mail-delivery failure.

After the owner explicitly confirmed permanent deletion of that empty test
account, a guarded serializable transaction locked and rechecked its exact
identity and associations. It deleted one user row and its single cascading
login record. Before committing, it verified that the other account/login
records and fingerprints of all inspected draft, version, snapshot, session,
result and publication tables were unchanged. An initial command had a quoting
syntax error before any connection or mutation; the corrected script passed
`node --check` before execution.

An independent read-only connection after commit confirmed zero accounts for
the released address, zero login records for the deleted identity, the original
verified account still present, two drafts, one Saved Version, one phone
snapshot and one phone result. The maintenance Shell was closed. The private
inspection, script and results remain in ignored cache; no addresses, login
secrets or account identifiers are added to tracked evidence. No application
code, schema, service configuration or PR state changed. The owner can retry
email replacement; its request and verification are still separate acceptance
steps, not implied by this cleanup.

## Live email replacement and retained owner data

After the unused-registration cleanup, the owner reported that email
replacement and sign-in with the replacement address succeeded. On 3 October
2026, read-only browser inspection independently confirmed the replacement
address marked Verified email, the existing username and Author role retained,
and no pending replacement shown in Account settings.

The authenticated project collection still contained the original stage at
revision 2 and the separate deployment stage at revision 3, with their previous
save times. Opening the latter returned the same fixed Saved Version ID and
source revision 2 with its original map preview. Opening the former returned
the same phone snapshot ID and existing client-reported pass: one attempt,
5.8 seconds, Touch, received at 20:09:13 NZDT. No draft, version or result was
created or changed during this follow-up inspection. Private screenshots were
kept outside tracked source.

This passes the owner-performed successful replacement/verification/sign-in
journey and independently checks continued access to the original account's
content. Inbox interaction and credential entry were performed by the owner.
The original email's behavior while replacement was pending, rejection of the
old email after confirmation, invalidation of a captured old session and
expired/reused confirmation links were not independently tested here.
Backup restore remains deferred
at the owner's request; Android physical acceptance and the Render main
cutover keep their existing PR/check/merge gates.

## Second-account access and own-stage operations

On 3 October 2026, the owner completed username-only registration and reported
successful sign-in with the independent deployment test account. Live browser
inspection confirmed an Author role, no email added and an initially empty
project collection. The owner chose and entered the credentials; no password
or session credential was extracted or recorded.

The following checks used the existing public deployment:

| Scenario | Observed result |
| --- | --- |
| Open either of the primary account's two known project links while signed in as the second author | Both displayed `Map not found` and `This project link could not be opened in this account`. Neither editor nor its private content was shown. |
| Create a stage as the username-only account | A new, separately owned deployment test stage opened at database revision 1. |
| Brush edit, undo and redo | One terrain tile at grid coordinate (6, 16) changed the draft to unsaved; Undo returned it to the saved state; Redo restored the edit. |
| Save the edit | The server acknowledgement displayed saved revision 2. |
| Archive and restore the new test stage | Archive removed it from the active list and showed it in Archived at revision 3. Restore emptied Archived and returned it to My stages at revision 4. |
| Reopen the restored stage | The same stage opened at database revision 4 with the painted tile retained and no unsaved edits. |
| Open Author's desk and Community | The author desk showed no submissions; Community loaded its empty published-stage state. These are page-loading checks, not publication or moderation journey acceptance. |
| Open the moderation route as an ordinary author | The page displayed `Independent review` and the configured-moderator restriction; no review controls were available. This checks the UI boundary, not a direct admin API request. |
| Open Account settings before first email binding | Username retained, email `Not added`, and the verified-email requirement for password recovery displayed. |

The new unpublished test stage is intentionally retained for the email-binding
ownership check. The primary account's existing stages, Saved Version and
phone result were not modified. Private screenshots remain outside tracked
source. Some browser automation interactions timed out; subsequent visible
state was checked before continuing. A drag-based line-tool attempt did not
produce a confirmed edit and is excluded from passing evidence; the successful
paint check used a single brush click.

This is one-directional project-link isolation plus the explicitly listed
own-stage operations. Direct cross-account Saved Version, playtest-result and
mutation endpoints, reverse-direction ownership, authenticated foreign-Origin
rejection, publication/review and the full editor/mechanism set remain
unverified by this live pass. No new phone-playthrough result is claimed.

The browser was left at **Add an email** for the owner to submit the first email
binding with the second account's current password. The owner was asked to
leave the received confirmation link unopened so pending identity and retained
stage ownership can be inspected first. Sending, confirmation and email sign-in
remain pending until their actual results are observed. No application code,
service configuration, billing, Git commit or PR state changed in this pass.

### First-email binding before confirmation

The owner reported receipt of the first-email confirmation message and left
its link unopened. Live Account settings independently showed the same
username, current email `Not added`, the password-recovery restriction and a
separate `Waiting for verification` address with a one-hour link lifetime.
This confirms the pending address had not yet become the account's verified
email; receipt itself is owner-reported, not inferred from provider acceptance.

Using the existing signed-in browser session, My stages still listed the same
deployment test stage at revision 4 and the unchanged 22:23:27 NZDT save time.
Opening it returned the same project URL and database revision 4 with no
unsaved edits. No draft or account field was changed by this inspection. This
checks existing-session access while binding is pending, not a fresh username
sign-in or rejection of the unverified address as a login identifier.

The original editor tab was kept open. The owner was asked to follow the email
link, leave the original tab open and stop before signing in again, so the
confirmation outcome and the original browser session can be checked next.
Confirmation, post-confirmation session invalidation and verified-email
sign-in are not yet claimed as passed for this second account.

### First-email confirmation and browser-session access

The owner then reported completing verification without signing in again.
The original editor tab had returned to the Sign in screen. Its same private
project URL was opened again and also required authentication, without showing
the editor or its content. The email-return tab displayed `Verification link
returned. Sign in to let the server confirm your email and session.`

This independently confirms that the current browser context no longer had
authenticated access after confirmation. It does not prove rejection of an
independently captured old cookie: no session credential was extracted, copied
or replayed. The callback message alone is not treated as proof of the final
verified-email state. The owner was handed the sign-in form to use the newly
bound address and the second account's existing password; successful email
sign-in, server-reported verification and retained ownership remain to be
checked after that step. No application or account data was changed by this
inspection.

### First-email sign-in and retained stage

The owner reported successful sign-in using the newly bound address. Live
inspection independently confirmed Account settings showed the email as
`Verified email`, the original test username and Author role retained, no
pending email, and password recovery available through the verified address.

The existing private project opened under that signed-in account with the same
project URL, title, database revision 4 and 32 by 18 dimensions. The single
painted terrain tile at grid coordinate (6, 16) remained visible, and the draft
showed saved revision 4 with no unsaved edits. No save, restore, new project or
account mutation was performed during this inspection. Private screenshots
were retained outside tracked source.

This closes the successful first-email binding and email-sign-in journey for
the previously username-only account, including pending-state separation and
retained access to the same content. It does not establish old-cookie replay
rejection, expired-link handling or use of both identifiers in separate new
sessions after binding. The owner was asked to reopen the same consumed email
link for a separate live single-use check; that result is still pending.

### Consumed first-email link rejection

The owner supplied the same already-used first-email confirmation link. One
controlled HTTPS GET to its Wanderfold confirmation endpoint, with redirects
disabled and no browser session cookie, returned HTTP 400 and JSON code
`INVALID_EMAIL_TOKEN` with message `The email confirmation link is invalid or
expired`. No redirect was offered. The request was made with Python's standard
`urllib.request`; the initial network-restricted attempt failed with `URLError`
and provided no HTTP evidence, while the approved network-enabled attempt
completed. Only the status, content type, public error code/message and presence
of a redirect were printed; the token and full link are excluded from repository
evidence.

Reloading Account settings afterward still showed the signed-in second author,
the same username and verified email, with password recovery available. This
passes rejection of the exact consumed email-binding token. It does not test a
time-expired unused token, registration-verification replay or password-reset
replay, and it does not establish a new phone or gameplay result.

## Live Saved Version preservation and duplication

The second author's deployment fixture was used for this follow-up. The
primary author's maps and historical phone result were not edited.

| Scenario | Observed result |
| --- | --- |
| Capture the unfinished revision-4 fixture with a name and notes | A named Saved Version was created with source revision 4, a fixed preview and its own ID. The Working Draft stayed at revision 4. |
| Play that unfinished Saved Version | The UI rejected it because the map had no start or exit. |
| Change the open draft title without saving; open restore and cancel | The new title, unsaved status and `Rename level` Undo action remained; the selected fixed version still showed the original title. |
| Save backup version, then restore | The unsaved title was saved and captured in a `Before restoring` version from revision 5. The Working Draft returned to the baseline title and geometry at revision 6. |
| Inspect both versions afterward | The original capture retained its source revision 4 and identity; the backup had a different ID and retained the changed title from revision 5. |
| Duplicate the backup Saved Version | A new project appeared at revision 1 with the backup title and a different project URL; the source remained at revision 6. The new project showed no Saved Versions and no phone-playtest history. |

The duplicate was subsequently edited for publication acceptance, while the
source and both fixed checkpoints were retained. These visible checks do not
establish concurrent restore races, lost-response replay or every editor tool.
Private screenshots contain the observed version/project identities and remain
outside tracked source.

## Live publication submission and prepared moderator authorization

The second account saved an explicit test author profile. Submitting its
unfinished duplicate was rejected with `Complete the map before creating a
shared snapshot`. Refreshing publication state showed no accepted version; the
failed request's local retry was then discarded before editing the fixture.

The duplicate was renamed `Deployment acceptance · short walk`, given a short
terrain platform, start and exit, and saved. The first layout left a gap under
the start, causing repeated falls in the browser player. The gap was corrected
in the test map and saved as revision 3; no application code was changed. With
the corrected fixture, the browser player remained on attempt 1, opening the
contextual guide paused it, closing the guide kept it paused and explicit
Resume returned it to Playing. This is start/help/pause/resume evidence, not a
completed keyboard playthrough or physical-sensor test. No phone result was
created.

Submitting saved revision 3 with a test description and Gentle difficulty
succeeded. The UI showed Submission version 1 as `Pending`, its saved-revision
provenance and `Awaiting an Approved Version` at 22:59:38 NZDT. It has not been
approved or published. Public browsing after approval, independent review,
rejection/withdrawal, visibility changes and community reports remain separate
acceptance items.

A read-only production Shell transaction confirmed the primary owner username
maps to the expected verified email account, `ADMIN_USER_IDS` is empty and the
running commit is still `e4144750a6f28fa66ac163950dfd49fc51b061e4`. The transaction
was rolled back and the Shell closed. Render's Environment form now contains
an unsaved proposal to add only that primary account ID to `ADMIN_USER_IDS`.
No permission change or configuration deploy has occurred. The exact account
ID and the UI preview are retained privately; no credentials were extracted.

The owner was asked to authorize the new administrator access before saving.
If authorized, **Save and deploy** applies the variables to the existing build;
**Save, rebuild, and deploy** would start a new build, and **Save only** would
defer application until a later deploy, per
[Render's environment-variable documentation](https://render.com/docs/configure-environment-variables#in-the-render-dashboard).
The proposed change adds moderator access for independent review of the second
author's fixture; it does not authorize a main-branch cutover, a paid-plan change
or PR publication. The original release and device gates remain in force.

### Requested test-account cleanup before applying moderator access

The owner authorized granting the primary Gmail-backed account administrator
access and applying the Render configuration, with deletion of the Outlook-
backed test account first. A fresh read-only production inspection identified
the distinct second account and its two test drafts (revisions 6 and 3), two
Saved Versions, one restore receipt, one publication snapshot, one author
profile, one pending submission/publication and its event, one credential
account and one session. There were no phone sessions, community reports,
public-play grants, pending email changes, recovery records, reviews of other
authors or report resolutions associated with it. The primary account remained
verified and distinct; the active administrator list was still empty.

A guarded deletion script was prepared privately and passed `node --check`.
The owner confirmed permanent deletion of the account and all listed content.
The first attempt rolled back before deletion because the unrelated-row
fingerprint helper assumed an `id` column for `email_change`; its primary key
is `user_id`. After correcting that helper and repeating `node --check`, the
transaction checked exact identities, draft revisions, version/submission
identities and association counts, deleted the single target account, and
committed only after fingerprints of all protected unrelated records matched.
The successful result reported the expected cascaded deletion counts.

A separate read-only connection then found zero target users, credentials,
sessions, author profiles, pending email changes, drafts, Saved Versions,
restore receipts, snapshots, phone sessions, publications, submissions and
recovery records. The verified primary account retained its two drafts at
revisions 2 and 3, one Saved Version, and the unchanged phone snapshot and
result hashes. Refreshing the deleted account's browser returned Sign in.
Private maintenance scripts, identity details and screenshots remain outside
tracked source. The removed pending submission is no longer available as a
review fixture; its earlier acceptance observations are historical evidence
and do not complete independent-review acceptance.

After the deletion and independent checks, the owner-authorized primary
account allowlist was saved using Render's **Save and deploy**. Deployment
`dep-db0dhb3ncjis73f3mvn0` started at 23:27:57 NZDT with trigger `Environment
updated` and the existing source commit
`e4144750a6f28fa66ac163950dfd49fc51b061e4`. Render reported `Deploy succeeded |
Live` at 23:28:43 NZDT. Pre-deploy found seven migrations with none pending;
the new server's readiness requests returned HTTP 200. This applied the
environment to the existing build without a source rebuild or main cutover.

A fresh Shell connection after rollout confirmed exactly one administrator
ID, matching only the primary owner. It also repeated the independent
read-only cleanup/data checks: the deleted account remained absent, both
primary draft revisions and its fixed-version count remained unchanged, and
the phone snapshot/result hashes still matched. The Shell was closed. This
establishes preservation across this environment-only deployment; it is not a
code-update, rollback, backup-restore or full feature-regression test.

The owner then signed in with the primary account. Live Chrome inspection
showed the verified Gmail-backed account as `Administrator`, with both existing
drafts still listed at revisions 3 and 2. Following the visible `Review table`
link loaded `/community/moderation`, displayed `Administrator · author and
independent review`, and showed an empty Pending submissions queue without an
access-denied message. The empty queue is consistent with the confirmed test
account cleanup. A private screenshot was retained outside tracked source.

This completes the login-based administrator identity and page-access check.
Approval, rejection, self-review denial and report handling were not exercised
at that checkpoint; the owner initially deferred the full administrator test.
No account content,
review decision, paid plan, PR state or main branch was changed in this check.

Validation for this maintenance operation:

- `node --check .cache/deployment-container/delete-outlook-test-account.mjs`
  passed after the guard correction.
- `node --check .cache/deployment-container/verify-account-cleanup.mjs` passed.
- The guarded production transaction committed only the confirmed deletion;
  separate read-only checks passed before and after the configuration deploy.
- Application test suites were not rerun for this data/configuration-only
  operation; earlier suite results and their limits remain separate evidence.

### Resumed complete moderation acceptance

The owner requested continuing the full moderation journey. The live primary
account still had Administrator access, an empty Pending submissions queue,
no submissions and no saved public author profile. The previously deleted
second account and its pending fixture were not recreated through database
maintenance. The primary account was signed out, and the normal registration
page was opened for owner handoff, honoring the standing requirement that the
owner creates and signs in to accounts.

A separate ordinary author account is required for independent approval and
rejection. The suggested test identity uses username-only registration, which
avoids adding another email-delivery prerequisite to this moderation check.
No new account, public profile, stage or review decision was created during
this preparation. The primary account remains the only configured moderator.

The pending live checklist is: fixed submission inspection; rejection reason
validation and retained author feedback; resubmission and approval; public
Approved Version access and preservation of earlier fixed versions; withdrawal;
author hiding/restoration versus moderator blocking/unblocking; report handling
and retained responses; and self-review/conflict boundaries. All remain
unverified on the live service until their actual results are recorded.

### Independent author fixtures and withdrawal (3–4 October NZDT)

The owner created and signed in to the proposed username-only test account.
Live Chrome inspection confirmed the ordinary Author role, no email added,
and an empty initial stage collection. A dedicated public test byline and bio
were saved through Author's desk. The primary owner's profile and stages were
not edited.

An attempted import of the repository's known map fixture was blocked by the
Chrome extension's missing local-file URL permission before import. No extension
permission was changed by the agent, and no import success is claimed. Instead,
the map was drawn through normal editor controls: a short terrain platform,
one traveller start at (2, 15), and one exit at (8, 15). The 32 by 18 map passed
authoring checks and was saved at revision 2. Play here loaded the movement-only
map and remained on attempt 1 after 9.2 seconds. This establishes startup and a
stable spawn, not a completed playthrough or physical-device result.

| Live scenario | Observed result |
| --- | --- |
| Submit `QA review · approved route` | Submission version 1 became Pending, capturing saved revision 2 and the selected Gentle difficulty. |
| Duplicate the saved map | A separate project appeared at revision 1. The original project remained open and unchanged. |
| Rename/save the duplicate as `QA review · revision feedback` and submit | The independent project reached saved revision 2 and Pending submission version 1. |
| Withdraw the duplicate's first submission | Its final state became Withdrawn and the UI re-enabled submission. |
| Submit a revised description without changing the saved map | A new Pending version 2 appeared; Withdrawn version 1 and its original description remained in history. |
| Change the first project's Working Draft title and save revision 3 | Its Pending version 1 still showed the original title and saved revision 2. Reloading the fixed preview and Version identity showed the same snapshot ID and SHA-256 as before the draft edit. |
| Open the moderation route as the ordinary author | The UI displayed Independent review and the configured-moderator restriction, without review controls. This is UI evidence, not a direct API write-denial test. |
| Sign out and inspect the unfiltered public community list | The anonymous list loaded zero stages; neither pending submission nor the withdrawn version appeared. |

Chrome disconnected during navigation after duplication. A fresh connection to
the restored browser retained the authenticated collection and both saved
projects; no duplicate creation was retried. Private screenshots and exact
fixture identities/hashes are stored outside tracked source. No application
implementation, Render settings or administrator privileges were changed.

Both pending candidates are ready for the primary administrator. The browser
was left on normal Sign in and the owner was asked to log in, preserving the
account-entry handoff requirement. Approval, rejection feedback, public approved
access, later approved-version preservation, visibility/report handling and
administrator self-review/conflict checks remain pending. `git diff --check`
passed for the documentation update; no application suite was rerun for this
live-fixture-only operation.

### Independent administrator decisions and access (4 October NZDT)

The owner signed in to the primary administrator account. The Pending
submissions queue contained the two dedicated author fixtures. Inspection of
the first fixed map and its Version identity matched the saved snapshot ID and
SHA-256 captured before the author's later Working Draft edit.

| Live scenario | Observed result |
| --- | --- |
| Approve `QA review · approved route`, version 1 | The UI displayed Approved, retained the inspection note and removed the decision controls. |
| Reject `QA review · revision feedback`, version 2 | Reject stayed disabled with no note and with the four-character note `test`. A longer actionable note enabled rejection; the UI then displayed Rejected and retained the reason. |
| Browse published stages | Only the approved fixture appeared. The rejected and withdrawn candidates were absent. |
| Open the approved fixed version | The original submitted title, description, snapshot ID and SHA-256 were retained although its Working Draft had a newer title and revision. |
| Block the dedicated approved publication | A four-character reason kept Block disabled. A valid QA reason enabled blocking; a separate public-version tab showed that the publication/version was unavailable. The Blocked stages list retained the fixture, reason and inspection link. |
| Remove the moderator block | A valid QA reason removed the block. Retrying the same public-version page restored Approved Version 1 with its original content. This fixture was not author-hidden, so this check does not establish hide/block independence. |
| Inspect a submission owned by the administrator | The queue warned that another moderator was required. Review note, Approve, Reject, moderation reason and Block controls were disabled; explicit enabled-state checks returned false. No disabled control was bypassed and no direct HTTP mutation was attempted. |
| Clean up the self-review fixture | The dedicated submission became Withdrawn and its draft copy was archived through the normal recoverable UI. The pending queue was empty. The primary account's original two drafts remained at revisions 3 and 2. |
| Sign out and reload the approved fixed URL | Anonymous access displayed Approved Version 1, the original title/description and the same snapshot identity/hash. The page offered Sign in to report, without authenticated moderation navigation. |

The saved rejection feedback was:

> QA review: describe the start-to-exit route and movement controls, then submit a new candidate version.

The primary account needed a public author profile for its self-review test.
Its byline was saved as `rione1`, with an empty bio. The test used a new duplicate
named `QA review · self-review guard`; the original drafts were not edited.
That copy and its withdrawn history remain recoverable, rather than permanently
deleted. Only the pre-existing primary account remains an administrator.

Private screenshots and exact fixture identifiers are retained outside tracked
source. No application source, provider configuration, paid plan, PR state or
main branch was changed during this administrator phase. These observations
establish live UI behavior and successful review/visibility transitions, not
direct API authorization denial or complete moderation acceptance.

The browser is left on normal Sign in for the owner to switch to the ordinary
test author. Still pending: author-side receipt of rejection feedback and
resubmission, later approved versions retaining earlier fixed versions,
author-hide/block independence, reports and retained responses, and remaining
conflict boundaries. No map download, completed browser playthrough or physical
device test was performed in this phase. `git diff --check` passed for these
documentation changes; application suites were not rerun for live fixture and
documentation work.

### Author feedback, new candidates and report retention (4 October NZDT)

The owner signed back in to the ordinary username-only test author. The live
Author role was confirmed; no administrator permission or account settings were
changed. The author desk showed the first fixture as approved and the feedback
fixture as rejected.

| Live scenario | Observed result |
| --- | --- |
| Open the feedback fixture's version history | Rejected version 2 displayed the complete moderator reason. Withdrawn version 1 retained its original description. |
| Respond to the feedback | A description explaining the short start-to-exit route and normal movement controls was submitted as new Pending version 3, capturing saved revision 2. Rejected version 2 and Withdrawn version 1 remained unchanged in history. |
| Submit the approved fixture's newer Working Draft | New Pending version 2 captured saved revision 3 and its updated title/description. Approved version 1 remained the current public version. The new candidate's distinct snapshot ID and SHA-256 were recorded privately for the next review phase. |
| Submit a four-character report description | The Send report control remained disabled. |
| Submit a valid `other` report on approved version 1 | The UI displayed an open report. Its text explicitly identified the author's own QA fixture and requested temporary block/action/response testing, rather than alleging misconduct by another user. |
| Reload and repeat the exact report | The UI again returned the open report. The author's report list retained one item with the original category, text and creation time. |
| Reload and submit different details for the same reader/version | The UI rejected the attempt with `You already reported this version; its original report is retained`. The original report remained unchanged and no second report appeared. |
| Hide the approved fixture | Author management displayed Hidden by you. Its exact approved-version URL displayed that the publication/version was unavailable, even while signed in as the author. |
| Restore it through Make available | The author received the available notice. Retrying the same public-version URL restored Approved Version 1 with its original title and description. |
| Hide it again and revisit Your reports | The existing open report was still readable. After sign-out, the unfiltered anonymous community list loaded zero stages. |

At this checkpoint, `QA review · revision feedback` has Pending version 3, and
`QA review · future draft title` has Pending version 2 plus Approved version 1.
The latter Publication is deliberately author-hidden for the next administrator
test. Its open report is the only report created in this phase. The two pending
versions and report must still be handled by the independent primary moderator.

This establishes visible author feedback, resubmission/history retention,
report duplicate handling, report access after hiding, and author-controlled
hide/restore behavior. It does not yet establish that approval or moderator
block removal preserves hiding, final report responses, report conflict denial,
or earlier Approved Version preservation after a later approval. No direct HTTP
status assertions, download test, completed map playthrough or device test were
performed. Source rules were checked against the current publication guide;
historical memory was not treated as current deployment evidence.

Private screenshots and exact fixture identities remain outside tracked source.
The browser is left at normal Sign in for the owner to switch to the primary
administrator. No application implementation, provider configuration, paid plan,
PR state or main branch changed. `git diff --check` passed; application suites
were not rerun for this live-fixture and documentation phase.

### Later approvals and report action taken (4 October NZDT)

The owner switched to the primary administrator. Its original two drafts still
appeared at revisions 3 and 2. The live moderation queue contained exactly the
two new candidates created in the preceding author phase.

| Live scenario | Observed result |
| --- | --- |
| Inspect and approve the hidden fixture's version 2 | Its snapshot ID and SHA-256 matched the recorded author-side version 2 identity. Approval succeeded and retained the explicit author-hidden state. The new public version 2 URL remained unavailable. |
| Inspect and approve the feedback fixture's version 3 | The revised route/control description and short platform preview were inspected. Approval succeeded with a retained note; the pending queue became empty. After sign-out, anonymous access showed Approved Version 3 and the revised description. |
| Inspect the existing report after version 2 approval | The report still referred to version 1 with its original title, snapshot ID and SHA-256. The inspector showed author hiding and no moderator block. |
| Enter a four-character response/reason | Block, Resolve: action taken and Dismiss with response all remained disabled. |
| Enter a valid reason before blocking | Block and Dismiss became enabled, but Resolve: action taken remained disabled. |
| Apply the temporary QA block | The UI confirmed the publication was blocked, retained author hiding and enabled Resolve: action taken. |
| Resolve as action taken | The UI stated that the response was retained for the reader and showed an empty open-report queue. |
| Open Blocked stages after resolution | The dedicated publication remained listed with the block reason, author-hidden indication and inspection link. |
| Remove the temporary moderator block | The UI confirmed removal while retaining the author's hiding choice. Separate public access attempts for versions 1 and 2 both remained unavailable. |
| Open the primary account's Your reports | The page showed no reports, rather than the test author's private report. This is scoped UI separation evidence, not a direct cross-account API test. |

The report resolution text was retained privately for exact comparison from the
author account. No extra report, moderator account or privilege was created.
The first fixture currently has two Approved Versions and remains author-hidden
without a moderator block. The feedback fixture has Approved Version 3; its
earlier rejected/withdrawn records require the final author-side history check.
Both the pending-submission and open-report queues were empty at their observed
checkpoints.

Remaining work includes the author's receipt of the action-taken response,
restoring the hidden publication and comparing both fixed approved versions,
the separate report-dismissal path, and any unexercised conflict/API boundaries.
These tests do not establish gameplay completion or device acceptance. The
browser is left on normal Sign in for the owner to switch back to the ordinary
test author. No source implementation, provider configuration, paid plan,
PR state or main branch changed. `git diff --check` passed; no application test
suite was rerun for the live fixture and documentation changes.

### Author response verification and paused acceptance (4 October NZDT)

The owner signed back in to the ordinary test author. Your reports showed the
original report as `action taken`; its retained response matched the exact text
saved by the moderator, even after the temporary moderator block was removed.
The author then used Make available on the deliberately hidden Publication.
The available notice appeared, and author history retained current Approved
Version 2 and earlier Approved Version 1 with their respective titles,
descriptions and review notes.

The public version 2 page loaded successfully. Its snapshot ID and SHA-256
matched the values captured before approval. Before the final public version 1
comparison or creation of a separate dismissal-test report, the owner explicitly
paused the remaining live tests. Neither pending scenario is recorded as passed.
The QA Publication remains public, with neither author hiding nor a moderator
block; its original report remains resolved. No pending candidate or new open
report was created during this follow-up.

The owner subsequently authorized committing/pushing the existing deployment
branch and updating PR #110 using the exact repository template, `Related to
#105`, and Ready for review. Merge, Render main-branch cutover and remaining
release acceptance are separate gates. Private browser evidence stays outside
tracked source. The existing local fictional-data screenshots remain suitable
PR UI evidence; they do not stand in for the live checks above.

### PR review preparation (4 October NZDT)

The owner authorized updating existing PR #110 and marking it Ready for review,
with `Related to #105` and all deferred acceptance stated explicitly. Its title
retains the repository's `feat(deploy): ...` convention, and its body preserves
the exact headings and checklist wording from `.github/PULL_REQUEST_TEMPLATE.md`.

Fresh checks on the pending mobile/default-origin source passed:

| Command | Result |
| --- | --- |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub` | No issues. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/workshop_endpoint_test.dart test/playtests test/public_play --reporter expanded` | 86 passed. |
| `git diff --check` | Passed. |

An initial focused command named two nonexistent `api_test.dart` files. The
existing endpoint/protocol tests passed, but that invocation exited 1 for the
missing files. The documented directories above corrected the command and
passed without source, assertion or timeout changes. Earlier full-suite,
clean-source configuration and native-build results are retained in the
public-mobile-default section; they were not rerun or relabelled as new results.

A fresh fetch found main at `fda5841c9d594a67e5b2ad4a265d5dbdeeca4bbd`, with 35
commits absent from the deployment branch and six existing deployment commits
absent from main before this follow-up commit. A Git merge preview, without
changing the branch or worktree, identified conflicts in:

- `apps/api/package.json`
- `apps/web/scripts/authorization-browser-check.mjs`
- `apps/web/scripts/identity-browser-check.mjs`
- `apps/web/scripts/project-navigation-browser-check.mjs`
- `apps/web/src/App.tsx`
- `apps/web/src/account/AuthGate.tsx`
- `package-lock.json`

These conflicts remain a merge gate. The deployment branch has not incorporated
main's newer router, dependency and mobile-content changes. Its passing tests
do not validate that future combination. Resolve the overlap with the affected
work's owner, regenerate the lockfile with pinned tooling where required, then
rerun the relevant complete checks and obtain independent review before merge.
No history rewrite, main update, Render deployment or extra live acceptance
test was performed during PR preparation.
