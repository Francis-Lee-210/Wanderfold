# Web authoring usability acceptance · 4 October 2026

Implementation branch: `feat/web-authoring-usability`, based on verified
`origin/main` `64cbb614960b7ed5970093965eae7821edb821ba`, with the shared six-mechanism
feature and its earlier evidence retained by commits `084da0e` and `1d70d24`.
The Web implementation and regression harnesses are committed as `81ae0be`.
Browser reports retain the HEAD that existed during execution and their actual
working-tree source hashes; committing afterward does not change those inputs.
The [final source comparison](checks/source-integrity.json) confirms that both
recorded browser suites and the compiled runtime match the delivered code.

## Delivered behavior

1. Search/categories stay above the independently scrolling palette. Theme,
   Scene and complete compatibility explanations start collapsed.
2. Details presents the selected identity, purpose, behavior, activation and
   connections before Advanced. Source-first connection picking shares the
   model validator, previews without mutations and commits replacement as one
   undo command. Fanout is eight connections per source object.
3. Nearby controls can be pinned, focused or expanded together. Active/focused
   controls keep their position and identity; simultaneous inputs and global
   stop are retained. Receiving counts use explicit runtime input state.
4. Server-save status is beside Save draft. Browser recovery is distinct.
   Named versions save and capture inside the form, or explicitly use the saved
   revision without local edits.
5. Play groups computer and phone entries. The phone panel saves and creates a
   fixed playtest without closing; replacing active access still requires a
   revocation decision. Closing returns focus to the visible Play summary.
6. Creation shows Scene appearance. Library cards render full hash-checked
   server maps with matching Theme/Scene/revision, two concurrent reads and a
   bounded account-scoped cache. Extreme shapes have a labelled overview.
   Failed document/artwork reads offer retry while Open/Archive remain usable.

No HTTP endpoint, map schema, pack ID, parameter, sensor behavior or snapshot
identity changed in this Web follow-up. New client attempts optionally retain the
acknowledged content hash outside their existing HTTP input. Legacy attempts
retry their original request and revision without assigning a newer hash.

## Verification

Completed checks retain their command output in [checks](checks/). GitHub's
`main` was checked again at delivery and still resolves to the baseline above.

| Check | Command / evidence | Result |
| --- | --- | --- |
| Repository | `bash scripts/node-tool.sh npm run check` | Passed: Web 88 files / 1006 tests, API 12 files / 44 tests, Contracts 77 tests, local services 7 tests; lint, typecheck, generated-art checks and production builds passed |
| API database integration | `bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api` | 10 files, 105 tests passed |
| Compiled desktop runtime | `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | 51 Dart checks; compiled JavaScript bridge and themed/vehicle checks passed |
| UI polish | `bash scripts/node-tool.sh npm run test:ui-polish --workspace @journalocracy/web` | Chromium and WebKit passed; layout, contrast, keyboard, dialogs, save-and-continue and isolated role checks; [screenshots and report](ui-polish/) |
| Routing | `bash scripts/node-tool.sh node apps/web/scripts/router-browser-check.mjs` | Chromium and WebKit passed; [screenshots](routing/) |
| Project navigation | `bash scripts/node-tool.sh node apps/web/scripts/project-navigation-browser-check.mjs` | Chromium and WebKit passed; [screenshots](project-navigation/) |
| Seven-source desktop controls | `bash scripts/node-tool.sh node apps/web/scripts/desktop-controls-browser-check.mjs` | Six journeys passed; [full record](desktop-controls/README.md) |
| Scene/library previews | `THEME_AUTHORING_PREVIEWS_ONLY=1 bash scripts/node-tool.sh node apps/web/scripts/theme-authoring-browser-check.mjs` | Six journeys passed across Chromium and WebKit; all eight creation/saved scenes, 13 cards, two failure retries, two concurrent GET limit and Alpine redraw stability; [full report](previews/browser-results.json) |

API tests used the existing dedicated loopback `swaybound_test` database and
temporary random test authentication/PIN secrets. Its guard rejects the app
database. These tests create fictional identities and clean up only their own
records; no database reset, service configuration change or real-map edit ran.

Focused component/model checks cover save continuation, double submit, edits
and edit+Undo during saving, form preservation, account invalidation, original
retry identities, snapshot-hash disagreement, and edits during the backup before
restore. Editor checks cover compatible picking, replacement, cancellation,
fanout/type/cycle errors, pure previews and Undo/Redo. Preview checks cover
late/account/archive requests, revision updates, artwork failure/retry and
several Alpine thumbnails sharing the bounded module cache.

## Application browser journey

The in-app browser used only the disposable preview at `http://127.0.0.1:5198`.
It opened the fictional stage, searched and placed Folded wind, placed a
Resonance stone and Paper gate, chose the matching gate in the source's keyboard
picker, previewed and confirmed the link. The source stayed selected and showed
one of eight connections.

