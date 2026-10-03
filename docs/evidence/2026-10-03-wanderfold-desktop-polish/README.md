# Wanderfold desktop follow-up verification — 3 October 2026

The editor now distinguishes Ready from unresolved authoring checks. Short
help hints follow their trigger when asynchronous content moves a dialog, and
Saved Versions opens with title focus rather than an unsolicited hint. A fixed
selected-version footer keeps Play here, Restore and Duplicate available while
the body scrolls; restore confirmation and its backup/discard choices use the
same footer. The player remains a single mounted instance, with its native
dialog owning its keyboard events. The launcher explicitly takes focus before
opening, so pointer launches in WebKit return focus to Play here on exit.

## Source and verification boundaries

- Approved base: `0e642bd4735920fca536edc4027fb1f269bb0212` on
  `feat/wanderfold-web-brand`; this is an independent `fix(web)` follow-up.
- Node 24.20.0, npm 11.19.0, Flutter 3.47.2 / Dart 3.13.2 on macOS arm64.
  The existing prepared Flutter SDK was supplied through
  `SWAYBOUND_FLUTTER_SDK`; no Dart source was edited.
- Ordinary UI, layout, guide and failure-state checks use isolated fictional
  transport fixtures. The real Saved Versions journey uses only the existing
  loopback `/swaybound_test` database and new fictional accounts. Its cleanup
  deletes only those accounts and closes its own services.
- Before captures use an unchanged temporary snapshot of `0e642bd`; the same
  fictional fixtures supply after captures. Snapshot source is isolated from
  concurrent edits. No real-account, mail-delivery, physical-device or public
  deployment acceptance is claimed.
- Phone navigation and page-layout source is unchanged. Narrow checks verify
  regression compatibility, including an already-open dialog being resized.
  The 1024×576 / device-scale-1.25 case is layout emulation, not a native
  browser-chrome zoom operation.

## Commands and actual results

Commands run from the repository root. `EVIDENCE` denotes this directory;
the private `POLISH_TEST_ENV_FILE` is the existing prepared environment file,
not a new committed file.

| Command | Actual result |
| --- | --- |
| `VITEST_MAX_WORKERS=1 SWAYBOUND_FLUTTER_SDK="$SDK" bash scripts/node-tool.sh npm run check` | Passed after the WebKit launcher focus fix: 7 local-service, 398 Web, 11 API and 63 contract tests; artwork drift, lint, typecheck and all builds. [Log](full-check.txt). |
| `bash ../../scripts/node-tool.sh node ../../node_modules/vitest/vitest.mjs run --maxWorkers=1 src/editor/view/Inspector.test.tsx` from `apps/web` | 2 tests passed, including fix/undo status transitions using the actual editor model. |
| `bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/learn/HelpButton.test.tsx src/learn/GuideSidebar.test.tsx --maxWorkers=1` | 14 tests passed: moving-anchor geometry, spacing/edge avoidance and tracker cleanup plus existing guide behavior. |
| `bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/dialog/use-modal-dialog.test.tsx src/versions/SavedVersionsPanel.test.tsx --maxWorkers=1` | 21 tests passed: default/explicit focus, portal keyboard isolation, footer confirmation, refresh/access guards and existing save/recovery behavior. |
| `bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/desktop-playtest/DesktopPlaytest.test.tsx src/dialog/use-modal-dialog.test.tsx src/versions/SavedVersionsPanel.test.tsx --maxWorkers=1` | 37 tests passed after the launcher fix, including pointer-click focus return and committing the focused title before play. |
| `UI_POLISH_EVIDENCE_DIRECTORY="$EVIDENCE" bash scripts/node-tool.sh node apps/web/scripts/ui-polish-browser-check.mjs` | Chromium and WebKit passed layout, rendered readability, role, keyboard and state checks. [Report](acceptance-report.json), [log](ui-polish-check.txt). |
| `bash scripts/node-tool.sh node apps/web/scripts/responsive-browser-check.mjs` | Both engines passed 360/390/768/899/900/1024/1280/1440px, including mounted editor state across the 900/899 boundary. [Log](responsive-check.txt). |
| `DIALOG_EVIDENCE_DIRECTORY="$EVIDENCE/dialogs" bash scripts/node-tool.sh node apps/web/scripts/dialog-browser-check.mjs` | Both engines passed modal focus, inert background, Escape and canvas isolation. [Log](dialog-check.txt). |
| `LEARN_EVIDENCE_DIRECTORY="$EVIDENCE/learn" bash scripts/node-tool.sh node apps/web/scripts/learn-browser-check.mjs` | Both engines passed public desktop/mobile Learn, editor retention and compiled-runtime guide pause/resume/focus. [Report](learn/browser-results.json), [log](learn-check.txt). |
| `SAVED_VERSIONS_EVIDENCE_DIRECTORY="$EVIDENCE/desktop-acceptance/real-saved-versions" bash scripts/node-tool.sh node --env-file="$POLISH_TEST_ENV_FILE" apps/web/scripts/saved-versions-browser-check.mjs` | Chromium and WebKit passed real fixed-version preview/runtime, cancellation, V1/V2 restore, named unsaved backup, independent duplicate and incomplete-map feedback. Fictional-account/service cleanup completed. [Report](desktop-acceptance/real-saved-versions/browser-results.json). |
| `bash scripts/node-tool.sh node apps/web/scripts/desktop-polish-browser-check.mjs` | Both engines passed 27 footer geometry checks and five loading-trigger movements each, actual Playing → Escape → Paused, native/outer modal isolation, pointer focus return, dirty restore/capture failure/retry and session loss; zero uncaught page errors. [Report](desktop-acceptance/desktop-browser-results.json), [log](desktop-acceptance/desktop-browser-check.txt). |
| `DESKTOP_POLISH_BASELINE_ROOT="$BASE" bash scripts/node-tool.sh node apps/web/scripts/desktop-polish-browser-check.mjs` | Unchanged `0e642bd` snapshot: 20 screenshot-only captures, using the same fixed version, 80-character name, 1000-character notes and capture-form input as the after matrix. [Report](desktop-acceptance/desktop-before-results.json). |
| `bash scripts/node-tool.sh npm exec --workspace @journalocracy/web -- eslint scripts/desktop-polish-browser-check.mjs scripts/saved-versions-browser-check.mjs` | Passed after the final pause assertion and report metadata updates. Both scripts also passed `node --check`. |
| In-app browser: set 899×600, open Restore confirmation, set 360×780, Cancel, reset viewport | Passed for the already-open desktop dialog: footer controls inside the viewport, body ends at footer top, page widths exactly 899/360; Cancel retains focus during resize and returns to Restore. Normal viewport restored; no save/restore request submitted. [Measurements](in-app-narrow-dialog.json). |

