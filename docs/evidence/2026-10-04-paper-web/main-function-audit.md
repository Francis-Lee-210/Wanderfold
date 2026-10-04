# Web function retention audit against latest main

Follow-up requirement: [narrow-screen navigation only](narrow-editor-follow-up.md)
intentionally supersedes finding 1 below. All editor actions, including export,
are now hidden below 900px at the user's request; they return on wider screens.

Compared the uncommitted paper UI work with fetched `origin/main`
`44d3d2cf3246f15b941a03441b3b69964577dc47` (PR #127), verified again at the end
of this audit on 2026-10-04. Branch HEAD remains
`839bb57e6d51c95a8d8fd1787f7fd5c0fb2d8e87`. No commit, PR, push, merge or
deployment was performed.

## Findings and fixes

1. **Narrow-screen Export JSON was hidden.** Below 900px, the historical CSS
   hid every direct header action except `.workshop-export`. The restored File
   wrapper was itself hidden, so its nested Export JSON button disappeared.
   The editor adapter now explicitly retains that wrapper while hiding its
   other actions. Export is visible at 360px and 899px; 900px still restores
   the palette, canvas and inspector. Clicking Export produced the normal
   “JSON export requested” notice. The in-app browser download event timed out,
   so downloaded-file completion was not established by this manual check.
2. **Restore confirmation could focus a control outside the viewport.**
   Restoring the scrolling paper dialog meant `preventScroll: true` could leave
   the focused Cancel restore button below the screen. Focus now scrolls the
   control into view. At 360 × 640, its bottom moved from 677.6px before the fix
   to 608.6px afterward. Cancel and Confirm were both visible, and cancellation
   returned to the restore action without changing the map.
3. **Verification maintenance:** the UI browser matrix still expected the
   removed `/traveller-mark.svg`; it now checks `/traveller-logo-v1.webp`.
   A narrow restore-focus assertion was added. Both newer-main sign-in
   diagnostic changes were retained locally, with the journey-to-collection
   navigation adapted to the new home page. These two browser scripts and the
   matrix passed syntax/lint checks; their standalone browser suites were not
   executed in this audit.

No other functional removal was found within the source, automated-test and
manual coverage below. This is not a claim that every production scenario was
exercised.

## Comparison coverage

The 27 commits reachable from main but not this branch's HEAD contain no
changes to `apps/web/src`, the Web desktop-runtime source, Web public assets,
API source or shared JavaScript contracts. Within `apps/web`, only
`deployment-browser-check.mjs` and `issue50-browser-journey.mjs` changed upstream.

Main also contains newer mobile, audio, artwork and CI work. The Web runtime
uses mobile Dart code: one of its 27 local-file dependencies,
`glowworm/cavern_mechanics.dart`, differs on newer main. This audit leaves those
upstream changes separate, as requested; it does not establish a combined
latest-main runtime build. The current worktree has no local changes to
`apps/mobile`, `apps/api`, `packages`, root package metadata or lockfiles.

| Area | Retention evidence |
| --- | --- |
| Account access, recovery, reset and settings | Authentication callbacks/validation retained; existing account and router suites pass. |
| Home and collection | `/` is the requested journey; `/projects` opens the existing collection. Project deep links, recovery, archive/restore and session checks remain. No route was removed. |
| Editor | Model, canvas, persistence and transaction logic unchanged. Project actions moved into the upper action bar with the same callbacks and disabled conditions. |
| Editor layout | Compact File/Share/Help menus and the 900–1099px Palette/Details switcher were intentionally replaced by exposed actions and three columns. Their underlying tools remain. |
| Saved Versions | Capture, fixed preview, play, restore, duplicate, retries and identity logic retained. Only the focus scrolling above changed during this audit. |
| Desktop and phone playtests | Runtime launch, input controls, pause/restart, fixed QR/PIN snapshots, history and results retained. |
| Publication and moderation | Submission, withdrawal, visibility, fixed-map review, reports and blocking retained. Author and admin entries remain role-scoped. |
| Community and Learn | Existing routes, forum/rankings/report handlers, guide content, search, categories and permalinks retained. |
| Dropdowns | All 16 original native selects retain their exact option children, value/onChange bindings and existing disabled/name/id props in PaperSelect. |

[Static comparison output](main-function-retention.json) records event handlers
and validation attributes in all 22 modified tracked production TS/TSX files.
The only removed JSX handlers are the five handlers for the intentionally
removed compact menus and side-panel switching. This static check does not
prove CSS visibility, which is why the narrow export bug required browser
verification.

## Automated validation

Final command, after both product fixes and browser-script updates:

```sh
VITEST_MAX_WORKERS=2 SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
```

Exit 0. Local-service tests: 7 passed. Art, Alpine and Round Door checks passed.
All workspace lint/typechecks passed. Web: 80 files / 790 tests; API: 11 files /
36 tests; contracts: 76 tests. All workspace production builds passed, including
the Web's shared Dart compiler step. Vite still reports its existing large-chunk
advisory. This runs the current branch's documented check command; newer-main
mobile audio/art checks are outside this unmerged tree.

An initial full check passed through tests but encountered the sandbox's Dart
telemetry file permission during build. The build passed with the required tool
cache permission, and the final full check above then passed with the same
permission. Logs are `/private/tmp/paper-main-audit-final-check.log`.

Focused checks after the fixes also passed:

```sh
npm run lint --workspace @journalocracy/web
npm run typecheck --workspace @journalocracy/web
VITEST_MAX_WORKERS=2 npm run test --workspace @journalocracy/web -- src/versions/SavedVersionsPanel.test.tsx src/editor/Workshop.test.tsx src/editor/WorkshopLayout.test.tsx src/projects/ProjectEditor.actions.test.tsx
node --check apps/web/scripts/ui-polish-browser-check.mjs
node --check apps/web/scripts/deployment-browser-check.mjs
node --check apps/web/scripts/issue50-browser-journey.mjs
git diff --check
```

The focused test command passed 95 tests in 4 files. These are included in the
full suite count, not additional tests.

## Manual browser coverage

Codex in-app browser with fictional in-memory transport, primarily isolated
`127.0.0.1:5212` / `5213`. No live account, database or moderation write occurred.
Temporary viewport overrides were reset and the separate audit server stopped.

- Collection → editor; rename → undo → redo → save acknowledgement. The
  temporary title change in the ordinary preview was restored afterward.
- Export visible at 360 and 899 CSS px; normal export notice after clicking.
  Palette and inspector restored at 900px. The 900px editor's measured page
  width was 900px.
- Saved Version history and fixed map preview; restore confirmation/cancellation
  at 360 × 640, including actual focused-element bounds after the fix.
- Phone playtest creation displayed the fixture's QR, PIN and revision-specific
  client-reported results. This is UI/protocol-fixture evidence, not phone play.
- Publication form/history; custom Difficulty dropdown selection; Escape closed
  the popup while keeping the modal and combobox focus.
- Play here loaded the actual compiled runtime, displayed Playing and elapsed
  time, and then Paused with corresponding sensor controls disabled.
- Review table → Inspect and review showed the fixed map and approve/reject/
  visibility controls. No moderation action was submitted.
- Rankings switched from recommendations to rating, updating the URL and
  contents; forum entry and its post links remained available.

The ordinary preview's previously created draft had a stale Saved Version in
its simple in-memory fixture (old draftId). It was correctly rejected as invalid
metadata. The fresh dedicated fixture loaded and displayed its valid fixed
version; no production validation was weakened to work around fixture data.

Standalone Chromium/WebKit suites, real-backend end-to-end tests, email delivery,
physical mobile play and a combined latest-main deployment remain unverified.

| Evidence | Screenshot |
| --- | --- |
| Restored narrow Export JSON | [360px](main-audit-narrow-export.jpg) |
| Visible restore confirmation and focus | [360px](main-audit-restore-focus.jpg) |
| Phone playtest UI | [QR, PIN and fixed revision](main-audit-phone-playtest.jpg) |
| Compiled desktop runtime | [Paused player](main-audit-desktop-playtest.jpg) |
