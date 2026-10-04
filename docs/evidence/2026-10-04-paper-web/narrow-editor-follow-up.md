# Narrow editor actions and wardrobe caption follow-up

Local, uncommitted changes requested after the main-function audit. No commit,
PR, push, merge or deployment was performed.

## Changes

- Below 900px, the Workshop hides its project actions, header actions and file
  input. Guarded return navigation, the brand, fallback and draft status remain.
  The editor stays mounted; widening restores actions, canvas, selection and
  undo/redo history. Existing modal and recovery decisions remain available.
- The fallback no longer refers to an export button above it. Failed recovery
  explains that a wider window may be needed to export before leaving.
- The wardrobe's “All inspired by New Zealand.” caption occupies its own row
  starting at the dropdown's left edge. Mobile spacing remains unchanged.

## Automated validation

| Command | Result |
| --- | --- |
| `VITEST_MAX_WORKERS=2 npm run test --workspace @journalocracy/web -- src/editor/Workshop.test.tsx src/editor/WorkshopLayout.test.tsx src/projects/ProjectEditor.actions.test.tsx src/projects/ProjectEditor.navigation.test.tsx` | Passed: 4 files, 81 tests |
| `npm run lint --workspace @journalocracy/web` | Passed |
| `npm run typecheck --workspace @journalocracy/web` | Passed |
| `VITEST_MAX_WORKERS=2 npm run test --workspace @journalocracy/web` | Passed: 80 files, 790 tests |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build --workspace @journalocracy/web` | Passed; existing Vite chunk-size advisory |
| `node --check apps/web/scripts/responsive-browser-check.mjs` | Passed |
| `node --check apps/web/scripts/ui-polish-browser-check.mjs` | Passed |
| `git diff --check` | Passed |

Existing browser harnesses now check that only the guarded return button remains
below 900px and that Save/Export return at 900px. Their standalone Chromium/WebKit
runs were not executed. The one-line wardrobe CSS adjustment followed the unit
suite and was included in the successful production build and browser checks.

## In-app browser validation

Loopback preview at `http://127.0.0.1:5198/`, using fictional in-memory account
and stage fixtures; no real backend or production data was modified.

- 360 × 640 and 899 × 600: the only visible Workshop button was `← My stages`.
  Header actions and file import were hidden, with no horizontal overflow.
- 900 × 600: fallback hidden, editor, Save draft and Export JSON visible;
  the same title retained, with no horizontal overflow.
- The narrow return button completed the existing browser-recovery navigation
  back to the collection. Draft/history/recovery retention and failure handling
  are also covered by the focused tests above.
- At 1440 × 900, the wardrobe dropdown and caption both start at x=86.390625;
  the caption sits 8px below the dropdown. At 1280 × 720 both start at
  x=76.796875, and at 390 × 844 both start at x=24. No horizontal overflow.

![Narrow editor with guarded navigation only](narrow-editor-navigation-only.jpg)

![Wardrobe caption aligned to the dropdown](wardrobe-inspiration-left-desktop.jpg)
