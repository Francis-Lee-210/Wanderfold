# Public deployment guide

Issue: [#105 — Host Web and API with PostgreSQL and transactional email](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/105)

Branch: `feat/105-public-deployment`

Planning date: 3 October 2026, Pacific/Auckland

Audited source: `a49b8d2a9fb37037b7e9aa5de61d008a2a3d1475`

**Historical deployment status (3 October 2026, NZDT): the first cloud
candidate was recorded live at https://wanderfold.app, from `e414475`. Its
recorded build, seven production migrations, database TLS and public read-only
smoke checks passed; full functional release acceptance remained open.**
Section 10 records the implementation and dated checks. The recorded local
Linux image, migrations and runtime smoke passed; authenticated HTTPS/cookie,
real-mail, physical-device and cloud recovery acceptance remained incomplete.
Stop for the owner at
account sign-in, billing and paid-plan selection, as explicitly requested. The
owner selected the US$7/month Web compute plan and approved US$6/month PostgreSQL
compute plus US$0.30/month for 1 GB storage. The latest checkpoint at the end of this guide supersedes
the initial prerequisite inventory below.

The deployment branch now incorporates main `11bf919` (including the themed
workshop, CI worker limits and community forum/feedback/rankings) and all deployment-integration changes from
[PR #122](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/122).
[PR #110](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/110)
remains the release candidate. The [consolidation record](docs/evidence/2026-10-04-deployment-consolidation/README.md)
tracks migration completeness, contribution attribution and current verification.
The earlier [main integration](docs/evidence/2026-10-04-deployment-merge/README.md)
and [PR #122 checks](docs/evidence/2026-10-04-deployment-integration/README.md)
remain dated evidence for their named source revisions.

**Combined-source boundary:** Nine migrations are now required, including the
theme snapshot constraint, mail outbox and community forum/feedback tables. The historical seven-migration cloud
candidate `e414475` does not validate this source or the additional migrations.
Keep Android/iOS builds pointed at `https://wanderfold.app` by default, with an
explicit loopback override for isolated development. Keep Render Auto-Deploy off;
cut over the existing service only after merge and verification of the exact
latest main. This consolidation changes neither live secrets nor paid resources.

## 1. Selected scope and ownership

Deliver one public HTTPS service for the existing Web workshop and Fastify API,
with persistent PostgreSQL and the complete account experience using real mail.
The selected delivery design is Render, same-origin Web/API serving, Docker
multi-stage builds and managed Render PostgreSQL. Resend over HTTPS is the
preferred mail provider; confirm access and the verified sender before enabling
it. An alternative provider must meet the same acceptance criteria and have its
configuration recorded here.

The owner explicitly selected real mail and public deployment on 3 October.
This enables O01/O02 in the [Web optimization spec](docs/WEB_OPTIMIZATION_SPEC.md)
and the formerly deferred W02 in the [authoring plan](docs/WEB_AUTHORING_PLAN.md).
The full account version is required: do not satisfy this issue by removing
email registration, email changes or password recovery. Keep username-only
accounts too, with their existing ability to add a recovery address later.

The older [implementation guide](docs/FIRST_RELEASE_IMPLEMENTATION_GUIDE.md)
describes broader course delivery gates. This deployment work does not claim
that all course requirements, gameplay/device matrices or security obligations
have been satisfied. Current official course requirements were not rechecked;
surface any verified conflict and follow the current official requirement.

- **Primary owner:** GitHub assignment is open. The owner authorized repository
  implementation in this task; an infrastructure lead and backup contact remain
  prerequisites for provisioning and handover.
- **Priority:** High. The implementation backlog remains open.
- Coordinate final URLs and setup instructions with [#102](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/102)
  and decision summaries with [#103](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/103).
- Follow [CONTRIBUTING.md](CONTRIBUTING.md): focused English changes, independent
  review, required checks and normal PR delivery. Source implementation does not
  authorize purchasing resources or bypassing release acceptance.

## 2. Historical audit baseline and deployment scope

This table records the pre-implementation commit named above, not the current
working-tree status. Current implementation is recorded in section 10.

| Area | Source-confirmed baseline | Deployment work |
| --- | --- | --- |
| API configuration | [config.ts](apps/api/src/config.ts) restricts listener, DB, auth and Web URLs to loopback. | Introduce explicit production validation and approved HTTPS/cloud addresses while retaining local mode. |
| Browser API | [projects/api.ts](apps/web/src/projects/api.ts) rejects remote and HTTPS API origins. | Support the canonical production origin and preserve credentialed requests. |
| Authentication | [auth](apps/api/src/auth/auth.ts) and [identity](apps/api/src/auth/identity.ts) use Better Auth with current username/email identity semantics. | Configure and verify production links, cookies, trusted origins and every account journey. |
| Request boundary | [routes.ts](apps/api/src/http/routes.ts) checks Host/Origin and supplies the direct request IP to auth throttling. | Verify the platform proxy boundary, IP attribution and separate browser/native policies. |
| Storage | [Prisma migrations](apps/api/prisma/migrations) contain six committed migration directories; product data and throttles use PostgreSQL. | Provision, migrate, check TLS/pool behavior, back up and prove restore/persistence. |
| Mail | [MailCapture](apps/api/src/mail/capture.ts) writes local files; [services.ts](apps/api/src/services.ts) wires it directly. | Add real delivery, durable failure handling and a production-aware health policy; retain local capture. |
| Web build | [build-desktop-playtest.sh](scripts/build-desktop-playtest.sh) compiles Dart using Mobile's resolved packages. | Reproduce the build on Linux and include the resulting runtime in the image. |
| Static hosting | [app.ts](apps/api/src/app.ts) currently serves API/health routes. | Add bounded Web static serving, SPA routing and cache policy. |
| Phone transport | [playtest transport](apps/mobile/lib/playtests/api.dart) accepts only loopback HTTP and sends a fixed local Origin. | Inspect all playtest/publication clients, add approved HTTPS configuration and verify actual devices externally. |
| Release | [CI](.github/workflows/ci.yml) and local acceptance workflows exist. No container or public deploy configuration was found at the baseline. | Add packaging, an exact-commit release gate and a documented operating procedure. |

Accounts, Working Drafts, Saved Versions, Level Snapshots, Publication,
Submission, Approved Version, independent moderation and owner-scoped results
already exist. Preserve their identities and permissions; do not rebuild them
as deployment features. Follow the [domain glossary](CONTEXT.md) and existing
[deterministic-runtime ADR](docs/adr/0001-use-deterministic-kinematic-player-movement.md).

The audit ran read-only Node probes of the existing configuration functions:
local settings were accepted; a public HTTPS origin, remote DB and non-loopback
listener were rejected. It did not run a clean build, DB integration suite,
provider delivery, public browser session or device journey. No project-local
`.agents/skills/` directory was installed in this worktree; future Flutter/Dart
work must recheck available project skills under [AGENTS.md](AGENTS.md).

## 3. Target topology and resource choices

| Component | Target responsibility |
| --- | --- |
| Public HTTPS origin | Planned canonical address `https://wanderfold.app`; Render custom-domain binding and TLS are still pending. |
| Render Web Service | One paid Node service serves the Web bundle and `/api/auth/*` plus `/api/v1/*`. |
| Render PostgreSQL | Separate paid persistent database in the same account/region, initially PostgreSQL 16 where available. |
| Build environment | Linux, pinned Node/npm and Flutter/Dart, Bash, committed lockfiles and resolved Mobile packages. |
| Application image | Compiled API, contracts and generated Prisma client; Web output; necessary production dependencies. No Flutter SDK or development watcher. |
| Migration execution | A pre-deploy job with tested access to Prisma CLI, schema, config and all migrations. |
| Mail | Resend HTTPS API with a verified sender; restart-safe pending delivery stored in PostgreSQL. No production local inbox. |

This combines delivery, not source ownership: retain `apps/web`, `apps/api` and
`packages/contracts`. The API does not need to run Flutter. Do not copy all
Mobile campaign artwork, developer caches or art masters into the runtime.

Use the same region for application and database and prefer the DB internal
URL. Select the region after checking latency from the intended New Zealand
users and the available provider locations; do not assert a region is fastest
without measurement. Staging and production must not share databases, secrets,
mail recipients or test fixtures.

Start capacity investigation with the paid `0.5c-512mb` Web plan and
`0.1c-256mb` Postgres plan; upgrade if observed memory, latency or connections
require it. Current published compute prices are approximately US$7 + US$6 per
month, excluding database storage, excess traffic/builds, mail, domain, tax and
any separate staging services. Recheck [pricing](https://render.com/pricing)
before provisioning. This is a starting estimate, not a capacity guarantee or
spending authorization. Free-service sleep and expiring free databases are not
suitable for the stable demonstration target.

No Redis, separate worker, object store, Kubernetes or multi-region setup is
required initially. A bounded mail dispatcher may run within the application,
but must coordinate through the database across overlapping release instances.

## 4. Prerequisites and configuration contract

Record the following before provisioning. `TBD` means unavailable, not approved
or configured. Keep actual credentials in the chosen secret store, not here.

| Prerequisite | Initial status |
| --- | --- |
| Deployment/operations owner and backup contact | TBD |
| Render account, repository access and approved spend | TBD |
| Canonical staging/production origins and region | TBD |
| Owner-controlled DNS zone and DNS operator | TBD |
| Resend account, verified sender and sending permission | TBD |
| Authorized recipient inboxes for verification/change/reset tests | TBD |
| Physical Android/iOS devices and external network | TBD |
| Backup retention, recovery objectives and restore access | TBD |

A Render hostname can host the application without buying an application
domain. It does not give control of the `onrender.com` DNS zone for mail.
Resend needs a separately owner-controlled and verified sending domain or
subdomain, such as `mail.example.com`. The examples here are placeholders.

The following configuration contract is implemented locally. Provider values
and the real ingress/TLS behavior still require staging verification.

| Setting | Required meaning |
| --- | --- |
| `NODE_ENV` | `production` in deployed application and migration jobs. |
| `HOST` | `0.0.0.0` in the Render application; local mode remains loopback. |
| `PORT` | Platform-supplied integer, independent of the public HTTPS port. |
| `BETTER_AUTH_URL` | Exact canonical public HTTPS origin, with no credentials/path/query. |
| `WEB_ORIGIN` | Same public origin as auth/API; staging uses its own value. |
| `VITE_API_ORIGIN` | Omit in production; the build uses relative same-origin API URLs. Supplying a production override fails validation. Local Vite development retains the HTTP loopback override. |
| `DATABASE_URL` | Environment-specific managed Postgres connection, with TLS options tested against the actual adapter/provider. |
| `BETTER_AUTH_SECRET` | Stable, randomly generated secret; at least the current 32-character minimum. |
| `PLAYTEST_PIN_HMAC_SECRET` | Independent random secret, at least 32 bytes of entropy encoded to meet current validation; never reuse auth or mail secrets. |
| `PLAYTEST_RESOLVE_LIMIT` | Explicit bounded policy; currently defaults to 10 per client IP/minute. |
| `ADMIN_USER_IDS` | Server-owned allowlist of actual designated moderator account IDs. |
| `TEST_DATABASE_URL` | Local/CI isolated `swaybound_test` only; never substitute production. |
| `MAIL_TRANSPORT` | `capture` locally and `resend` in deployed complete-account environments. |
| `RESEND_API_KEY` | server-only sending credential with the narrowest practical scope. |
| `MAIL_FROM` | validated address/name at the verified sender domain. |
| `MAIL_ENCRYPTION_KEY` | Independent 32-byte random key encoded as 43 base64url characters; never reuse the auth/PIN key. |
| `TRUST_PROXY_CIDRS` | Comma-separated explicit IP/CIDR allowlist. Empty trusts no forwarded headers. Catch-all networks and hop counts are rejected. Confirm the Render ingress boundary before setting it. |
| `WEB_STATIC_DIRECTORY` | Absolute build directory; defaults to `apps/web/dist` under the deployed workspace in production. |

The outbox uses the dedicated encryption key above. Retain `LOCAL_MAIL_DIRECTORY` for capture mode only. Production configuration
must not silently fall back to local capture after a missing provider secret.

For this Render deployment, use the database's **Internal Database URL** with
`sslmode=require&uselibpqcompat=true`. Render documents self-signed certificates
for internal connections, without `verify-ca`/`verify-full` support. The pinned
node-postgres connection parser otherwise treats `require` as `verify-full`,
which rejects that certificate. The compatibility flag requires encrypted TLS
without authenticating the server certificate; the same-account, same-region
private network and blocked external database access are therefore part of this
deployment's trust boundary. Do not apply this exception to external databases,
HTTP clients or mobile certificate checks, and never set
`NODE_TLS_REJECT_UNAUTHORIZED=0`. If a different provider supplies a trusted CA,
prefer `verify-full` with its documented CA configuration. See
[Render internal SSL modes](https://render.com/docs/postgresql-creating-connecting#ssl-modes-for-internal-connections).

## 5. Implementation order

### D01 — Production configuration, session and proxy boundary

1. Split local and production validation without weakening the existing local
   setup. Production must reject malformed/insecure public origins and missing
   credentials. Separate public URL validation from internal DB/listener rules.
2. Use one canonical origin for page URLs, callbacks, auth and application API.
   Reject unexpected Host and browser Origin values; redirects and verification
   links must never be derived from arbitrary request headers.
3. Confirm how Render supplies client IP/Host/protocol. Trust only the documented
   boundary reaching the service, not every forwarded value. Exercise forged
   chains and two different clients; existing PostgreSQL throttles must remain
   effective and independent.
4. Verify Secure + HttpOnly cookies, SameSite policy, expiry, logout and session
   refresh in Chromium and WebKit/Safari. Preserve credentials handling and
   cross-account authorization. Avoid broad cross-domain cookie sharing.
5. Define native-client handling narrowly for capability-authenticated routes.
   An Origin header is a browser CSRF signal, not native-client authentication;
   native support must not bypass protections on cookie-authenticated writes.

### D02 — Static serving and deployment consistency

Serve only the compiled Web output. Register API behavior separately from the
SPA fallback: `/api/*` misses remain API errors, and missing JS/images/audio
remain real 404s. Allowlisted client-page navigation returns the application
shell, including direct visits to `/account`, `/reset-password`, `/learn`,
project links and community/version routes. Test exact current route patterns.

Use correct MIME types and compression. HTML revalidates; content-hashed Vite
assets may use long immutable caching. The current Dart runtime URL has no
content hash, so give it revalidation or introduce a release-specific URL.
Apply the same rule to mutable artwork URLs. Test a browser tab across a
redeploy so old/new Web, runtime and contract artifacts cannot be mixed.

The baseline `apps/web/public` directory contains about 84.7 MiB. Measure
first-load and first-play network requests, decoded memory and repeat visits;
do not equate total repository assets with initial transfer. Confirm Play here,
required themes, audio and browser recovery over HTTPS.

### D03 — Build and package from tracked files

Use the exact toolchain in [Foundation notes](docs/FOUNDATION_MAINTENANCE_NOTES.md)
and manifests. Add Docker multi-stage packaging and `.dockerignore` through the
normal review process. The build context is the monorepo root, not `apps/web`.

Existing command sequence, in a prepared build environment:

```sh
npm ci
cd apps/mobile
flutter pub get --enforce-lockfile
cd ../..
npm run build --workspace @journalocracy/contracts
npm run build --workspace @journalocracy/api
npm run build --workspace @journalocracy/web
```

The API prebuild generates Prisma source and builds contracts. The Web prebuild
builds contracts and the Dart bridge; do not bypass it with a bare `vite build`.
Set the pinned Dart on PATH or `SWAYBOUND_FLUTTER_SDK` during compilation.

Package the API and contracts `dist` trees, generated client output, the Web
`dist` tree and actual runtime dependencies with working npm workspace links.
Use a non-root Node runtime and preserve graceful SIGTERM shutdown. Do not bake
`.env.local`, local database/mail files, credentials, signing material, test
identities or the Flutter SDK into the runtime image. Do not pass production
secrets through Docker build arguments or frontend configuration.

Render pre-deploy runs from the deployed image on a separate instance. Ensure
the migration command has Prisma CLI plus its schema, migrations, configuration
and required imported modules there; blindly using `npm ci --omit=dev` removes
the current Prisma CLI. If a separate migration image/job is chosen instead,
document and verify that release arrangement before using it.

Build and start the final image from a clean clone without existing `dist`,
`node_modules`, generated Prisma or `.dart_tool` outputs. Record the source SHA,
image digest, build logs and verified image contents. Build success alone is
not authentication, mail or database acceptance.

### D04 — Database, migration and persistence

Create a separate managed PostgreSQL database, preferably version 16 initially,
in the same region/account. Follow the provider's internal-connection and TLS
guidance with the actual Prisma `pg` adapter. Do not disable TLS verification
globally to suppress a connection error. Restrict public database access and
use a separate temporary restore database for recovery exercises.

The current pool maximum is eight connections per process. Include concurrent
old/new release instances, migrations and administrative connections when
checking the selected plan's limit. Recheck new dispatcher requirements.

After build, use the existing migration command in the release pre-deploy step:

```sh
npm run db:migrate --workspace @journalocracy/api
```

Then start the application using its existing compiled entry point:

```sh
npm run start --workspace @journalocracy/api
```

These become cloud-capable only after the production configuration is
implemented. Do not run the local DB helper, `db push`, resets or test-fixture
cleanup against production. Add new mail-outbox migrations normally. Check all
historical identity constraints before importing data; initial deployment uses
an empty cloud DB unless a separate import plan is agreed.

Take a backup before risky migrations. Use changes compatible with overlapping
old/new processes, or document a controlled maintenance window. Failed migration
stops release. Existing account IDs, owners, revisions, snapshot hashes and
approved versions must survive application restart/redeployment unchanged.

Enable the selected backup/PITR policy and perform a restore into isolation.
Proposed small-demo objectives are RPO no worse than 24 hours and RTO no worse
than 4 hours; the owner must record accepted targets and measured results before
release. Backup enabled is not proof of recoverability.

### D05 — Sender verification and complete real-mail accounts

Keep local captured mail for development and ordinary tests. Introduce a narrow
delivery boundary used by both Better Auth callbacks and the identity plugin;
all account email paths must use it, including email replacement. Choose Resend
over HTTPS as the initial adapter, with a provider-independent application
contract and no authentication-framework replacement.

Before enabling live sending:

1. Confirm ownership/control of the sending domain and DNS zone.
2. Register the chosen sending domain/subdomain with Resend and install its exact
   SPF/DKIM records. Document the DMARC policy; do not invent DNS values.
3. Wait for provider verification, set the From identity and create a suitably
   scoped sending credential stored only in the deployed server environment.
4. Configure approved staging recipients separately from production. Only send
   to real inboxes authorized for acceptance; default tests stay local.
5. Generate links from the canonical HTTPS origin. Disable tracking on security
   links where configurable, and keep token-bearing URLs out of analytics/logs.
6. Exercise sender failures, retries and recipient receipt before claiming that
   real email is enabled. Remove production Local Inbox links and local-only
   instructions; do not expose the capture viewer.

Preserve every existing account path:

| Journey | Required deployed behavior |
| --- | --- |
| Username-only registration | Account can sign in without falsely claiming a verified email. |
| Email-only / username + email registration | Actual recipient verifies before first sign-in; an accepted signup response does not start a session. |
| Username or email sign-in / sign-out | Existing authentication, throttling, session and password rules remain. |
| Resend verification | Neutral reply, bounded resend policy and valid public links; invalid/expired/reused links recover safely. |
| Add a first email | Confirmation enables a real recovery identity while retaining account/draft ownership. |
| Replace email | Current password required; old login remains active while pending; successful confirmation switches identity and signs sessions out as currently defined. |
| Change username | Existing current-password and uniqueness rules remain. |
| Change password | Current-password/confirmation policy remains; current session stays and other sessions are revoked. |
| Forgot/reset password | Only eligible verified real addresses receive recovery; neutral replies conceal eligibility; successful reset revokes sessions and obsolete requests. |

Keep existing one-hour verification/email-change lifetimes and document the
actual reset lifetime from the configured provider. Preserve one-time-use,
expired-link and concurrent-request behavior. No successful provider response
may itself verify an address, change a login or reset a password.

### D06 — Failure handling and delivery evidence

The current fire-and-forget file capture is insufficient for reliable public
mail. Use a small PostgreSQL outbox, or an equivalent justified durable mechanism,
for pending sends. Enqueue must follow the committed identity/token state;
failed transactions must not produce actionable mail for nonexistent changes.
Record the implementation's transaction/recovery boundary explicitly.

Dispatch must support a stable idempotency key, bounded exponential backoff,
timeouts and safe recovery when the provider may have accepted a request whose
response was lost. Check the provider's idempotency retention and never claim
exactly-once delivery. Coordinate claims/leases across old/new processes during
deploy, reclaim interrupted work and stop retrying expired/superseded tokens.
Rate-limit resends; permanent invalid-recipient or suppression failures are not
infinite retry jobs.

| Failure | Required user/data behavior | Operator behavior |
| --- | --- | --- |
| Wrong credential / unverified sender | No account-state shortcut; neutral response where eligibility is private. | Redacted configuration alert; repair configuration before retry. |
| Timeout, unknown response, 429 or 5xx | Request acceptance is not reported as delivered; existing account/login stays valid. | Retry with the same dispatch identity and bounded policy; respect provider limits. |
| Bounce or suppression | No false verification/delivery claim; safe resend/correction path. | Surface provider status without logging sensitive message contents. |
| Database/enqueue failure | Do not claim durable enqueue; retain account-neutral responses where required. | Error/queue-health signal with non-sensitive correlation IDs. |
| Expired/used/invalid token | No mutation; provide the appropriate new-request path. | Record category, not raw token or reset URL. |
| Restart during pending delivery | Pending work is recoverable without modifying account semantics. | Recover leases/jobs and avoid concurrent duplicate dispatch. |

Treat application acceptance, provider acceptance and observed recipient delivery
as separate evidence. Preserve the current neutral known/unknown-account behavior
even when mail fails. A password-reset failure cannot consume the token; an
email-change failure cannot overwrite the old address or revoke sessions early.

Restrict access to the outbox and define a short retention/cleanup policy for
recipients and sensitive links. Encrypt recoverable token material where stored
and keep keys separate from the DB. Prefer provider correlation IDs in logs.
If webhooks are used for delivery/bounce feedback, authenticate signatures on the
original payload, handle replay/duplicate events and exempt only that narrowly
authenticated route from browser Origin policy. Webhooks cannot verify accounts.

Keep HTTP liveness independent of a mail-provider outage. Define readiness for
DB/schema and required internal infrastructure; report queue/provider degradation
through restricted operational status and alerts. Production must not silently
report mail healthy because local capture worked, or repeatedly restart an
otherwise working API during a provider outage. Record any deliberate change
from the current mail-capture readiness semantics and regression-test local mode.

### D07 — Phone access over an external network

Inspect both temporary playtest and public fixed-version transports. Add explicit
deployment-origin configuration with HTTPS validation; retain loopback behavior
for supported local setups. Keep the origin separate from scanned capabilities,
and reject QR/links that attempt to choose an unapproved host. Preserve certificate
validation, payload bounds, content hashes, version identity and token expiry.

Replace the fixed local Origin assumption with the documented native-client
policy from D01. Do not remove browser CSRF protections globally. Build the actual
app for physical Android and iOS testing; document the final build-time setting
only after it exists. Android and iOS now default to `https://wanderfold.app`.
An explicit `--dart-define=SWAYBOUND_API_ORIGIN=https://YOUR_CANONICAL_HOST`
selects another hosted origin; local development must explicitly supply
`--dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000` (or its actual port).
See [mobile installation and testing](docs/DEPLOYED_MOBILE_TESTING.md). This
default reaches `main` only after merge. Scanned links cannot change the origin.
The native client sends this same canonical Origin header and retains the
existing route/capability restrictions; the server grants no global Origin exemption.

On a phone outside the backend's LAN, test QR and PIN, load the exact snapshot,
complete the actual game and confirm the matching receipt in Web. Also exercise
an Approved Version, offline completion and reconnection delivery. Record platform,
OS, build/commit, network, version/hash and result without publishing device IDs
or live capabilities. Synthetic HTTP reports and simulator runs are separate
protocol evidence, not replacements for these checks.

### D08 — Release gate, monitoring and handover

Start with intentional deployment of a reviewed exact commit. Preserve the
existing CI resource policy; add a focused release workflow with an explicit
need and budget review instead of enabling broad feature-branch deployments.
Full build, DB integration and relevant browser checks must gate release.
Neither a lightweight PR pass nor a skipped/docs-only check proves readiness.

Monitor liveness, readiness, error rate, latency, process memory, database
connections and mail queue age/failures. Verify log redaction for cookies,
passwords, tokens, PINs, full mail links and provider credentials. Run under a
non-root user and drain connections/dispatcher work on SIGTERM. Document secret
rotation consequences for existing sessions/PINs and pending encrypted mail.

Measure representative low and expected-demo concurrency before setting capacity
claims: login/hash work, account saves, public browsing and PIN resolution.
Record workload, duration, cold/warm startup, p95 API latency, 5xx/429 rates,
peak memory and Web first-play transfer. Expected rate-limit responses are not
outages; unexplained 5xx are failures. Agree measurable acceptance budgets before
the final run and attach results, including any plan upgrade.

## 6. Validation procedure

These commands already exist. Run them from the repository root with the pinned
toolchain, PostgreSQL test database and browser dependencies prepared. The
Node/Flutter wrappers documented by each app may be used to select the SDK.

```sh
npm ci
npm install-scripts ls
cd apps/mobile
flutter pub get --enforce-lockfile
cd ../..
npm run check
npm audit --audit-level=high
npm run test:desktop-playtest --workspace @journalocracy/web
npm run db:migrate:test --workspace @journalocracy/api
npm run test:integration --workspace @journalocracy/api
npm run test:responsive --workspace @journalocracy/web
npm run test:authorization --workspace @journalocracy/web
npm run test:project-navigation --workspace @journalocracy/web
git diff --check
```

The DB scripts enforce a dedicated loopback `swaybound_test` database. Prepare
`TEST_DATABASE_URL` privately; never weaken that guard to test production.
Install Chromium/WebKit when needed using the documented Playwright setup.
Review any prerequisite API build or test service setup in the application
READMEs and each browser harness before running it.

Additional existing focused browser journeys include:

- `node apps/web/scripts/identity-browser-check.mjs`
- `node apps/web/scripts/password-browser-check.mjs`
- `node apps/web/scripts/account-authoring-browser-check.mjs`
- `node apps/web/scripts/saved-versions-browser-check.mjs`
- `node apps/web/scripts/issue50-browser-journey.mjs`
- `node apps/web/scripts/issue50-performance.mjs`

These local harnesses may create/delete fixtures or depend on loopback listeners
and captured mail. Read their prerequisites and use isolated test resources;
they are not production smoke commands. Add narrowly scoped staging-safe checks
for the actual deployed origin and real-mail journeys.

When mobile transports change, also run in `apps/mobile`:

```sh
flutter analyze --no-pub
flutter test --no-pub
```

Record platform release-build commands and outcomes separately from physical
device acceptance. Before Flutter/Dart task actions, inspect the current project
skills as required by AGENTS.md. No toolchain upgrade is included in this plan.

Add focused failure tests for configuration, missing assets/API routing, trusted
proxies, cookie security, every mail category and retry/restart/concurrency,
callback allowlists, account neutrality and native transport validation. Retain
existing tests for ownership, conflicts, revocation and immutable identity.

## 7. Staging rollout, rollback and operator handover

1. Claim ownership and complete the prerequisite table; record the approved
   region, plan, cost and sender. Keep credentials out of the issue/guide.
2. Implement D01–D06 and a staging-safe acceptance harness; produce a clean image
   and passing exact-commit checks. Verify required migration tools in that image.
3. Create isolated staging application/DB resources, verify sender DNS, populate
   environment settings and set a health-check path using tested readiness.
4. Apply migrations through pre-deploy, start the compiled service and confirm
   schema readiness. Test database unavailability and a failing migration safely.
5. Exercise all real account/mail journeys in approved inboxes and Chromium/
   Safari, then the draft/version/play/publish/moderation journey with independent
   author/moderator accounts. Do not bypass normal verification to seed admins.
6. Complete D07 on physical Android/iOS using an external network. Verify persisted
   results and replay/retry boundaries against the exact deployed version.
7. Exercise restart/redeploy persistence, mail recovery, resource measurements,
   backup restore and application rollback in isolation; record actual outcomes.
8. Prepare separate production secrets/DB and repeat safe smoke checks on the
   reviewed release. Publish only non-sensitive URLs and instructions, with
   outstanding checks clearly marked. Follow normal PR review/delivery rules.

**Application rollback:** identify the last verified commit/image and database
compatibility before redeploying it. Disable unintended automatic redeployment
during the incident, preserve diagnostic evidence and monitor health afterward.
Do not rotate secrets as an incidental rollback step.

**Database recovery:** application rollback does not undo migrations. Prefer a
compatible forward correction; restore only against an explicit recovery plan.
Restore a backup to a separate database, validate identity/version integrity and
queue state, and plan traffic/connection cutover. Account for writes since the
recovery point and do not resend expired or already dispatched mail blindly.
Record data-loss window, recovery duration and the person authorizing cutover.

Handover includes account access ownership, billing alerts, DNS/sender ownership,
secret-store locations (not values), exact release/migration commands, service
URLs, health checks, monitor locations, backup/restore and rollback procedures,
moderator setup, provider failure/resend support and known limitations.

## 8. Acceptance record

The issue's acceptance checkboxes are authoritative completion items. Use this matrix
to organize evidence; add links only after the corresponding check is run.
Store sanitized evidence under a dated directory in `docs/evidence/` when
implementation begins. Do not create a passing record from a plan or checkbox.

| ID | Required evidence | Initial result |
| --- | --- | --- |
| D01 | Config rejection/acceptance, HTTPS cookies, Origin/Host/proxy forgery and separate-client throttling. | Not run in production. |
| D02 | Direct route refresh, API/static 404s, Play here/assets and old-tab redeploy/cache behavior. | Not run. |
| D03 | Clean build/image/start, dependency/migration availability and secret exclusion. | Not run. |
| D04 | Migrations/TLS/pool, failure gate, restart/redeploy persistence and isolated restore with measured RPO/RTO. | Not run. |
| D05 | Authorized recipient receipt and completion for all account paths, including first-email binding and replacement. | Not run. |
| D06 | Neutral replies; malformed/expired/used links; provider failures, retries, bounce/suppression, restart/concurrent dispatch and redacted monitoring. | Not run. |
| D07 | Physical Android/iOS external-network QR/PIN, exact gameplay receipt and public-version offline/retry delivery. | Not run. |
| D08 | Full journey, cross-account/self-review rejection, exact-commit release gate, measured capacity, rollback drill and complete handover. | Not run. |

Each record needs source SHA/image digest, environment/region, timestamp,
browser/device/build versions, command or manual steps, expected and actual
results, limitations and evidence location. Redact recipients and all live
credentials/tokens. A failed or unavailable required check remains incomplete.

## 9. Boundaries and source references

This issue does not replace frameworks/auth/storage, add game/editor mechanics,
rewrite shared physics, import production user data, publish to app stores or
perform a general README/wiki overhaul. Preserve local development, current
mobile gameplay, account entry points and canonical domain behavior.

Repository sources:

- [API README](apps/api/README.md), [Web README](apps/web/README.md), [Mobile README](apps/mobile/README.md).
- [Local backend design](docs/SWAYBOUND_LOCAL_BACKEND.md) and [playtest protocol](docs/SWAYBOUND_PLAYTEST_PROTOCOL.md).
- [Foundation maintenance](docs/FOUNDATION_MAINTENANCE_NOTES.md), [Issue tracker conventions](docs/agents/issue-tracker.md), [first-release MVP](docs/FIRST_RELEASE_MVP.md).

Provider references checked during planning; recheck details during implementation:

- [Render Docker/multi-stage builds](https://render.com/docs/docker).
- [Render release steps and pre-deploy commands](https://render.com/docs/deploys).
- [Render port binding](https://render.com/docs/web-services).
- [Render PostgreSQL connectivity/TLS](https://render.com/docs/postgresql-creating-connecting).
- [Render regions](https://render.com/docs/regions), [compute plans](https://render.com/docs/compute-plans), [free limitations](https://render.com/docs/free).
- [Better Auth cookies](https://better-auth.com/docs/concepts/cookies).
- [Resend verified domains](https://resend.com/docs/dashboard/domains/introduction) and [send-email API](https://resend.com/docs/api-reference/emails/send-email).
- [Dart JavaScript compilation](https://dart.dev/tools/dart-compile#js).

## 10. Implementation checkpoint — 3 October 2026

This is a local working-tree checkpoint on `feat/105-public-deployment`, based
on the audited commit above. It is not a merged release or a deployed service.
The owner additionally requires **all existing features to remain usable**.
The issue records that requirement as a release gate; deployment is not a reason
to accept a known regression.

### Implemented locally

- Production-only HTTPS/same-origin validation, `0.0.0.0` binding, explicit DB
  TLS configuration, independent secrets and a CIDR-based proxy allowlist.
  An empty allowlist deliberately ignores forwarded IP headers. Real Render
  ingress attribution is still a release blocker until verified; do not guess
  a broad private range or use `trustProxy: true` to make throttling work.
- Fastify serves the compiled Web directory with a bounded page fallback.
  Unknown API/asset URLs remain JSON 404s. HTML/public artwork revalidate;
  Vite assets and the content-hashed shared Dart runtime are immutable.
  Edge compression, old-tab behavior after an actual redeploy and transfer
  measurements still need cloud evidence.
- [Dockerfile](Dockerfile), [.dockerignore](.dockerignore),
  [render.yaml](render.yaml), [.env.production.example](.env.production.example)
  and [runtime migration config](deploy/prisma.config.ts) are prepared. The
  Flutter release tag was checked against its pinned Git commit. Prisma CLI is
  a runtime dependency so a pruned image can execute the separate pre-deploy
  migration. No container engine is installed here, so image execution remains
  unverified. A clean proposed-source export did install and build successfully.
- Resend HTTPS delivery uses an encrypted PostgreSQL outbox. Local development
  still uses file capture. All registration/login/account/recovery entries are
  retained. Production UI removes the local inbox and its local-only guidance.
- Mobile reads `SWAYBOUND_API_ORIGIN` at build time for both transports and
  fixed-version links. HTTPS is required for hosted configuration. QR/PIN
  credentials cannot supply a transport origin. Certificate validation,
  redirect rejection, payload limits, hashes and result queues remain active.
  Android's main manifest now includes Internet permission for release builds.
- A manual [Release checks](.github/workflows/release-check.yml) workflow covers
  full Node/Flutter checks, DB integration, Chromium/WebKit journeys and an image
  build/migration-CLI check. It does not deploy. Tests and the image build use
  separate runners to avoid exhausting disk space with two Flutter SDKs and
  browser/test assets. Both jobs must pass on the same exact commit before
  deployment. Render auto-deploys remain off in the template.
- Fastify was patched from 5.12.1 to 5.12.5 and affected transitive dependencies
  were updated within their existing ranges. The lockfile audit reports zero
  known vulnerabilities. No Flutter, Dart, Node or npm upgrade was made.

### Mail operation and recovery contract

`MAIL_ENCRYPTION_KEY` is an independently generated 32-byte base64url key.
AES-256-GCM binds each encrypted message to its job UUID. The encrypted envelope
includes the sender, recipient, subject and token-bearing text so retries retain
exactly the same request body even if the configured sender changes.

Enqueue follows the existing identity/token transaction and request completion
waits for persistence. The identity transaction and outbox insert are **not one
atomic transaction**: a crash or DB failure between them can require a resend.
Account-neutral responses remain neutral in that case, with a redacted failure
log. No address becomes verified and no session is created because mail was
accepted. Existing token validation remains authoritative at link use.

The dispatcher runs a batch of at most five jobs every five seconds, using
`FOR UPDATE SKIP LOCKED`, 60-second leases and a 10-second HTTP timeout. A failed
transient request retries after 10, 40, 160, 600 and 600 seconds, for at most six
attempts; 408/409/429/5xx and ambiguous network failures are retryable. Other
provider failures are terminal. Each attempt reuses the job UUID as Resend's
idempotency key. The 45-minute queue lifetime stays within the provider's
24-hour idempotency window and the one-hour authentication-link lifetime.
Verification, pending-email and recovery state is rechecked before dispatch;
obsolete or expired links are discarded. A concurrent account change after
that check is still rejected by the existing link-consumption checks.

Terminal jobs clear the encrypted payload immediately. Redacted metadata is
removed after seven days. The internal `sent` state means **provider accepted**,
not recipient receipt. No delivery webhook is configured: operators must check
Resend's delivery/bounce/suppression dashboard and record actual recipient
receipt during acceptance. A bounce cannot verify an account. Repair a sender
or recipient issue, then use the existing verification/recovery request UI;
do not replay expired jobs or paste reset links into an issue.

`/api/v1/health` is liveness. Production `/api/v1/ready` requires the DB and
reports observed mail degradation without returning 503 solely because Resend
is unavailable. This process-level signal is not proof of delivery and can
reset on restart. Monitor persisted pending/failed counts and oldest queue age
in addition to logs; never select `payload` for routine diagnostics. For example:

```sql
SELECT state, last_code, count(*) AS jobs, min(created_at) AS oldest
FROM mail_outbox GROUP BY state, last_code;
```

Rotating the encryption key without draining or explicitly retiring pending
jobs prevents decryption of those jobs. Preserve the old key while draining,
or document the deliberate discard and ask affected testers to request new
links. Auth/PIN key rotation also invalidates their corresponding credentials;
do not rotate them incidentally while rolling back an application image.

### Regression gates for every existing area

| Area | Automated coverage at this checkpoint | Remaining release evidence |
| --- | --- | --- |
| Editor tools, import/export, map/resource limits, undo/redo, recovery, conflicts and navigation | Full Web/contracts suites, Chromium/WebKit journey, saved-version and navigation checks. | Repeat representative operations against the deployed build with existing data. |
| Drafts, Saved Versions, archive/restore, ownership and session changes | API integration and browser version/account/authorization checks. | Restart/redeploy persistence and rollback with the managed DB. |
| All account entries, verification, username/email/password changes and recovery | Existing browser identity journey plus production-mail adapter integration using a fake provider. | Authorized real inboxes, production HTTPS cookies, failure recovery and sender delivery. |
| Browser Play here and shared mechanics | Dart engine/compiled bridge checks; actual production bundle renders in Chromium/WebKit. | First-play transfer, cloud caching/redeploy and performance measurements. |
| Editor snapshot -> phone -> result | API snapshot/receipt tests and Flutter transport/gameplay/result-queue tests; browser journey uses explicitly synthetic reports. | Actual Android and iOS QR and PIN, external network, exact snapshot/hash, real gameplay and Web receipt. |
| Community/public versions, publishing, independent moderation and reports | Full API suite, browser journey/role tests and Flutter public-play tests. | Hosted independent author/moderator journey and real-device offline/reconnect receipt. |
| Existing campaign, progress/checkpoints, settings/accessibility, guides and sensor gameplay | Full Flutter analyze/test suite. No game physics or campaign data changes. | Physical sensor/permission/background behavior and save compatibility on both platforms. |

The local results and screenshots are recorded in
[deployment evidence](docs/evidence/2026-10-03-deployment/README.md). A test pass
is not a blanket guarantee that every hardware/browser/network condition has
been covered. Any new reproducible regression blocks release until fixed.

### Owner account and billing gate — do this next

This records the original setup sequence. See the current checkpoint below for
completed owner actions; do not repeat account creation or domain purchase.

Source preparation can proceed without Docker Desktop or Podman. Applying the
hosting template now requires the owner's account access and spending choices,
so execution stops here before creating cloud resources.

1. Sign up/sign in to [Render](https://dashboard.render.com/) using an account
   the project owner controls. Connect GitHub and authorize only this repository
   where possible. If the organization requires GitHub App approval, obtain it
   from the organization owner. Do not click **Deploy Blueprint** yet.
2. Review one staging service `0.5c-512mb` and one PostgreSQL 16 instance
   `0.1c-256mb`, with **1 GB** database storage, both in **Singapore** as the
   initial candidate. This is a starting point for measurement, not a capacity
   or latency guarantee. The planning estimate is **US$13/month for compute**
   plus storage, tax and any usage overages; the dashboard's current total is
   authoritative. Keep optional autoscaling and automatic deploys off. A second
   production environment has separate charges. The owner chooses the payment
   method and confirms the budget; no payment details belong in the repository.
3. Sign up/sign in to [Resend](https://resend.com/signup), choose **Transactional
   Email / Free** initially: the checked plan provides 3,000 emails/month with
   a 100/day limit. That is suitable for initial controlled acceptance. Upgrade
   only after reviewing actual volume; do not enable paid overages by default.
4. Supply a domain whose DNS you control. Prefer an existing domain and a sender
   subdomain such as `mail.your-domain.example`. In Resend **Domains**, add it,
   then publish exactly the provider's SPF/DKIM records in its DNS console and
   verify them. Record a DMARC policy without replacing unrelated DNS/MX entries.
   `onrender.com` is not your sending domain. If no owned domain is available,
   stop for the owner to choose and purchase one before configuring mail.
5. After verification, create a sending-only API key scoped to that domain.
   Store it in the hosting secret store when setup resumes; do not paste it,
   account passwords or card details into chat. Tell the task only which
   accounts are ready, the approved plan/budget, and the public sender domain.

After the owner finishes this gate: publish/review the feature branch through
the normal repository workflow, run the full release check for the exact commit,
validate the image, then provision isolated staging and continue sections 5–8.
Do not mark #105 complete until real receipt/device/persistence/recovery and
all-feature regression evidence is present.

### Wanderfold provider setup checkpoint — 3 October 2026

The owner selected `wanderfold` as the deployment service name and purchased
`wanderfold.app` through Cloudflare. The owner also selected `wanderfold` as the
production PostgreSQL database name before creation. Deployment resource names
and public configuration change; the repository name, database schema, local
`swaybound` and `swaybound_test` databases, mobile save identifiers and existing
gameplay behavior remain unchanged.

| Item | Selected value and verified boundary |
| --- | --- |
| Render project | Owner-created `COMPSCI734 Project`; the current creation form is in its default `Production` environment. This label is not release acceptance. |
| GitHub source | `feat/105-public-deployment` is pushed; implementation commit `59df17b`. The refreshed Render form recognizes this branch and its root `Dockerfile`. |
| Web service | `wanderfold`, Docker, Singapore, `0.5c-512mb` at the owner-selected US$7/month. Creation has not been submitted. |
| Database | Created `wanderfold-db`, database name `wanderfold`, PostgreSQL 16, Singapore, `0.1c-256mb`, 1 GB; dashboard status is Available. The owner approved the US$6/month compute plan; storage is US$0.30/month, US$6.30/month total before other charges. Actual plan/storage were checked after creation. |
| Database network | This database's inbound IP allow list is empty; the dashboard confirms external traffic is not allowed. Same-region Render internal connections remain the intended application path. Workspace and environment rules were not changed. |
| Canonical application origin | Planned `https://wanderfold.app`, shared by Web/API/auth. It is not live or HTTPS-verified yet. |
| DNS | Cloudflare registration is Active. The owner approved the four records below; all four are published and their public DNS answers match the expected values. No pre-existing records were replaced. |
| Sending domain | `mail.wanderfold.app` added to Resend in Tokyo (`ap-northeast-1`); verification was submitted, and the dashboard still reports Pending at this checkpoint. |
| Sender | Planned `no-reply@mail.wanderfold.app`; no real transactional mail has been sent. |
| Credentials | No production API key, auth/PIN/encryption secret or database credential has been added to Git or this guide. |

The unsubmitted Render creation form has the seven non-secret settings
`NODE_ENV`, `HOST`, `BETTER_AUTH_URL`, `WEB_ORIGIN`, `MAIL_TRANSPORT`, `MAIL_FROM`
and `PLAYTEST_RESOLVE_LIMIT` prepared, along with health and pre-deploy commands,
the deployment branch, root `Dockerfile`, build context `.` and auto-deploy Off.
Browser form state is not a provisioned service; use the checked-in template as
the durable source if that tab is lost. Database/secret values are still absent.

Resend generated the following public DNS requirements for the selected domain.
Copy the exact current DKIM public key from its dashboard; do not substitute an
API key or a different domain's record. Both CNAMEs must be DNS only with Auto
TTL. The receiving feature remains disabled.

| Type | Name relative to `wanderfold.app` | Content |
| --- | --- | --- |
| TXT | `resend._domainkey.mail` | Exact `p=...` public key generated by Resend for this domain. |
| CNAME | `rsend.mail` | `rsend-apne1.forge.rmta.net` |
| CNAME | `send.mail` | `send.forge.rmta.net` |
| TXT | `_dmarc` | `v=DMARC1; p=none;` (initial non-enforcing policy; no aggregate report destination is configured). |

After the owner's explicit confirmation, all four records were published with
Auto TTL and the CNAMEs set to DNS only. Public `dig +short` queries for the DKIM
TXT, both CNAMEs and the DMARC TXT returned the expected values (exit 0). Resend's
verification request is accepted but its dashboard still reports Pending; wait
for Verified before treating the sender as ready. A verified domain does not
establish recipient delivery or successful account acceptance. Receiving remains
disabled, and no custom tracking domain has been configured.

The Resend sending region is independent of the Render application/database
region. Tokyo was retained from the domain creation form; Render remains
Singapore. Resend currently offers North Virginia, Ireland, Sao Paulo and Tokyo,
not Singapore. Its [region documentation](https://resend.com/docs/dashboard/domains/regions)
requires deleting and re-adding a domain, selecting the new region and updating
DNS to change regions. Plan any later change as a mail migration with a potential
sending interruption; do not delete the live sender casually.

For website DNS, wait for the exact Render-assigned hostname and custom-domain
instructions. Add `wanderfold.app` and its `www` alias to the service, then create
the provider-specified records; do not point DNS at a guessed
`wanderfold.onrender.com` hostname. Verify the canonical HTTPS certificate before
testing cookies or generating account links. Keep this setup isolated from any
other existing Render services. Any separate staging deployment must use its own
origin, DB and secrets.

Database availability confirms provisioning only. No application connection,
migration, production data import, backup/restore drill or Web deployment was
performed during this database-name change. Local development/test databases and
their scripts remain unchanged.

Next prerequisites: obtain normal branch review, validate the image, configure
and verify the database connection/migrations, wait for Resend domain verification,
create a sending-only
Resend key restricted to `mail.wanderfold.app`, and place independent secrets in
the service environment. Configure health `/api/v1/ready`, the documented separate
Prisma pre-deploy migration and auto-deploy Off before the first intentional deploy.
Full existing-function regression gates remain mandatory.

### Local container and credential checkpoint — 3 October 2026

- The owner installed and signed in to Docker Desktop 4.93.0; Engine 29.8.1 is
  available. The application image was built for `linux/amd64`, using a clean
  archive of `268f3c9` plus the Dockerfile correction described below.
- The first image build exposed a missing local Pub dependency:
  `packages/swaybound_sensors`. Dockerfile now copies that tracked package before
  `flutter pub get --enforce-lockfile`. No Dart source, dependency version or
  lockfile was changed. The corrected image builds API, Web and the existing
  content-hashed shared Dart runtime successfully.
- Runtime image: `sha256:202b8c619cb5c1ce896c94c77d692838661a360c9b77a5e0405ddbed87a29a03`,
  approximately 305 MB, Linux amd64, user `node` (UID 1000). Flutter is absent
  from the runtime stage. Inspection found no local `.env`, `.local`, `.key`,
  `.pem` or Git files under the application tree outside dependencies. No live
  provider credential was supplied during build or local tests.
- Prisma CLI 7.10.0 runs in the final image. All seven committed migrations
  applied to a disposable PostgreSQL 16 container over TLS. Tests reproduced
  the pinned driver's self-signed-certificate rejection with bare
  `sslmode=require`, then verified TLSv1.3 with
  `sslmode=require&uselibpqcompat=true`. Explicit `verify-full` also passed when
  given the local test CA. The production example now documents the precise
  Render-internal setting and its private-network trust boundary.
- A 512 MB / 0.5 CPU app container and separate 256 MB / 0.1 CPU database passed
  readiness, static/deep routes, JSON 404s, Host rejection, username registration
  and sign-in, Secure/HttpOnly/SameSite cookie attributes, draft save/conflict,
  Saved Version capture, PIN/QR fixed snapshots and idempotent synthetic result
  receipt. Account/session, revision-two draft, Saved Version and snapshot/result
  survived an app-container restart. These are local protocol checks, not a
  capacity guarantee, real mail, cloud TLS or a physical-phone playthrough.
- Resend now reports `mail.wanderfold.app` **verified**. The owner's
  `wanderfold-production` key has Sending access restricted to that domain. The
  owner entered it directly into the unsubmitted Render Web form. Its value is
  excluded from this guide, source, screenshots and local test configuration.
- Fresh serial regression passed all 356 Web, 16 API unit, 63 contract and
  seven local-service tests, plus art, lint and typechecking. The full-check
  invocation then stopped on sandbox access to the Dart cache; the separate
  complete build passed with that access. Default-concurrency Web timeouts
  remain recorded in the evidence; no timeout or assertion was relaxed.
- The restored Web form selects the deployment branch, Docker, Singapore,
  US$7/month, health `/api/v1/ready`, the separate Prisma pre-deploy command and
  auto-deploy Off. Database credentials and three independent application keys
  still need to be stored before submission. No Web deploy has been submitted.

Local container evidence and exact executed command summaries are recorded in
[the deployment evidence](docs/evidence/2026-10-03-deployment/README.md#local-linux-container-check).
Public ingress/client-IP attribution, live database connection, actual delivery,
browser/device acceptance and cloud persistence/recovery remain release gates.

### First cloud deploy checkpoint — 3 October 2026

- The owner explicitly approved saving configuration and the first deployment.
  The Singapore `wanderfold` Web Service was created on the approved US$7/month
  plan, from `a6fe798`. Its assigned hostname is `wanderfold.onrender.com`.
  All required environment values are saved, with independent auth/PIN/mail
  keys. Auto-deploy remains Off. No credential values are recorded here.
- Render custom domains `wanderfold.app` and `www.wanderfold.app` were added;
  `www` redirects to the root. Cloudflare has DNS-only, Auto-TTL CNAME records
  for `@` and `www`, both targeting the actual assigned Render hostname. Public
  DNS queries returned the apex A answers and the expected `www` CNAME. The
  four existing sender records remain intact. Render issued the apex TLS
  certificate; `www` verification was still pending at this checkpoint.
- The first build failed while Flutter extracted its official Gradle wrapper:
  GNU tar could not restore archive UID 397546 / GID 5000 inside the build user
  namespace. No application process or database migration ran in that attempt.
  Dockerfile now scopes `TAR_OPTIONS=--no-same-owner` to locked Pub/cache setup.
  Runtime ownership remains explicitly `node`; no app source or lockfile changes.
- A disposable Linux container with `CAP_CHOWN` removed reproduced failure
  restoring those IDs. Extraction with the new option passed, preserving file
  content and the extracting user's ownership. The next actual Render build is
  required to validate the provider-specific correction.

### First live candidate — 3 October 2026, 19:54 NZDT

- Render successfully built and deployed `e414475` after the archive-owner
  correction. Auto-deploy remains Off. The canonical origin is
  **https://wanderfold.app**; **https://www.wanderfold.app** redirects to it.
  Both custom domains are Verified with Certificate Issued. HTTP also redirects
  to HTTPS. Browser and command-line checks used normal certificate validation.
- The separate Prisma pre-deploy command completed. A read-only query from the
  actual application container confirmed all seven `_prisma_migrations` entries
  completed and the database connection used TLSv1.3 (`ssl=true`). No public DB
  inbound access was enabled. This verifies connectivity, not backup recovery.
- Public `/api/v1/health` and `/api/v1/ready` returned 200. Root, `/account` and
  `/learn` returned HTML with `no-cache`; missing API/asset/environment paths
  returned JSON 404 with `no-store`. Unauthenticated draft reads returned 401,
  including probes carrying foreign Origin/forwarded headers. Those probes do
  not establish authenticated CSRF or independent-client rate-limit behavior.
- The deployed shared runtime `desktop-runtime-cdd1cb7091c3b898.js` returned
  200, 208,921 bytes and `public, max-age=31536000, immutable`. This is an asset
  check, not a real gameplay completion or a full first-play transfer budget.
- The full `lib/main.dart` iPhone profile build with
  `--dart-define=SWAYBOUND_API_ORIGIN=https://wanderfold.app` passed using the
  owner's existing local signing identity. It was installed over the existing
  `nz.ac.auckland.cs734.swaybound` app through `devicectl`, with no uninstall or
  data-clear operation. No campaign save or device gameplay result is inferred
  from installation. Signing identity and device identifiers stay private.
  The connected device reported iOS 26.6.1 (23G83).
- The owner was handed the public registration page to create, verify and sign
  in to their account, as requested at account-creation gates. The two authorized
  real inboxes are kept out of public records. Actual registration delivery,
  email replacement/recovery, authenticated browser/editor journeys and iPhone
  external-network QR/PIN play/results remain pending. Android physical evidence
  is also unavailable. The readiness mail flag reports worker health only.
- Ingress/client-IP attribution, authenticated cookie/authorization checks,
  cloud restart/redeploy persistence, restore/rollback, measured capacity and
  the remaining all-feature regression matrix are still release gates. Keep
  issue #105 and PR #110 open; do not equate a live service with acceptance.

### Owner feedback and main-branch release plan — 3 October 2026

- The owner reports completing registration, clicking the verification email
  link and successfully using Phone playtest on iPhone. The acceptance feedback
  is recorded in [DEPLOYMENT_ISSUES.md](DEPLOYMENT_ISSUES.md). Phone success is
  user-reported manual evidence, not proof of every QR/PIN, network, receipt or
  other-feature subcase.
- The owner requires Android and iOS installed from `main` to use the deployed
  public API. This branch changes the shared build configuration to default to
  `https://wanderfold.app`, with an explicit loopback development override.
  This is a deliberate public, non-secret default at one configuration boundary;
  deployment overrides remain available. It supersedes the earlier default-to-
  loopback setup. Existing installations require rebuilding/reinstalling to
  change a previously compiled endpoint. Offline campaign data is independent.
- Render was rechecked: linked branch `feat/105-public-deployment`, live source
  `e414475`, Auto-Deploy **Off**. No provider settings were changed. The local
  `render.yaml` now explicitly names `main` for the post-merge configuration;
  editing that file does not update this manually created service.
- PR #110 was initially kept as a draft at the owner's request. On 4 October,
  the owner authorized committing/pushing the pending changes, updating that
  existing PR with the exact repository template and `Related to #105`, and
  marking it Ready for review. Remaining live acceptance is deferred; this
  authorization does not include merging or changing the Render deployment.

#### Cut over Render only after the deployment changes are merged

1. Finish the agreed pre-merge checks and normal independent review. Keep the
   owner's deferred Android tests explicit, including final main installation
   after merge. Merge through the repository's PR process when the owner is
   ready; overall release acceptance remains open until the remaining tests pass.
2. Record the new `main` HEAD SHA. Run `CI checks` and the manual **Release
   checks** workflow on that exact main revision. Require actual full-check
   success, including both `Full release checks` and `Release image checks`;
   a draft skip or docs-only check is insufficient. If main advances,
   validate the newer revision before choosing **Deploy latest commit**.
3. In the existing Render service, keep Auto-Deploy **Off**, change **Branch**
   to `main`, and build/deploy the verified latest main revision. Preserve the
   database, secrets, custom domains, paid plans, Docker paths, migration command
   and readiness path. Do not create replacement services or databases.
4. Confirm the Render live commit equals the recorded main SHA. Recheck HTTPS,
   health/readiness, existing accounts/drafts/versions, Web editor and phone
   snapshot/result flow. Rebuild Android and iOS from that same revision without
   an API override and verify their connection to the public service.
5. Future deployment can use Render's **After CI Checks Pass** once the required
   release checks are automatically registered on every deployable main commit.
   The current full release workflow is manual, so that provider setting alone
   would not enforce it. Keep manual deployment until this gap is addressed.
   Render also treats `neutral` and `skipped` checks as passed; do not use those
   as full-release evidence. See the [Render deployment documentation](https://render.com/docs/deploys#integrating-with-ci).

#### Remaining acceptance work

- Real mail: the owner reports password recovery, resend, email replacement and
  sign-in with the replacement address passed. Live Web inspection confirmed
  the replacement address is verified and the existing drafts, fixed version
  and phone result remain accessible. First-email binding also passed: the
  owner received and confirmed the email, then signed in using that address.
  Live inspection confirmed the separate pending state before confirmation,
  loss of authenticated browser access afterward, and the final verified email
  with the same username, project URL, revision 4 and painted content retained.
  Reusing that consumed first-email confirmation link returned HTTP 400 with
  `INVALID_EMAIL_TOKEN`; the signed-in account remained verified and accessible.
  Other live expired/reused-link cases remain open. Isolated provider
  failure/retry tests passed, including an actual automatic retry and timeout;
  this does not establish real-provider outage or inbox delivery behavior.
  Retain separate evidence for each account entry and verified sign-in.
- Feature regression: the full Web editor, saved drafts/versions, browser player,
  publication/community, independent moderation and retained account entries;
  ordinary mobile campaign, settings, progress and device interactions.
  Live username-only registration/sign-in and a second author's own-stage
  create, brush edit, undo/redo, save, archive, restore and reopen passed.
  The second account's empty initial collection and rejection of both primary
  account project links were confirmed. This is scoped UI evidence, not a
  complete cross-account API or editor regression pass.
  Live Saved Version capture, incomplete-map play rejection, restore
  cancellation, backup-before-restore and independent duplication also passed.
  The second author's profile was saved and a playable fixture's revision 3
  submitted as pending version 1. The owner subsequently requested and
  confirmed permanent deletion of that test account and all its content;
  cleanup passed guarded transaction and independent read-only checks.
  These test observations are historical; the pending review fixture is gone.
  The primary owner is now the sole production administrator: the authorized `ADMIN_USER_IDS`
  change was deployed with the existing build and verified in the new runtime.
  After the owner signed in, the live UI showed Administrator and the Review
  table loaded its empty Pending submissions queue. The owner subsequently
  resumed full moderation acceptance and created a new ordinary author account.
  Its two dedicated test stages were submitted for review. Author withdrawal and
  resubmission passed, the original withdrawn record was retained, and a later
  draft edit left the pending snapshot identity/hash unchanged. Ordinary-author
  moderation access was denied and the anonymous community list stayed empty.
  The primary administrator approved the first fixed version and rejected the
  second stage's version 2 with a retained reason. Empty and four-character
  rejection reasons kept Reject disabled. Moderator blocking made the approved
  public URL unavailable, and removing the block restored the same version.
  After sign-out, anonymous access retained the original title, description,
  snapshot ID and SHA-256 despite the newer Working Draft. A dedicated primary
  account copy confirmed that self-review and self-block controls were disabled;
  its submission was then withdrawn and the copy archived. The two original
  primary drafts remained at revisions 3 and 2. The primary public byline was
  saved as `rione1`, with an empty bio, to enable that test submission.
  These are live UI checks, not direct HTTP write-denial tests. The test author
  subsequently received the rejection reason, submitted a corrected description
  as version 3, and retained rejected version 2 and withdrawn version 1. The
  previously approved stage also received a pending version 2 from draft revision
  3; its approved version 1 stayed public until deliberately hidden. Author hide
  and restore both passed. One explicitly labelled QA report remained visible
  after hiding; an exact repeat retained one report, while different duplicate
  content was rejected without replacing the original. The anonymous community
  list was empty after the stage was hidden again. The primary administrator
  then approved both new candidates. The hidden stage stayed hidden after
  approval and after a report-driven block/unblock cycle; both its version 1
  and version 2 public URLs remained unavailable. The other stage's corrected
  version 3 became anonymously accessible. Report reason validation passed,
  and Resolve: action taken stayed disabled until the publication was blocked.
  The resolved report left the open queue; its reported version 1 still matched
  the original snapshot/hash despite version 2 approval. The author then
  received the exact retained action-taken response, restored the publication,
  and verified public version 2 against its original snapshot ID/hash. Both
  approved versions remained in author history. The owner paused the remaining
  tests before the final public version 1 comparison and report-dismissal path.
  Those checks and remaining conflict/write boundaries stay unverified. The QA
  publication is currently public, without an author hide or moderator block.
- Device evidence: the Android public-API build has passed. Per the owner's
  requested sequence, defer Android installation/launch and physical playtest
  until the PR is submitted and its checks pass; verify the final main-built app
  after merge. PR preparation was separately authorized on 4 October. Retain the
  iPhone report and fill any unrecorded QR/PIN, fixed-version, external-network,
  offline/retry and Web-receipt checks.
- Operations: the 3 October Render restart retained the signed-in account,
  test draft, fixed Saved Version and existing phone result; a subsequent save
  succeeded. A logical DB export was generated, but its automatic download was
  blocked by Chrome; the owner also could not download it and explicitly
  deferred the restore drill. This remains unverified. The live session cookie's
  Secure, HttpOnly and SameSite=Lax attributes were confirmed in Chrome DevTools.
  The administrator configuration deploy also retained the primary account's
  two draft revisions, fixed version and unchanged phone snapshot/result hashes.
  Render reported `Deploy succeeded | Live`, and readiness returned HTTP 200.
  Verify Render ingress/client-IP attribution, the remaining cross-account API
  and write boundaries, authenticated foreign-Origin behavior, independent
  review, code-update deployment, backup restore,
  rollback, alert delivery and measured capacity.
- Release: run checks on the final merged revision, then perform the Render
  main-branch cutover above. The service being live does not close issue #105.

#### Validation of the public mobile default

`flutter analyze --no-pub` passed; `flutter test --no-pub` passed 985 tests with
three existing skips. The focused transport/public-play suite passed 86 tests.
A clean proposed-source export passed locked Pub resolution and all three
configuration variants (default public, explicit loopback and alternate HTTPS),
with nine focused tests per variant. Android Release APK and unsigned iOS
Profile builds passed without an API override. Neither was installed during
this follow-up. These are build and regression results, not an additional
physical-device acceptance claim. Exact commands and limits are in the
[dated evidence](docs/evidence/2026-10-03-deployment/README.md#public-mobile-default-and-planned-main-branch-cutover).

### How to test mail failures and operations

The owner reported password recovery and resend passed on 3 October 2026.
Provider failure/retry and operational drills remain separate checks. The
[executed follow-up](docs/evidence/2026-10-03-deployment/README.md#supervised-mail-fault-and-live-restart-acceptance)
records the isolated fault tests, live restart and generated backup. The
procedures below also include work that is still pending; they are not a claim
that every scenario ran against Render.

#### Mail failure/retry: isolated tests first

The failure must occur between the backend and the mail provider. Taking the
browser offline only tests browser-to-API connectivity. Changing the production
Resend key is also unsuitable: 401/403 failures are terminal in this adapter,
not a temporary outage, and would interrupt normal account mail.

The existing [deployment mail integration test](apps/api/test/integration/deployment-mail.test.ts)
injects a fake provider and uses the dedicated loopback `swaybound_test` DB.
It tests a lost provider acknowledgement, durable pending state, reconstruction
of the dispatcher, concurrent workers sharing one job, identical idempotency
key/body on retry, successful acceptance, permanent 403 failure and expired or
obsolete links. Its next-attempt timestamp is advanced in the test DB; it does
not establish real wall-clock backoff or a full cloud-process restart.

With local dependencies and the isolated PostgreSQL cluster ready, run from the
repository root using the pinned Node/npm environment:

```sh
npm run test --workspace @journalocracy/api -- test/resend.test.ts
npm run db:migrate:test --workspace @journalocracy/api
npm run test:integration --workspace @journalocracy/api -- test/integration/deployment-mail.test.ts
```

These commands are for the existing loopback test database only. The integration
wrapper rejects remote DB hosts or a DB name other than `swaybound_test`. Do not
replace its URL with the production database URL. The fake provider uses a
fictional key and sends no real messages.

For extended fault acceptance, use an isolated dispatcher/provider harness:

| Scenario | Pass condition |
| --- | --- |
| First request times out or returns 503, then provider recovers | One persisted job remains pending, is retried without another user click and becomes provider-accepted; all attempts retain the same idempotency key/body. |
| Actual timed retries | Observe scheduled delays of 10, 40, 160, 600 and 600 seconds, with five-second polling and request time accounted for; at most six total attempts. The queue expires after 45 minutes. |
| Provider returns 429 | Job remains retryable and bounded; observe the current schedule. Respecting a provider-specific Retry-After value is not asserted by the current tests. |
| Worker stops with a pending job | Restart against the same isolated DB/key and recover the job after any outstanding 60-second lease expires; do not duplicate provider acceptance. |
| Permanent 401/403 or invalid recipient response | Job reaches failed, does not retry forever and clears its encrypted payload; no account becomes verified or changes identity because delivery failed. |
| Verification/recovery link becomes expired or obsolete | Do not send or activate that obsolete link; a fresh eligible request is needed. |

Observe only job ID, state, attempt count, next-attempt time and redacted error
code. Do not print recipients, encrypted payloads, tokens, passwords or keys.
`sent` means the provider accepted the request, not that the recipient read or
received it. Current code has no delivery webhook. Resend's
[official delivery-event test addresses](https://resend.com/docs/dashboard/emails/send-test-emails)
can separately test bounce/suppression with non-sensitive test content; a bounce
is not proof of an HTTP transport retry, and real account links must not be
sent to provider test addresses.

#### Operational acceptance

| Check | Procedure and pass condition |
| --- | --- |
| HTTPS and health | Open `https://wanderfold.app/api/v1/health` and `/api/v1/ready`; expect 200, valid TLS and the documented status. HTTP and www redirect to the canonical HTTPS origin. Mail readiness is not proof of recipient delivery. |
| Cookies and authorization | Inspect a signed-in session cookie for Secure, HttpOnly and SameSite=Lax. With two owner-controlled accounts in separate browser profiles, verify private drafts/versions are owner-only; signed-out requests cannot read private data and foreign-Origin mutations are rejected. Keep cookie values private. |
| Client IP and rate limits | First establish Render's trusted ingress boundary. Then use two controlled network origins, such as Wi-Fi and cellular, and a bounded test to verify independent limits and that forged forwarded headers cannot evade them. This cannot be proven from anonymous 401 responses or guessed proxy CIDRs. |
| Restart persistence | Save a dedicated test draft, a Saved Version and a playtest result. Record IDs/revisions/hashes privately. Use the existing service's **Manual Deploy → Restart service**, wait for readiness, then confirm those same records, account ownership and fixed-version content remain available. Recheck editor save and an unexpired playtest. |
| Redeploy persistence | Repeat the same comparison during the later verified main deployment; a service restart alone does not prove migration/redeploy behavior. |
| Backup restore | In the DB's Recovery page, inspect available recovery coverage and create/download a logical export. Restore into an empty, isolated local PostgreSQL 16 database, compare migrations and representative account/draft/version/result identities, and measure duration. Keep restored mail workers disabled so old account mail is not dispatched. Do not overwrite the live DB or change its connection URL. |
| Application rollback | Record the known live commit `e414475` and DB schema compatibility. Rehearse candidate-to-previous-version recovery in isolation, checking readiness and the same data. Application rollback does not undo database migrations. |
| Monitoring and capacity | Observe Render memory/CPU, restart count, latency and redacted errors during representative editor/phone use; inspect persisted mail queue age/failures. Use bounded load only after agreeing the workload and pass thresholds. |

The [Render backup documentation](https://render.com/docs/postgresql-backups)
supports restoring logical exports locally. Cloud point-in-time recovery creates
a new database instance; stop for the owner before creating any additional paid
resource or choosing its plan. The local restore proposal requires no new cloud
account or paid instance. Routine diagnostics and backup files stay private.
