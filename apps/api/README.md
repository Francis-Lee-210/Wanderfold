# Swaybound local API

The shared runtime profiles now describe ordinary Cave, Alpine and Round Door
maps in addition to the existing Paper profile. Each theme has a reviewed
component set, and the Alpine modular background has an explicit supported
version. Playtest creation, submission, approval and public-play grants use
the same closed validation. Pixel's historical snapshot storage remains
readable, while its retirement and the camera retirement still apply.

The existing snapshot CHECK has a constraint-only migration adding the three
asset packs. The user approved the adjustment; it is applied to the dedicated
test and local app databases, and all 98 API integration tests pass. Production
application remains part of the pending release. See [theme editor
verification](../../docs/evidence/2026-10-03-theme-editor/README.md).
The 4 October extension explicitly supports gate, railPlatform (V1/V2),
windField (V1/V2), stabilityBridge, resonanceSwitch and rhythmLock in all eight
scenes. All six are exercised by the shared immutable-version fixture through
temporary PIN/token, moderation, public grants and owner receipts. The existing
format, pack IDs and HTTP endpoints remain compatible. See [current checks and
release ordering](../../docs/evidence/2026-10-04-shared-theme-mechanisms/README.md).

Camera colour/brightness gameplay was retired on 2026-10-02. Legacy documents
remain readable, but camera mechanisms/channels cannot create new shared
snapshots or run in the current Mobile/desktop engine. The workshop palette hides
the two retired devices; existing drafts can still remove them and undo edits.
QR/PIN playtest entry is preserved. See the [retirement evidence](../../docs/evidence/2026-10-02-campus-comic-review/README.md).

Web retired Paper Theatre on 4 October 2026. Related lists now accept optional
`excludeAssetPack=paper-theatre-v1`, excluding explicit Paper V2 and implicit
Paper V1 before pagination/counts. This covers draft/version/phone history,
public/owner/version/review/report/blocked publication lists, player review and
result lists, forum map attachments and rankings. Filtering uses the actual
fixed version; ranking cursors preserve the selected filter. Invalid exclusions
are rejected. Omitting the parameter preserves the previous API results and
Mobile access. Direct reads, save/restore, QR/PIN, grants, reports, authentication
and runtime capabilities retain their existing contracts. No migration, data
cleanup or hash rewrite is part of this change. See [retirement verification](../../docs/evidence/2026-10-04-web-paper-retirement/README.md).

This expanded branch runs Fastify, Better Auth 1.7.3, Prisma 7.10.0 and real PostgreSQL. It implements username or verified-email identity/local recovery mail, server-owned multi-map drafts, revision checks, archive/restore, immutable snapshots, temporary PIN/QR-token sessions and idempotent client reports. Web/mobile playtests are connected. Local publication/moderation APIs support fixed approved versions, public profiles, visibility controls and private community reports; the Web author/community/moderation interface is connected. Public-play APIs issue separate seven-day result capabilities and expose owner-only version-correlated results. Mobile fixed-version loading, public gameplay and result delivery are connected; see the [joint local evidence](../../docs/evidence/2026-09-09-publication-api/README.md) for the checks and remaining physical-device limits.

