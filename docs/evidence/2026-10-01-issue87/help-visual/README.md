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
`EDITOR_HELP_LAYOUT_ONLY=1` runs only the blank-map layout and narrow-boundary
cases. `checklist-layout-before.json` records the original CSS at `31ccd9e`;
`checklist-layout-after.json` records the repaired working tree by source hashes.
The before mode is an observation pass, not a passing acceptance result.
It requires the original CSS hashes so a rerun cannot mislabel repaired code as
historical evidence. PNGs retain the Chromium before/after comparison and
the existing WebKit checks; the JSON records every browser and layout state.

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

## Blank-map and narrow-boundary follow-up

The fixture explicitly has 576 empty terrain cells and zero entities. It opens
the checklist automatically. The original general editor check used a populated
map with its checklist closed; it did not cover this layout.

| Viewport and checklist state | Canvas before, Chromium | Canvas after, Chromium |
| --- | ---: | ---: |
| 1024×768, closed | 416.03px | 416.03px |
| 1024×768, automatically open | 75.11px | 270.12px |
| 1024×768, Tilt details expanded | 0px | 270.12px |
| 900×768, closed | 408.53px | 408.53px |
| 900×768, open | 67.61px | 262.62px |
| 900×768, Tilt details expanded | 0px | 262.62px |

The repaired checklist uses five compact columns and a 176px scrollable region
at these desktop widths. The workspace body retains 345.12px and the page fits
within 768px height. WebKit retains 269.59px canvas at 1024 and 262.09px at 900.
All nine checklist controls, including the example action, scroll into view
through keyboard navigation at both widths. Exact body, checklist, canvas and
document bounds for each state and browser are recorded in the JSON files.

At 899px the original toggle and open checklist were still visible. Its Play
this draft action clicked the hidden Play here button; the empty map produced
playable-validation errors. Its example action replaced the map with Practice
· Tilt rail while Undo was hidden. These failures were captured using fixtures
before the two CSS repairs.

After repair, both checklist states have `display: none` below 900px. The
playtest and example actions reject pointer clicks, cannot receive focus and
are absent from 18 successive Tab steps. Hidden Play here receives zero clicks;
JSON export confirms the exact empty map remains unchanged. The desktop-first
fallback and existing navigation/Export remain available.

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
