# Swaybound local identity and authoring backend

## Scope and state

The local API now implements verified email/password authentication, captured recovery email, session identity, multiple persisted authoring maps, compare-and-increment saves and reversible archive/restore. Fastify calls real Better Auth and Prisma/PostgreSQL. No mock identity or in-memory draft repository substitutes for these production modules in the integration tests.

The expanded master plan explicitly needs multiple working maps. This replaces the old MVP's singleton ownership rule in the Swaybound branch while preserving the old document contracts. Web account/project/save UI is connected, with [browser evidence](evidence/2026-09-08-account-workshop/README.md). Immutable snapshot/session/PIN-token and result-report APIs have [protocol and database evidence](evidence/2026-09-08-playtest-api/README.md). Web/mobile playtests have [actual simulator completion and returned reports](evidence/2026-09-09-run-replay/README.md). The [local publication/moderation and public-play APIs](SWAYBOUND_PUBLICATIONS.md), Web community screens and mobile public/result journey are connected; see the [joint local evidence](evidence/2026-09-09-publication-api/README.md). Older validation counts below describe their named historical milestones.

## Start the local services

For a first-time clone, complete the [Team Playtest Guide's toolchain and Web
setup](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#2-try-the-web-sketchbook) first. These
commands use macOS/Linux tools: Python 3, PostgreSQL 16 command-line binaries,
the pinned Node/npm wrapper, and Flutter's Dart SDK for Web. Set
`SWAYBOUND_PG_BIN` when the PostgreSQL tools are not discoverable. Native
Windows Python cannot run this helper because it imports Unix `fcntl`;
the separate WSL route remains unverified.

From the repository root, prepare the dedicated cluster and compiled API:

```bash
python3 scripts/local-db.py start
bash scripts/node-tool.sh npm run db:migrate --workspace @journalocracy/api
bash scripts/node-tool.sh npm run build --workspace @journalocracy/api
```

Then run each long-lived service in a separate terminal:

```bash
bash scripts/node-tool.sh npm run start --workspace @journalocracy/api
bash scripts/node-tool.sh npm run mail --workspace @journalocracy/api
bash scripts/node-tool.sh npm run dev --workspace @journalocracy/web -- --host 127.0.0.1 --port 5173 --strictPort
```

The current Web client uses API `127.0.0.1:3000`, Web origin `127.0.0.1:5173`, and mail viewer `127.0.0.1:8025`. Keep these default ports together. The DB helper generates ignored private `.env.local` configuration if absent, preserves existing values, and appends the separate random PIN HMAC secret only when missing; do not print or commit its contents. Rebuild/restart the compiled API after source changes. These commands create no public endpoint or deployment.

Open the Web address to edit maps. Register with a fictional local email, then
open its captured verification message in the mail viewer before signing in.
The viewer does not send mail. Use `GET /api/v1/ready` on port 3000 for database
and mail readiness; health alone only establishes that the process is alive.
Stop the three service terminals with Ctrl+C before `python3 scripts/local-db.py stop`.

## Private backup and restore verification

Before a migration or recovery operation, while the project database is running:

```bash
python3 scripts/local-db.py backup
python3 scripts/local-db.py verify-backup .cache/backups/<printed-backup-name>.dump
```

`backup` writes a PostgreSQL custom archive and SHA-256 manifest under ignored
`.cache/backups`, with private directory/file permissions. `verify-backup`
requires a matching archive/manifest from this checkout, creates a randomly named
temporary database, restores schema/data/constraints, records restored table
counts and removes that temporary database. It never replaces `swaybound` or
`swaybound_test`. A nonzero exit means the attempt did not pass. A successful dump
alone has `restoreVerified: false`; only the actual restore changes that flag.

The archive contains account and gameplay data and must remain private. It does
not include `.env.local`, the cluster connection file or captured mail. For a
machine transfer, retain those local configuration files securely as well,
especially the authentication and PIN HMAC secrets; do not put them in Git or
chat. This command verifies database recovery without performing an in-place
cutover. An intentional replacement of the live application database is a
separate maintenance action after stopping its services and preserving a backup.

## Data ownership and transactions

Better Auth's official CLI generates `apps/api/prisma/auth.generated.prisma` from `auth-schema.ts` and the shared runtime options. The reviewed runtime `schema.prisma` retains those models and fields, adds snake_case database mappings and the User → Draft relation, and configures the Prisma client output. Auth options that add schema fields/plugins require regenerating and reviewing both artifacts before a migration. Generated client TypeScript lives in ignored `src/generated/prisma`; normal API check/build hooks regenerate it.

Migration `20260908001650_auth_and_drafts` creates User, Session, Account, Verification, RateLimit and Draft tables. It uses foreign keys, per-owner creation-request uniqueness, owner/archive/list indexes and PostgreSQL checks for positive revisions, supported schema versions, hexadecimal hashes and object-shaped JSON. It was applied with Prisma Migrate to the dedicated local app and test databases. Existing migrations must not be edited after application; subsequent changes require a new migration.

Draft is mutable, owned by a Better Auth user ID derived from a verified session. It has an opaque server UUID, caller-generated creation request UUID, title, JSON document, canonical SHA-256, schema version, positive revision, timestamps and optional archive timestamp. There is no unique constraint on owner alone. Metadata lists omit the full document and are owner-filtered before pagination.

Creation returns revision 1. A matching retry of the original request UUID returns the same still-unmodified map; different data or later-edited content returns 409 so an uncertain client must reload its project list. Saves validate and canonicalize the submitted document, then update exactly the owner's row matching the expected revision and active state, incrementing revision in the same transaction. The returned read remains inside that transaction. A loser receives 409 with the owner's current revision/hash/archive state, without overwriting the winner. Another account receives the same 404 as an unknown map. Unknown request fields, including `ownerId`, are rejected.

V1 remains a playable contract. V2 authoring allows structurally valid incomplete maps, such as absent start/goal. Future snapshot creation must add playable and actual runtime-pack support checks; a successful draft save does not prove solvability or runtime support. The stored browser fixture preserves hash `552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645`.

Archive and restore require the current revision and each increment it. Archived content is retained and remains readable by its owner; ordinary saves cannot alter it until restored. There is no destructive draft-delete endpoint in this module.

## Identity, transport and local mail

Better Auth 1.7.3 uses its official Prisma adapter. Email verification is required before sign-in; verification/recovery callbacks enqueue delivery to a private local directory. Password reset revokes existing sessions. No registration input grants an administrator role: `ADMIN_USER_IDS` is an optional trusted local server setting. The authoring API exposes only selected user fields through `/me`.

Cookies are HTTP-only and SameSite=Lax. This phase intentionally uses loopback HTTP; production secure-cookie/HTTPS behavior is not claimed verified. Runtime configuration rejects external database/auth/Web hosts and non-loopback listeners. Product mutation requests require a trusted exact Origin; CORS allows only the configured local API/Web origins. Host checks prevent requests through unrelated Host values. Auth URLs are constructed from configured `BETTER_AUTH_URL`, not untrusted Host headers.

The browser sends `X-Swaybound-Account` on account-scoped project requests. It is an optional precondition, not an ownership authority: the server still obtains the owner from the verified session and rejects a mismatch with 409 `SESSION_CHANGED` before reading/writing drafts. This closes the shared-cookie race where another tab changes accounts while a creation request still belongs to the previous editor. The new PostgreSQL integration case proves stale-account create/list/read/save rejection and zero maps created under the switched account. Existing clients without the header retain ordinary session-based isolation.

Authentication rate limiting persists in PostgreSQL, including sign-in/signup/recovery endpoint limits. The server overwrites its internal client-IP header from Fastify's actual request IP and does not trust proxy headers. Tests verify that spoofed forwarded/IP headers do not bypass the limit. Playtest resolution now has separate persisted minute/hour counters, keyed from the actual socket IP; see [the playtest protocol](SWAYBOUND_PLAYTEST_PROTOCOL.md).

Auth response cookies are forwarded as separate Set-Cookie values. Logs omit query strings (including email tokens), path-based password-reset credentials, cookies and request bodies. Application errors expose stable public codes instead of Prisma errors, SQL or stack traces. Requests are limited to 2 MiB at transport; the shared document validators additionally enforce canonical V1/V2 size and structure bounds.

`MailCapture` writes each captured message to a mode-0600 temporary file before renaming it; its directory is created mode 0700. Messages only contain local application links. No external mail transport exists. A failed enqueue marks mail readiness unavailable; inspect filesystem permissions and restart after correcting the problem. The viewer on `127.0.0.1:8025` is an explicit local development tool, uses no-store/no-referrer/frame restrictions and escapes displayed content. It is not part of a deployed account flow. Captured messages are ignored local state; retain only needed local fixtures and clear obsolete messages during maintenance.

## Dependency maintenance

Pinned API additions: Better Auth/auth CLI 1.7.3, Prisma/client/PostgreSQL adapter 7.10.0, pg 8.23.0 and Fastify CORS 11.3.0. Registry `prisma@latest` currently points to an 8.0 release candidate, so this implementation deliberately selects the tested 7.10 stable line. No pre-existing locked package version was changed.

The selected Prisma CLI originally resolved vulnerable `deepmerge-ts` 7.1.5 and mysql2 3.15.3. Root overrides are restricted to the Prisma dependency branches, resolving deepmerge-ts 8.0.2 and mysql2 3.24.3. `npm update deepmerge-ts mysql2` applied them; merely editing overrides followed by a workspace install did not update the actual tree. Configuration loading, schema generation, migration and real database tests passed with these overrides. Reassess them when updating Prisma. Final npm audit reported zero vulnerabilities.

Only the inspected exact `prisma@7.10.0` Node-version preinstall and `@prisma/engines@7.10.0` official schema-engine download scripts were approved, in addition to the pre-existing esbuild approval. No global allow-all was enabled. Review version-specific script approvals on upgrades.

## Verified evidence

The following baseline records the backend-only milestone. The subsequent Web integration passes **44 Web tests and 10 PostgreSQL integration tests**, with unchanged 4 API unit/health and 19 contracts tests. Real browser registration, verification, login, save/conflict/copy, archive/restore and password recovery are documented in [the account workshop evidence](evidence/2026-09-08-account-workshop/README.md).

- API lint and TypeScript checks passed.
- Full `npm run check` passed: Web 29 tests, contracts 19/generated checks, API 4 unit/health tests and all builds.
- Dedicated PostgreSQL integration suite: **9 passed**. It verifies captured verification before login, hashed password storage, owner isolation, duplicate create races, matching browser-map hash, concurrent CAS saves, invalid/incomplete/V1 inputs, archive/restore, request origins/size, IP-spoof-resistant login limiting, recovery/session revocation/expiry, database checks and logout.
- The compiled API ran on `127.0.0.1:3000` with the separate captured-mail viewer on `127.0.0.1:8025`. `scripts/http-smoke.mjs` used actual HTTP to register and verify a disposable local account, sign in, create the browser map with the exact hash, save revision 2 and receive 409 for a stale revision. It removed only that invocation's account, maps and captured mail.
- Source-only clean installation/check evidence is recorded in the execution log after verification. Simulator V2 completion evidence remains a separate earlier milestone; this backend milestone does not yet connect editor save → snapshot → mobile completion → result.

## Primary references

- [Better Auth Fastify integration](https://better-auth.com/docs/integrations/fastify): handler/session and CORS boundaries.
- [Better Auth Prisma adapter](https://better-auth.com/docs/adapters/prisma): official adapter and Prisma 7 driver setup.
- [Better Auth CLI](https://better-auth.com/docs/concepts/cli): schema generation with explicit adapter/dialect, followed by Prisma Migrate.
- [Better Auth email](https://better-auth.com/docs/concepts/email): verification and recovery callback behavior.
- [Prisma client setup](https://docs.prisma.io/docs/orm/prisma-client/setup-and-configuration/introduction): generated client and PostgreSQL driver adapter.

These references inform the integration; current source, lockfile, migrations and the commands actually run are the authority for this checkout's state.
