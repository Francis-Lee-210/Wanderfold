# Issue #87: help geometry, palette contrast and compact desktop layout

Checked production working-tree code in Chromium and WebKit on 2026-10-01.
`browser-results.json` records the source commit, source SHA-256 hashes, exact
hint bounds and computed colors. The dedicated harness imports the production
`HelpButton` and `GuideSidebar`; the editor uses fictional owner transport
fixtures. No running account service, database or real author data was used.

Run `bash docs/evidence/2026-10-01-issue87/help-visual/reproduce.sh` from a prepared
checkout. Set `SWAYBOUND_NODE_BIN` when the pinned Node 24.20.0 installation is
outside this checkout. The reusable check is
`apps/web/scripts/editor-help-browser-check.mjs`. `EDITOR_HELP_BROWSERS` can limit
the browser list; `EDITOR_HELP_GEOMETRY_ONLY=1` skips the fixture editor checks.

## Confirmed behavior

- Hover and keyboard Tab at all four viewport corners keep each tooltip's
  left, right, top and bottom inside an 8px viewport inset. Bottom anchors flip
  above. Hints are portaled out of the scrolling panels.
- Nested scrolling moved the focused hint from top 51px to 39px when the anchor
  scrolled by 12px. The 900×540 and 1440×960 resize checks and 22px root text size
  stayed bounded. Chromium additionally passed a 1.5× visual viewport zoom.
- Modal hover and focus keep the hint in the native dialog's top layer, with
  visible text beyond its scrolling box. Enter opens the guide; Escape closes
  that guide, restores the opener and leaves the dialog open.
- Component labels: default 11.17:1; selected, selected hover and keyboard
  focus 9.02:1; disabled 4.81:1. Metadata is at least 4.59:1. Disabled styling was
  applied only to the fixture button to check its CSS state.
- Both placement size actions have 9.46:1 default/focus text and 9.02:1 hover
  text. Keyboard navigation confirms a visible outline.
- At 1024×768 the title field is 996px wide, the complete audit title fits, the
  header is 87.19px high, Export JSON and Play here have an 8px gap, the canvas
  retains 416px height, and document width equals 1024px. At 899px the existing
  desktop-first notice is visible and the editing canvas is hidden.

## Checks and limits

Focused `HelpButton`, `WorkshopGuide` and `PlaytestGuide` tests: 6/6 passed.
Web typecheck passed. ESLint passed for `HelpButton.tsx` and its new tests.
The focused browser checks passed in Chromium and WebKit; inspected PNGs show
the compact editor and portaled hints. The parent repair task runs the full
project suite and comprehensive authoring journey separately.

This evidence does not establish gameplay completion, a real account save,
screen-reader acceptance, every possible title/font combination, or a complete
accessibility audit. WebKit received larger-text and resize checks; visual
viewport zoom used Chromium's CDP emulation.