Without leaving Saved Versions, **Save draft and create version** created
**Usability acceptance from revision 4**. A later title edit was saved inside
the phone panel, which displayed a QR/PIN and **tested saved revision 5**. Close
returned focus to Play. The computer entry opened the compiled runtime with the
selected stone as its initial focus. Returning to My stages displayed the new
title, complete map thumbnail and matching revision 5.

After the final builds and browser suites, the in-app browser repeated the
wind search and selected the linked stone. Its Details retained the one-of-eight
connection count and closed Advanced. Play opened the compiled runtime with
that stone focused, Pin remained readable, distant tilt controls stayed
collapsed, and returning to the editor focused the closed Play summary. The
dedicated editor tab is retained as the local preview deliverable.

The final layout fix was also checked in the application browser by choosing
Alpine / snowline in My stages. The real snowy scene illustration rendered
beside the fully visible Theme and Scene controls. No new stage was created;
the existing fixture card still showed its whole map and revision 5. The
retained tab was then returned to the saved fixture's editor.

This is fictional transport evidence. It does not claim that a real phone sent
the displayed fixture report. The original `5173` tab and its unsaved map were
never reloaded, edited or replaced. The API/Inbox services and real app database
were left in place.

## Fixes discovered during acceptance

- Updated old assertions for the common Play menu and the new independently
  collapsed Advanced/Authoring checks sections; original behavior assertions
  were retained.
- Creation preview initially moved the first stage off the 720px screen. The
  desktop illustration now sits beside the fields; the existing first-card
  visibility bound is retained for both engines.
- Visual review then found inherited grid placement moving the absolute Scene
  illustration over the selector, and an oversized artwork-error placeholder.
  The compact illustration now has independent grid placement and readable
  retry spacing. Browser checks assert every Scene and failed/recovered preview
  stays inside its form without covering Name, Theme, Scene or Create controls.
- WebKit's compatibility mousedown displaced button focus and permitted
  reprioritization before click. Primary operation-button pointerdown now keeps
  its focus/order through click; click remains the sole pulse entry. Actual
  WebKit pointer/keyboard and Pin checks pass.
- Pinned and held-button styles collided with global colors. Scoped state colors
  now pass the desktop harness's 4.5:1 text-contrast checks.
- Concurrent Alpine thumbnail subscribers could repeatedly evict one another's
  background modules. Static previews now render serially to readiness, stop
  their subscriptions after completion, and cancel on unmount. Cached completed
  canvases do not redraw after another card's module eviction.

## Boundaries and reproducibility

Browser suites use temporary Vite origins and fully intercepted fictional API
fixtures; they close their own test browsers. The optional persistent local
preview starts with `bash scripts/node-tool.sh node apps/web/scripts/ui-polish-preview.mjs`
and uses ports 5198/5199. It never contacts the app API or database. Its fictional
server state lasts only for that process.

Native sensors on a physical phone remain a separate acceptance step: scan or
enter the matching PIN, operate all six mechanisms, finish the level and verify
the author receives the same snapshot/revision result. Record native and
equivalent input modes separately. This follow-up makes no production deployment
or physical-device completion claim.
