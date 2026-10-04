# Swaybound local playtest protocol

This document describes the implemented API/TypeScript contract after local account/workshop commit `05377be`. Web playtest presentation and mobile network/result-queue integration are the next consumers. This API milestone does not claim those UIs, QR image decoding or a networked simulator completion have already run.

## Version and ownership model

The flow is `Draft → PlaytestSnapshot → PlaytestSession → PlaytestResultGrant → PlaytestResult`. The expanded project has multiple working maps. It now permits one non-revoked session per map and at most eight unexpired active sessions per owner. This deliberately replaces the older MVP's single active session per owner, so testing one map does not invalidate another map's link. Owner session history, explicit revocation, expiry state and exact snapshot/result association are implemented with that expansion.

A snapshot stores the validated saved document, canonical SHA-256, draft revision, title, schema, rules, asset pack and creation time. Creating it locks the owner's user row and the selected draft row, checks the expected saved revision and active draft state, and validates playability and actual runtime support. It shares the draft lock with normal saves. Concurrent saves therefore either follow snapshot capture or cause a stale snapshot request to fail; they cannot replace the snapshot's content.

The same draft/revision reuses its existing immutable snapshot. Later authoring edits do not rewrite it. PostgreSQL rejects UPDATEs to snapshots and accepted results. Operational account/fixture deletion can cascade; immutability is not indefinite retention. There is no public snapshot/result update or draft-delete route.

The explicit support list in `apps/api/src/playtests/runtime.ts` uses reviewed
`WORKSHOP_RUNTIME_PROFILES`: the original Paper capabilities plus ordinary
Cave/Alpine/Round Door component versions and `mountain-modules-v1`. Each pack
has its own closed list; palette visibility and catalogue membership do not
grant execution. Pixel Ruins and retired camera devices remain rejected. QR/PIN,
submission, independent approval and public-play grants use the same gate.
Legacy optional fields stay absent and fixed snapshots retain their original
hashes. Protocol/equivalent-input checks and native phone acceptance remain
separate; deployment follows client/runtime verification.

The 4 October 2026 component extension explicitly adds gate, railPlatform
(versions 1/2), windField (versions 1/2), stabilityBridge, resonanceSwitch and
rhythmLock to all eight scenes. These maps use the existing saved-version,
QR/PIN and fixed public-version protocols. The additive eight-scene fixture
includes both gentle-shake and rhythm gate links; [current verification](evidence/2026-10-04-shared-theme-mechanisms/README.md)
records immutable snapshots and separately identifies synthetic receipts.

Issue #140 additionally reviews `ferryPlatform` V1/V2 in all four packs.
The additive `universal-transports.json` fixture is checked across Paper and
all eight gouache scenes through fixed versions, post-edit PIN/QR resolution,
independent moderation and public result grants. Snapshot envelopes, routes,
result correlation and existing database constraints remain unchanged. Matching
clients/art must precede production capability enablement; synthetic test
receipts do not establish physical-device completion.

## Web-only Paper retirement (4 October 2026)

Paper Theatre remains a supported Mobile/API pack. Shared V1/V2 parsing,
`ASSET_PACKS` order, fixed hashes, runtime profiles, QR/PIN payloads, public
grants and result receipts are unchanged. Web rejects Paper/V1 before mounting
its editor, preview or computer player; no document is rewritten or migrated.

Owner phone-session lists accept optional
`excludeAssetPack=paper-theatre-v1`. This hides sessions by their immutable
snapshot, including V1's implicit Paper identity, before pagination. Web sends
it; callers that omit it retain the original results. Direct session reads,
create/revoke, resolution and reporting retain their original authorization and
behavior. A hidden session may still be active, so Web confirms every fresh
creation before replacing any existing session. Retries use the original
request ID/revision. An acknowledged unavailable result clears only that
completed pending attempt and does not store its access credentials.

See [retirement checks](evidence/2026-10-04-web-paper-retirement/README.md) for
software compatibility evidence. Native phone sensors remain a separate
acceptance step.

## Theme integration handoff

Phone QR/network connectivity and hosted transport are being implemented by
another team member, whose changes are not yet pushed. The theme-editor branch
adds document/runtime support without changing the QR payload, API destination
selection, local transport configuration or result routes. Integrate the
member's pushed connection changes before claiming a hosted phone playthrough.

| Asset pack | Scene identifiers |
| --- | --- |
| `glowworm-gouache-v1` | `glowworm-outdoor`, `glowworm-cave` |
| `alpine-gouache-v1` | `alpine-rain`, `alpine-snow`, `alpine-storm`, `alpine-cliff` |
| `round-door-gouache-v1` | `round-door-pastoral`, `round-door-volcanic` |

