# Glowworm and main integration evidence

Integrates `main` at `dd7c907` (PR #52) into
`feat/51-complex-mobile-level`, starting at `4cfb78a`, under the author's
approved conflict-resolution plan. This is an update to the feature branch,
not a merge of PR #54 into main. Independent team review remains required.

## Resolution

- `MapCanvas.tsx`: retain Gouache asset loading and repaint notification,
  alongside main's drag lifecycle, release-coordinate validation, restored
  focus, resize viewport and resize/blocker overlays. Keep one viewport and
  include both sets of repaint dependencies.
- `paper-renderer.ts`: retain the Gouache imports, backgrounds, continuous
  terrain and entity art. Adopt main's complete placement entity/validity
  interface and track/activation preview; remove the obsolete catalogue import.
- Use the same theme-aware entity path for placed objects, placement ghosts and
  moving ghosts. A placed slope stays in the continuous terrain pass; a slope
  ghost uses an isolated terrain pass with the same surface/fill, preventing
  both missing previews and duplicate placed slopes.
- No Mobile source, production artwork, map documents, Contracts source or
  `THEME_LEVEL_GUIDE.md` changes are introduced by this integration.

## Automated verification

From the repository root:

```sh
npm run test --workspace @journalocracy/web -- src/editor/Workshop.test.tsx src/editor/core/editor-model.test.ts src/editor/view/MapCanvas.test.tsx src/editor/view/paper-renderer.test.ts
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
git diff --cached --check
```

The focused suite passed **78 tests**. Seven new checks cover asynchronous
artwork repaint during resize preview, matching placed/moving/placement art,
ordinary paper vehicle preview geometry, and pasture/cave slope previews.
Main's existing interaction tests cover drag/drop cancellation, release
revalidation, keyboard focus, undo/redo and safe resize/crop handling.

The initial full run passed lint, type checks and **177 Web, 8 API and 45
Contracts tests**, but its Web build was blocked by the sandbox denying access
to the installed Dart SDK's telemetry-session file. The same build was rerun
with the required filesystem access and passed for all three workspaces.
After removing the temporary harness, a clean rerun of the full `npm run check`
also exited **0**: artwork drift checks, lint, types, all 230 tests and all
workspace builds passed. No native source changed, so Mobile/device tests were
not repeated for this Web-only integration.

## Browser verification

Chrome exercised the real `Workshop`, `MapCanvas`, renderer and generated art
using temporary, in-memory 32 × 18 fixtures. The harness was removed after
verification; it did not modify an account draft or browser recovery storage.

- Pasture background, continuous grass/rock and independent slope rendered with
  main's category tabs. A Journey-category Rest lantern drag placed at (6, 13),
  increasing the entity count from 4 to 5. Immediate Command-Z restored 4;
  Command-Shift-Z restored 5 without an extra canvas click.
- A 40 × 20 resize preview retained the original 32 × 18 document and displayed
  the proposed boundary. Apply changed the document to 40 × 20; Undo restored
  32 × 18 with the same five entities.
- Cave artwork and limestone slopes rendered. Searching for Sway ferry and
  dragging it onto (4, 9) created its complete (4, 9)–(10, 9) track and the
  3 × 2 travelling activation area at (4, 7).
- The ordinary Paper Theatre fixture retained its original terrain, traveller
  and folding-bridge drawing. Chrome reported no captured console errors.

![Pasture workshop](pasture-workshop.png)
![Resize preview](resize-preview.png)
![Cave workshop](cave-workshop.png)
![Paper workshop](paper-workshop.png)

These are editor fixtures, not official 5-1 gameplay captures. They deliberately
omit an exit and display that authoring warning. The paper fixture also includes
the new slope component to check its existing fallback behaviour. Native device
acceptance, Android testing and independent reviewer approval remain separate
from this Web integration evidence.
