# Local publications and moderation

This implements local API/PostgreSQL persistence and the Web author, community
and moderation interfaces in the expanded Swaybound sharing plan. See the
[community operation guide](SWAYBOUND_COMMUNITY_GUIDE.md) and
[actual browser evidence](evidence/2026-09-09-community-web/README.md). The separate
public-play capability/result API, mobile entry and durable result delivery are
implemented and covered by focused tests. The native iOS Prism journey now has a real API receipt and matching author result
view in [joint evidence](evidence/2026-09-09-publication-api/README.md). Android
fixed-version system-link loading and both native builds also passed.
Browser publication and API checks alone do not establish gameplay completion.

## Content and identity

### Web-only visibility policy

Since 4 October 2026, Web hides Paper Theatre, including implicit-Paper V1,
from public browse/author pages, owner lists, fixed-version histories, rankings,
review/report/blocked queues and attached-map pickers. Related list queries
accept optional `excludeAssetPack=paper-theatre-v1` and filter before pagination
and counts. Owner/blocked cards use their latest fixed Submission; public cards
and rankings use the current Approved Version; reports and histories use their
specific fixed target. A mutable draft changing theme does not relabel history.
Ranking snapshot cursors retain their filter identity; changing that identity
requires a refreshed ranking. Forum text remains visible while excluded map
attachments are omitted.

Default API queries and direct reads still expose authorized Paper data to
Mobile. Authentication, independent review, grants and receipts are unchanged.
Web direct Paper links show a Mobile-only notice, with no map preview/player or
Paper moderation actions. Non-Paper rows containing retired Paper-only
components remain listed with an unavailable explanation. No cleanup,
conversion, database migration or snapshot rewrite occurs. See
[retirement evidence](evidence/2026-10-04-web-paper-retirement/README.md).

A Working Draft remains editable and recoverable after archive. Submitting one
saved revision creates a fixed Level Snapshot (or reuses that revision's existing
playtest snapshot), with a numbered description/difficulty submission. The
snapshot includes its content hash, schema, rules and art-pack identity. All
snapshots pass the ordinary playable-map/runtime checks. Submitting does not
revoke an author's temporary playtest.

The `playtest_snapshot` database name is retained for compatibility. Both sharing
paths now use `snapshots/savedSnapshot`; the caller holds the draft row lock.
Temporary playtest credentials and their expiry remain in separate tables. A
Publication is a permanent UUID, with stable approved-version addresses:

```text
GET /api/v1/community/publications/{publicationId}
GET /api/v1/community/publications/{publicationId}/versions/{number}
```

The first selects the currently approved version. The second always identifies
that original version; a later save or approval cannot rewrite its document,
description, difficulty or hash. Both return `{id, author, version, document}`.
The Web community uses `/community/stages/{publicationId}` and
`/community/stages/{publicationId}/versions/{number}`. Cards, copying and version
history link to fixed version numbers. The browser verifies the complete map
hash and identity before previewing or offering its JSON download.

An author must explicitly save a public display name and biography before
submitting. Its public profile UUID is separate from the authentication user ID.
Private account email, account ID, reviewer ID, request hashes, draft IDs and
draft revisions are omitted from public publication projections. Descriptions,
profile text and map content are author-controlled plain data, not executable
HTML. Clients must render text normally, not inject it as markup.

## State rules

| Action | Required actor/state | Result |
|---|---|---|
| Submit | Verified owner, public profile, active current saved revision | New numbered `pending` Submission |
| Approve | Configured moderator other than its author; pending | Final `approved`; select this version |
| Reject | Independent configured moderator; pending; reason ≥5 characters | Final `rejected`, visible author feedback |
| Withdraw | Author; pending | Final `withdrawn`; another submission is allowed |
| Hide/restore | Author; expected publication revision | Set/clear `hiddenAt`; restoration also needs an approved unblocked version |
| Block/unblock | Independent configured moderator; expected publication revision; reason ≥5 characters | Set/clear `blockedAt`; preserve author hiding |
| Archive/restore draft | Existing owner revision-save contract | No change to fixed submitted/approved content or publication visibility |

Final submission decisions cannot be rewritten. A rejected or withdrawn version
does not become public. Its author can submit a new numbered candidate. Approval
of a later version preserves both `hiddenAt` and `blockedAt`; an author may also
hide a pending publication in advance. Public access requires an approved current
version and neither visibility restriction. When hidden/blocked, even an old
approved version returns the same generic 404. Unblocking does not republish a
level the author intentionally hid. There is currently no per-version takedown;
moderation blocks the Publication and all its public version URLs.

