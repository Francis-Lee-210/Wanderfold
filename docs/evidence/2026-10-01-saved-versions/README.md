# Saved Versions verification — 1 October 2026

W05 / [Issue #70](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/70).
Base: W04/W03/W01. Saved Versions are separate immutable authoring records,
including unfinished structurally valid documents. Restoring advances the mutable
Working Draft; it does not overwrite fixed versions or historical results.

## Checks completed

Pinned Node 24.20.0/npm 11.19.0 and Flutter 3.47.2:
- `npm run check`: passed, Web 277, API 8 and Contracts 47 tests;
  lint/typecheck, real desktop runtime generation and production builds.
- `npm run db:migrate:test --workspace @journalocracy/api`: applied
  `20261001010000_saved_versions` only to the isolated PostgreSQL 16 instance
  at 127.0.0.1:55438. Its separate local development DB received the same migration.
- `npm run test:integration --workspace @journalocracy/api`: 66 passed.
  Database evidence covers owner checks, V1/incomplete maps, bounded pagination,
  immutable-row triggers, stale revisions, capture/restore retries, concurrent
  save/archive/snapshot creation and unchanged approved versions/phone history.

## Real browser and persistence journey

`node apps/web/scripts/saved-versions-browser-check.mjs` passed Chromium and
WebKit using actual local registration/verification, API 3006, Vite 5190 and
the dedicated `swaybound_test` database. Mail was captured locally.
Random fictional accounts and their documents were removed afterward; unrelated
accounts/services and the existing prototype database were preserved.

[Raw results](browser-results.json) record exact fixed hashes and revisions:
- Capture named V1 from revision 2 and V2 from revision 3 with notes, timestamps
  and geometry-derived thumbnails. Preview and compiled Dart play use fixed V1
  while the Working Draft is V2.
- Help keeps the selected fixed map and partially entered form; Tab stays in
  the enclosing modal and Escape closes help first with focus restoration.
- Cancel restore preserves document, browser recovery and functional Undo/Redo.
  Restore V1 produces revision 4 while both fixed versions remain exact.
- Preserve unsaved edits by saving revision 5 and a named backup first, then
  restore V1 as revision 6. All three immutable documents remain exact.
- Duplicate fixed V2 into an independent project and edit/save it; the source
  draft and fixed history remain unchanged. The duplicate starts its own history.
- An unfinished fixed map can be named/previewed. Play here reports real
  validation errors without calling the runtime.

V1/V2 in this journey are author-assigned version names on V2 documents.
The database suite separately proves legacy schema V1 retention.

The parent inspected preview/backup screenshots. A form CSS rule initially
affected the preview checkbox; form styles are now scoped to the form and
browser screenshots were regenerated after the fix.

![Named versions and fixed preview](chromium-fixed-v1-preview.png)
![Durable backup after restore](webkit-named-backup-history.png)
![Explicit choices for unsaved work](webkit-unsaved-restore-choice.png)

## Delivery limits

The migration must be deployed before this API starts. Capture/restore use
owner and revision checks plus immutable retry receipts; failures keep local
work with an explicit reload/recovery message. Fixed versions are paginated;
there is no automatic deletion.

Real external mail (W02) is deferred. These checks establish local persistence
and shared-runtime behavior, not deployment or physical-phone sensors. Team
approval, remote required checks and merge are separate gates. See
[Saved Versions design](../../SWAYBOUND_SAVED_VERSIONS.md) for invariants.