The full build retains the existing large-JavaScript-chunk advisory. It does
not fail the build. jsdom reports its unsupported full-document navigation
while the relevant tests pass; real browser navigation is covered separately.

## Visual evidence

- [Before editor](before-editor-chromium.png) /
  [after editor](after-editor-chromium.png), 1280×720.
- [Before versions](before-versions-chromium.png) /
  [after versions](after-versions-chromium.png), 1280×720.
- [Real unsaved restore choices](desktop-acceptance/real-saved-versions/webkit-unsaved-restore-choice.png)
  and [saved backup history](desktop-acceptance/real-saved-versions/webkit-named-backup-history.png).
- Same-data 1280×720 [before version actions](desktop-acceptance/before-chromium-1280x720-normal.png) /
  [after version actions](desktop-acceptance/after-chromium-1280x720-normal.png), and
  [before confirmation](desktop-acceptance/before-chromium-1280x720-confirm.png) /
  [after confirmation](desktop-acceptance/after-chromium-1280x720-confirm.png).
- 900×600 [after confirmation](desktop-acceptance/after-webkit-900x600-confirm.png)
  and 1024×576 layout emulation [after confirmation](desktop-acceptance/after-webkit-1024x576-confirm.png).

The existing screenshot matrix covers the unchanged collection, account,
Community and Learn pages as regression references. The focused desktop matrix
covers 1440×900, 1280×720, 1024×768, 900×600 and 1024×576 in both engines,
with normal and restore-confirmation states: 20 matching before/after pairs.
Every pair has identical PNG dimensions; the 1024×576 device-scale-1.25 case
produces 1280×720 pixels. Eight additional after captures record failure,
session and authoring-check states. The real database journey has 20 captures.
The temporary baseline snapshot was removed after capture.

Loading/empty history, refresh disabled states and duplicate-click/retry guards
also pass the focused component tests. Browser failure checks retain form input
and dirty recovery; the real database journey verifies immutable V1/V2 content
and independent duplication. The final desktop matrix verifies the additional
WebKit pointer-focus fix made after the earlier general browser regressions.