Moderators come solely from `ADMIN_USER_IDS` in trusted server configuration.
Restart the API after changing that configuration. Registration/profile bodies
cannot choose a role. The isolated HTTP smoke does not change the normal
administrator set. The normal browser QA fixture uses a separately registered fictional reviewer added
to the local configuration; existing entries are preserved. Its account is not
a production moderator or an authorization to change real user privileges. A
moderator cannot review or moderate their own Publication or resolve a Community Report they authored. Another administrator
must handle that conflict.

## Request and retry contracts

All writes keep the existing loopback Host/origin and verified-session checks.
`X-Swaybound-Account` is an optional stale-tab precondition, never authorization.
The shared metadata types and allowed difficulty/report values live in
`packages/contracts/src/publication.ts`.

- `PUT /api/v1/author-profile`: exactly `{expectedRevision, displayName, bio}`;
  revision `0` creates the first profile, subsequent revisions compare-and-swap.
  Display names contain 1–60 characters; biographies at most 600. Reads do not
  create a profile. Conflicts require reloading before saving.
- `POST /api/v1/drafts/:id/submissions`: exactly
  `{expectedRevision, requestId, description, difficulty}`. `expectedRevision`
  refers to the saved draft. The UUID `requestId` is stable across an uncertain
  retry; description length 1–1200, difficulty `gentle|moderate|demanding`.
  The same normalized request returns the original Submission (200 rather than
  201), even after the draft changes. Reusing that ID for another revision,
  description or difficulty returns 409. Preserve the entire pending request in
  the client, rather than silently generating another ID after a timeout.
- `POST /api/v1/submissions/:id/withdraw`: exactly `{}`. Exact final-state retries
  by the original actor are accepted; conflicting final decisions return 409.
- `POST /api/v1/moderation/submissions/:id/decision`: exactly
  `{decision: "approved"|"rejected", reason}`. Rejection requires a 5–1000
  character reason; approval may use an empty reason. Approval rechecks current
  runtime support for the fixed map.
- Author `PATCH /api/v1/author/publications/:id/visibility` takes
  `{expectedRevision, hidden}`. Moderator
  `PATCH /api/v1/moderation/publications/:id/visibility` takes
  `{expectedRevision, blocked, reason}`. These revisions belong to the
  Publication, not the Working Draft. A stale action returns 409; reload before
  retrying so a newer moderation decision is not overwritten.

Sources are derived from the snapshot's declared channels, not a submitted
search tag. They describe the map's input channels, not an assertion that a
physical sensor was tested or that every declared channel is used on every run.

## Lists, inspection and reporting

Every list has at most 20 `items` and a `nextCursor` UUID or null. Pass `cursor` to
continue. Cursors are checked against the same owner/status/filter; a changed
list can return `INVALID_CURSOR`, requiring a first-page refresh. Publication
version histories are ordered by decreasing version number; other lists use
creation time and UUID for deterministic pagination.

| GET route | Access and contents |
|---|---|
| `/api/v1/author-profile` | Own `{profile}` or null |
| `/api/v1/drafts/:id/publication` | Owner's `{publication}` or null |
| `/api/v1/author/publications` | Owner's managed Publications, each with `latestSubmission` metadata or null |
| `/api/v1/author/publications/:id/submissions` | Owner's numbered submission history and current managed Publication |
| `/api/v1/submissions/:id` | Owner or configured moderator; fixed document, snapshot identity, state and review feedback |
| `/api/v1/publications/:id/events` | Owner or moderator; bounded audit trail without private actor IDs or report-resolution text |
| `/api/v1/community/publications` | Public approved collection; optional `q`, `difficulty`, `source`, public `author` UUID |
| `/api/v1/community/authors/:id` | Chosen public profile only |
| `/api/v1/community/publications/:id/versions` | Public approved history while Publication is available |
| `/api/v1/community/my-reports` | Verified reader's own reports and their resolutions |
| `/api/v1/moderation/submissions` | Moderator pending queue; `canReview` false for their own work |
| `/api/v1/moderation/blocked-publications` | Configured moderator; blocked managed Publications with latest Submission and independent `canModerate` flag |
| `/api/v1/moderation/reports` | Moderator open report queue; no reporter contact/account identity |

Search is bounded to 80 characters; `%`, `_` and backslash are literal search
characters. Drafts, rejected/pending submissions, hidden and blocked Publications
are excluded. Metadata lists do not download complete map documents.

`POST /api/v1/community/publications/:id/versions/:number/reports` takes exactly
`{category, details}`, for a signed-in reader and an available Approved Version.
Categories are `spam|offensive|unplayable|privacy|other`, with details 5–1000
characters. One original report per reader/version is retained. Concurrent exact
retries return the same report (201/200); differing duplicate content returns 409.
The original reader can retry after takedown, while new reports require public
availability. This does not make the hidden map downloadable.

