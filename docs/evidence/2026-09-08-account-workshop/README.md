# Local account → paper workshop → PostgreSQL evidence

Captured on 2026-09-08 from the actual in-app browser, Vite at `127.0.0.1:5173`, compiled Fastify API at `127.0.0.1:3000`, PostgreSQL at `127.0.0.1:55437`, and local captured-mail viewer at `127.0.0.1:8025`. This milestone follows backend commit `589bddf`; source and evidence are committed together. All displayed account information is a fictional local QA fixture.

## Observed browser journey

1. Registered a test author through the real form; the Web UI required email verification. Opened the captured message in the local inbox, followed the actual verification link, then signed in. No external mail was delivered.
2. Created an empty database project at revision 1. Using visible Canvas pointer actions, painted 32 solid floor tiles and placed spawn `(2,16)` and exit `(29,16)`. Saved revision 2. `database-save.png` shows the actual map and acknowledgement.
3. Opened the same project in a second browser tab. First tab changed its title and saved revision 3. Second tab changed its title and received a real 409 conflict; the second title remained in its editor and the first database version remained intact. `revision-conflict.png` shows both server conflict and independent browser recovery conflict.
4. Saved the second tab's conflict as a separate project. `project-library.png` shows the two distinct projects, revisions 1 and 3 at that point. Archived the copy, found it under Archived, restored it, and observed its revision advance to 3.
5. Edited the original title without saving to the database, left through My stages, and reopened it. The account/project recovery restored the unsaved title on base revision 3. Explicit database save then advanced to revision 4; `recovery-restored.png` records that state.
6. Signed out, requested password recovery through the form, opened the actual captured recovery link and set a new test password. `password-recovery.png` shows the completion response. Old-password login then failed with “Invalid email or password”; new-password login reopened both projects at revisions 3 and 4.
7. Opened the browser-only sketchbook while signed in. Its pre-existing title **Paper workshop · local QA** and original map were still present, demonstrating that account introduction did not relabel or replace anonymous recovery.

The saved screenshots were visually inspected. A focused input is explicitly committed before session/navigation recovery flushes; a new DOM regression verifies that account switching cannot lose a still-focused title and that closing with an unflushed edit requests confirmation. The title-save button initially required leaving the title field before it became enabled; browser QA caught this and the final button permits the normal blur → commit → save click sequence. No-op saves still make no request. Some screenshots use different tab viewport sizes; the Canvas adapts and its sidebars scroll independently.

## Database corroboration

`database-state.json` is a subsequent read-only query of this one fictional account's maps. Both stored documents pass playable V2 validation and their canonical SHA-256 matches the stored hash. Each has 32 solid tiles, one spawn and one exit. `account-map.v2.json` is the exact original map's stored revision-4 document:

`a88424df3e9e345d939df59d988685c84c7664143c1b28b152a081bf90f7b844`

The query did not create or alter the maps; all preceding authoring/save/archive operations were actual browser interactions. Passwords, cookies, mail tokens, database credentials and raw mail are excluded from these artifacts.

## Automated validation and limits

- Full root `npm run check`: 44 Web tests, 4 API unit/health tests, 19 contracts tests plus generated-artifact checks, lint/typecheck and production builds passed.
- A source-only staged checkout passed offline npm ci and the full root check using the pinned Node runtime. The first check hit a Prisma cache timestamp permission error; the authorized rerun passed. No private environment configuration was copied into that checkout.
- Dedicated real PostgreSQL integration suite: 10 passed. The additional case uses different real verified sessions and a stale account header, proves create/list/read/save are rejected before mutation, and confirms no project was created under the switched account.
- New Web tests cover tampered download hashes, real request metadata, save/continued-edit correlation, explicit conflicts, owner/project recovery separation, stale acknowledgement disposal, retry-safe copies, account forms, late session callbacks and reset-token removal.
- An initial sandboxed DB test attempt was denied loopback access (`EPERM`) and did not run its cases; the authorized local-connection rerun passed all 10. This was an environment boundary, not a passing test or an application failure.

This evidence proves the local account/editor/database path. It does not yet prove immutable snapshot delivery, QR/PIN, simulator result return, public browsing/moderation, production art, the full campaign or physical sensor behavior. The earlier simulator bundled-map completion is a separate milestone. All full Goal requirements remain active.
