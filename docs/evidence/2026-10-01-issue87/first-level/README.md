# First-level authoring acceptance

`browser-results.json` records a complete Chromium and WebKit pass on 2026-10-01 at a 1440 × 1000 viewport. It includes source SHA-256 fingerprints, the served compiled Dart runtime hash, HTTP status observations, document hashes, QA identities and cleanup receipts. Each browser directory contains its result, exported documents and selected screenshots.

That completed run used the harness committed in `31ccd9e`, with SHA-256 `a04f0b96d80efd4079ca4e15dde89aca98f22c06065ee0508c566ab83e31a60b`. Subsequent review hardened only its resource lifecycle: handling already signalled or failed child processes, closing acquired browsers after setup/report failures, and attempting every root cleanup independently. Those changes passed all 14 checks in `apps/web/scripts/novice-authoring-lifecycle.check.mjs`, including actual disposable processes and simulated ENOSPC/EACCES failures. The real database journey was not rerun for this lifecycle-only patch; the archived run and its original fingerprints remain unchanged.

The journey used the production React editor and compiled Dart runtime against an isolated Fastify process and the existing PostgreSQL `swaybound_test` database on `127.0.0.1`. Registration and sign-in used the real authentication API with new random username-only QA accounts. The authoring, playtest, save and collection reopen actions used the visible UI. There were no HTTP fixtures, clock overrides or physics changes.

| Check | Chromium | WebKit |
| --- | --- | --- |
| Empty document → Earth stroke → start → exit using checklist actions | Passed; 32 ground cells, 3 document steps | Passed; 32 ground cells, 3 document steps |
| Selected slope settings before collapsed map settings; Left high then Right high | Passed; exported direction values checked | Passed; exported direction values checked |
| Opening playtest alone remains incomplete | Passed; “Preview loaded · exit not reached yet” | Passed; “Preview loaded · exit not reached yet” |
| First route completed with real keyboard input | 1 attempt, 0 deaths, 4.433 seconds | 1 attempt, 0 deaths, 4.442 seconds |
| Explicit save, direct database comparison, collection reopen and refresh | Exact document/hash, revision 2 | Exact document/hash, revision 2 |
| Open Tilt rail example, Undo original map, Redo example | Exact documents restored | Exact documents restored |
| Change maximum speed from 96 to 64; operate equivalent tilt controls | x 320 → 360.32 → 320 | x 320 → 360.32 → 320 |
| Release tilt input | Input 0; rail stationary for 60 runtime ticks | Input 0; rail stationary for 60 runtime ticks |
| Edited example completed with real keyboard input | 1 attempt, 0 deaths, 6.333 seconds | 1 attempt, 0 deaths, 6.325 seconds |
| Example save, direct database comparison, collection reopen and refresh | Exact document/hash, revision 3 | Exact document/hash, revision 3 |

The saved example hash is `1814479c65a08a7269cbde241915636950560ac0767cf8f76a4f4f03610eaced` in both engines. The first-route documents have different titles and generated entity IDs, so their independent exact-match hashes differ. Reopening correctly requires a new route playtest rather than inventing persisted completion evidence.

Useful screenshots are `01-blank-next-step.png`, `03-slope-right-high.png`, `04-loaded-not-completed.png`, `05-first-route-completed.png`, `07-example-settings.png`, `08-equivalent-input-neutral.png`, `09-example-completed.png` and `10-example-saved-reopened.png` within either browser directory. The reopened-map screenshots show the save acknowledgement; the adjacent exported JSON files establish the complete document contents.

## Reproduce

Use the repository's pinned Node 24 toolchain with installed web/API dependencies, built contracts and the compiled desktop runtime. Supply the existing ignored environment file and built API server explicitly:

```sh
SWAYBOUND_QA_ENV_PATH=/absolute/path/to/ignored/.env.local \
SWAYBOUND_QA_API_ENTRY=/absolute/path/to/apps/api/dist/server.js \
node apps/web/scripts/novice-authoring-browser-check.mjs
```

`SWAYBOUND_QA_BROWSERS=chromium,webkit` is the default; `SWAYBOUND_QA_HEADED=1` shows the browser. The script rejects missing configuration and any `TEST_DATABASE_URL` outside `127.0.0.1/swaybound_test`. Child processes load the environment file; the script does not change it. It starts its own ports, performs no migrations and does not restart existing services. Local listener, browser and database access must be permitted by the execution environment.

`apps/web/scripts/tilt-rail-runtime-check.mjs` separately generates `engine-result.json` from the real example factory and compiled engine. That deterministic check covers signed tilt, neutral hold, track endpoints, marked-shore gating and route completion. It is engine evidence; the browser run above supplies the visible UI and real save evidence.

Run the independent resource fault checks without a database or browser:

```sh
node --test apps/web/scripts/novice-authoring-lifecycle.check.mjs
```

## Cleanup and boundaries

The final run deleted exactly its two QA users and their two drafts. Direct checks found zero remaining users, drafts or sessions for those owners. Its API exited gracefully with code 0, Vite stopped and its temporary directory was removed. The selection used exact run usernames, the unique run name, email-disabled state and observed owner IDs. Existing application data and the preserved audit stage were outside that selection.

Two earlier harness attempts ended during collection-reopen selection and cached-response hash observation. Their exact-account recovery cleanup receipts are retained as `cleanup-first-attempt.json` and `cleanup-second-attempt.json`. The final run fixed those harness failures and removed obsolete failure images. Normal cleanup is verified; forced process interruption still requires consulting the checkpointed run identity/process receipt.

This evidence covers desktop equivalent input in Playwright Chromium and WebKit. It does not establish phone sensor behavior, native Safari/device behavior, registration UI acceptance, or a deployed environment. Both final browser runs reported zero page errors.