`POST /api/v1/moderation/reports/:id/resolution` takes
`{status: "dismissed"|"action_taken", reason}` (5–1000 characters). A resolution
is final and exact retries are idempotent. `action_taken` requires an explicit
Publication block first, so resolving a report does not silently change
visibility. The private resolution remains available to its reader and
moderators, including after unblocking. No external message is sent.

## Public gameplay and completion receipts

On mobile, **Published stages** browses approved visible maps with search,
difficulty/input filters and server cursor pagination. A Web **Copy version link**
URL can also be pasted into **Fixed public version link → Open fixed version**.
The detail verifies the requested version, locally supported components/rules/art
pack and complete map hash before **Play this public version** can open the
ordinary game. Both this entry and **Enter workshop playtest** are available in
normal builds; public links and temporary PIN/QR credentials remain separate.
The transport defaults to the public `https://wanderfold.app` API. Explicit
loopback development and other canonical HTTPS build origins remain available;
see [mobile deployment configuration](DEPLOYED_MOBILE_TESTING.md). Links cannot
change the configured host, redirect requests or forward credentials to another
destination.

A public version has its own result capability, independent of an author's
temporary PIN/QR session. The client first downloads and verifies a fixed public
version, then sends exactly `{versionId, contentHash}` to:

```text
POST /api/v1/community/publications/{publicationId}/versions/{number}/play-grants
```

The 201 response contains the same `{id, author, version, document}` plus
`resultGrant: {id, token, createdAt, expiresAt}`. The raw token is returned only
to this caller; PostgreSQL stores its hash. The grant expires exactly seven days
after creation. Starting requires an approved version in a visible, unblocked
Publication; the caller's reviewed version ID/hash must still match. A later
approved release does not rewrite an older approved version.

After actual gameplay completes, the client sends a Bearer result token to
`POST /api/v1/community/play-grants/{grantId}/results`. The body is
`{publicationId, versionId, versionNumber, completion}`; `completion` is the
existing `PlaytestReport`, containing the snapshot/hash/rules identity, a stable
clientResultId, attempts, duration and input-origin summary. It contains no raw
audio, camera frame, precise location or user identity.

The response is `{created, result}`: 201 for a new result and 200 for an identical
retry. The receipt includes its ID, grant ID, unchanged report, receivedAt and
`clientClaimed: true`. Preserve the complete payload and clientResultId across an
uncertain retry. Reusing the same ID with different data returns 409
`RESULT_KEY_CONFLICT`. Publication/version mismatch and snapshot/rules mismatch
return 409; an undeclared world-input source returns 422. Missing authorization
returns 401 and an unknown credential returns generic 404.

Hiding or blocking a Publication rejects new downloads/starts. Already-issued
grants can still deliver their downloaded run's offline completion until expiry;
they cannot download another hidden version. At expiry, reporting, including an
otherwise identical retry, returns 410 `PUBLIC_PLAY_EXPIRED`. Client-claimed
reports are reception records, not replay verification, anti-cheat proof or
evidence of physical sensor use.

The mobile completion callback first persists the exact report and its grant in
`<app-support>/swaybound/public-results-v1`, separate from campaign and temporary
playtest storage. Two checksummed copies, flushed replacement and serialized
writes support recovery. Pending results survive restart and uncertain replies;
**Retry public results** resends the same payload and clientResultId. **Received**
requires the acknowledgement to match the grant and complete fixed-version report.
Terminal expiry/rejection moves the retained completion into local history without
its credential. The queue holds at most 32 pending and 32 recent history entries.

Backgrounding pauses gameplay and further delivery attempts; an in-flight response
may still be saved. Foregrounding resumes queued delivery. The current issued run
can finish offline, but an unfinished game or its grant is not restored after
process termination. If initial completion storage fails, the completion screen
offers **Retry saving public result** and an explicit leave-without-saving action.
Debug public details expose **Play an input replay** through the existing validated
replay UI. The ordinary simulation must still reach its goal, and reports retain
`replay` input origin; this is not hardware evidence.

The authenticated author reads
`GET /api/v1/author/publications/{publicationId}/play-results?version=1&cursor=...`.
Omitting `version` selects all versions. Results are ordered by receivedAt and ID,
20 per page. Cursors must belong to the same Publication/filter. Returned rows
omit grant IDs, tokens and private account fields; another author receives 404.
In **Author’s desk → Manage versions**, **Version N results** shows received time,
attempts, duration and reported control/input origins for that approved version,
with refresh, empty/error states and server-cursor **Older results** pagination.

