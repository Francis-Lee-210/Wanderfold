# First Release Implementation Guide

[Formal MVP specification — English authority](./FIRST_RELEASE_MVP_SPEC.md) · [简体中文对照版](./FIRST_RELEASE_IMPLEMENTATION_GUIDE_ZH.md)

## Table of Contents

- [1. Purpose and Authority](#guide-1)
- [2. First-Release Outcome](#guide-2)
- [3. System Boundaries](#guide-3)
- [4. Naming and Compatibility Rules](#guide-4)
- [5. LevelDocumentV1](#guide-5)
- [6. PostgreSQL and Prisma Model Rules](#guide-6)
- [7. API Contract](#guide-7)
- [8. Web Implementation](#guide-8)
- [9. Mobile Implementation](#guide-9)
- [10. Placeholder Art and UI](#guide-10)
- [11. Authentication, Security, and Privacy](#guide-11)
- [12. Testing and Quality Gates](#guide-12)
- [13. Suggested Four-Person Workstreams](#guide-13)
- [14. AI-Assisted Development Constraints](#guide-14)
- [15. MVP Delivery Sequence](#guide-15)
- [16. Mandatory Course Delivery Gates](#guide-16)
- [17. Formal Technology Stack and Purpose](#guide-17)
- [18. Final MVP Acceptance Checklist](#guide-18)

<a id="guide-1"></a>

## 1. Purpose and Authority

This guide turns the first-release MVP into implementation constraints for a four-person team and for AI-assisted development.

- The English specification records the confirmed requirements and acceptance baseline. This guide supplies the engineering detail; the MVP Scope is the concise summary. Keep all three and their Chinese references synchronised, and resolve discrepancies before implementation.
- The project name, story, setting, final art direction, and final UI/UX remain TBD.
- The first-release MVP contains Must Have work only.
- A change is not allowed merely because it appears useful; it must serve an agreed Must Have requirement.
- The current COMPSCI 734 Canvas brief and rubric take precedence if they are updated.
- Existing repository contribution rules remain authoritative for Git operations.
- Public publishing, moderation, community browsing, scripts, asset uploads, advanced movement, and final visual polish are not part of this MVP.
- Public Cloud deployment and final course-delivery evidence are mandatory after the MVP, not MVP completion conditions.

<a id="guide-2"></a>

## 2. First-Release Outcome

The release is complete only when both required product flows work.

### 2.1 Offline Official-Level Flow

1. Mobile launches directly into the landscape Home screen without requiring a network connection.
2. The user selects `Play Official Levels`.
3. Mobile loads the bundled `Tutorial` level offline.
4. Tutorial teaches touch movement, the single ground jump, hazards, death and respawn, one-way platforms, and the goal.
5. Completing Tutorial proceeds to the bundled `Basic Level`.
6. Basic Level combines movement, jumping, solid terrain, one-way platforms, directional spikes, death, respawn, and goal completion.
7. Completing Basic Level shows `MVP Complete` and returns safely to Home.

Both levels must use `LevelDocumentV1` and the same Flame gameplay runtime used by downloaded playtest snapshots. Tutorial instructions remain application UI and are not embedded as executable level data.

### 2.2 Web-to-Mobile Playtest Flow

1. A Web user registers and signs in.
2. The user edits one fixed-size Draft and saves it to PostgreSQL.
3. The API validates and freezes the saved content as an immutable `PlaytestSnapshot`.
4. The API creates a 24-hour `PlaytestSession` with a QR token and six-digit PIN.
5. Mobile resolves either credential and downloads the exact snapshot.
6. Mobile validates the schema and SHA-256 content hash.
7. The player completes the snapshot in the Flame runtime.
8. Mobile reports client-claimed `Passed` for the exact snapshot.
9. Web shows that `Passed` result for the session.

No step in either flow may be replaced by seeded success data, an admin shortcut, or a hard-coded success response.

<a id="guide-3"></a>

## 3. System Boundaries

### 3.1 Monorepo layout

```text
apps/
  mobile/                 Flutter application and Flame runtime
  web/                    React application and desktop editor
  api/                    Fastify API, Better Auth, Prisma
packages/
  contracts/              JSON Schema, fixtures, generated TS types
docs/                     Architecture, tests, security, assets, evidence
package.json              npm workspaces and shared commands
.env.example              Variable names only; no real secrets
```

Required ownership boundaries:

- `apps/mobile` may not import TypeScript or Web implementation code.
- `apps/web` may not access PostgreSQL directly.
- `apps/api` is the only authority for identity, ownership, saved drafts, snapshots, sessions, and results.
- `packages/contracts` contains data contracts only; it contains no React, Flame, Fastify, Prisma, or database logic.
- Cross-language compatibility is proved through shared JSON fixtures, not shared runtime code.

### 3.2 Component responsibilities

Mobile owns:

- landscape application shell;
- official bundled levels;
- game simulation and rendering;
- touch controls;
- QR scanning and PIN entry;
- downloaded snapshot validation;
- `Passed` result submission; and
- Android/iOS smoke tests.

Web owns:

- registration, sign-in, and sign-out screens;
- desktop editor UI;
- local edit history and safety copy;
- explicit server save;
- validation feedback;
- QR/PIN presentation; and
- session result display.

API owns:

- Better Auth integration;
- server-side authorisation;
- Prisma and PostgreSQL access;
- request and response validation;
- snapshot creation and hashing;
- PIN and token lifecycle;
- result validation; and
- stable API errors.

Contracts owns:

- `LevelDocumentV1` JSON Schema;
- stable identifiers and validation error codes;
- valid and invalid fixtures;
- TypeScript type generation;
- Dart asset synchronisation; and
- canonicalisation/hash test vectors.

<a id="guide-4"></a>

## 4. Naming and Compatibility Rules

Use these canonical domain terms exactly:

| Term | Meaning |
|---|---|
| `LevelDocumentV1` | Versioned gameplay geometry and supported object data |
| `Draft` | Mutable saved editor state owned by one authenticated Web user |
| `PlaytestSnapshot` | Immutable validated copy of a saved Draft |
| `PlaytestSession` | Temporary access to one snapshot through QR/PIN |
| `PlaytestResult` | Client-claimed result for one session and snapshot hash |
| `ownerId` | Stable Better Auth user identifier used by application records |
| `schemaVersion` | Integer contract version; MVP value is `1` |

Naming conventions:

- TypeScript and Dart types/classes: `PascalCase`.
- TypeScript, Dart, and JSON fields: `lowerCamelCase`.
- PostgreSQL tables and columns: `snake_case`, mapped through Prisma when needed.
- REST paths: lowercase plural resource nouns with hyphens only when required.
- Environment variables: `UPPER_SNAKE_CASE`.
- UUID values: opaque strings; clients must not parse business meaning from them.
- Date/time values: ISO 8601 UTC over JSON and timezone-aware PostgreSQL timestamps.
- Durations: integer milliseconds, never floating-point seconds.

Compatibility rules:

- Never change the meaning of an existing `schemaVersion`.
- Add a new schema version for a breaking contract change.
- Reject unknown object or tile identifiers.
- Do not silently remove unknown JSON fields.
- Do not coerce invalid values into valid values at the API boundary.
- Keep database IDs, ownership, session state, and UI-only instructions outside `LevelDocumentV1`.
- Do not place executable scripts, Dart, JavaScript, HTML, arbitrary URLs, or uploaded asset paths in a level document.

<a id="guide-5"></a>

## 5. `LevelDocumentV1`

### 5.1 Canonical shape

The canonical gameplay document has this conceptual shape:

```json
{
  "schemaVersion": 1,
  "dimensions": {
    "width": 32,
    "height": 18,
    "tileSize": 32
  },
  "terrain": [],
  "objects": []
}
```

Rules:

- `width` is exactly `32`.
- `height` is exactly `18`.
- `tileSize` is exactly `32` logical pixels.
- `terrain` is a deterministic row-major representation of all 576 cells.
- Terrain identifiers are `empty`, `solid`, and `oneWay` only.
- Object identifiers are `playerSpawn`, `goal`, `spikeUp`, `spikeDown`, `spikeLeft`, and `spikeRight` only.
- Object coordinates are integer grid coordinates.
- Exactly one `playerSpawn` is required.
- Exactly one `goal` is required.
- Each cell contains at most one object. Every object, including spawn, goal, and spikes, must occupy `empty` terrain, never `solid` or `oneWay` or another object.
- Place spikes in adjacent empty cells rather than inside supporting terrain.
- Hazards and goals must be inside the map.
- Unknown fields and identifiers fail validation.
- Title, description, database ID, owner, timestamps, playtest status, and UI tutorial text are stored outside the document.

### 5.2 Validation levels

Structural validation checks:

- supported `schemaVersion`;
- exact dimensions and tile count;
- allowed data types and identifiers;
- coordinate bounds;
- required spawn and goal counts;
- illegal terrain/object occupancy and duplicate occupied cells;
- at most 576 objects; and
- at most 64 KiB (65,536 bytes) of validated canonical UTF-8 document data.

Semantic validation checks only deterministic local rules, such as required objects and legal occupancy.

Validation does not include:

- pathfinding;
- jump-reach simulation;
- automatic solvability proof;
- difficulty estimation; or
- anti-cheat verification.

Actual Mobile completion and the `Passed` result provide the MVP's manual playability evidence.

### 5.3 Canonicalisation and hashing

- Validate before canonicalisation.
- Serialise with RFC 8785-compatible JSON canonicalisation.
- Hash canonical UTF-8 bytes with SHA-256.
- Store the lowercase hexadecimal hash as snapshot metadata.
- Do not embed `contentHash` inside the bytes being hashed.
- Web, API, and Mobile must agree on published fixtures and expected hashes.
- Mobile rejects a snapshot if its calculated hash differs from API metadata.

### 5.4 Text and payload limits

- Title is required: trim surrounding whitespace, then require 1–80 Unicode code points.
- Description is optional and at most 500 Unicode code points; represent an empty description as `null`.
- Count Unicode code points, not UTF-16 code units or graphemes, consistently across Web, API, and Dart validation.
- Measure the 64 KiB document limit after validation/canonicalisation, excluding title, description, and other envelope metadata.
- Independently cap the complete application JSON request body at 128 KiB (131,072 bytes), including metadata and whitespace, before JSON parsing. Both limits must pass; reject rather than truncate oversized input.

<a id="guide-6"></a>

## 6. PostgreSQL and Prisma Model Rules

### 6.1 Better Auth data

- Use the official Better Auth Prisma adapter.
- Use the Better Auth CLI to generate the Prisma models required by the selected Better Auth configuration.
- Review the generated models, then use Prisma Migrate to create and apply database migrations; the Better Auth CLI does not replace Prisma Migrate.
- Select a tested, compatible Better Auth and Prisma version pair during Foundation work and pin the exact versions in `package.json` and the lockfile.
- Keep Better Auth tables under the auth module's responsibility.
- Other modules may depend on the stable user ID but may not manipulate passwords or sessions directly.
- Do not duplicate password hashes in application tables.
- Do not create a second custom session system.

### 6.2 Application records

`Draft` requires:

- UUID `id`;
- unique Better Auth `ownerId`;
- bounded `title`;
- nullable bounded `description`;
- integer `schemaVersion`;
- validated `document` as `jsonb`;
- positive integer `revision`;
- `createdAt`; and
- `updatedAt`.

MVP rules:

- API exposes one active Draft per owner.
- A database unique constraint on `ownerId` enforces the one-Draft rule.
- Draft ID remains opaque and stable.
- `PUT /api/v1/draft` is a singleton upsert: the first valid save creates Revision 1 and later valid saves update the same Draft.
- The first save supplies `expectedRevision: null` and succeeds only when no Draft exists; later saves supply the current positive `expectedRevision`.
- An update changes the Draft only when its stored Revision matches `expectedRevision`, then increments Revision in the same transaction.
- A stale create or update returns `409 DRAFT_REVISION_CONFLICT`; it never silently overwrites newer content.
- Deleting, listing, archiving, and multi-draft management are not exposed in the MVP UI.

**Future option — not implemented in the MVP:** if users need multiple Drafts, add a plural `/api/v1/drafts` resource with explicit Draft IDs, listing, creation, selection, and lifecycle operations. This preserves the versioned level contract while replacing the MVP's singleton ownership rule.

`PlaytestSnapshot` requires:

- UUID `id`;
- source `draftId`;
- `ownerId` captured at creation;
- title and description captured at creation;
- integer `schemaVersion`;
- canonical validated `document` as `jsonb`;
- SHA-256 `contentHash`;
- `createdAt`.

Snapshot rules:

- No update route exists.
- A later Draft save does not affect the snapshot.
- Snapshot content used for hashing and download must remain byte-equivalent after canonicalisation.

`PlaytestSession` requires:

- UUID `id`;
- `snapshotId`;
- `ownerId`;
- nullable unique HMAC-SHA-256 `pinLookup` for the active six-digit PIN;
- SHA-256 QR token hash;
- nullable SHA-256 hash of the single current result-access token;
- `createdAt`;
- `expiresAt`; and
- revocation state.

Session rules:

- Expiry is exactly 24 hours after creation.
- Each owner has at most one active `PlaytestSession` in the MVP.
- Creating a session revokes the owner's previous active session and clears its `pinLookup` in the same transaction before inserting the replacement.
- PIN is exactly six numeric digits.
- Calculate `pinLookup` with HMAC-SHA-256 and a dedicated `PLAYTEST_PIN_HMAC_SECRET` containing at least 32 random bytes.
- Do not reuse the Better Auth secret as the PIN HMAC secret; keep both outside source control.
- Before PIN allocation, clear `pinLookup` for expired or revoked sessions. A database unique constraint detects concurrent collisions, which are retried with a new PIN.
- Generate QR and access tokens with a cryptographically secure random generator and at least 128 bits of entropy.
- Store SHA-256 hashes of high-entropy QR and result-access tokens, not raw tokens.
- Each successful resolve generates a fresh result token and atomically replaces the stored hash; it is null until the first successful resolve. The most recently committed resolve wins, including across phones.
- Rotation never changes the snapshot, extends expiry, or removes an existing `Passed`. Failed resolves do not rotate credentials.
- Do not persist the raw PIN, QR token, or result-access token in the server database or logs.
- Do not mark a session expired by trusting the client clock.
- `Passed` does not prevent replay before expiry.
- Rotating `PLAYTEST_PIN_HMAC_SECRET` invalidates active PIN lookups; rotate only with an explicit active-session invalidation or compatibility plan.

**Future option — not implemented in the MVP:** allow multiple active Sessions only when concurrent device testing, multiple Drafts, collaboration, or independent Snapshot links become required. Its benefit is simultaneous testing without invalidating older links, but it requires a Session list/revocation UI, per-Session status, more complex PIN lifecycle rules, and explicit result-to-Session selection.

`PlaytestResult` requires:

- UUID `id`;
- unique `sessionId`;
- `snapshotId`;
- exact `contentHash`;
- result value `passed`;
- `clientClaimed: true`;
- `completedAt` from the API clock.

Result rules:

- The first valid `Passed` creates the result and returns `201`; an identical repeated valid report returns the existing result with `200`.
- A database unique constraint on `sessionId`, plus transactional create-or-read handling after a uniqueness race, enforces idempotency.
- Reject reports for expired, revoked, unknown, or hash-mismatched sessions.
- Validate the current result credential before creating or returning a result, including idempotent repeats. Older replaced credentials must fail even if a result already exists. Test resolve/result races with transactional validity checks.
- Do not describe the result as verified gameplay, replay proof, or anti-cheat evidence.

### 6.3 Database practices

- Use PostgreSQL in development, test, and later deployment environments.
- Use a separate database or schema for automated tests.
- Use Prisma Migrate; do not use production `db push` as the deployment process.
- Review generated SQL before applying a migration.
- Never edit an already-applied shared migration.
- Seed only development/test data and the minimum local test account data required by the chosen Better Auth flow.
- Do not seed fake `Passed` results for acceptance demonstrations.
- Use transactions for save-and-snapshot operations and idempotent result creation.
- Add database unique constraints for `Draft.ownerId`, active `PlaytestSession.pinLookup`, and `PlaytestResult.sessionId`.
- Add non-unique indexes for `snapshotId`, owner/session lookup, expiry cleanup, and result display queries.
- Keep `DATABASE_URL`, `PLAYTEST_PIN_HMAC_SECRET`, and Better Auth secrets outside source control.

<a id="guide-7"></a>

## 7. API Contract

### 7.1 General rules

- Base path is `/api/v1` for application APIs.
- Better Auth uses its documented `/api/auth/*` handler boundary.
- REST payloads are JSON except the health endpoint when no body is required.
- Validate request body, parameters, query, and response schemas.
- Return stable machine-readable error codes.
- Do not expose Prisma errors, stack traces, SQL, secrets, token hashes, or internal table names.
- Use API clock values for creation and expiry decisions.

Recommended application routes:

```text
GET  /api/v1/health
GET  /api/v1/draft
PUT  /api/v1/draft
POST /api/v1/playtest-sessions
GET  /api/v1/playtest-sessions/:sessionId
POST /api/v1/playtest-sessions/resolve
POST /api/v1/playtest-sessions/:sessionId/results
```

### 7.2 Route behaviour

`GET /api/v1/draft`

- Requires Web authentication.
- Returns only the current user's Draft.
- Returns stable `404 DRAFT_NOT_FOUND` when the user has no Draft.
- Never creates a record as a hidden side effect; first creation belongs to the explicit Save through `PUT`.

`PUT /api/v1/draft`

- Requires Web authentication.
- Ignores or rejects client-supplied ownership.
- Validates title, description, and `LevelDocumentV1`.
- Implements singleton upsert for the authenticated owner.
- Accepts `expectedRevision: null` only for first creation and a positive current Revision for later updates.
- Creates Revision 1 only when no Draft exists, or atomically updates and increments the matching Revision.
- Returns `409 DRAFT_REVISION_CONFLICT` for stale creation or update attempts.
- Returns the authoritative saved Draft, new `revision`, and `updatedAt`.

**Future option — not implemented in the MVP:** HTTP `ETag` and `If-Match` can replace body-level `expectedRevision` when the API needs standard conditional-request semantics, interoperable HTTP tooling, caching integration, or more independent clients. The MVP uses an integer Revision because it is simpler to expose, test, and explain; it must not implement both concurrency systems.

`POST /api/v1/playtest-sessions`

- Requires Web authentication.
- Requires the saved Draft to be valid.
- Uses the saved server copy, not unsaved browser state.
- In one transaction, revokes the owner's previous active Session, clears its `pinLookup`, creates an immutable Snapshot, and creates the replacement Session.
- Returns raw QR token/link and PIN only in the creation response.
- Returns expiry, session ID, snapshot ID, and content hash.

`GET /api/v1/playtest-sessions/:sessionId`

- Requires the owning Web user's authentication.
- Returns session state, expiry, snapshot identity, and `Passed` status.
- Never returns stored token hashes or reconstructs raw QR, PIN, or result credentials.

`POST /api/v1/playtest-sessions/resolve`

- Accepts exactly one of `pin` or `token`.
- Is available to Mobile without Web login.
- Is rate-limited through environment-configured policy.
- Validates active state and API-clock expiry.
- Returns snapshot metadata, canonical document, content hash, session ID, and a session-scoped result credential.
- Atomically rotates the result credential on every successful resolve as defined in Section 6.2; only the latest credential can submit, without extending the session.
- Does not reveal whether another user's unrelated Draft exists.

`POST /api/v1/playtest-sessions/:sessionId/results`

- Requires the current session-scoped result credential, including for idempotent retries.
- Accepts only `passed` and exact `contentHash` in the MVP.
- Creates the first valid result with `201`; an identical repeat returns the existing result with `200`.
- Rejects expired, revoked, unknown, and mismatched data.
- Returns the authoritative stored result.

### 7.3 HTTP status expectations

- `200`: successful read/update/resolve/idempotent result.
- `201`: newly created session or result.
- `400`: malformed or structurally invalid request.
- `401`: missing or invalid Web/session credential.
- `403` or privacy-preserving `404`: authenticated but not authorised.
- `404`: unknown public session without disclosing additional data.
- `409`: Draft Revision, PIN-generation, or state conflict that cannot be retried internally.
- `410`: known but expired/revoked playtest access where safe to disclose.
- `413`: document/request exceeds configured limit.
- `429`: configured rate limit exceeded.
- `500`: unexpected server failure with generic client message.

<a id="guide-8"></a>

## 8. Web Implementation

### 8.1 Routes and access

Required routes:

```text
/register
/login
/editor
```

- `/register` and `/login` redirect authenticated users to `/editor`.
- `/editor` requires an authenticated Better Auth session.
- Sign-out clears authenticated Web state and returns to `/login`.
- Do not implement email verification, recovery, OAuth, role management, or admin pages.

### 8.2 Editor architecture

Separate these layers:

- pure TypeScript editor state and commands;
- pure contract validation adapter;
- React UI state;
- Konva rendering/input adapter;
- TanStack Query server-state access; and
- API client.

Rules:

- Konva nodes are views of editor state, not the source of truth.
- Editing commands are testable without rendering a Canvas.
- Undo/Redo stores local command history only.
- Loading a different authoritative Draft clears incompatible edit history.
- TanStack Query does not replace unsaved local editor state.
- Do not store the full editor document in global Context on every pointer move.

### 8.3 Editor behaviour

- Render a fixed 32-by-18 logical grid.
- Support pointer placement and erasure only; pan/zoom is optional only if needed for normal desktop use and must not alter coordinates.
- Required palette: `solid`, `oneWay`, `playerSpawn`, `goal`, four spike directions, `erase`.
- Placing a new spawn removes or relocates the previous spawn through one undoable command.
- Placing a new goal removes or relocates the previous goal through one undoable command.
- Validate the destination before an atomic spawn/goal move. Reject conflicting object placement or terrain painting with a rule/coordinate message; keep all content and Undo history unchanged. Use Erase to remove existing content explicitly.
- Erase removes the selected tile/object at the target cell.
- Directional spike rotation is represented by distinct whitelisted identifiers.
- Title is trimmed and contains 1–80 Unicode code points.
- Description is optional, at most 500 Unicode code points, and empty is `null` (Section 5.4).
- Validation messages identify the affected rule and, where applicable, grid coordinate.
- Test on Mobile remains disabled while invalid, unsaved, saving, or save-failed.

### 8.4 Save and recovery

- Server save happens only on explicit Save.
- Show `Unsaved`, `Saving`, `Saved`, and `Save failed` states.
- Do not display `Saved` before the server response succeeds.
- Warn before route close/navigation when unsaved changes exist.
- Send `expectedRevision` with every Save and preserve local edits when the API returns `409 DRAFT_REVISION_CONFLICT`.
- Before the first server save, maintain the debounced safety copy under `draftSafety:v1:{userId}:new`.
- After the upsert returns a Draft ID, migrate the safety copy to `draftSafety:v1:{userId}:{draftId}` and remove the matching `:new` entry.
- Safety copy is recovery assistance, not authoritative server autosave.
- After successful server save, update or clear the matching safety copy consistently.
- Never restore another user's safety copy.

### 8.5 Test on Mobile panel

- Creates a session only from the latest successful server save.
- Displays QR code, six-digit PIN, 24-hour expiry, snapshot ID/hash summary, and result state.
- Store the creation response's raw QR token/link, PIN, Session ID, Snapshot ID, and expiry only in the current tab's `sessionStorage`, under a key scoped by `userId`.
- On same-tab reload, restore the temporary grant only after confirming its owner Session is still active and its identity/expiry match the API response.
- Clear the temporary grant on sign-out, expiry, revocation, replacement, or identity mismatch; never place raw playtest credentials in `localStorage`.
- If the temporary grant is missing, do not claim the old QR/PIN can be reconstructed. Offer an explicit Create New Playtest action; the API revokes the previous active Session when it creates the replacement.
- Treat `sessionStorage` values as bearer credentials that remain exposed to same-origin JavaScript; prevent untrusted script/HTML execution rather than describing browser storage as XSS protection.
- Polling or controlled refetch may update result status; uncontrolled high-frequency polling is not allowed.
- `Passed` must refer to the exact session and snapshot.
- Expired sessions display an explicit expired state and cannot be silently recreated.

<a id="guide-9"></a>

## 9. Mobile Implementation

### 9.1 Application flow

```text
Home
|- Play Official Levels
|  |- Tutorial
|  `- Basic Level
`- Test a Level
   |- Scan QR
   `- Enter PIN
```

- All screens are landscape.
- Official levels require no network.
- Tutorial completion proceeds to Basic Level.
- Basic Level completion shows `MVP Complete` and returns safely to Home.
- Test a Level resolves remote access, validates content, launches gameplay, and reports `Passed`.

### 9.2 Gameplay boundary

Retain the accepted [deterministic kinematic movement ADR](./adr/0001-use-deterministic-kinematic-player-movement.md) and [movement design](./PLAYER_MOVEMENT_DESIGN.md): pure-Dart fixed-step simulation and explicit collision, with Flame as presentation/lifecycle adapter. Extend the movement slice for the required mechanics below; its earlier exclusions are not exclusions from the full MVP.

Included:

- horizontal movement;
- one ground jump;
- gravity;
- variable jump height;
- coyote time;
- jump buffering;
- solid collision;
- one-way platforms;
- directional spike death;
- out-of-bounds death;
- spawn and respawn;
- goal completion;
- pause, resume, restart, exit; and
- attempts counter.

Excluded:

- double jump;
- dash;
- wall jump or wall slide;
- slopes;
- moving platforms;
- checkpoints;
- lives or game-over systems;
- enemies, combat, inventory, skills, score, or timer systems;
- animation system, skins, audio, and haptics.

Keep all tuning values in one documented configuration object, such as:

```text
GameTuning
|- moveSpeed
|- groundAcceleration
|- airAcceleration
|- gravity
|- jumpVelocity
|- coyoteTimeMs
|- jumpBufferMs
|- deathFeedbackMs
|- outOfBoundsMargin
```

Do not scatter tuning constants across components.

### 9.3 Player state

Use explicit states equivalent to:

```text
spawning -> alive
alive -> dying -> respawning -> alive
alive -> completed
```

- Input affects movement only in `alive`.
- Hazard and out-of-bounds death transition once to `dying`.
- `dying` locks input and shows approximately 500 ms of feedback.
- Respawn restores position and velocity and increments attempts exactly once.
- Entering any official or remote level starts at Attempt 1. Pause/Resume preserve the current attempt and clear stale held input.
- Goal transition happens once and prevents later death/result duplication.
- Restart resets the current level and attempts to 1; it does not create or extend a remote session. Clear held input on restart, focus loss, unload, and disposal; Exit returns safely to Home.

### 9.4 Tutorial and Basic Level

Tutorial:

- uses application overlays, not contract-embedded scripts;
- teaches left/right touch controls;
- teaches the single jump;
- demonstrates a safe death and respawn;
- demonstrates one-way platform behaviour;
- demonstrates directional spike danger; and
- requires reaching the goal.

Basic Level:

- uses the same contract and runtime as remote playtests;
- combines movement, jumping, solid ground, one-way platforms, spikes, and goal;
- remains short enough for repeated assessment demonstrations; and
- has no advanced movement requirement.

### 9.5 QR/PIN and network errors

- Request Camera permission only after the user selects Scan QR.
- Explain the permission purpose in platform configuration and UI.
- Camera denial returns safely and leaves Enter PIN available.
- QR parser accepts only the documented application token/link form.
- PIN accepts exactly six numeric digits.
- Show explicit loading, invalid, expired, network-error, and retry states.
- Never launch gameplay before schema and hash validation pass.
- Do not cache a remote playtest as permanent community content.
- Session replay is allowed only until API-clock expiry.
- Re-resolving on any phone replaces the previous result credential. An older phone may still show its loaded level, but a rejected obsolete-credential submission must not display stored `Passed`; explain invalid access and offer explicit re-resolution, not endless retries.

### 9.6 Android and iOS

- Keep platform-specific code limited to permissions and required plugin configuration.
- Run an early build-and-launch smoke test on both platforms.
- Run the official levels and PIN path on both platforms.
- Run QR scanning on at least one physical phone.
- Do not require store publication or production signing for MVP completion.

<a id="guide-10"></a>

## 10. Placeholder Art and UI

Required assets:

- transparent player PNG;
- transparent solid-platform PNG;
- transparent one-way-platform PNG or clearly differentiated variant;
- transparent spike PNG that can be oriented without ambiguity;
- transparent goal PNG; and
- separate landscape background PNG.

Rules:

- Use a curated static subset of [Pixel Frog's Pixel Adventure 1](https://pixelfrog-assets.itch.io/pixel-adventure-1), under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/), as the default replaceable MVP source. This replaces the AI-generated-only policy, not the required visual roles above.
- Inspect the actual archive and chosen files before import; select static frames and adapt suitable elements where needed for transparency and readability. Source selection is not evidence of completed integration.
- Keep hitboxes based on logical gameplay geometry, not opaque image pixels.
- Do not introduce animations, sprite-state machines, skins, parallax systems, or final art pipelines.
- Do not import the pack's animations, extra mechanics, or demo code, or treat it as a final product identity. Use only assets with the documented rights; do not imply author endorsement.
- Record author, source URL, exact licence/link, actual retrieval date, archive/checksum, selected source files, purpose, and transformations. CC0 does not require attribution; provenance remains a project requirement. Do not invent a pack version or checksum, or apply its asset licence to repository code.
- Preserve generator/date/purpose/prompt/modification records for any retained older assets. The current opaque Solid Platform placeholder is a movement-slice limitation, not satisfaction of the transparent-asset requirement.
- UI needs clarity and usable touch targets; it does not need final branding or visual polish.

<a id="guide-11"></a>

## 11. Authentication, Security, and Privacy

### 11.1 Better Auth

- Use email and password registration through Better Auth.
- Use Better Auth's password and session implementation; never store or compare plaintext passwords.
- Keep all auth wiring in an API auth module and a narrow Web auth client.
- Use the Better Auth user ID as the stable application identity.
- Do not expose Better Auth internal table structure through application API contracts.
- Do not add email verification, password reset, OAuth, admin roles, or custom identity flows.

### 11.2 Authorisation

- Authentication is not authorisation.
- Every Draft and owner-only Playtest query must filter by server-session `userId`.
- Never trust `ownerId` from request JSON, query, route, localStorage, or hidden form fields.
- Test cross-user reads and writes explicitly.
- Prefer privacy-preserving not-found behaviour where revealing record existence is unnecessary.

### 11.3 API and token security

- Use HTTPS in later public deployment.
- Restrict CORS to configured origins and enable credentials only where required.
- Configure production cookie security for the deployed domain.
- Rate-limit registration, sign-in, session resolve, PIN, and token endpoints through environment settings, including bounded failed-attempt handling for PIN resolution.
- Use cryptographically secure random values.
- Hash high-entropy QR/result tokens with SHA-256; derive six-digit PIN lookups with HMAC-SHA-256 and the dedicated `PLAYTEST_PIN_HMAC_SECRET`.
- Do not put raw QR tokens, result tokens, or PINs in logs, exceptions, analytics, or database query messages.
- Enforce the 128 KiB application JSON body limit before parsing and the independent 64 KiB canonical document limit (Section 5.4).
- Return generic production errors.

### 11.4 Secrets and data minimisation

- Commit `.env.example`; ignore every real `.env`.
- Never commit `DATABASE_URL`, Better Auth secrets, `PLAYTEST_PIN_HMAC_SECRET`, passwords, session tokens, or provider credentials.
- Do not use production user data in tests.
- Collect only the email and data required for the MVP account and draft flow.
- Do not log passwords or full authentication/session credentials.

### 11.5 MVP OWASP checklist

At minimum, record checks for:

- Broken Access Control;
- Injection;
- Identification and Authentication Failures;
- Security Misconfiguration;
- Vulnerable and Outdated Components;
- Cryptographic Failures; and
- Security Logging and Monitoring Failures.

The checklist must identify relevant controls and tests. It must not claim full OWASP compliance.

<a id="guide-12"></a>

## 12. Testing and Quality Gates

### 12.1 Test ownership

- Every contributor writes and runs tests for their own implementation.
- Mobile/Game owns game and Mobile tests.
- Web/Editor owns editor and Web tests.
- API/Data/Auth owns API, database, auth, and authorisation tests.
- Contracts/Integration/QA owns shared fixture parity and coordinates end-to-end acceptance.
- Integration ownership does not transfer all testing responsibility to one person.

### 12.2 Required automated coverage

Contracts:

- valid fixture accepted in TypeScript and Dart;
- invalid fixtures return stable matching error codes;
- canonical fixture produces the same SHA-256 hash;
- unknown identifiers and fields are rejected;
- occupancy, duplicate-cell, 576-object, Unicode title/description, and document/body-size boundaries agree across clients and API.

Mobile:

- movement direction and stopping;
- ground jump and no air second jump;
- coyote time and jump buffer;
- variable jump release;
- spike and out-of-bounds death;
- input lock and single attempt increment;
- respawn state reset;
- Attempt 1 on entry, exactly one increment per death/respawn, and Restart-to-1 without session renewal;
- one-way platform behaviour;
- goal completion once;
- QR/PIN input validation; and
- snapshot hash rejection.

Web:

- tool selection and placement;
- unique spawn and goal commands;
- conflicting placement rejection without mutation or an Undo entry;
- erase;
- Undo/Redo;
- structural validation messages;
- unsaved/saving/saved/error states;
- navigation warning;
- provisional safety-copy creation, key migration, user isolation, and recovery;
- playtest `sessionStorage` restore, clear, expiry, and missing-grant replacement behaviour;
- authentication route guard; and
- Test on Mobile disabled/enabled rules.

API:

- registration/session integration through supported Better Auth test flow;
- unauthenticated Draft access rejected;
- cross-user Draft read/write rejected;
- singleton Draft upsert, owner uniqueness, Revision increment, stale Revision conflict, and invalid document rejection;
- immutable snapshot creation;
- previous active PlaytestSession revocation when a replacement is created;
- HMAC PIN lookup, active uniqueness, collision retry, expired/revoked lookup release, and six-digit validation;
- QR token hash storage;
- valid and expired resolve;
- fresh result-token rotation on every successful resolve, rejection of obsolete credentials even for existing results, and concurrent resolve/result validity;
- mismatched hash rejection;
- database-enforced idempotent `Passed`, including concurrent duplicate submissions; and
- health endpoint.

### 12.3 Integration and device gates

Required MVP manual/integration sequence:

1. Start test PostgreSQL and apply migrations.
2. Start API and Web with test-safe configuration.
3. Register and sign in through Web.
4. Build a valid map and save it.
5. Create a playtest and capture QR/PIN.
6. Resolve on a physical phone.
7. Complete the exact snapshot.
8. Confirm Mobile reports `Passed`.
9. Confirm Web displays `Passed`.
10. Confirm another user cannot access the Draft or owner session view.

The recorded final status must be `Passed`. A partial flow, mocked result, or unexplained skipped platform does not pass.

Android/iOS MVP evidence:

- both platforms build and launch;
- official levels run;
- PIN path runs;
- one physical phone runs QR scanning; and
- failures and device details are recorded.

### 12.4 Required commands

The formal repository must expose equivalent repeatable commands for:

```text
npm run typecheck
npm run test
npm run build
npm run contracts:check
npm run test:e2e
flutter analyze
flutter test
flutter test integration_test
```

Command names may follow the repository guide, but no required check may exist only as an undocumented manual step.

<a id="guide-13"></a>

## 13. Suggested Four-Person Workstreams

### 13.1 Mobile/Game

Primary work:

- Flutter app structure and landscape routing;
- Flame game state and tuning;
- collisions, death, respawn, goal;
- official Tutorial and Basic Level;
- QR/PIN Mobile UI;
- Mobile network and contract adapter;
- Android/iOS configuration; and
- Mobile automated/device tests.

### 13.2 Web/Editor

Primary work:

- register/login/editor routes;
- React editor shell;
- pure command model and Undo/Redo;
- Konva rendering/input;
- validation UX;
- explicit save and local safety copy;
- QR/PIN/result panel; and
- Web component/end-to-end tests.

### 13.3 API/Data/Auth

Primary work:

- Fastify module structure;
- Prisma schema and migrations;
- PostgreSQL setup;
- Better Auth integration;
- owner authorisation;
- Draft/snapshot/session/result services;
- token, PIN, expiry, and security configuration; and
- API/database tests.

### 13.4 Contracts/Integration/QA

Primary work:

- `LevelDocumentV1` schema and identifiers;
- fixtures and cross-language validation parity;
- canonicalisation and hash vectors;
- shared API schemas/types;
- CI checks;
- cross-component acceptance coordination;
- device/test evidence;
- placeholder asset provenance; and
- deployment-readiness documentation.

### 13.5 Workload assessment

This split is reasonable only if it remains flexible:

- Mobile/Game and Web/Editor are large feature streams.
- API/Data/Auth is security- and integration-heavy.
- Contracts/Integration/QA starts narrower but expands through CI, cross-language fixtures, device testing, asset evidence, and deployment preparation.
- Contracts/Integration/QA should help whichever stream is blocked after contract work stabilises.
- Weekly planning must review issue count, complexity, blockers, and demonstrable contribution rather than assuming four labels guarantee equal work.

<a id="guide-14"></a>

## 14. AI-Assisted Development Constraints

Before changing code, an AI assistant must:

- identify the assigned Must Have requirement;
- read the affected contract and tests;
- list affected Mobile/Web/API/contract components;
- preserve stable names and boundaries; and
- avoid unrelated edits in a dirty worktree.

An AI assistant must not:

- add excluded features;
- change fixed map dimensions or identifiers without approval;
- rename canonical domain terms;
- bypass Better Auth or authorisation for convenience;
- replace PostgreSQL/Prisma with a local shortcut;
- put ownership or trust decisions in the client;
- bypass Revision checks or silently overwrite a stale Draft;
- implement ETag/`If-Match`, multiple active Sessions, or plural Draft APIs as MVP scope;
- replace PIN HMAC with a plain hash or reuse the Better Auth secret for PIN lookup;
- persist raw QR/PIN/result credentials in the database, logs, or `localStorage`;
- weaken validation to make a test pass;
- commit generated secrets, credentials, caches, build outputs, or local databases;
- claim that client-reported `Passed` is anti-cheat verified;
- commit, push, merge, rewrite history, or change branch policy without explicit authority; or
- claim a check is `Passed` without running it and recording the result.

Implementation changes must remain small, testable, and reviewable. Any schema migration, auth-boundary change, API-breaking change, new dependency, or scope expansion requires team review.

<a id="guide-15"></a>

## 15. MVP Delivery Sequence

### Foundation

- Create monorepo directories and package boundaries.
- Pin Node.js 24 LTS and package manager policy.
- Configure TypeScript, Flutter analysis, CI, and environment templates.
- Create PostgreSQL and Prisma foundation.
- Use the Better Auth CLI to generate required Prisma models, review them, create migrations through Prisma Migrate, and integrate the registration/session foundation.
- Configure a separate PIN HMAC secret, required uniqueness constraints, and Session lookup lifecycle rules.
- Define `LevelDocumentV1`, fixtures, and hash vectors.

### Vertical slice

- Implement singleton Draft upsert, Revision conflict handling, ownership, and safety-copy key migration.
- Implement minimum Web editor.
- Implement minimum Flame runtime.
- Create immutable snapshots and single-active PlaytestSession replacement.
- Resolve QR/PIN on Mobile.
- Report and display `Passed`.

### MVP hardening

- Add both official levels and tutorial overlays.
- Finish Undo/Redo, recovery, errors, pause/restart, and placeholder art.
- Complete automated tests and security checklist.
- Run Android/iOS smoke tests.
- Run the physical-phone acceptance flow.
- Record all required checks as `Passed`.

<a id="guide-16"></a>

## 16. Mandatory Course Delivery Gates — Not Part of the First MVP

These items are mandatory before the assessed implementation submission but do not block the first local/LAN MVP:

### Public deployment

- Deploy Web, Fastify API, and persistent PostgreSQL to an HTTPS-accessible environment.
- The selected platform may build the applications directly from the repository.
- Apply Prisma migrations through a documented deployment command.
- Verify persistence across API restart/redeployment.
- Verify Web and a physical phone complete QR/PIN playtesting over an external network.
- Publish assessor-safe run/test instructions and working URLs.

Do not postpone the first thin staging deployment until the final days. Perform it after the local vertical slice is stable so CORS, secure cookies, PostgreSQL SSL, migration, environment, and Mobile networking issues are discovered early.

### Full platform verification

- Complete the full official-level and remote-playtest matrix on Android and iOS.
- Record device/OS, build mode, date, result, and known limitations.
- Store no personal device identifiers beyond what the test evidence needs.

### Performance evidence

- Establish documented warm-environment API, Web editor, and Mobile frame/load budgets.
- Run repeatable API load tests after deployment stabilises.
- Record expected cold-start behaviour separately.
- Require no unexplained 5xx responses and no sustained game/editor jank.
- Keep results and commands in repository documentation.

### Final security evidence

- Complete the relevant OWASP mapping.
- Verify deployed CORS, cookie, HTTPS, rate-limit, error, secret, and authorisation behaviour.
- Run dependency/security checks and record known accepted risks.
- Do not claim certification or complete OWASP compliance.

### Course repository evidence

- README includes overview, architecture, features, setup, environment, migrations, test commands, deployment URLs, and known limitations.
- GitHub Project records planning, ownership, and progress.
- Wiki records at least weekly meeting minutes and task allocation.
- Commits remain regular, fine-grained, attributable, and consistent with the repository workflow.
- `.gitignore` excludes dependencies, builds, caches, local data, and secrets without hiding required source/assets.

<a id="guide-17"></a>

## 17. Formal Technology Stack and Purpose

### 17.1 Concise Stack

- Node.js 24 LTS
- Flutter and Dart
- Flame
- TypeScript
- React
- Fastify
- PostgreSQL
- Prisma
- Better Auth

### 17.2 Detailed Stack and Purpose

| Area | Technology | Purpose |
|---|---|---|
| Runtime | Node.js 24 LTS | Supported production JavaScript runtime |
| Monorepo | npm workspaces | Web/API/contracts package management and shared commands |
| Mobile | Flutter and Dart | Required Android/iOS application and UI |
| Game | Flame plus pure-Dart kinematic core | Flame presentation/lifecycle, components, input, and camera; deterministic movement and collision in the accepted pure-Dart core |
| Mobile state | Provider plus local widget state | Shared durable state plus ephemeral screen state |
| Mobile routing | `go_router` | Explicit application navigation |
| Mobile HTTP | `package:http` | REST requests to Fastify |
| Mobile QR | `mobile_scanner` | Camera-based QR resolution |
| Web | React and TypeScript | Desktop authentication/editor application |
| Web build | Vite | Development server and production build |
| Web routing | React Router | Register/login/editor routes |
| Editor rendering | Konva and `react-konva` | Grid canvas and pointer interaction |
| Web server state | TanStack Query | API fetching, mutations, status, invalidation |
| Web styling | CSS Modules and custom properties | Scoped styles and minimal tokens |
| Backend | Fastify and TypeScript | Authoritative REST API and schema hooks |
| Database | PostgreSQL | Relational integrity, transactions, persistent `jsonb` |
| Data layer | Prisma | Schema, migrations, type-safe access, transactions |
| Identity | Better Auth | Web email/password registration and sessions |
| API/contract validation | JSON Schema and Ajv | Strict language-neutral validation |
| Integrity | RFC 8785-compatible canonicalisation and SHA-256 | Immutable cross-client snapshot verification |
| Web/API tests | Vitest | TypeScript unit and integration tests |
| React tests | React Testing Library | Behaviour-focused component tests |
| API integration | Fastify `inject()` | Route tests without network ports |
| Mobile tests | `test`, `flutter_test`, `integration_test` | Logic, widget, and device-level validation |
| Web E2E | Playwright | Registration/editor/session browser flow |
| CI | GitHub Actions | Repeatable analysis, tests, builds, and contract checks |
| Later performance | `autocannon` or equivalent documented tool | Deployed API baseline/load evidence |

Technology versions must be pinned by lockfiles and project configuration. During Foundation work, record and test one compatible Better Auth and Prisma version pair; do not use unbounded `latest` dependencies in reproducible builds or CI.

<a id="guide-18"></a>

## 18. Final MVP Acceptance Checklist

- [ ] Repository boundaries and names match this guide.
- [ ] Project name, story, setting, final art, and final UI remain explicitly TBD; selecting replaceable MVP art does not settle them.
- [ ] The curated static Pixel Adventure assets meet all required visual roles and transparency rules with source/licence/modification evidence, without animation or gameplay expansion.
- [ ] `LevelDocumentV1` fixtures pass in TypeScript and Dart.
- [ ] Web registration, login, logout, and route protection pass.
- [ ] Draft singleton upsert, Revision conflict, ownership uniqueness, and cross-user denial pass against PostgreSQL.
- [ ] Editor tools, validation, Undo/Redo, and recovery pass.
- [ ] Tutorial and Basic Level pass on the shared Flame runtime.
- [ ] Movement, jump, death, respawn, pause, restart, and goal pass.
- [ ] Snapshot immutability, single-active-Session replacement, HMAC PIN lookup, token, expiry, hash, and idempotent result checks pass.
- [ ] Physical-phone QR/PIN flow reports `Passed` and Web displays it.
- [ ] Android and iOS build-and-launch smoke tests pass.
- [ ] Required automated checks and builds report `Passed`.
- [ ] Required secrets and local data are absent from Git.
- [ ] MVP security checklist is recorded without exaggerated claims.
- [ ] Public deployment and final course gates are clearly recorded as mandatory post-MVP work.