For a first-time clone, follow the [Team Playtest Guide](../../docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#3-run-the-full-local-workshop). Local mode remains loopback-only. Public hosting uses explicit production configuration, same-origin Web serving, managed PostgreSQL and an encrypted transactional-mail outbox; see [GUIDE.md](../../GUIDE.md). Hosting and real-recipient acceptance remain incomplete.

This is the Swaybound expansion, not a change to the original MVP singleton Draft specification. Multiple working maps use `/api/v1/drafts` with explicit IDs.

## Start locally

Install Python 3 and PostgreSQL 16 command-line tools first. The database helper
uses Unix facilities and is supported by these instructions on macOS/Linux;
Windows/WSL limits are documented in the team guide. Set `SWAYBOUND_PG_BIN` to
your PostgreSQL `bin` directory when the tools are not discoverable. From the
repository root, using the pinned Node 24.20.0 / npm 11.19.0 wrapper:

```sh
bash scripts/setup-node.sh
bash scripts/node-tool.sh npm ci
python3 scripts/local-db.py start
bash scripts/node-tool.sh npm run db:migrate --workspace @journalocracy/api
bash scripts/node-tool.sh npm run dev:api
```

In a second terminal, start the development-only captured-mail viewer:

```sh
bash scripts/node-tool.sh npm run mail --workspace @journalocracy/api
```

API: `http://127.0.0.1:3000`. Local inbox: `http://127.0.0.1:8025`. No SMTP or external email provider is contacted. Configuration loads the root ignored `.env.local`, without replacing already supplied environment variables. The database helper preserves existing values and appends the required separate random `PLAYTEST_PIN_HMAC_SECRET` only if absent. See [configuration example](../../.env.example). Restart the compiled API after rebuilding; startup verifies draft, playtest, publication and report tables and fails if migrations are missing.

For isolated local checks, `LOCAL_MAIL_VIEWER_PORT` selects a separate inbox port (1024–65535); it defaults to 8025 and the listener, Host and Origin checks use the same loopback port.

### Wanderfold account emails

Verification, email-change confirmation and password recovery share the paper
HTML template in `src/mail/template.ts`, with distinct subjects and action text.
The artwork and visual reference are PR #136 at `21478a4`; the two unchanged PNG
masters are served from the Web's `public/mail/` directory. Production already
requires equal Web/API origins, so image URLs follow the validated authentication
origin. Deploy the Web public assets together with the API template.

Buttons and backup text links retain the complete original authentication URL.
The plain-text version deliberately retains the URL as its second paragraph:
the encrypted outbox's pre-send token checks depend on that format. Old queued
text-only messages still dispatch with their original body/idempotency key; new
HTML is encrypted with the text in the existing outbox. No schema migration or
new provider setting is needed.

For a fictional preview without a database or external delivery, run from root:

```sh
node apps/api/scripts/preview-mail.mjs
```

Open `http://127.0.0.1:8026/`, `/email-change` or `/password-reset`. These buttons
lead to a **preview-only** notice, never an account action. The ordinary captured
mail inbox also offers **Preview email**, using the same renderer with the Web
origin for images; start the local Web server to load those assets. Its original
verification/recovery link remains available, and the viewer stays disabled in
production.

```sh
npm run test --workspace @journalocracy/api -- mail-template.test.ts resend.test.ts mail.test.ts
npm run test:integration --workspace @journalocracy/api
node apps/api/scripts/mail-browser-check.mjs
```

The last command uses installed Google Chrome and checks three widths plus
blocked images with fictional links. Browser previews do not establish Gmail,
Outlook or Apple Mail rendering or real-recipient delivery. See the
[artwork provenance and verification record](../../docs/evidence/2026-10-04-wanderfold-mail/README.md).

The compiled entry point is `npm run start --workspace @journalocracy/api` after a build. Generate Prisma source before compilation; it is intentionally ignored. Normal API prebuild/pretest/pretypecheck/predev scripts do this and build the shared contracts automatically. Do not run migrations implicitly when the HTTP listener starts.

## Flexible account identity

Registration supports username only, email only, or both. `POST /api/auth/sign-up/identity` accepts `name`, `password`, optional `username` and/or `email`, and optional local `callbackURL`; it returns a neutral acceptance without creating a session. `POST /api/auth/sign-in/identity` accepts `identifier` and `password`. Usernames are case-insensitive, normalized lowercase, 3–30 ASCII letters/numbers/`.`/`_`/`-`, with an alphanumeric first character.

Username-only users can sign in and own drafts immediately. Their public email is `null`, their email verification is false, and they cannot recover by email until adding and verifying a real address. Email-bearing registration requires verification before sign-in. Recovery only sends to verified real addresses and keeps the same neutral public reply for ineligible or unknown addresses.

Authenticated `/api/auth/account/username`, `/account/email` and `/account/password` require the current password and accept the corresponding new login field. Email replacement remains pending until its one-hour single-use captured confirmation is followed; existing login information remains active meanwhile. Confirmation preserves the account ID/drafts and signs all sessions out. Password replacement keeps the current session and revokes other sessions and obsolete reset/email-change requests. See [identity design and migration](../../docs/SWAYBOUND_LOCAL_BACKEND.md#identity-transport-and-local-mail).

Apply `20261001130000_flexible_identity` explicitly to both app and dedicated test databases before starting the updated API. It adds schema/constraints without rewriting account IDs, credentials or draft ownership. Back up first; invalid historical identity rows fail rather than being merged silently. The original email-provider registration and sign-in paths retain their verified-email behavior; sign-in returns a safe status and normal session cookie.

## Verify

```sh
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run db:migrate:test --workspace @journalocracy/api
bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api
# Requires the compiled API running on port 3000:
bash scripts/node-tool.sh node apps/api/scripts/http-smoke.mjs
bash scripts/node-tool.sh node apps/api/scripts/playtest-http-smoke.mjs
# Separate test API on port 3001; does not require or alter the normal listener:
bash scripts/node-tool.sh node apps/api/scripts/publication-http-smoke.mjs
# Separate compiled test API on port 3002; synthetic protocol reports only:
bash scripts/node-tool.sh node apps/api/scripts/public-play-http-smoke.mjs
```

The default suite includes unit tests and the foundation health check. `test:integration` is a separate mandatory local database suite; it fails when `TEST_DATABASE_URL` is missing or does not name the loopback `swaybound_test` database. It does not silently skip. It creates random fictional test identities and removes only those records. The HTTP smoke test uses the actual listener, creates one disposable identity in the app database, verifies its captured email, saves the browser-exported map, checks a conflict and cleans up its own account/map/mail.

`ADMIN_USER_IDS` is a comma-separated server configuration allowlist of verified user IDs, obtainable from `/api/v1/me` after sign-in. Change it only in the trusted API environment and restart the API; changing a browser field, profile, or registration body does not grant moderator authority. Administrators retain owner-scoped author access to their own drafts and results. They may inspect fixed submissions for review, but independent review and report conflict checks still apply to direct HTTP requests. The [issue #49 evidence](../../docs/evidence/2026-09-29-issue49/README.md) records the role boundary checks.

The playtest HTTP smoke additionally creates a snapshot, edits the draft, resolves the original version through PIN and QR token, submits an explicitly synthetic protocol report, checks idempotency and revocation, and removes only its own fixture. It does not simulate a real gameplay completion. Public resolution limits apply to this smoke script too; do not run it repeatedly within a short window and misclassify 429 as a service outage.

## Routes and source boundaries

If another local listener occupies port 3001, set
`SWAYBOUND_PUBLICATION_SMOKE_PORT=3011` for the publication HTTP check. Its
isolated authentication URL follows that port; existing listeners stay running.

- `/api/auth/*`: Better Auth handler plus the scoped identity plugin for username/email registration, login and password-confirmed account changes. Provider password/session/cookie primitives are retained. Generic identity mutations and public session-object reads cannot bypass the safe account contract.
- `GET /api/v1/me`: authenticated ID/name/role, nullable username/email/pendingEmail and real-email verification status, without session tokens or internal adapter email.
- `GET /api/v1/drafts?state=active|archived&limit=20&cursor=...`: owner-only metadata list, maximum 50 per page.
- `POST /api/v1/drafts`: `{requestId: UUID, document}`; duplicate identical first-create retries return the same map. Reusing a request ID for different/edited content returns conflict.
- `GET /api/v1/drafts/:id`: owner's complete stored authoring document.
- `PUT /api/v1/drafts/:id`: `{expectedRevision, document}`; transactionally compares and increments revision.
- `PATCH /api/v1/drafts/:id/archive`: `{expectedRevision, archived}`; reversible archive or restore with revision checks.
- `GET /api/v1/drafts/:id/saved-versions?limit=10&cursor=...`: active owner draft's named version metadata, maximum 20 per page.
- `POST /api/v1/drafts/:id/saved-versions`: `{requestId, expectedRevision, name, notes}` captures the exact stored revision, including incomplete V2 authoring data.
- `GET /api/v1/drafts/:id/saved-versions/:versionId`: fixed authoring document with its content hash and version metadata.
- `POST /api/v1/drafts/:id/saved-versions/:versionId/restore`: `{requestId, expectedRevision}` advances the draft atomically; repeated identical requests return the original acknowledgement without restoring again.
- `POST /api/v1/playtest-sessions`: `{draftId, expectedRevision, requestId}`; creates an immutable saved snapshot/session, replaces only that map's prior session, returns raw access credentials once.
- `GET /api/v1/drafts/:id/playtest-sessions?cursor=...`: owner-only session history, 20 per page.
- `GET /api/v1/playtest-sessions/:id`: owner-only state, exact snapshot metadata, current draft revision and bounded client reports.
- `POST /api/v1/playtest-sessions/:id/revoke`: authenticated owner, empty object body; revokes access and result submission.
- `POST /api/v1/playtest-sessions/resolve`: exactly `{pin}` or `{token}`; public capability access with socket-IP limits; returns immutable content and a new independent result grant.
- `POST /api/v1/playtest-sessions/:id/results`: Bearer result credential plus the shared `PlaytestReport`; creates or idempotently acknowledges a client report.
- `POST /api/v1/community/publications/:id/versions/:number/play-grants`: verifies the reviewed version ID/hash and issues a separate seven-day public result credential.
- `POST /api/v1/community/play-grants/:id/results`: authenticates that credential, binds the exact publication/version/snapshot and idempotently receives a client-claimed completion.
- `GET /api/v1/author/publications/:id/play-results?version=1&cursor=...`: authenticated owner history, 20 results per page; no grant or credential fields.
- `/api/v1/health`: liveness; `/api/v1/ready`: database and mail-capture readiness.

`auth/` owns identity settings; `mail/` owns local delivery and its viewer; `drafts/` owns mutable authoring; `snapshots/` captures fixed saved revisions; `playtests/` owns temporary capabilities and client results; `publishing/` owns permanent publication identities, independent reviews, public profiles and community reports; `http/` owns transport, origins and public errors; `services.ts` composes the runtime. Keep client-supplied owner IDs out of all persistence APIs. Browser account recovery remains independently keyed by owner/project. The [publication protocol](../../docs/SWAYBOUND_PUBLICATIONS.md) documents its full route list, state/role rules and limits.

See [local backend design and evidence](../../docs/SWAYBOUND_LOCAL_BACKEND.md) for schema maintenance, conflict semantics, security boundaries, sources and dated integration evidence.

See [the playtest protocol](../../docs/SWAYBOUND_PLAYTEST_PROTOCOL.md) for retry semantics, concurrency, capacity, credential storage, exact lifetimes and the client integration contract.

`public-play/` owns public result capabilities; `snapshots/report.ts` shares exact
snapshot/rules/input-source checks with temporary playtests. Public and temporary
credentials are not interchangeable. See the public-play section of the
[publication protocol](../../docs/SWAYBOUND_PUBLICATIONS.md) for expiry,
visibility, limits and precise receipt semantics.

`versions/` owns named Saved Versions and immutable restore receipts, independently
of playable snapshots. Apply the Saved Versions migration before starting this
API; startup checks both tables. See [Saved Versions protocol](../../docs/SWAYBOUND_SAVED_VERSIONS.md)
for exact retry/reconciliation, ownership, recovery and verification rules.

## Authoring map capacity

Ordinary V2 draft and fixed-snapshot validation shares the contracts resource
budget: minimum 16 × 12, maximum 16,384 cells, maximum 524,288 canonical UTF-8
bytes. Counts for entities/channels/links/tracks remain bounded as before. The
2 MiB HTTP body limit is a transport ceiling, not an expanded document allowance.
`test/integration/large-maps.test.ts` checks four extreme aspect ratios through
HTTP, persistence, later revision edits and fixed playtest resolution; invalid
updates must leave the stored revision and content hash unchanged.

## Account avatars

`PATCH /api/v1/me/avatar` accepts exactly `{ "avatarId": "53-tekapo" }` for one
of the shared `AVATARS` catalogue IDs and returns the current account view.
The route requires a signed-in, eligible account, trusted origin and matching
`X-Swaybound-Account` when supplied. `app-icon` restores the default. The existing
nullable `User.image` stores the allowlisted relative asset path (null for the
default); no schema migration or arbitrary image upload/URL is introduced.
`GET /api/v1/me` returns `avatarId`; missing or legacy image values use `app-icon`.

Profiles, forum bylines, replies, player reviews and rankings project the current
user portrait. Ranking pages hydrate it at read time, even for an existing cursor.
Public publication browse and version/detail routes opt into the extra author
field with `?avatars=1`. Without that option their exact author shape remains
compatible with existing Mobile/public-play parsers; play grants are unchanged.
See [account-avatar evidence](../../docs/evidence/2026-10-04-account-avatars/README.md).

### Slide compatibility

The shared runtime profile now accepts only speed-only V1 rightward Slide
reaches. The owner withdrew bidirectional Slide V2 to preserve tested campaign
behavior. New playtest/publication validation rejects retired V2 Slide snapshots
without rewriting stored documents. Other shared traversal versions remain
supported; existing authentication, report and snapshot protocols are unchanged.