The Publication row serializes starts and visibility changes, enforcing 512
unexpired grants per version. The grant row serializes result writes, enforcing
32 results per grant and exact concurrent retry semantics. Composite foreign
keys bind each grant to its Publication/version; database triggers prevent
grant/result updates and starts from unapproved or hidden content. Distinct
PostgreSQL-backed socket-IP limits allow 20 starts/minute, 60 starts/hour and 60
report attempts/minute. Forwarding headers do not choose that identity.

The shared contract and V1/V2 fixtures live in `packages/contracts/src/public-play.ts`
and `fixtures/public-play/`. Client parsers verify metadata, supported components,
rules/art pack and canonical map hash before play. The dedicated integration and
compiled HTTP checks are recorded in the existing
[API evidence](evidence/2026-09-09-publication-api/README.md).

## Storage and limits

The migration adds Author Profile, Publication, Publication Version, Publication
Event and Community Report tables. Composite foreign keys bind each version to
its own draft/snapshot and each selected version/report to its Publication.
PostgreSQL triggers protect immutable payloads/final decisions/audit updates and
prevent selecting an unapproved version or creating a foreign author's
Publication. Product routes do not delete published history. Account/draft
deletion is currently only a test-cleanup/internal operation; a future retention
feature must not prune snapshots still referenced by Publications.

Submission writes lock user → draft → Publication, enforcing at most one pending
version per Publication, 20 pending versions per author and 200 lifetime versions
per Publication. A partial unique index also enforces the one-pending rule.
Moderation, visibility and report writes take the Publication lock first. Saved
draft writes retain their original revision conflict behavior. Public version
reads use a consistent transaction snapshot; an already-downloaded map cannot
be recalled by later takedown.

PostgreSQL-backed counters persist across server restarts. The existing
`PlaytestThrottle` table/helper is reused with distinct `community-*` scopes and
`COMMUNITY_RATE_LIMIT` errors: 180 public reads per socket IP/minute; 30
submission attempts per account/hour; 20 report attempts per account/day; other
writes 30 per account/minute. Exact retries count as requests. Spoofed forwarding
headers do not change the socket identity. 429 includes `Retry-After`.

Moderator report rows include `canResolve`, derived from the signed-in user and
the publication author/reporter. Reporter-only rows omit that field. Flags help
the UI explain unavailable actions; the store still authorizes every write.
Blocked Publications remain in their own bounded queue after a report closes.
Inspecting a queued map leads to reason-required block removal and preserves
`hiddenAt`. The list can include a pending publication blocked before approval.

## Reproduce the local checks

From the repository root, with the configured local PostgreSQL cluster:

```sh
bash scripts/node-tool.sh npm run db:migrate:test --workspace @journalocracy/api
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api
bash scripts/node-tool.sh node apps/api/scripts/publication-http-smoke.mjs
bash scripts/node-tool.sh node apps/api/scripts/public-play-http-smoke.mjs
```

The HTTP smoke starts its own `127.0.0.1:3001` listener and requires the dedicated
`swaybound_test` database. It verifies captured-email registration, three
independent fictional identities, fixed review/download, two approvals, old
version identity, unauthorized review rejection, report retry/resolution and
independent hide/block/restore. It cleans its own accounts/mail and stops the
listener. No normal-server admin assignment, public deployment or physical
gameplay is implied. Port 3001 must be available.

The public-play smoke uses isolated port 3002 and the same dedicated test
database. Its synthetic completion reports test transport and persistence only;
its fictional identities are removed and listener stopped when it finishes.

Before using these routes on the normal API, apply the new migration to the
normal local database, rebuild, and restart it; migration never runs implicitly
on startup. See [the evidence ledger](evidence/2026-09-09-publication-api/README.md)
for which environment was actually migrated and tested in this milestone.

## Modification boundaries and remaining work

- `publishing/input.ts`: exact bounded request parsing and allowed filters.
- `publishing/store.ts`: ownership, state transitions, transactions and lists.
- `publishing/views.ts`: deliberately different public/private projections.
- `publishing/routes.ts`: HTTP/session integration, route size and rate limits.
- `snapshots/store.ts`: saved-revision capture shared with temporary playtests.
- Prisma migration: referential and immutable-state guarantees.
- Integration suite: real database races, permission/privacy failures and legacy
  compatibility; HTTP smoke: actual compiled-listener requests.

Web community and mobile public-play screens are integrated. The mobile
`test/public_play/` suite passes 17 focused checks, including shared V1/V2 contract
fixtures, scoped loopback HTTP, recovery/retry and actual mounted keyboard/Prism
replay completion. Those tests use test API responses. The subsequent installed iOS Prism run
completed through the real API and was inspected in the corresponding author view. Keep
authoring recovery/session-lifetime guards intact, and keep an author’s expiring
playtest session separate from a permanent public version link.