All three use V2 and `swaybound-1`. Alpine may additionally carry
`alpineBackground: "mountain-modules-v1"` at width 32 and height 12–512. This
optional field belongs to the canonical document/hash and must survive save,
snapshot, resolve, public-version loading and local recovery. Absent fields on
legacy maps stay absent; clients must not infer or inject the new background.
Explicit Cave scene identifiers take precedence over headlamp inference.

Use the reviewed `WORKSHOP_RUNTIME_PROFILES` and the matching Dart support
manifest when resolving or starting a version. Do not replace them with the
whole component catalogue or only palette checks. Include the new native Alpine
asset directory in the phone build. Older clients continue to reject maps whose
pack, background or component version is unsupported.

Migration `20261003000000_theme_snapshot_capabilities` extends the existing
snapshot CHECK only. It was approved and applied to `swaybound_test`, where all
98 integration cases pass, then to the local `swaybound` app database. The hosted
deployment must apply this migration
before creating new-theme snapshots. The existing mail/hosting implementation
and its migrations belong to the separate deployment work; this change does not
rewrite them. [Theme verification](evidence/2026-10-03-theme-editor/README.md)
separates local protocol fixtures from remaining native-phone acceptance.

## Create, retry, replace and inspect

`POST /api/v1/playtest-sessions` requires a verified owner session and exactly:

```json
{ "draftId": "UUID", "expectedRevision": 4, "requestId": "UUID" }
```

Only the saved database copy is eligible. A structurally valid incomplete working draft stays saveable but cannot create a playtest. A successful create atomically clears/revokes that map's previous session and creates the replacement. Failed validation, revision checks or PIN allocation roll back replacement and leave the prior usable session intact. Archiving a draft does not revoke an already shared immutable playtest; the owner can revoke it explicitly. Archived drafts cannot create new playtests.

The first response is 201 with `{created: true, session, access: {token, pin, qrUrl}}`. Session includes ID, draft ID, creation/expiry/revocation timestamps, state and snapshot metadata. Raw access is returned only then. A repeated identical request UUID for the same map/revision returns 200, the same session metadata and `access: null`; it does not reconstruct credentials. Reusing that UUID for a different expected revision fails with 409. A lost creation response must be followed by inspection and an explicit new creation if the raw grant was not retained.

Web integration must retain the successful access response only in the current tab's `sessionStorage`, scoped by owner/map/session. On reload, validate it against the owner session endpoint, exact snapshot identity and expiry before showing a QR/PIN. Clear it on sign-out, identity mismatch, replacement, revocation or expiry. Keep it out of document recovery, localStorage and logs. Missing access means offer Create New Playtest, not a fabricated recovery of the old PIN.

Owner-only routes:

- `GET /api/v1/drafts/:id/playtest-sessions?cursor=...`: 20 sessions per page, ordered by creation time and ID; validates that a cursor belongs to that map.
- `GET /api/v1/playtest-sessions/:id`: session state, exact snapshot metadata, current draft revision and accepted client reports. For example snapshot revision 4/current draft revision 5. No raw or hashed credentials are returned.
- `POST /api/v1/playtest-sessions/:id/revoke` with `{}`: idempotently revokes access, clears PIN allocation and invalidates result submission. Existing accepted reports remain inspectable.

The Web `X-Swaybound-Account` precondition remains available on owner routes to reject stale shared-cookie account switches. Ownership still comes from the verified session, never that header or a body field.

## Access and result credential lifetimes

Each session expires exactly 24 hours after creation, enforced by the API clock and a database check. PINs are exactly six digits, including leading zeroes, and unique among currently allocated sessions. Expired allocations are cleared before new allocation. Database uniqueness races retry a fresh random PIN in a fully rolled-back transaction; eight unsuccessful attempts fail without replacing the old session.

QR tokens and result credentials use 32 cryptographically random bytes encoded as 43 base64url characters. The server stores SHA-256 digests only. PIN lookup uses HMAC-SHA-256 with a dedicated `PLAYTEST_PIN_HMAC_SECRET`, separate from Better Auth. The local DB helper appends a fresh 48-byte random secret only if the setting is absent, preserving existing secrets. The configuration length check is not proof of entropy; use generated random values. Rotating this secret invalidates existing PIN lookup and throttle keys; explicitly revoke active sessions as part of a rotation rather than implying old PINs remain recoverable.

