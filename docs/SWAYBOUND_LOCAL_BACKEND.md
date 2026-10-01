# Swaybound local identity and authoring backend

## Scope and state

The local API supports username/password, verified email/password, or both login identifiers, captured recovery email, session identity, multiple persisted authoring maps, compare-and-increment saves and reversible archive/restore. Fastify calls real Better Auth and Prisma/PostgreSQL. No mock identity or in-memory draft repository substitutes for these production modules in the integration tests. [Issue #83](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/83) records the explicitly requested identity expansion; the older email-only MVP specification remains a historical milestone.

The expanded master plan explicitly needs multiple working maps. This replaces the old MVP's singleton ownership rule in the Swaybound branch while preserving the old document contracts. Web account/project/save UI is connected, with [browser evidence](evidence/2026-09-08-account-workshop/README.md). Immutable snapshot/session/PIN-token and result-report APIs have [protocol and database evidence](evidence/2026-09-08-playtest-api/README.md). Web/mobile playtests have [actual simulator completion and returned reports](evidence/2026-09-09-run-replay/README.md). The [local publication/moderation and public-play APIs](SWAYBOUND_PUBLICATIONS.md), Web community screens and mobile public/result journey are connected; see the [joint local evidence](evidence/2026-09-09-publication-api/README.md). Older validation counts below describe their named historical milestones.

## Start the local services

For a first-time clone, complete the [Team Playtest Guide's toolchain and Web
setup](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#2-try-the-web-sketchbook) first. These
commands use macOS/Linux tools: Python 3, `ps`/`lsof`, PostgreSQL 16 command-line binaries,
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

Start Web, API and Local Inbox together using the prepared private configuration:

```bash
bash scripts/node-tool.sh npm run local:start
bash scripts/node-tool.sh npm run local:status
```

Fresh clones use API `127.0.0.1:3000`, Web `127.0.0.1:5173`, and Local Inbox `127.0.0.1:8025`. Existing checkouts retain their configured API and Web ports; use the addresses printed by `local:status`. The launcher validates that the API, Better Auth and Vite origins agree, refuses occupied ports, and stores private process state/logs under ignored `.cache/local-services`. Repeated starts reuse the running services. It starts no database and applies no migrations. The API runs under its development watcher; restart the managed services after configuration or migration changes. The DB helper generates ignored private `.env.local` configuration if absent, preserves existing values, and appends the separate random PIN HMAC secret only when missing; do not print or commit its contents. These commands create no public endpoint or deployment.

Open the Web address to edit maps. Choose username, email, or both when registering.
Username-only accounts can sign in immediately. Accounts with an email must follow
its captured verification link in Local Inbox first. The viewer does not send mail.
Use `GET /api/v1/ready` at the printed API address for database and mail readiness;
health alone only establishes that the process is alive. Run
`bash scripts/node-tool.sh npm run local:stop` to stop only this checkout's managed
Web, API and Inbox, preserving accounts, drafts and captured mail. Stop the
database separately with `python3 scripts/local-db.py stop` when wanted. Manually
started service terminals still require Ctrl+C; the launcher does not adopt or
terminate unrelated processes.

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

Draft is mutable, owned by a Better Auth user ID derived from the authenticated session. An account with a supplied real email must verify it before sign-in; a username-only account can own drafts without claiming email verification. It has an opaque server UUID, caller-generated creation request UUID, title, JSON document, canonical SHA-256, schema version, positive revision, timestamps and optional archive timestamp. There is no unique constraint on owner alone. Metadata lists omit the full document and are owner-filtered before pagination.

Creation returns revision 1. A matching retry of the original request UUID returns the same still-unmodified map; different data or later-edited content returns 409 so an uncertain client must reload its project list. Saves validate and canonicalize the submitted document, then update exactly the owner's row matching the expected revision and active state, incrementing revision in the same transaction. The returned read remains inside that transaction. A loser receives 409 with the owner's current revision/hash/archive state, without overwriting the winner. Another account receives the same 404 as an unknown map. Unknown request fields, including `ownerId`, are rejected.

V1 remains a playable contract. V2 authoring allows structurally valid incomplete maps, such as absent start/goal. Future snapshot creation must add playable and actual runtime-pack support checks; a successful draft save does not prove solvability or runtime support. The stored browser fixture preserves hash `552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645`.

Archive and restore require the current revision and each increment it. Archived content is retained and remains readable by its owner; ordinary saves cannot alter it until restored. There is no destructive draft-delete endpoint in this module.

## Identity, transport and local mail

Better Auth 1.7.3 uses its official Prisma adapter. A small identity plugin retains the provider's password hashing/verification, session and cookie primitives while accepting username-only, email-only and combined registration. Usernames are trimmed, case-insensitive and normalized to lowercase; they contain 3–30 ASCII letters, numbers, dots, underscores or hyphens and start with a letter or number. Email is trimmed and normalized to lowercase. Database constraints enforce uniqueness and valid persisted identities, including concurrent requests.

Username-only accounts have no public email, no verified-email badge and no email recovery. A cryptographically random internal adapter address satisfies Better Auth's required email field; it is neither a login identifier nor a mail destination and must not appear in public account information. Accounts registered with a real email verify that address before either login method succeeds. Registration returns a neutral acceptance without starting a session or exposing an existing account. Recovery returns the same neutral reply for known, unknown and ineligible addresses; only verified real emails receive a captured recovery message. Password reset revokes existing sessions. No registration input grants an administrator role: `ADMIN_USER_IDS` is an optional trusted local server setting.

`GET /api/v1/me` exposes the stable ID, display name, role, nullable username/email, real-email verification state and nullable pending email. `/account` provides authenticated login-information management. Username, email and password changes require the current password and the account/session precondition. Adding or replacing email creates a one-hour, single-use confirmation with only its SHA-256 stored in `email_change`; the existing login stays active until the new address is confirmed. Confirmation retains the same User ID and all owned drafts, replaces the email atomically, consumes the pending token, revokes previous sessions and old password-reset tokens, and returns to `/account` for sign-in. Password changes keep the current session, revoke other sessions and invalidate pending email/reset tokens. Generic provider account mutations cannot bypass these checks.

Migration `20261001130000_flexible_identity` adds nullable username, the email-enabled marker, normalized uniqueness/identity constraints and the pending-email table. It does not rewrite existing users, passwords or drafts. Back up before applying it; incompatible historical identity rows cause the migration to fail rather than merge users silently. Apply migrations explicitly to the app and test databases before starting the updated API.

| Route | Request |
|---|---|
| `POST /api/auth/sign-up/identity` | `name`, `password`, optional `username` and/or `email`, optional local `callbackURL` |
| `POST /api/auth/sign-in/identity` | `identifier` (username or email), `password`, optional local `callbackURL` |
| `POST /api/auth/account/username` | `username`, `currentPassword` |
| `POST /api/auth/account/email` | `email`, `currentPassword` |
| `GET /api/auth/confirm-email` | Captured single-use confirmation link |
| `POST /api/auth/account/password` | `currentPassword`, `newPassword` |

Verification and recovery handlers enqueue delivery to a private local directory. Recovery issuance and consumption use the same user/credential transaction locks as account edits. Issuance revalidates the original email and credential snapshot, so a delayed request cannot recreate a reset token after an email or password change. Existing verified-email provider sign-in and registration URLs remain compatible for existing scripts and clients.

Cookies are HTTP-only and SameSite=Lax. This phase intentionally uses loopback HTTP; production secure-cookie/HTTPS behavior is not claimed verified. Runtime configuration rejects external database/auth/Web hosts and non-loopback listeners. Product mutation requests require a trusted exact Origin; CORS allows only the configured local API/Web origins. Host checks prevent requests through unrelated Host values. Auth URLs are constructed from configured `BETTER_AUTH_URL`, not untrusted Host headers.

The browser sends `X-Swaybound-Account` on account-scoped project and identity-update requests. It is an optional precondition, not an ownership authority: the server still obtains the owner from the authenticated session and rejects a mismatch with 409 `SESSION_CHANGED` before reading/writing drafts or login information. This closes the shared-cookie race where another tab changes accounts while a creation request still belongs to the previous editor. The PostgreSQL integration cases prove stale-account create/list/read/save rejection and zero maps created under the switched account. Existing clients without the header retain ordinary session-based isolation.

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
