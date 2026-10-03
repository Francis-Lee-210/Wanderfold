# Worktree integration — 4 October 2026

This record describes the combined authoring and runtime branch started from main `fda5841c9d59`, after the React Router migration and mobile experiment cleanup. Related tracking issue: [#119](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/119).

## Source reconciliation

| Source | Integrated work | Treatment |
| --- | --- | --- |
| `fix/87-novice-authoring` / PR #89 | First-level guide, authoring feedback, retained novice fixture | Applied to the current Router shell; old tests were adapted to the current material policy. |
| `feat/wanderfold-web-brand` | Workshop UI, Wanderfold brand and version-action layout | Preserved current navigation, sessions, authorization and routed pages. The old UI worktree commit has the same patch as the imported UI commit and was not duplicated. |
| `codex/theme-map-editor` | Cave, Alpine and Round Door authoring; scene fields, shared backgrounds and runtime capability checks | Preserved original branch and existing Pixel Ruins changes; ported onto latest main. |
| Primary `feat/folded-wind-continuous-control` dirty tree | Material artwork, geometry handles, attachment guards, moving controls and continuous wind | Imported a captured, hash-checked source snapshot in separate material/geometry and wind commits. The original dirty tree was not committed, reset or cleaned. |
| `fix/paper-theatre-mechanisms` dirty tree | Experimental Paper retirement/hazard changes | Deferred conflicting and unfinished edits. Existing cleanup from main remains authoritative; legacy non-camera components and Alpine authoring are retained. |
| `feat/105-public-deployment` / PR #110 | Public deployment and production mail | A separate dependent pull request; no production deployment is claimed here. |

## Compatibility and resolutions

- All eight scenes use the shared Cave/Alpine/Round Door material policies (15/14/11 entities). Model validation applies to placement, drag and paste; old data remains editable and undoable.
- Explicit cave scene fields override headlamp inference. Legacy fields and backgrounds remain compatible. Alpine modules have fixed width, editable height and no generated collisions.
- Theme conversion validates spike attachment after applying the same non-zero-origin offset as ordinary resizing. Failed conversion does not change the document; successful conversion is one undoable change.
- Opening/importing old moving controls upgrades only the editable working copy in an undoable step; raw imports remain recoverable by Undo. The browser explicitly verified all four moving kinds, unchanged v1 wind and links/parameters/geometry, then Cancel/Apply/Undo of theme conversion against that editable copy. Saved versions, server snapshots and result ownership remain immutable. Official teaching fixtures retain their version-one mechanism semantics.
- Native world hints yield to an eligible ordinary ground station; explicitly selected world controls retain ownership. Camera gameplay stays retired and remote runtime capabilities remain closed per component/version.
- Desktop playtest stage alignment keeps the paused card and resume button above the dialog footer while the sensor sidebar is longer than the canvas.
- Historical evidence keeps its original execution scope. Fresh integration reports are stored below this directory and are distinguished from physical-device acceptance.

## Verification

| Command / scenario | Actual result | Evidence |
| --- | --- | --- |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh npm run check` | Passed: Web 761, API unit 14, Contracts 76; local services, art/audio/level generation, ESLint, TypeScript and all workspace builds passed. | [Node output](checks/node-check.txt) |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. | [Analysis](checks/flutter-analyze.txt) |
| `bash scripts/flutter-tool.sh test --no-pub --concurrency=4` | 1,158 passed, 3 existing conditional/capture tests skipped. | [Flutter output](checks/flutter-test.txt) |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | 50 runtime checks and compiled bridge passed. | [Desktop/Wind](wind/README.md) |
| `bash scripts/node-tool.sh npm run db:migrate:test --workspace @journalocracy/api` | Seven tracked migrations present, no pending migration in dedicated `127.0.0.1/swaybound_test`. | [Migration](checks/db-migration.txt) |
| `bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api` | 98 passed using an isolated port-3000 Host/Auth test configuration and random test secrets. | [API output](checks/api-integration.txt) |
| `bash scripts/node-tool.sh npm run test:responsive --workspace @journalocracy/web` | Chromium and WebKit passed at 360, 390, 768, 899, 900, 1024, 1280 and 1440 px. | [Responsive](checks/responsive.txt) |
| CI scope policy | 54 passed. | [Policy](checks/ci-policy.txt) |
| Clean tracked snapshot at `2759f16` | `npm ci --offline`, `flutter pub get --offline --enforce-lockfile`, and all workspace builds passed with freshly generated package state. No source worktree dependencies or ignored source files were copied. | [Install](checks/clean-install.txt), [Pub](checks/clean-pub-get.txt), [Build](checks/clean-build.txt) |
| Material, Help, checklist | Both browser engines; shared material counts 15/14/11, legacy Pixel import, and 213 geometry / 46 help interactions per engine passed. Checklist evidence is layout-only. | [Browser index](browser/README.md) |
| Router and project navigation | Both engines passed client/history/direct-entry, session races, wrong-account/retry and recovery guards. | [Routing](routing/), [Project-navigation output](checks/project-navigation.txt) |
| Real account browser journey after CI selector repair | Chromium and WebKit passed captured-mail registration/verification/recovery, pre-verification denial, revocation of a separate old session, consumed reset token and retained confirmation. | [Auth results](auth-flow/results.json), [Screenshots](auth-flow/), [Run output](auth-flow/browser-check.txt) |
| Wind gameplay | Eight real compiled-Dart browser journeys; 16 screenshots, pause visibility and released input checked. | [Wind](wind/README.md) |
| Theme authoring and geometry | Theme 20/20 and geometry 10/10 passed in Chromium/WebKit. Original v1 imports were restored exactly by Undo before theme conversion; all 23 variable-size components were checked. | [Theme](theme/browser-results.json), [Geometry](geometry/browser-results.json) |
| Existing draft/playtest, publication and public-play HTTP scripts | Passed over actual isolated loopback HTTP with disposable accounts and synthetic completion reports. | [HTTP summaries](http/) |
| Three-theme HTTP chain | 75 actual requests passed: saved draft/version, independent QR/PIN grants, synthetic receipts, distinct fictional reviewer, public fixed version and owner-only results. Later draft edits left hashes/backgrounds/receipts unchanged. | [Theme chain](theme-http-results.json) |

Terminal progress whitespace was removed from three saved check logs for Git hygiene; their original stdout remains in the temporary execution logs. The pinned local Node/npm and Flutter SDKs were supplied through `SWAYBOUND_NODE_BIN` and `SWAYBOUND_FLUTTER_SDK`; `XDG_CONFIG_HOME` pointed at an isolated temporary configuration directory. Database URLs were loaded privately from the existing checkout and passed only to isolated test processes, never committed or printed. The API fixtures require Host/Auth port 3000; an initial run inherited the primary checkout's port and was corrected without changing application security. The first Web pass also found outdated Brand selectors and an absent Router wrapper; the final full pass includes those fixes. The historical boundary HTTP fixture explicitly retains v1 moving-control definitions and its two original hashes.

The clean snapshot reports npm's existing unapproved optional `fsevents` install-script notice; no approval or dependency update was made. The existing root policy permits `esbuild@0.28.2`, `prisma@7.10.0` and `@prisma/engines@7.10.0`; integration did not add approvals. Focused pre-wind reports are in [pre-wind](pre-wind/README.md).

The separate auth-flow CI initially failed on stale account headings after the
Wanderfold UI integration. Its corrected harness follows `Sign in` and
`Set a new password`, explicitly chooses email registration and requires
password confirmation. The real core TS API and captured-mail viewer ran on
isolated ports 3049/5219/8039, leaving existing services running. The viewer's
optional `LOCAL_MAIL_VIEWER_PORT` uses the same port in its Host/Origin guard
and listener; the default remains 8025. Six invalid viewer ports were rejected
before listening. Only four named authentication fixture-counter keys in the
dedicated test database are cleared between engine journeys; production rate
limits remain enabled. The temporary checkout used core-generated Prisma and
core-source contracts with linked matching installed dependency versions;
unused deployment packages were also installed. Hosted CI must recheck the
exact core lockfile. This local account proof establishes captured-mail flow,
with no real-recipient or physical-phone acceptance claim.

Exact browser commands use the three scripts `router-browser-check.mjs`, `project-navigation-browser-check.mjs`, and `theme-authoring-browser-check.mjs` directly after the final build, with `EVIDENCE_DIR`, `PROJECT_NAVIGATION_EVIDENCE_DIRECTORY` and `THEME_AUTHORING_EVIDENCE_DIRECTORY` set to their corresponding subdirectories here. This avoids rebuilding contract/runtime files while live browser suites are running. Material/Help and Wind exact commands are recorded in their linked indexes.

For the HTTP run, `node --env-file=<private-local-env> docs/evidence/2026-10-04-worktree-integration/http/isolated-author-http-runner.mjs` hosted the two existing author/playtest scripts on port 3013. `SWAYBOUND_PUBLICATION_SMOKE_PORT=3011` isolated publication smoke, public-play used 3002, and theme-chain used 3012 plus `SWAYBOUND_THEME_CHAIN_EVIDENCE_PATH` to retain this new report. No production endpoint or real mail recipient was contacted.

## Remaining acceptance

Real phone QR/PIN entry, native permissions/calibration, physical completion receipts and production hosting are separate acceptance steps. The teammate-owned QR/PIN changes had not been supplied at the time of integration. Synthetic loopback protocol results do not prove physical phone acceptance. Independent non-author review is required before merging. Source preservation was verified by byte-identical Git status and tracked diffs for all three originally dirty worktrees; see [source-preservation.json](source-preservation.json).

## Attribution

This branch integrates existing team work and Codex-assisted conflict resolution, implementation and verification. Existing artwork/source attribution is retained. The submitter must review and understand the changes and complete the course AI acknowledgement before merge.