The QR payload is `swaybound://play/session?token=...`. It contains no map JSON, API address or author identity. The shared parser accepts only this host/path and one token parameter, with no user info, port, fragment or additional parameters. Client API origin is configured separately; a scanned URL must never select an arbitrary network destination. Native deep-link registration and QR-image scanning are separate client integration tasks.

`POST /api/v1/playtest-sessions/resolve` accepts exactly `{pin}` or `{token}` without Web login. It locks the session and rechecks expiry/revocation after acquiring the lock. Each successful resolution returns:

```text
sessionId, expiresAt,
snapshot: id, draftId, draftRevision, title, schemaVersion,
          rulesVersion, assetPackId, contentHash, document, createdAt,
resultGrant: id, token, expiresAt
```

The result grant expires at the same deadline as the session. Repeated resolves and multiple devices get independent credentials; a new resolve does not invalidate the earlier device. There are at most 32 grants per session. A lost resolve response is retried as a new resolve and consumes another grant. At the limit, the author must create a new playtest. Session replacement/revocation invalidates all its grants immediately.

PIN/token resolution is limited per actual socket IP to `PLAYTEST_RESOLVE_LIMIT` per fixed minute (default 10), and six times that limit per fixed hour. Owner creation allows 20 requests per minute; result POSTs allow 60 per socket IP per minute. PostgreSQL counters survive API restarts; forwarded/IP headers cannot change the key. Only HMAC-derived keys are stored, not raw addresses. 429 includes Retry-After. Unknown, invalidated and expired capabilities use the same privacy-preserving 404 response.

All routes remain local, with exact Host/Origin/CORS checks. A native development HTTP client must send the configured local API Origin for mutation/resolve requests. The Android emulator can use an explicit local port reverse for the same loopback host; emulator setup itself is not proved by this protocol document.

## Completion reports and offline delivery

Use `Authorization: Bearer <result token>` on `POST /api/v1/playtest-sessions/:id/results`. No credential belongs in a query string. The shared `PlaytestReport` is strict and bounded:

```text
clientResultId: UUID generated once for this local completion
snapshotId, contentHash, rulesVersion: the resolved immutable identity
outcome: passed
attempts: integer 1..100000
durationMs: integer 1..86400000
inputUsage:
  movement: distinct touch / keyboard / tapHold modes actually used
  world: distinct authored sources with native / equivalent / replay / synthetic origins
```

A gravity-only completion may use no movement inputs; its movement array is empty rather than inventing an input mode. Every listed world source must still include at least one actual origin.

Raw audio, camera frames, coordinates, arbitrary fields and unsupported sources/modes are rejected. The report must match the grant's session/snapshot/hash/rules and may only name world sources used by that snapshot. These remain client claims; this is not trusted ranking or anti-cheat proof.

The first report returns 201. A retry with the same grant/clientResultId and canonical report returns the same accepted record with 200. Changed data under the same key returns 409. Different devices/grants may submit independent reports. Session locks and database uniqueness make concurrent duplicate requests create exactly one record. There are at most 128 accepted reports per session, and owner inspection returns the bounded history. Accepted results contain `clientClaimed: true` and `receivedAt` from the server clock.

The [implemented mobile queue](SWAYBOUND_MOBILE_PLAYTESTS.md) preserves the original payload and grant, displays local completion separately from delivery, and marks delivery only after the matching server acknowledgement. Keep retrying transient failures with backoff while the credential remains valid. This version has **no post-expiry grace period**: revoked/expired grants cannot submit or retry, even if local play happened earlier. Preserve the local completion and clearly report that delivery could not be confirmed. Do not mint a new completion ID on every retry or silently submit an old run through a new session.

## Maintenance and evidence

Migration `20260908011036_playtests` adds the five playtest tables, unique allocations/idempotency keys, relational bindings, explicit lifetime/hash checks and immutable UPDATE triggers. It is applied to local app and test databases and must not be edited after application. Custom SQL indexes/checks/triggers complement the Prisma schema; retain them in future migrations and restore procedures.

The service clock/credential generators are injectable only through internal composition for deterministic concurrency, collision and expiry tests. HTTP input cannot set server time or generate credentials. Normal production composition uses Date and Node cryptographic randomness.

Validation evidence is in `docs/evidence/2026-09-08-playtest-api/`. The real HTTP smoke uses synthetic protocol reports and labels them accordingly. Prior bundled-map simulator completion is a separate observation; the first actual editor save → network snapshot → iOS simulator completion → Web result flow, including an offline process-restart retry, is now recorded in [mobile evidence](evidence/2026-09-08-playtest-mobile/README.md). This does not complete the remaining full-product gates.
