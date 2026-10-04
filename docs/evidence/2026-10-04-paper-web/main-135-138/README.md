# Paper UI integration of main #135 and #138

This is the uncommitted integration of main `a4adbad4e895f4e5a02213f3724e7ef2756a727f`
into the paper UI branch at `21478a478c688393411e60f5faa5f41dc4f42646`.
It includes #124's guidance, #135's authoring/runtime features, and #138's
Avalanche diagram. No commit, push, PR update or deployment was performed.

## Scope and presentation

- Preserve the existing Wanderfold identity, paper page shell, journey home,
  login art, Learn layout and community presentation.
- Keep all upstream mechanism, contract, API and shared-runtime changes.
  New selectors use the existing paper combobox. Connection destination focus
  and two-stage Escape handling are covered by tests.
- Add the shared Play menu while retaining the existing direct file, sharing
  and help actions. Computer and phone dialogs return focus to Play.
- Keep Save draft beside its state in the project bar. Below 900px, retain
  read-only save/error information and guarded back navigation; hide editor
  actions. No resize remounts the draft or discards its history.
- Use actual server-validated map thumbnails instead of decorative card art.
  Scene creation previews fit the current form without absolute positioning.
- Retain pinned palette controls, independent material scrolling, grouped
  properties, temporary connection previews, and explicit connection replacement.
  Short windows scroll category tabs horizontally and reserve material space.
- Style save-and-continue and Nearby/pinned sensor controls consistently with
  paper dialogs. Preserve snapshot identity, retries and held-input lifetimes.
- Keep the new Avalanche warning/waiting/fall-path schematic. Restore the
  fixed portal styles required by the existing hint component; hidden hints
  no longer leave stale offscreen boxes after resizing.

## Validation

Environment: Node 24.20.0, npm 11.19.0, installed Chromium and WebKit at
`/tmp/wanderfold-paper-browsers`. Browser fixtures are fictional and isolated;
the editor, Canvas rendering and compiled Dart runtime are real. These checks
do not establish production API, deployment or physical-phone acceptance.

| Command | Result |
| --- | --- |
| `npm run check` | Asset/local-services, lint and type stages passed. Stopped during the default parallel test stage; see the bounded full-suite results below. |
| `npm run test --workspace @journalocracy/web -- --maxWorkers=2` | 100 files, 1272 tests passed. |
| `npm run test --workspace @journalocracy/api` | 13 files, 55 tests passed. |
| `npm run test --workspace @journalocracy/contracts` | 81 tests passed; generated V2 artifacts, canonical public fixtures and nine universal-component fixtures verified. |
| `npm run lint` | Passed across workspaces. |
| `npm run typecheck` | Passed across workspaces. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build` | Passed across workspaces, including compilation of the shared desktop runtime. |
| `PLAYWRIGHT_BROWSERS_PATH=/tmp/wanderfold-paper-browsers UI_POLISH_EVIDENCE_DIRECTORY="$PWD/docs/evidence/2026-10-04-paper-web/main-135-138/ui" node apps/web/scripts/ui-polish-browser-check.mjs` | Passed in Chromium/WebKit: 88 layout records, keyboard, dialogs, narrow action visibility, palette space, save-and-continue and role fixtures. |
| `PLAYWRIGHT_BROWSERS_PATH=/tmp/wanderfold-paper-browsers THEME_AUTHORING_PREVIEWS_ONLY=1 THEME_AUTHORING_EVIDENCE_DIRECTORY="$PWD/docs/evidence/2026-10-04-paper-web/main-135-138/previews" node apps/web/scripts/theme-authoring-browser-check.mjs` | All 6 scenarios passed: eight scene previews, saved maps/metadata, hash and fetch failure/retry, cache reuse, account isolation and artwork failure/retry across both browsers. |
| `PLAYWRIGHT_BROWSERS_PATH=/tmp/wanderfold-paper-browsers AVALANCHE_HELP_EVIDENCE_DIRECTORY="$PWD/docs/evidence/2026-10-04-paper-web/main-135-138/avalanche" node apps/web/scripts/avalanche-help-browser-check.mjs` | Passed: 18 figure/surface/viewport cases, guest navigation, guide focus return and runtime pause/resume lifecycle. |
| `PLAYWRIGHT_BROWSERS_PATH=/tmp/wanderfold-paper-browsers UNIVERSAL_COMPONENTS_EVIDENCE_DIRECTORY="$PWD/docs/evidence/2026-10-04-paper-web/main-135-138/mechanisms" node apps/web/scripts/universal-components-browser-check.mjs` | All 18 scene/browser cases passed: placement, parameters, undo/redo, theme conversion, default Both slides, themed Canvas art and real compiled-runtime traversal probes. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build --workspace @journalocracy/web` | Final Web build rerun after the short-window and tooltip CSS corrections. |

The first default-concurrency Web run exposed an obsolete native-select test
interaction and four timeouts under concurrent validation. The selector test
now operates the paper popup. The complete suite passed with two workers;
no assertions, tests or timeout thresholds were removed or relaxed.

Browser scripts now use `/projects`, the common Play entry, paper combobox
interaction/value reads and the existing direct file controls. The Avalanche
baseline JSON is copied unchanged from #138's historical evidence only for the
unrelated Folding bridge markup comparison; it is not a new baseline run.

## Reports and representative screenshots

- [Universal mechanism summary](mechanisms/summary.json)
- [UI report](ui/acceptance-report.json)
- [Preview report](previews/browser-results.json)
- [Avalanche report](avalanche/after-browser-results.json)
- [900px editor](ui/after-editor-900x600.png) and [899px fallback](ui/after-editor-899x600.png)
- [Saved cave map](previews/chromium-saved-preview-glowworm-cave-0.png)
- [Save and continue on phone](ui/after-phone-save-and-continue-chromium.png)
- [Avalanche at 390px](avalanche/after-chromium-learn-390-figure.png)

The existing preview on `http://127.0.0.1:5212` serves this worktree and the new
StageCard source. Automated browsers use separate temporary local servers and
do not modify the user's account, browser storage or open preview tab.

The universal-mechanism matrix generates large diagnostic screenshots and
fixtures. Its complete raw output is retained locally in the ignored
`.cache/paper-main-135-138/mechanisms/` directory. The compact retained summary
retains each case result, source/runtime hashes and the raw report checksum;
raw captures were moved after the suite passed, without deleting them.
