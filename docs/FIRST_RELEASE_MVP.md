# First Release MVP

[English specification — authoritative requirements and acceptance](./FIRST_RELEASE_MVP_SPEC.md) · [简体中文对照版](./FIRST_RELEASE_MVP_ZH.md)

This is the concise Must Have scope summary. The formal specification records the confirmed behaviour and acceptance criteria; the Implementation Guide supplies detailed engineering constraints. Keep all three documents and their Chinese references consistent.

## MoSCoW Decision

- This document contains **Must Have** requirements only.
- Every item is required for the first-release MVP to be complete.
- The project name, story, setting, visual identity, final art, and final UI/UX are **TBD**.
- The first release proves the smallest complete Web-to-Mobile product loop with production-oriented foundations.
- Detailed implementation rules are defined in `FIRST_RELEASE_IMPLEMENTATION_GUIDE.md`.

## Product Loop

- Web user registers and signs in.
- Web user creates, edits, validates, and saves one active level draft.
- Web user creates an immutable 24-hour mobile playtest.
- Web shows a QR code and a six-digit PIN.
- Mobile resolves the QR code or PIN and loads the exact saved snapshot.
- Mobile user plays the snapshot and reports `Passed` after reaching the goal.
- Web shows the received `Passed` result.

## Repository and Architecture

- Use the formal course repository as an npm-workspaces monorepo.
- Use `apps/mobile` for Flutter and Flame.
- Use `apps/web` for React and the desktop editor.
- Use `apps/api` for Fastify, Better Auth, Prisma, and PostgreSQL access.
- Use `packages/contracts` for versioned shared schemas, fixtures, and generated types.
- Use `docs` for architecture, test, security, asset, and delivery evidence.
- Use one versioned REST/JSON API under `/api/v1`.
- Keep Mobile, Web, and API dependent on the same `LevelDocumentV1` contract.
- Use stable UUID identifiers and UTC timestamps.
- Keep configuration, URLs, ports, credentials, and secrets out of source code.

## Mobile Must Have

- Flutter application supports Android and iOS.
- Every Mobile screen uses landscape orientation, including the start screen.
- Home provides `Play Official Levels` and `Test a Level`.
- `Play Official Levels` runs `Tutorial` followed by `Basic Level`.
- Both official levels are bundled and playable offline.
- Tutorial teaches touch movement, jump, hazards, death, one-way platforms, and the goal.
- Basic Level combines the taught elements into one short playable level.
- Gameplay includes spawn, left/right movement, one ground jump, variable jump height, coyote time, and jump buffering.
- Gameplay includes solid terrain, one-way platforms, directional spikes, out-of-bounds death, and a goal.
- Death locks input, shows about 0.5 seconds of feedback, increments attempts, and respawns the player.
- Entering a level starts at Attempt 1; each death/respawn increments once. Pause/Resume preserve attempts; Restart resets the current level and attempts to 1 without renewing remote access.
- Gameplay includes Pause, Resume, Restart, and Exit.
- `Test a Level` supports QR scanning and six-digit PIN entry.
- Camera permission is requested only when QR scanning starts.
- PIN remains available when Camera permission is unavailable or denied.
- Mobile verifies the session, expiry, schema version, and content hash before play.
- Reaching the goal submits `Passed`; the result is explicitly client-claimed.
- iOS and Android each pass a build-and-launch smoke test.
- At least one physical phone passes the QR-to-game flow.

## Web Must Have

- Web is desktop-first; Mobile browser optimisation is not required.
- Better Auth provides email-and-password registration, sign-in, sign-out, and sessions.
- Email verification, password recovery, OAuth, and complex roles are not included.
- Each signed-in user has one active draft.
- Editor uses a fixed 32-by-18 logical grid with 32-pixel logical tiles.
- Editor tools include solid tile, one-way platform, player spawn, goal, four directional spikes, and erase.
- Editor includes title and optional description fields.
- Editor includes Undo and Redo for editing commands.
- Editor validates exactly one spawn, exactly one goal, legal identifiers, in-bounds coordinates, and valid occupancy.
- Every cell contains at most one object, placed only on `empty` terrain. Conflicting placement is rejected with feedback, without deleting content or adding an Undo entry; valid spawn/goal relocation is one atomic undoable command.
- Title contains 1–80 Unicode code points after trimming surrounding whitespace; optional description is at most 500 Unicode code points, with an empty description stored as `null`.
- Structural validation does not claim that a map is solvable.
- Save is explicit and shows saved, saving, unsaved, and error states.
- Unsaved navigation produces a warning.
- A debounced `localStorage` safety copy is keyed by `userId` and `draftId`.
- Test on Mobile is available only after the current valid draft is saved.
- Test on Mobile shows QR, PIN, expiry, snapshot identity, and playtest result.
- The editor does not include scripts, uploads, moving platforms, checkpoints, custom art, or server autosave history.

## API, Data, and Authentication Must Have

