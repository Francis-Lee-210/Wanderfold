# Editor geometry, moving Marked Shores and icon integration

Local implementation on `feat/editor-geometry-moving-shores`, based on main
`0b97535`. Existing unrelated frontend/art changes are retained. No commit,
pull request, publication or database migration was performed for this task.

The [3 October component-handle follow-up](../2026-10-03-editor-move-handle/README.md)
replaces material corner handles with a central move handle; map boundary handles
remain unchanged. The reports and screenshots below describe the 2 October
implementation snapshot, and their source hashes belong to that snapshot.

## Delivered behaviour

- All 23 catalogue materials with variable dimensions expose their permitted
  edge/corner handles. Opposite edges stay fixed, changes snap to cells and
  full document/spike-support validation runs before a single history commit.
  Handles have at least 24px hit targets and 32px centre spacing.
- All imported track nodes remain numbered and editable along the permitted
  axis. Point 1 follows the board anchor; resizing retains later points'
  travel-axis coordinates. Moving the whole component moves its complete route.
- Escape, pointer cancellation, blur, selection/revision changes, invalid
  proposals and no-ops add no history. Focused handles accept arrows, Shift +
  arrows, Enter and Escape. Copy/paste/undo/redo remain available.
- **Adjust map size** in the map bar opens eight boundary handles and canvas
  **Apply / Cancel**. Exact numeric and space controls remain in collapsed
  **Advanced**. Painted-cell loss requires confirmation; structural loss is
  blocked with locations. Entity and boundary gestures are mutually exclusive.
- Version-two Tilt rail, Pressure island, Sway ferry and Tilt elevator use a
  moving Shore of board width and five cells high, including four cells above.
  Jumping inside it retains eligibility; physical carriage still requires
  feet on the board. Only painting is clipped at the map top.
- Editable old drafts, imports and restored editing copies receive a separate
  undoable upgrade and stay dirty until Save. Undo does not retrigger upgrading
  in the same editing lifetime. Fixed Saved Versions, published snapshots,
  official maps, schema version 2 and `swaybound-1` retain their identity.
- All material placements in the Web UI share the 54-icon `MaterialIcon`
  registry. Scene contents uses 24px and selected headings 32px SVG drawings.
  Import-only components retain names, coordinates and matching icons.

The Paper Theatre/Pixel Flame vent preview also uses the shared existing vent
base instead of requesting a missing sign sprite. Runtime fire phases and
collision geometry remain unchanged.

## Browser acceptance

Both retained reports have `status: passed`, a complete Chromium/WebKit matrix
and production source hashes verified against the final checkout.

| Suite | Result | Coverage |
| --- | --- | --- |
| [Geometry](geometry-browser-results.json) | 8/8 scenarios | 23 variable materials per browser; 46 real pointer edits with Undo; hit centres and spacing; multi-node route; keyboard/cancellation/camera; map mode; 1370, 1280 and 1024px layouts |
| [Boundary regression](boundary-browser-results.json) | 18/18 scenarios | Eight actual pointer/keyboard handles; painted crop confirmation; structural blockers; stale/budget rejection; atomic origin rebasing; Save/reload and a real compiled-Dart keyboard run to goal |
| [Material icons](../2026-10-02-material-icons/inspector-follow-up/browser-results.json) | Both browsers passed | All 53 placeable palette choices; 38 Inspector assertions per browser; import-only beacon; 1024px layout and narrow-screen fallback |

The boundary regression explicitly undoes the authoring upgrade in legacy
fixture scenarios to exercise original authored rectangles and old runtime
rules. The geometry matrix exercises current version-two automatic areas.

![Component handles and numbered route](chromium-geometry-1370.png)

![Narrow Inspector layout](webkit-geometry-1024.png)

Boundary QA screenshots include [all eight handles](chromium-map-boundary.png),
[paint-crop confirmation](chromium-paint-crop-confirmation.png) and
[structural blocking](chromium-structural-blockers.png). Advanced is intentionally
opened in the older boundary harness; the main-flow matrix checks it starts
closed. Corresponding WebKit and other viewport images are retained here.

All browser suites use intercepted fictional owner requests, isolated storage
and in-memory revision receipts. The translated goal check uses the production
compiled Dart runtime. They do not edit the user's current map, real account,
database or published version. The current 5198 listener was also verified to
run from the team checkout; its open draft was inspected without UI edits.

## Required and focused checks

`bash scripts/node-tool.sh npm run check` passed on the final production Web
sources: **604 Web tests in 62 files, 9 API tests, 67 contract tests and 7 local
service tests**, generated art/level/fixture checks, lint, types and production
builds. The existing Vite bundle-size notice remains.

`bash scripts/node-tool.sh npm run test:desktop-playtest --workspace
@journalocracy/web` passed **43 Dart runtime checks** and the compiled JavaScript
bridge: 21 bundled V2 maps, 19 stationary mechanisms, two legacy vehicles,
four current moving mechanisms, actual airborne jumps, five-cell moving bounds,
shared-source object rearming, lifecycle clearing, Alpine and Round-door maps.

Draft tests cover the independent upgrade, dirty/saved/recovery states,
conflict preservation, Undo/Redo and exact old snapshot preview/playback/restore.
Official campaign/Round-door generation checks retain historical bytes/hashes.

Native reentry and lifecycle controls passed **48 focused tests**. The yellow
hint's **Use platform**, or an explicit **Choose mechanism** selection, rearms
only that eligible target and starts new calibration. Raw readings from a closed
capture cannot restart movement. Both paths preserve a pending pressure
permission alert belonging to that operation; actual backgrounding cancels it.
Native single-target source ownership and version-one automatic reentry remain
unchanged.

Final Flutter analysis reported **no issues**; the full suite passed **1,039
tests**, with one existing Web-only skip and zero failures, after source freeze:

```sh
XDG_CONFIG_HOME=/tmp/swaybound-flutter-moving-shores \
  bash scripts/flutter-tool.sh analyze --no-pub
XDG_CONFIG_HOME=/tmp/swaybound-flutter-moving-shores \
  bash scripts/flutter-tool.sh test --no-pub
```

Final source hashes and command outcomes are retained in
[verification.json](verification.json). Repository-wide `git diff --check`
also passed. Documentation was finalized after the successful production checks.

Reproduce browser checks from the repository root with disposable intermediate
directories:

```sh
MAP_EVIDENCE_DIRECTORY=/private/tmp/swaybound-geometry-acceptance \
  bash scripts/node-tool.sh node apps/web/scripts/editor-geometry-browser-check.mjs
MAP_EVIDENCE_DIRECTORY=/private/tmp/swaybound-boundary-acceptance \
  bash scripts/node-tool.sh node apps/web/scripts/map-boundary-browser-check.mjs
MAP_EVIDENCE_DIRECTORY=/private/tmp/swaybound-icon-acceptance \
  bash scripts/node-tool.sh node apps/web/scripts/material-icons-browser-check.mjs
```

These checks cover local source, rendering and simulation behaviour. Physical
phone sensor accuracy and deployment acceptance are not claimed.
