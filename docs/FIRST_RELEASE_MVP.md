# First Release MVP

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
- Mobile can replay the snapshot until the session expires.
- `PlaytestResult` records `Passed`, content hash, and completion time.
- Result validation checks access token, session state, expiry, and exact snapshot hash.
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

## Placeholder Art Must Have

- Use simple original AI-generated PNG placeholders.
- Use a transparent player image, platform image, spike image, goal image, and a separate landscape background.
- A stick-figure player and simple blue-sky background are acceptable.
- Use no animation, skin system, commercial-game imitation, or final visual theme.
- Record generator, generation date, purpose, and prompt for every generated asset.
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
