# First Release MVP Specification

[简体中文对照版](./FIRST_RELEASE_MVP_SPEC_ZH.md)

**Specification status:** Confirmed requirements consolidated on 2026-09-11; pending normal team review and merge. Implementation is incomplete. This is the first-release MVP specification, not a report that the MVP has passed acceptance.

**Primary owner:** @RIOne1 — specification maintenance, bilingual consistency, and acceptance coordination. Implementation ownership belongs to the members who take the individual implementation issues; this does not assign all MVP development to the specification owner.

**Documentation task:** [#15 — docs: add the first-release MVP specification](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/15). Priority: High. This task delivers the specification documents, not the implemented MVP.

**Authority:** This English document is the authoritative first-release specification. The Chinese companion is a reference translation with matching section structure, US/D/AC identifiers, and scope; update both together. The MVP Scope remains the concise scope summary and the Implementation Guide supplies detailed engineering constraints. If they conflict with a confirmed rule here, resolve the discrepancy and synchronise the documents before implementation; do not silently choose a different requirement. Current official course requirements, repository contribution rules, and accepted ADRs retain authority in their respective areas. GitHub Issues track work and decisions; #15 tracks delivery of this specification. This consolidates [the original documentation work in #4](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/4) without reopening that completed task.

## Problem Statement

A level creator needs to build a small platformer level on a desktop and test exactly that saved level on a phone. The creator needs to know which version was played and whether a completion report belongs to it. A mobile player also needs a short offline introduction that teaches the same controls and mechanics used by downloaded levels.

The repository currently has runnable application foundations and a first Mobile movement slice, but these do not yet form a complete product. A debug movement room cannot demonstrate offline official-level progression, saved editor state, immutable cross-device playtesting, or a result returned to the creator. The first release must connect these behaviours without implying that community publishing, final visual design, or the full assessed submission has been completed.

## Solution

### Goal and scope

Deliver every agreed first-release Must Have through two complete user journeys. Preserve the existing MVP scope, architecture, and security boundaries. The approved art change selects a curated static subset of Pixel Frog's Pixel Adventure 1 as replaceable first-release artwork. The additional decisions below close previously unspecified behaviour; they do not introduce advanced gameplay or community functionality.

**Offline Official-Level Flow:** Launch Mobile in landscape without a network connection; select `Play Official Levels`; complete the bundled `Tutorial`, then the bundled `Basic Level`; see `MVP Complete`; return safely to Home. Both levels use `LevelDocumentV1` and the same Flame runtime as downloaded playtests.

**Web-to-Mobile Playtest Flow:** Register and sign in on Web; edit, validate, and explicitly save one Draft to PostgreSQL; create an immutable PlaytestSnapshot and a 24-hour PlaytestSession; display QR/PIN; resolve on Mobile; validate the exact document and hash; reach the goal; submit client-claimed `Passed`; display that result for the same session and snapshot on Web.

The MVP may run locally or over LAN. No step may be replaced by seeded success, an administrator shortcut, or a hard-coded success response. Public Cloud deployment and the remaining course-delivery gates are mandatory later, before the assessed submission, but are not conditions for this first local/LAN MVP.

### Current implementation baseline

The inspected baseline includes the runnable Web/API/Mobile/Contracts foundations and the merged player movement slice from [#13](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/13): deterministic pure-Dart movement, Solid Platform collision, keyboard/multi-touch adapters, Flame integration, and a debug movement room. The 2026-09-11 inspection baseline is `2f0b372`, including the CI policy from [#14](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/14); local main and its remote-tracking ref matched that commit when the #15 documentation branch was inspected. CI optimisation does not add MVP product capability. This is a dated checkout snapshot, not a claim about later remote changes.

The complete level contract, PostgreSQL/Prisma/Better Auth integration, editor, official levels, additional gameplay, QR/PIN access, results, and full acceptance evidence remain to be implemented. Historical movement-test results are not evidence that this entire MVP passes. Art adoption is a requirement; this specification does not claim that the pack has already been downloaded, inspected, or integrated.

## User Stories

### Mobile and offline play

1. **US-01:** As a mobile player, I want Home and every other screen to remain in landscape, so that controls and gameplay use a consistent orientation.
2. **US-02:** As a mobile player, I want Home to offer `Play Official Levels` and `Test a Level`, so that I can choose offline play or a creator's playtest.
3. **US-03:** As an offline player, I want Tutorial and Basic Level bundled with the app, so that I can play without registering or connecting to the network.
4. **US-04:** As a new player, I want Tutorial to teach touch movement, Ground Jump, hazards, death/respawn, one-way platforms, and the goal, so that I can understand the complete basic rule set.
5. **US-05:** As a player, I want Tutorial completion to lead into a short Basic Level that combines those mechanics, so that I can practise what I learned.
6. **US-06:** As a player, I want Basic Level completion to show `MVP Complete` and offer a safe return Home, so that progression has a clear end.
7. **US-07:** As a player, I want simultaneous touch movement and jumping with one variable-height Ground Jump, Coyote Time, and Jump Buffer, so that movement is responsive and predictable.
8. **US-08:** As a player, I want Solid Platforms, one-way platforms, directional spikes, and out-of-bounds death to behave consistently across official and downloaded levels, so that learned rules remain useful.
9. **US-09:** As a player, I want one death event to lock input, show brief feedback, respawn me, and increase attempts once, so that failures are clear without duplicate penalties.
10. **US-10:** As a player, I want Pause and Resume to preserve my current attempt and clear stale held input, so that resuming does not move or jump unexpectedly.
11. **US-11:** As a player, I want Restart to reset this level and attempts to 1, so that I can deliberately begin the current level again.
12. **US-12:** As a player, I want Exit to return safely Home, so that I can leave either kind of level without stuck controls or stale game state.

### Identity and desktop editing

13. **US-13:** As a creator, I want email/password registration, sign-in, and sign-out, so that my saved work belongs to my own account.
14. **US-14:** As a creator, I want the editor protected by authentication and my Draft isolated from other accounts, so that another user cannot read or overwrite it.
15. **US-15:** As a creator, I want one active Draft with a title and optional description, so that the MVP supports a clear, simple editing workflow.
16. **US-16:** As a creator, I want a fixed 32-by-18 grid with 32-pixel logical tiles, so that Web and Mobile interpret the same positions.
17. **US-17:** As a creator, I want Solid Platform, one-way platform, spawn, goal, four spike directions, and erase tools, so that I can build a level using every supported mechanic.
18. **US-18:** As a creator, I want placing a new spawn or goal to move the existing one in a single undoable command, so that I do not accidentally create duplicates.
19. **US-19:** As a creator, I want conflicting placements rejected with a useful explanation, so that objects do not silently overlap or erase unrelated cell content.
20. **US-20:** As a creator, I want Undo and Redo for editing commands, so that I can correct and compare edits locally.
21. **US-21:** As a creator, I want validation messages to identify the rule and relevant coordinate, so that I can fix invalid content before saving or testing.
22. **US-22:** As a creator, I want structural validation distinguished from proof of solvability, so that a valid map is not falsely advertised as completable.
23. **US-23:** As a creator, I want explicit Save with `Unsaved`, `Saving`, `Saved`, and `Save failed` feedback, so that I know whether the server accepted my current work.
24. **US-24:** As a creator editing from more than one tab, I want stale saves rejected without discarding my local edits, so that an older copy cannot silently overwrite a newer Revision.
25. **US-25:** As a creator, I want a warning before leaving with unsaved changes, so that I can decide whether to preserve my work.
26. **US-26:** As a creator, I want a debounced, account-specific local safety copy before and after my first save, so that recoverable edits are not lost after an interruption.
27. **US-27:** As a creator, I want recovery to keep account boundaries and require explicit server saving, so that another person's local data is never restored into my Draft.

### Exact-snapshot mobile playtesting

28. **US-28:** As a creator, I want `Test on Mobile` enabled only when the current Draft is valid and successfully saved, so that the test represents saved content.
29. **US-29:** As a creator, I want a playtest to freeze an immutable snapshot with its own identity and hash, so that later editing cannot change the version being tested.
30. **US-30:** As a creator, I want a new playtest to replace my previous active session, so that there is only one currently shareable MVP playtest.
31. **US-31:** As a creator, I want QR, a six-digit PIN, expiry, snapshot identity, and result state shown together, so that I can open and identify the test on a phone.
32. **US-32:** As a creator, I want a same-tab reload to restore a still-valid temporary QR/PIN grant, so that an ordinary reload does not unnecessarily interrupt testing.
33. **US-33:** As a creator, I want missing or expired grants explained and replaced only through an explicit action, so that the app never pretends it can recover credentials or silently creates a new session.
34. **US-34:** As a mobile tester, I want to scan QR or enter a six-digit PIN without Web login, so that possession of a valid playtest credential is sufficient for temporary access.
35. **US-35:** As a mobile tester, I want Camera permission requested only when I choose scanning and PIN available if permission is denied, so that playtesting remains possible without Camera access.
36. **US-36:** As a mobile tester, I want clear loading, invalid, expired, network-error, and retry states, so that I know why a test cannot open.
37. **US-37:** As a mobile tester, I want the app to verify the session, schema, and content hash before starting, so that it never plays unrecognised or altered level data.
38. **US-38:** As a mobile tester, I want a goal completion to submit `Passed` for the exact session and snapshot hash, so that the creator receives the right result.
39. **US-39:** As a mobile tester, I want network retries to avoid creating duplicate results, so that one completion remains one stored result.
40. **US-40:** As a creator, I want Web to show only the result belonging to the displayed session and snapshot, so that I do not mistake an old result for a new test.
41. **US-41:** As a mobile tester, I want replay available while the session remains valid, so that one reported completion does not end the playtest prematurely.
42. **US-42:** As a mobile tester, I want a clear explanation if another resolution replaces my result credential, so that I can resolve access again instead of repeatedly submitting with an invalid credential.
43. **US-43:** As a creator, I want results explicitly described as client-claimed, so that `Passed` is not mistaken for server-verified gameplay or anti-cheat proof.

### Presentation, team delivery, and verification

44. **US-44:** As a player, I want readable static character, terrain, hazard, goal, and background art, so that presentation communicates the supported rules without changing collision geometry.
45. **US-45:** As a teammate, I want an approved, traceable subset of Pixel Adventure 1 under CC0, so that imported artwork can be understood, maintained, and redistributed with clear provenance.
46. **US-46:** As a teammate, I want final branding and unsupported pack features kept outside the MVP, so that choosing an art source does not expand the gameplay scope.
47. **US-47:** As a developer, I want TypeScript and Dart to validate the same fixtures and hashes, so that integrations do not rely on incompatible assumptions.
48. **US-48:** As an account holder, I want server-side ownership checks, bounded input, rate limiting, and protected credentials, so that the basic product does not depend on trusting the browser or a level document.
49. **US-49:** As a teammate, I want repeatable setup, builds, checks, migrations, and separate test data, so that I can reproduce the work without another developer's private environment.
50. **US-50:** As an assessor or teammate, I want both platforms to build and launch and a physical phone to complete QR-to-game-to-Web acceptance, so that the cross-device product is demonstrated with real evidence.
51. **US-51:** As a contributor, I want to own an individual implementation issue and test my own work, so that responsibility and contribution are visible without assigning the whole MVP to one person.
52. **US-52:** As a bilingual teammate, I want a matching Chinese reference translation that points to the English authority, so that language support does not create conflicting requirements.
53. **US-53:** As a team member, I want explicit post-MVP deployment, performance, platform, and security gates, so that a local MVP is not confused with completion of the assessed submission.

## Implementation Decisions

### D-01 — Architecture, terminology, and compatibility

Maintain separate Mobile, Web, API, and data-only Contracts boundaries. Mobile uses Flutter/Dart and Flame; Web uses React/TypeScript/Vite; the authoritative backend uses Fastify/TypeScript, Prisma, PostgreSQL, and Better Auth. JavaScript packages share npm workspaces and one root lockfile; Flutter remains a separate package with its own lockfile. Configuration and installed toolchain policy remain repository-controlled; this specification does not upgrade dependencies.

Use `LevelDocumentV1`, `Draft`, `PlaytestSnapshot`, `PlaytestSession`, `PlaytestResult`, `ownerId`, and `schemaVersion` consistently. Retain the movement vocabulary `Movement Intent`, `Ground Jump`, `Coyote Time`, `Jump Buffer`, and `Solid Platform`. Use opaque UUIDs for application records, lower-camel-case JSON fields, ISO 8601 UTC timestamps, and integer milliseconds for transmitted durations. Breaking document changes require a new schema version, not changed meanings under version 1.

Only the API decides identity, ownership, persistence, snapshot state, access, and results. Web cannot access PostgreSQL directly. Mobile cannot import TypeScript implementation code. Contracts contain schemas, fixtures, generated types, validation codes, and hash vectors, not UI, game, server, or database logic. Cross-language compatibility is demonstrated through shared data fixtures.

### D-02 — Level geometry, occupancy, and bounds

`LevelDocumentV1` uses `schemaVersion` 1, exactly 32 columns by 18 rows, and a logical tile size of 32 pixels. Terrain is a deterministic row-major array of exactly 576 cells. Its only identifiers are `empty`, `solid`, and `oneWay`. Object identifiers are only `playerSpawn`, `goal`, `spikeUp`, `spikeDown`, `spikeLeft`, and `spikeRight`; coordinates are integer grid positions inside the map.

A saved/playable document has exactly one spawn and one goal. Every cell contains at most one object, and every object occupies `empty` terrain. An object cannot overlap either `solid` or `oneWay`, or another object. Place spikes in adjacent empty cells rather than embedding them inside supporting terrain. Object count is at most 576; this ceiling does not relax any occupancy or unique-object rule.

Reject unknown fields and identifiers, invalid types, out-of-bounds coordinates, invalid occupancy, and unsupported versions. Do not silently strip fields or coerce invalid values. Title, description, database IDs, ownership, timestamps, playtest state, and tutorial UI are outside the level document. Executable content, arbitrary URLs, uploaded asset paths, and third-party sprite filenames are not contract values.

Title is trimmed and contains 1–80 Unicode code points. Optional description contains at most 500 Unicode code points; an empty description is represented as `null`. Count Unicode code points rather than UTF-16 code units or display graphemes. For an unambiguous byte count, measure the 64 KiB document limit on its validated canonical UTF-8 representation (65,536 bytes, excluding envelope metadata). Independently limit the complete application JSON request body to 128 KiB (131,072 bytes) before JSON parsing, including metadata and whitespace. A request must satisfy both limits; formatting must not change document-size or hash results. Boundary and Unicode cases must agree across clients and the API; over-limit requests are rejected rather than truncated.

Validation checks structural and deterministic local rules only. It does not calculate solvability, reachable jumps, or difficulty. Temporary incomplete editor state may exist locally, but saving and playtesting require a valid document.

### D-03 — Canonicalisation and snapshot identity

Validate first, canonicalise JSON using RFC 8785-compatible rules, and calculate SHA-256 over canonical UTF-8 bytes. Store the lowercase hexadecimal content hash as snapshot metadata; the hash is not a field inside the document being hashed. Web, API, and Mobile agree on fixed valid/invalid/hash fixtures. Mobile recalculates the hash and refuses gameplay on mismatch.

The PlaytestSnapshot contains its own UUID, source Draft ID, owner captured at creation, captured title/description, schema version, immutable validated JSONB document, hash, and creation time. No snapshot update endpoint exists. A later Draft save never alters it; the downloaded and stored documents remain byte-equivalent after canonicalisation.

### D-04 — Web identity and PostgreSQL persistence

Use PostgreSQL from the first implementation, Prisma for access and transactions, and Prisma Migrate for reviewed repeatable migrations. Use Better Auth's official Prisma adapter and password/session implementation. Select, test, and pin a compatible Better Auth/Prisma pair during the relevant implementation work. Generate required auth models through the supported tooling, then review and migrate them; do not implement custom password hashing or a second session system.

Derive the application owner from the authenticated server session. Do not trust client-supplied ownership or expose authentication internals as application records. Enforce one mutable Draft per owner with a database unique constraint. A Draft stores an opaque ID, owner, title/description, schema version, validated JSONB document, positive integer Revision, and creation/update timestamps.

The first explicit save creates Revision 1 only if no Draft exists and `expectedRevision` is `null`. Updates require the current positive Revision and atomically increment it. A stale first save or stale update returns `409 DRAFT_REVISION_CONFLICT` without overwriting newer content. Loading a missing Draft returns `404 DRAFT_NOT_FOUND` without secretly creating one. Keep local edits when a conflict occurs; do not silently force-save them.

### D-05 — Desktop editor and recovery

Provide registration, login, and protected editor routes, plus sign-out. Authenticated users are directed to the editor; sign-out clears authenticated application state and returns to login. Use the existing planned separation of pure editor state/commands, validation, React UI, Konva rendering/input, TanStack Query server state, and an API client. Canvas nodes are views, not the source of truth. Editing commands are testable without rendering Canvas.

Provide the required palette, pointer placement, erase, title/description fields, Undo, and Redo. Moving spawn or goal is one atomic undoable command. Reject a conflicting placement or terrain paint without partially changing the level, deleting existing content, or adding an Undo history entry; explain the conflict. Erase is the explicit way to remove existing content. Loading a different authoritative Draft clears incompatible history. Pan/zoom is not a required feature and must not alter logical coordinates if later needed for basic desktop usability.

Save is explicit. Show `Saved` only after API success; preserve `Unsaved`, `Saving`, and `Save failed` distinctions. Warn on navigation/close with unsaved edits. Keep debounced safety copies scoped to account and Draft: use a provisional `new` identity before the first save, migrate to the returned Draft ID after creation, and remove the matching provisional copy. Update or clear the matching copy consistently after successful saves. Never restore a different user's copy or treat the safety copy as authoritative server autosave.

`Test on Mobile` is disabled while invalid, unsaved, saving, or save-failed. Session creation always freezes the saved server copy, never unsaved browser content. Save/session races must not silently label a different Revision as the one being tested: the server uses an atomic saved snapshot, and the returned snapshot identity is authoritative.

### D-06 — PlaytestSession and Web grant lifecycle

A session has its own UUID, snapshot and owner IDs, creation time, expiry, revocation state, nullable unique active PIN lookup, QR-token hash, and a nullable current result-token hash. It expires exactly 24 hours after creation by the API clock. Each owner has at most one active session. Creating a replacement atomically revokes the old session, clears its active PIN lookup, creates an immutable snapshot, and creates the new session. Failed replacement must not leave partially changed state.

Generate a six-digit numeric PIN, preserving leading zeroes. Derive its lookup with HMAC-SHA-256 using a dedicated `PLAYTEST_PIN_HMAC_SECRET` of at least 32 random bytes, separate from Better Auth's secret. Release expired/revoked PIN lookups before allocation; database uniqueness handles races and collisions are retried with a new PIN. Secret rotation needs an explicit active-session invalidation or compatibility plan.

Generate QR and result credentials using cryptographically secure randomness with at least 128 bits of entropy. Store only their SHA-256 hashes. QR carries an opaque token or a strictly documented application link containing that token, never a level document. The scanner accepts only the selected documented form; supporting arbitrary links or operating-system deep linking is not an extra MVP requirement.

Return raw QR/PIN only at session creation. Web displays them with session identity, snapshot ID/hash summary, expiry, and result. The temporary creation grant is stored only in the current tab's account-scoped `sessionStorage`. Restore it after reload only after the authenticated API confirms matching owner-session identity, active state, and expiry. Clear it on sign-out, expiry, revocation, replacement, or mismatch. If missing, offer explicit Create New Playtest; do not claim to reconstruct the old credentials. Do not place raw playtest credentials in `localStorage`.

Use bounded polling or controlled refetch to update the result, with no uncontrolled high-frequency requests. The displayed result must remain bound to the displayed session/snapshot. Do not silently recreate expired sessions.

### D-07 — Mobile access and one current result credential

Mobile resolves exactly one QR token or six-digit PIN without requiring Web login. The API checks active state and its own clock, and returns snapshot metadata, canonical document, hash, session ID, and a session-scoped result credential. Mobile validates before starting and presents useful loading, invalid, expired, network-error, and retry states. Ask for Camera permission only when scanning begins; denial keeps PIN available.

Each successful resolve generates a fresh result credential and atomically replaces the session's stored result-token hash. Initially the hash may be null; only the most recently committed resolve's credential can submit results. A repeat resolve, including on another phone, invalidates older result credentials. It does not change the snapshot, replace the session, erase an existing Passed result, or extend expiry. A rejected resolve must not rotate a credential. Concurrent resolve/result behaviour must follow the same transactional validity rule.

An older device may still display its already-loaded game, but its obsolete credential cannot record `Passed`. If submission is rejected, show that access is no longer valid and offer explicit re-resolution rather than claiming success or retrying indefinitely. Session revocation/expiry still prevents further valid access and results; no permanent offline library or background offline-submission queue is introduced. A result is only reported as stored when the API acknowledges it. Ordinary retry is allowed while access remains valid and must remain idempotent.

### D-08 — Passed and API behaviour

A PlaytestResult stores its UUID, unique session ID, snapshot ID, exact hash, `passed`, `clientClaimed: true`, and the API-clock completion timestamp. Require the current session-scoped credential, an active unexpired session, and the exact snapshot hash. The first valid result returns `201`; an identical repeated valid submission returns the existing result with `200`. A unique session constraint and transactional create-or-read handling cover concurrent duplicates. Reject mismatched, unknown, expired, revoked, or invalid-credential submissions even when a result already exists. `Passed` does not end otherwise-valid replay access.

Use REST/JSON application APIs under `/api/v1` and Better Auth's supported `/api/auth/*` boundary. The agreed route responsibilities are health; authenticated singleton Draft read/upsert; authenticated session creation and owner-only session/result read; unauthenticated credential-based session resolve; and credential-authorised session result submission. These correspond to `GET /api/v1/health`, `GET/PUT /api/v1/draft`, `POST /api/v1/playtest-sessions`, `GET /api/v1/playtest-sessions/:sessionId`, `POST /api/v1/playtest-sessions/resolve`, and `POST /api/v1/playtest-sessions/:sessionId/results`.

Validate body, parameters, query, and response schemas. Use stable error codes and the GUIDE's HTTP meanings: successful operations `200/201`; invalid input `400`; invalid/missing credentials `401`; unauthorised access `403` or privacy-preserving `404` (prefer the latter where existence should not be exposed); unknown resources `404`; unresolvable conflicts `409`; safe-to-disclose expired/revoked access `410`; over-limit payloads `413`; throttled requests `429`; generic unexpected failures `500`. Owner reads never expose credential hashes or reconstruct raw credentials. Result credentials authorise only their session, not owner Draft access.

### D-09 — Mobile runtime, progression, and attempts

Retain the accepted deterministic pure-Dart fixed-step kinematic movement and explicit collision boundary. Flame remains the presentation/lifecycle adapter; do not replace the movement core with Forge2D. Preserve the accepted 120 Hz step, bounded catch-up, responsive tuning, input aggregation, 100 ms Coyote Time, and 120 ms Jump Buffer as the current baseline. Store gameplay tuning centrally. New required mechanics extend this architecture deliberately rather than replacing it because an art pack demonstrates other physics.

Use logical geometry independent of art: 32-by-32 logical player presentation, 20-by-28 hitbox, and existing spawn anchoring. Opposing movement intents resolve predictably; jumping does not create a second airborne jump. Clear held input on pause, focus loss, restart, unload, and disposal. Keep the accepted contained/static presentation baseline; deferred following-camera/scenery ideas are not added to MVP acceptance.

Provide Solid Platforms, one-way platforms, four directional spikes, out-of-bounds death, and a goal. One-way platforms support landing from above while permitting upward passage. Tutorial teaches their behaviour using UI overlays rather than executable level content. Use one runtime and contract for both bundled levels and remote snapshots.

Represent spawning, alive, dying, respawning, and completed explicitly. Only alive movement accepts input. Death occurs once, locks input, shows about 500 ms of feedback, and resets position/velocity for respawn. Enter each level at Attempt 1; a death/respawn increases attempts exactly once. Pause/Resume preserve the attempt; Restart resets the current level and attempts to 1. Restart does not create, renew, or extend a remote session. Goal completion occurs once and prevents subsequent duplicate death/completion/result transitions. Exit safely clears gameplay state and returns Home.

### D-10 — Static Pixel Adventure 1 artwork

Use a curated subset of [Pixel Frog's Pixel Adventure 1](https://pixelfrog-assets.itch.io/pixel-adventure-1) as the default, replaceable MVP presentation source. The official page identifies the PNG pack as [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/), permits modification and redistribution including commercial use, and does not require attribution. The official source and CC0 terms were checked on 2026-09-11. Attribution/provenance is nevertheless a project evidence requirement, not an extra CC0 condition.

Use selected static frames and terrain variants only. Do not import animation playback, sprite-state machines, additional character skins, enemies, collectibles, moving platforms, or other demo mechanics. The selection is not the final product theme, story, visual identity, or final art direction. The pack supplies graphics, not licensed gameplay or demo code for this project.

Supply transparent player, Solid Platform, clearly differentiated one-way platform, directionally readable spike, and goal PNGs, plus a separate landscape background. Preserve logical hitboxes regardless of transparent padding, cropping, or visual appearance. Inspect the actual chosen archive and files before adoption; the public page alone does not prove every selected image satisfies dimensions, transparency, and readability. Adapt suitable pack elements where necessary without introducing new behaviour. Keep the existing opaque Solid Platform image marked as a replaceable movement-slice limitation until a compliant replacement is integrated.

Record author, source URL, exact licence and link, actual retrieval date, archive name/checksum, selected source files, purpose, and transformations such as cropping/scaling/recolouring. Record real downloaded metadata rather than inventing a release version or checksum. Keep a scoped third-party asset notice; CC0 for imported assets does not change the repository's code licence. Preserve truthful provenance for any older generated assets retained during migration. No new AI-generated final-art work is required by this specification.

### D-11 — Security, privacy, and deployability

Use JSON Schema/Ajv input validation, request-size limits before parsing unbounded data, environment-configured CORS, and server-side ownership checks on every relevant operation. Rate-limit registration, sign-in, token/PIN resolution, and relevant credential endpoints with bounded failed-attempt handling. Keep separate development/test/production database contexts, with a dedicated test database or schema and no production user data in tests.

Keep passwords, database credentials, auth secrets, PIN HMAC secrets, raw PINs, QR/result tokens, and session credentials out of source control and logs. Do not expose SQL, Prisma errors, internal tables, stack traces, or credential hashes in API responses. Snapshot content hashes are intentionally public integrity metadata. Safe environment examples, production builds, migration commands, and health checks must support later deployment without source rewrites or hard-coded hostnames, private IPs, ports, and credentials. Configure HTTPS and secure cookies appropriately for later public deployment. Browser storage is not XSS protection; prevent untrusted script/HTML execution.

Use database uniqueness for Draft ownership, active PIN lookup, and one result per session; enforce one active owner session transactionally under concurrency. Add appropriate owner/snapshot/expiry lookup indexes. Review migration SQL and do not edit applied shared migrations or use production schema push as the deployment process. Do not seed fake acceptance results.

Maintain an MVP OWASP risk/control/test checklist for access control, injection, identification/authentication, misconfiguration, vulnerable dependencies, cryptography, and logging/monitoring. Document actual controls and evidence, not certification or complete OWASP compliance.

### D-12 — Team ownership and documentation delivery

The suggested workstreams remain Mobile/Game, Web/Editor, API/Data/Auth, and Contracts/Integration/QA. Members may take separate implementation issues regardless of who maintains this overall spec. Each implementation issue has its own owner, acceptance criteria, tests, and reviewable PR. Every owner tests their own work; integration coordination does not make one person responsible for all testing. Review workload and dependencies weekly.

Keep the English/Chinese MVP scope, implementation guide, and specification synchronised for the approved art policy, attempts, occupancy, limits, and result-credential lifecycle. Both specification documents use matching US/D/AC identifiers and link to each other. Repository delivery follows Issue → latest main → new short-lived issue branch → PR → review/checks → author squash merge. #15 can close after its documentation acceptance criteria and normal review/merge workflow are satisfied. That closure does not declare the product complete: all MVP acceptance criteria below still require implementation and evidence through separately owned work.

## Testing Decisions

### Highest acceptance seam and existing lower seams

Use the user-visible application boundary as the highest acceptance seam, containing the Offline Official-Level Flow and the complete Web/API/PostgreSQL/physical-Mobile/Web flow. Use the real applications and test PostgreSQL. Do not introduce a bypass endpoint, seeded `Passed`, or hard-coded success to make acceptance pass.

Reuse the existing Fastify application-construction/`inject()` seam, React Testing Library shell tests, pure-Dart movement tests, and mounted Flame integration. Extend those seams for application routes and the new mechanics. Add pure TypeScript editor-command tests, shared TypeScript/Dart contract fixtures, Playwright browser flows, and Mobile integration/device coverage during their implementation; these are planned, not currently complete test suites. Assert observable behaviour, not private helper structure, exact database-query call order, or Canvas node internals.

### Required coverage

- **Contracts:** valid and invalid parity, stable error codes, unknown fields/identifiers, exact grid/terrain size, object uniqueness and occupancy, Unicode/size boundaries, and canonical hash vectors.
- **Mobile:** movement/stopping and multi-touch; one Ground Jump; grace windows and variable height; Solid Platform and one-way collision; spike/out-of-bounds death; input lock; one attempt increment; respawn; Restart-to-1; Pause/Resume/Exit input clearing; single goal completion; offline progression; QR/PIN and permission fallback; hash rejection; access replacement; expired/revoked access; successful and failed/retried result submission.
- **Web:** registration/login/logout guards; tools, atomic spawn/goal relocation, conflict rejection and erase; Undo/Redo; validation; Save states; Revision-conflict preservation; navigation warnings; provisional safety-copy migration/recovery/user isolation; saved-only testing; sessionStorage restoration/clearing/missing-grant behaviour; exact-session result display.
- **API/PostgreSQL:** supported Better Auth account/session flow; unauthenticated and cross-user rejection; singleton Draft constraints; stale create/update and concurrent saves; immutable snapshots; atomic session replacement and owner concurrency; six-digit PIN/HMAC/uniqueness/collision retry/cleanup; hash-only credential storage; resolve and result-credential rotation, including concurrent requests; expiry/revocation; exact-hash enforcement; idempotent results including concurrent duplicates; schema/body limits; rate-limit behaviour; safe errors; health.
- **Artwork:** inspect selected files, transparency, directional readability, dimensions, pixel-to-hitbox independence, consistent identifiers across editor/runtime, and complete source/licence/modification evidence. Static artwork must not introduce animation or extra mechanics.

### Repeatable checks and device evidence

Retain current repository validation and expose repeatable equivalents of `npm run typecheck`, `npm run test`, `npm run build`, `npm run contracts:check`, `npm run test:e2e`, `flutter analyze`, `flutter test`, and `flutter test integration_test`. Use the repository's relevant linting/check entry points as well. Required checks cannot exist only as undocumented manual steps. At the inspected baseline, `npm run check` covers available JS/TS lint, typecheck, tests, and builds; Flutter analysis/tests are separate. Contract-parity and end-to-end commands/device suites still need implementation. The current docs-only CI path runs scope detection and CI-policy tests, not application checks; its success cannot establish runtime acceptance. Unrun checks remain unverified; CI configuration alone is not a passing result.

Record Android and iOS build-and-launch success, offline official levels and the PIN path on both platforms, and QR scanning on at least one physical phone. Record device/OS, build mode, date, scenario, result, and known limitations without unnecessary personal device identifiers.

The final local/LAN acceptance starts with a separate test PostgreSQL database and migrations, starts the real API/Web, registers through Web, creates and saves a valid level, creates QR/PIN, resolves on a physical phone, completes the exact snapshot, receives API acknowledgement of `Passed`, and displays it on Web. Also demonstrate that another account cannot access the owner's Draft or owner session view. Record the final outcome as `Passed` only when all steps succeed.

## Acceptance Criteria

These are product-level criteria, not the documentation-only checklist in #15. They are recorded unchecked at this baseline; link actual implementation and verification evidence before marking a criterion satisfied. Agreeing to or merging this specification does not complete the product.

- [ ] **AC-01 — Scope and language:** The English authoritative spec, Chinese reference translation, and affected MVP/GUIDE documents agree on all confirmed requirements; final product identity remains TBD.
- [ ] **AC-02 — Architecture:** Mobile/Web/API/Contracts boundaries, pinned toolchain/dependency policy, safe configuration, repeatable setup/builds/migrations, and health checks are preserved.
- [ ] **AC-03 — Contract:** The exact grid, identifiers, occupancy, object count, Unicode text limits, document/body limits, and strict rejection rules are exercised through shared fixtures.
- [ ] **AC-04 — Integrity:** TypeScript and Dart produce the expected canonical hashes, and Mobile rejects invalid versions and mismatched snapshots before gameplay.
- [ ] **AC-05 — Identity and ownership:** Better Auth registration/login/logout and protected routes work; unauthenticated and cross-user data access is rejected by the API.
- [ ] **AC-06 — Draft:** One owner Draft persists in PostgreSQL; explicit saves create/increment Revision correctly, and stale/concurrent writes cannot overwrite newer content.
- [ ] **AC-07 — Editor:** Every required tool, unique spawn/goal relocation, conflict rejection, erase, Undo/Redo, and actionable validation works.
- [ ] **AC-08 — Save/recovery:** Save-state feedback, navigation warning, local recovery, provisional-key migration, and account isolation pass; a safety copy is never treated as server autosave.
- [ ] **AC-09 — Snapshot/session:** Saved-only testing creates an immutable snapshot and exactly one active owner session; replacement/revocation and concurrent creation are atomic.
- [ ] **AC-10 — Credentials:** Six-digit PIN HMAC/uniqueness/cleanup and hash-only token storage pass; repeat resolve replaces only the active result credential, without extending expiry or deleting results.
- [ ] **AC-11 — Web grant:** QR/PIN/expiry/identity/result display and current-tab grant restore/clear/replacement behaviour pass without persistent raw credentials in localStorage.
- [ ] **AC-12 — Mobile access:** QR and PIN resolve the correct snapshot; Camera denial, invalid credentials, loading, expiry, network failures, retries, and obsolete result credentials have truthful states.
- [ ] **AC-13 — Gameplay:** Required movement, Solid Platforms, one-way platforms, directional spikes, death/respawn, attempts, Pause/Resume/Restart/Exit, and one-time goal completion pass.
- [ ] **AC-14 — Offline progression:** Tutorial and Basic Level work offline on the shared runtime, teach/combine the required mechanics, and end at `MVP Complete` with safe Home navigation.
- [ ] **AC-15 — Results:** Valid exact-hash completion is acknowledged and displayed as client-claimed `Passed`; repeated/concurrent reports are idempotent and invalid access never records success.
- [ ] **AC-16 — Artwork:** The approved static Pixel Adventure subset and any retained migration assets have accurate provenance; all required visual roles and transparency requirements are met without changing hitboxes or adding animation.
- [ ] **AC-17 — Security:** Input/size/rate/CORS/auth/credential controls, isolated test data, safe errors/logs, and an evidence-backed MVP OWASP checklist are complete.
- [ ] **AC-18 — Automated verification:** Relevant analysis, lint, unit/component/integration/E2E, fixture, migration, and build checks actually run and pass with commands/results recorded.
- [ ] **AC-19 — Devices and complete flow:** Android and iOS build/launch, offline levels, and PIN paths pass; a physical-phone QR flow completes the exact snapshot and returns `Passed` to Web; cross-user denial is verified.
- [ ] **AC-20 — Delivery:** Known limitations, per-issue ownership, normal review/merge requirements, and mandatory post-MVP course gates are recorded. Only verified completion of all MVP criteria supports a claim that the first-release product is complete; closing #15 alone does not.

## Out of Scope

No public level publishing, moderation, community browser, likes/votes/comments, uploaded assets, executable level scripts, custom-art editor, multiple Drafts, Draft listing/deletion/archiving, multiple active owner sessions, server autosave history, or concurrent result credentials. Do not add ETag/If-Match alongside the selected body-level Revision system.

No email verification, password recovery, OAuth, administrative UI, complex roles, custom password/session system, or alternative interim application database. No double jump, dash, wall jump/slide, slopes, moving platforms, checkpoints, lives/game-over system, enemies, combat, inventory, skills, score, timers, animation runtime, sprite-state machines, skins, audio, haptics, parallax, final-art pipeline, or deferred following-camera improvements.

No automatic solvability proof, difficulty estimation, replay verification, anti-cheat claim, permanent community-content cache, or durable offline result-submission queue. No Mobile-browser optimisation, app-store release, production signing, or final product-name/story/theme/UI decision.

**Mandatory post-MVP course gates:** Public HTTPS Web/API/persistent-PostgreSQL deployment, documented deployment migrations and persistence across restart/redeploy, external-network phone playtesting and assessor URLs; the full Android/iOS official/remote matrix; documented repeatable performance budgets/load/frame evidence with cold starts separated; final deployed security/OWASP evidence and accepted dependency risks; complete README/run/test information, Project progress, weekly meeting/task-allocation records, attributable contributions, and correct repository hygiene. These remain mandatory before assessed submission, not optional future ideas. Verify any newer official course requirements before claiming final course compliance.

## Further Notes

- This is the overall specification and acceptance baseline. Separate implementation issues can be claimed by different members and must reference relevant US/D/AC identifiers. The documentation task does not create or assign those issues, change milestones or the Project, or implement features.
- #15 is the documentation delivery tracker. Its live labels, assignment, priority, and Project status remain GitHub metadata rather than copied product requirements. No automatic tracker publication or readiness-label change is part of writing these files.
- The art amendment replaces the previous AI-generated-only policy with the selected CC0 static-source policy. The confirmed attempts, occupancy, limits, and result-grant rules are synchronised in the English/Chinese scope and guide. Preserve historical movement-PR evidence as historical evidence rather than rewriting it as if the new assets already existed.
- The source archive and exact selected sprites have not been inspected in this specification task. Asset integration must fill that evidence gap before AC-16 can pass.
- The planned implementation order remains contractual/data/auth foundations; the smallest complete saved-Draft-to-Mobile-to-Web vertical slice; then official levels, error/recovery flows, static-art replacement, security/automated coverage, and physical-device acceptance. This is dependency guidance, not new task allocation or invented dates.

### Scope traceability

| Existing Must Have area | Decision coverage | Product acceptance |
|---|---|---|
| Product loop and Mobile | D-07, D-08, D-09 | AC-12–AC-15, AC-19 |
| Repository and architecture | D-01, D-11 | AC-02 |
| Web editing and recovery | D-04, D-05, D-06 | AC-05–AC-09, AC-11 |
| API, data, and authentication | D-04, D-06, D-07, D-08 | AC-05, AC-06, AC-09, AC-10, AC-15 |
| Shared contract and integrity | D-02, D-03 | AC-03, AC-04 |
| Replaceable art (approved source amendment) | D-10 | AC-16 |
| Testing and security | D-11, Testing Decisions | AC-17–AC-19 |
| Cloud-ready foundation | D-01, D-11 | AC-02, AC-20 |
| Team ownership and definition of done | D-12 | AC-01, AC-20 and all product criteria |
| Mandatory later course delivery | Out of Scope: mandatory post-MVP gates | AC-20 records, but does not complete, those gates |

### Source baseline

- [First Release MVP](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/docs/FIRST_RELEASE_MVP.md)
- [First Release Implementation Guide](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/docs/FIRST_RELEASE_IMPLEMENTATION_GUIDE.md)
- [Repository terminology](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/CONTEXT.md)
- [Accepted deterministic movement ADR](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/docs/adr/0001-use-deterministic-kinematic-player-movement.md)
- [Accepted movement design](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/docs/PLAYER_MOVEMENT_DESIGN.md)
- [Contribution Guidelines](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/CONTRIBUTING.md)
- [Existing placeholder provenance](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/docs/assets/PLACEHOLDER_ASSETS.md)
- [Pixel Adventure 1 — Pixel Frog](https://pixelfrog-assets.itch.io/pixel-adventure-1) and [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/), checked 2026-09-11.