- Use Fastify with TypeScript.
- Use PostgreSQL from the first implementation; do not use SQLite as an intermediate application database.
- Use Prisma for schema definition, migrations, type-safe access, and transactions.
- Use Better Auth for Web identity and sessions; do not implement password hashing manually.
- Server derives `ownerId` from the authenticated session.
- Users can read and modify only their own draft.
- Store draft documents and immutable snapshots as validated PostgreSQL `jsonb`.
- `Draft` remains mutable; `PlaytestSnapshot` is immutable.
- Draft edits never alter an existing snapshot.
- `PlaytestSession` expires after 24 hours.
- Each user has at most one active `PlaytestSession`; creating a new session revokes the previous active session.
- PIN is six numeric digits and unique among active sessions.
- QR contains only an opaque high-entropy token or link, never level JSON.
- Store only a SHA-256 hash of the QR token.
- Each successful QR/PIN resolve issues a fresh result credential and atomically replaces its stored hash. Only the latest credential may submit results; rotation never extends expiry, changes the snapshot, or removes an existing result.
- Mobile can replay the snapshot until the session expires.
- `PlaytestResult` records `Passed`, content hash, and completion time.
- Result validation checks access token, session state, expiry, and exact snapshot hash.
- Validate the current result credential before returning an idempotent result; expired, revoked, or obsolete credentials never count as successful submissions.
- MVP result validation does not claim replay verification or anti-cheat protection.
- Provide `GET /api/v1/health`.
- Provide repeatable Prisma development and deployment migrations.

## Shared Contract Must Have

- Canonical contract name is `LevelDocumentV1`.
- Stable domain names include `Draft`, `PlaytestSnapshot`, `PlaytestSession`, and `PlaytestResult`.
- JSON field names use lower camel case.
- Contract identifiers are whitelisted data values, never executable code or asset URLs.
- Contract supports empty, solid, one-way platform, player spawn, goal, and directional spike identifiers only.
- Tutorial overlays and instructions are application UI, not part of `LevelDocumentV1`.
- TypeScript and Dart validate the same valid and invalid fixtures.
- Immutable snapshots use deterministic JSON canonicalisation and SHA-256 hashing.
- Limit objects to 576 and the validated canonical UTF-8 document to 64 KiB (65,536 bytes). Independently limit the complete application JSON request body, including metadata and whitespace, to 128 KiB (131,072 bytes) before parsing.

## Replaceable MVP Art Must Have

- Use a curated static subset of [Pixel Frog's Pixel Adventure 1](https://pixelfrog-assets.itch.io/pixel-adventure-1) as the default, replaceable first-release art source under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).
- Provide transparent player, Solid Platform, differentiated one-way platform, directional spike, and goal PNGs, plus a separate landscape background. Inspect actual files before claiming these requirements pass.
- Keep logical hitboxes independent of image pixels. Do not add animation, skins, pack demo mechanics, or a final visual theme.
- Record author, source/licence links, actual retrieval date, archive/checksum, selected files, purpose, and modifications. Provenance is a project requirement even though CC0 does not require attribution.
- Preserve truthful generator/date/purpose/prompt records for any retained older generated assets. Selecting the new source does not mean it is already downloaded or integrated.
- Commit only approved project assets with clear rights and provenance.

## Testing and Security Must Have

- Treat tests as part of implementation, not end-of-project cleanup.
- Test contract validation in TypeScript and Dart.
- Test movement, jump, death, respawn, and goal logic.
- Test editor commands, validation, Undo/Redo, save state, and safety-copy recovery.
- Test authentication, unauthenticated access, and cross-user draft denial.
- Test draft, snapshot, session, expiry, PIN/token, hash, and result API flows against a test PostgreSQL database.
- Test the complete local/LAN Web-to-Mobile flow and require the final result to be `Passed`.
- Keep production and test databases separate.
- Validate API inputs with JSON Schema and Ajv.
- Keep `.env`, passwords, database credentials, session tokens, and QR tokens out of Git and logs.
- Restrict CORS to configured origins.
- Use secure production-ready session and token settings through environment configuration.
- Maintain an MVP security checklist covering relevant OWASP risks.

## Cloud-Ready Foundation Must Have

- The first MVP may run locally or over LAN; public Cloud deployment is not an MVP completion requirement.
- Web, API, and database configuration must be deployable without code rewrites.
- Provide `.env.example`, production build commands, migration commands, and health checks.
- Do not hard-code localhost, private IP addresses, hostnames, ports, or secrets.
- Public Cloud deployment, full performance testing, final OWASP evidence, and the full Android/iOS matrix are mandatory course delivery gates after the MVP.

## Suggested Four-Person Ownership

- Mobile/Game: Flutter shell, Flame runtime, controls, official levels, QR/PIN Mobile flow, and Mobile tests.
- Web/Editor: authentication screens, editor UI, commands, validation UX, Test on Mobile panel, and Web tests.
- API/Data/Auth: Fastify, PostgreSQL, Prisma, Better Auth, security controls, migrations, and API tests.
- Contracts/Integration/QA: shared schemas and fixtures, hashing, cross-client integration, CI, device matrix, asset records, and delivery evidence.
- Each owner tests their own work.
- Contracts/Integration/QA owns cross-component acceptance coordination, not all team testing.
- Workload must be reviewed weekly and rebalanced when one stream blocks another.

## Formal Technology Stack

- Node.js 24 LTS
- Flutter and Dart
- Flame
- TypeScript
- React
- Fastify
- PostgreSQL
- Prisma
- Better Auth

## MVP Definition of Done

- Every Must Have item is implemented.
- Required analysis, tests, builds, migrations, and contract checks report `Passed`.
- Android and iOS smoke tests report `Passed`.
- A physical-phone QR/PIN playtest reports `Passed` back to Web.
- No final-name, story, theme, art, or advanced-feature decision is implied.
- Known limitations and mandatory post-MVP course delivery gates are documented.
