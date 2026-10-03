# Component move handle — 3 October 2026

Follow-up to the [editor geometry implementation](../2026-10-02-editor-geometry-moving-shores/README.md), on the same unmerged `feat/editor-geometry-moving-shores` branch.

Every single-selected component now has a central, dark four-arrow **Move component** handle, including fixed-size materials. Dragging moves its footprint, all track nodes and any manual Marked shore together. Variable-size materials retain only the edges permitted by the catalogue; their corner handles are removed. Map boundary editing retains all eight edge/corner handles.

Move previews use the existing validated whole-object Move command. One valid release produces one Undo entry. Invalid moves, unchanged releases, cancellation, blur, stale revisions and selection changes preserve history and redo. Focused handles retain arrows, Shift + arrows, Enter and Escape; common clipboard and Undo/Redo commands remain available. Hit targets remain at least 24px with at least 32px centre separation.

## Verification

- Focused editor checks: **36 tests in 3 files passed**, covering component edges, fixed-size movement, complete three-node route translation, manual Shore translation, final release coordinates, cancellation, keyboard preview, no-ops and invalid-move redo preservation.
- Chromium and WebKit: **10/10 scenarios passed**. Each browser checks all 23 variable materials with actual resize and whole-object move gestures plus one-step Undo: **92 catalogue gestures** across both engines. Both also check a fixed-size Traveller start and the rail/map workflow at 1370, 1280 and 1024px, including actual handle hit centres, spacing, camera freeze, keyboard movement and common Undo. Map mode still exposes eight boundary handles and hides component handles.
- `bash scripts/node-tool.sh npm run check`: **passed**, including 615 Web tests, 9 API tests, 67 contract tests, 7 local-service tests, generated-art/fixture checks, lint, types and production builds. The existing bundle-size notice remains.
- `git diff --check`: **passed**.

The browser harness uses isolated storage, fictional owner requests and in-memory revision records. The running team frontend on port 5173 was verified to use this checkout; the user's draft was not edited during these checks.

The retained [browser report](browser-results.json) records the complete matrix and production source hashes. [Verification](verification.json) records command outcomes and hashes, checked against the final production source and compiled runtime. The earlier 2 October evidence retains its original implementation snapshot and screenshots.

![Component move handle and numbered rail route](chromium-move-handle-1370.png)

![Move handle in the narrow sidebar layout](webkit-move-handle-1024.png)

Fixed-size movement is also shown in [Chromium](chromium-fixed-move-handle.png) and [WebKit](webkit-fixed-move-handle.png).

Reproduce from the repository root:

```sh
bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- \
  src/editor/view/EntityHandles.test.tsx \
  src/editor/core/entity-geometry.test.ts \
  src/editor/view/MapCanvas.test.tsx
MAP_EVIDENCE_DIRECTORY=/private/tmp/swaybound-move-handle-check \
  bash scripts/node-tool.sh node apps/web/scripts/editor-geometry-browser-check.mjs
bash scripts/node-tool.sh npm run check
git diff --check
```
