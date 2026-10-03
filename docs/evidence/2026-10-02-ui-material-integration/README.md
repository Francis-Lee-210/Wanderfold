# Paper Workshop UI and material integration — 2 October 2026

The team checkout now combines the Paper Workshop presentation changes with
the redesigned material icons, Paper Theatre artwork and attachment logic.
The source is the local working tree on `fix/material-ui-integration`, based on
current `origin/main` (`0b97535875d23c8edfafd4a604959f9dfbdc9c2d`). UI source comes
from `c421de1885bf234c24b6c45450871814b94d3165` plus the four preserved UI worktree
edits. No commit, push, PR, deployment or remote merge was performed.

The integration imported 148 UI files and used the shared `f9633a8` base for
three clean merges: `Workshop.tsx`, `Workshop.test.tsx` and `learn/topics.ts`.
The 157 other material files retain their exact pre-integration bytes. The
material icon browser script was intentionally adapted to exercise the new
collapsed File menu and switchable sidebar through real controls. The original
UI worktree retains its original contents and four uncommitted edits.

Both running services now use the team checkout: port 5173 uses the existing
local API; port 5198, with its transport on 5199, is a fictional in-memory UI
preview. The former UI-worktree preview was stopped before starting the team
preview. The real backend, accounts and stored stages were not modified by the
integration. A new preview tab was opened without reloading the user's stage.

Verification passed against the integrated working tree:

- Full `npm run check`: local-service/art checks, lint, types, tests and builds;
  519 Web tests, 8 API tests, 63 contract tests and 7 local-service tests.
- UI matrix: Chromium and WebKit, each with 35 layout checks, 26 readability
  checks and the dialog, keyboard, role and sidebar interactions.
- Material icons: 53 palette choices in each browser, including click, drag,
  keyboard search, Undo, layers, themes, the 1024px sidebar and 390px JSON export.
- Light materials: all 12 cases across Chromium/WebKit and Paper Theatre/Pixel
  Ruins. Steady light support expiry, prism lock/crossing and guiding colony
  movement use the compiled Dart runtime and real input.
- Existing responsive, dialog, password, Learn and project-navigation browser
  regressions, each in Chromium and WebKit.

The browser runs use isolated fictional accounts and transport fixtures. They
do not establish real email delivery, publication, deployment or physical
sensor acceptance. Current source hashes and runtime hash are recorded in
[integration-report.json](integration-report.json). Raw runtime observations,
authored maps and fixture request records are retained in
[runtime-evidence.tar.gz](light/runtime-evidence.tar.gz). Reports and selected
screenshots are stored beside it; the archive contains unmodified JSON files
under browser/scenario directories.

![Integrated editor at 1280 × 720](ui/after-editor-1280x720.png)

![Redesigned journey icons with the integrated layout](icons/chromium/editor-journey-icons.png)

## Help-button review follow-up

The owner reported oversized oval question-mark buttons. The rendered Traveller
start help button measured 28 × 34 CSS pixels: the global minimum control height
and component-option padding overrode its circular styling. Help buttons now
use a 24 × 24 box with matching minimum dimensions and zero padding. Editor
component-option padding applies only to the material choice button.

Chromium and WebKit each confirmed all ten visible help buttons were circular
at 1366 × 1056 and 1024 × 768, with hover hints and Enter/Escape focus return.
The existing Learn and UI presentation browser matrices passed in both engines.
Web lint, types, all 519 tests and build passed. The initial parallel run hit one
5000ms timeout in WorkshopBoundary; that file passed alone (7 tests), followed
by a complete passing Web run after the browser checks finished. The original
integration reports above describe the source before this CSS follow-up;
current stylesheet hashes and results are in
[the follow-up measurements](help-button-review/geometry/browser-results.json)
and [check results](help-button-review/verification-summary.json).

Commands run from the repository root:

```bash
bash scripts/node-tool.sh npm run lint --workspace @journalocracy/web
bash scripts/node-tool.sh npm run typecheck --workspace @journalocracy/web
bash scripts/node-tool.sh npm run test --workspace @journalocracy/web
bash scripts/node-tool.sh npm run build --workspace @journalocracy/web
bash scripts/node-tool.sh node apps/web/scripts/learn-browser-check.mjs
bash scripts/node-tool.sh node apps/web/scripts/ui-polish-browser-check.mjs
```

The browser commands used separate temporary evidence directories and fictional
fixtures. Ports 5173 and 5198 were independently checked to serve the corrected
styles. No restart or change to stored stages was required.

![Compact circular help buttons and the Traveller start hint](help-button-review/geometry/chromium-1366-help-button.png)

## Tool-keyboard review follow-up

The owner requested removal of the single-letter tool shortcuts. Select,
Brush, Line, Rectangle, Fill, Erase and Pan now have labelled buttons without
V/B/L/R/F/E/H badges or shortcut titles; those letters leave the active tool
unchanged. Normal button focus/activation remains available. Copy, paste,
undo and redo retain their Control/Command chords, including Shift+Z and Y
redo. The contextual guide, workshop guide, engine guide and current UI
acceptance specification were updated together.

Focused editor tests passed (65 tests). Web lint, types, all 520 tests and
build passed. The material-icon browser matrix exercised all seven tool
letters in lower and upper case and actual Control/Meta copy, paste, undo,
Shift+Z redo and Y redo in Chromium and WebKit. Both engines restored the
exact fixture map after the keyboard checks. The UI presentation and Learn
browser matrices also passed in both engines. Browser runs remain isolated
from real accounts and stored stages.

Current source hashes and keyboard outcomes are in
[the shortcut review](tool-shortcuts-review/review-report.json); exact commands
and exit codes are in [verification-summary.json](tool-shortcuts-review/verification-summary.json).
The browser commands were the existing material-icons, ui-polish and Learn
scripts with separate temporary evidence directories. Earlier screenshots
and reports on this page document the source before this follow-up.

![Toolbar without tool-letter badges](tool-shortcuts-review/ui-polish/after-editor-1280x720.png)

## Complete help-button follow-up

The palette-only review missed a generic dialog minimum-height rule. It forced
question marks in the desktop player and Saved Versions to 24 × 34px. Dialog
minimum heights now exclude the shared help button, restoring 24 × 24px circles
without reducing ordinary controls.

The new browser regression covers all nine HelpButton call sites, all 44 current
placeable components and the player's Inspect branch. Chromium and WebKit each
passed 221 geometry and 46 interaction checks across four desktop sizes and two
open mobile dialog layouts. Web lint, types, 520 tests and build passed. The
previous help measurements above remain the historical palette-only record;
the full inventory, causal reproduction, commands and screenshots are in
[the complete help-button review](all-help-buttons-review/README.md).
