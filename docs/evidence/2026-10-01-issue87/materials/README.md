# Issue #87: five material previews and placement configuration

The five previously static risks were independently confirmed in real Chromium
and WebKit Canvas rendering before changes: `rockfall`, `blizzard`, `climbWall`,
`piton` and `fallZone` threw their missing `sign-*` sprite errors in Paper,
Pixel and Glowworm. Only these five received explicit vector authoring marks.
The marks identify authored regions; gameplay, collisions, catalogue defaults
and runtime artwork remain unchanged. No raster assets were edited or created.

`avalanche` is deferred. Its missing `sign-avalanche` lookup still throws on the
ordinary editor path, and a focused regression preserves that boundary. This
evidence does not establish reliability of the complete component catalogue.

## Browser observations

| Evidence | Actual observation |
| --- | --- |
| [Original before matrix](before/browser-results.json) | 90 real Canvas render exceptions before editing the production source: default ghosts, far-corner ghosts and selected entities in valid enlarged documents, across five kinds, three themes and two browsers. A one-cell piton still fits that far corner; it was not an invalid ghost in this initial capture. |
| [Before replay matrix](before-replay/browser-results.json) | 90/90 render exceptions while Vite serves the original renderer verbatim from `464efb4`. Other source modules are current and hashes are recorded separately. This matched matrix reaches the 256-entity budget to retain a genuinely invalid piton ghost; the other invalid ghosts exceed map bounds. |
| [After matrix](after/browser-results.json) | 120/120 checks passed, zero material render exceptions: defaults, invalid ghosts, configured ghosts, selected edited documents, JSON reopening with an editable selection, and Undo/Redo. Preview calls preserve the document/history. Default `fallZone` remains 24 × 64 and invalid on the 32 × 18 map; an explicit supported size can be placed. |
| [Workshop and Play here matrix](playhere/browser-results.json) | 6/6 actual UI fixtures passed. Each theme/browser selects all five imported entities, opens Play here using the production compiled Dart bundle, returns to the editor and exports the unchanged map. No same missing-sign error occurred. This checks rendering and state retention, not mechanism gameplay or route completion. |
| [Pending-size integration regression before repair](placement-input-before/browser-results.json) | A real `Next height` input changed from fitted 18 to 12 without Tab/Enter. Both browsers committed the old 18 rows by direct canvas click and palette drag at (0, 0), four failures. Clicking changed the later ghost to 12 while the committed entity stayed 18; the captured drag ghost stayed 18. This integration defect required a separate UI repair. |
| [Pending-size integration regression after parent repair](placement-input-after/browser-results.json) | The same four operations pass: each commits a 24 × 12 region at (0, 0). Direct click commits the input through focus/blur and its subsequent ghost also has 12 rows; while the field is still pending before the click, the ghost retains 18. Palette drag first focuses the opener, then both its captured ghost and committed entity use 12 rows. The parent fixed the UI event boundary with synchronous size references; catalogue defaults and model behavior were not changed again. |

The Canvas fixture catches individual render exceptions only to record them.
It is not application error isolation and does not prove a recovery boundary.
Screenshots show real Canvas output in a small, labelled fixture. The original
audit's avalanche white-screen evidence belongs to that separate audit.

![Original Pixel renderer: each of the five lookups throws](before-replay/webkit-pixel-ruins-v1.png)

![Paper: five distinct selected authoring marks](after/chromium-paper-theatre-v1.png)

![Glowworm: the same five marks remain selectable](after/chromium-glowworm-gouache-v1.png)

![Pixel: five selected marks in WebKit](after/webkit-pixel-ruins-v1.png)

## Placement API and direction scope

`EditorModel.previewPlacement(kind, point, size?)` and
`EditorModel.place(kind, point, size?)` use the same geometry builder. Optional
`PlacementSize` has integer `width` and `height`. Omitted sizes retain catalogue
defaults; explicit safe integers clamp to each component's existing supported
ranges. Fractions and non-finite values are rejected. The chosen dimensions
derive the fixed activation feet line, travelling boarding width and default
track. Validation still checks map position, terrain, activation and track.

`placementSizeFeedback` describes only whether the footprint dimensions fit the
map dimensions. It does not claim the pointer location or whole prefab is valid.
The focused tests cover preview/commit parity, clamping, atomic failures,
selection, Undo/Redo, recovery and editable JSON reopening.

Direction guidance follows `apps/mobile/lib/gameplay/glowworm/cavern_mechanics.dart`:
the light colony travels toward its positive rightward target, rock current adds
positive rightward force, and sliding requires positive tilt and sets horizontal
movement to right. These three have no authored leftward option. Slopes already
support both directions. Alpine retains its nine curated choices for horizontal
routes; the standard palette has 43 choices, excluding imported-only
`compassBeacon`. No palette expansion or universal rotation is introduced.

## Reproduce

Use the repository's pinned Node toolchain, installed npm dependencies and built
contracts. The Play here script additionally needs the compiled desktop runtime.
These scripts use standalone Playwright and loopback-only Vite. They have no real
account, API, database, saved-version, publication or external write access.

```bash
npm run build --workspace @journalocracy/contracts
MATERIAL_BASELINE_REF=464efb4 MAP_EVIDENCE_DIRECTORY=docs/evidence/2026-10-01-issue87/materials/before-replay node apps/web/scripts/editor-material-browser-check.mjs before
node apps/web/scripts/editor-material-browser-check.mjs after
node apps/web/scripts/editor-material-playhere-check.mjs
node apps/web/scripts/editor-placement-input-browser-check.mjs before
node apps/web/scripts/editor-placement-input-browser-check.mjs after
npm run test --workspace @journalocracy/web -- src/editor/core/editor-model-placement.test.ts src/editor/core/placement-config.test.ts src/editor/authoring-guidance.test.ts src/editor/view/paper-renderer.test.ts src/editor/core/editor-model.test.ts
```

The focused test command passed 59/59 tests in five files. ESLint passed for the
nine affected TypeScript files. `tsc -p apps/web/tsconfig.app.json --noEmit
--incremental false` also passed for the complete Web application. Full project
checks and click/drag UI acceptance
belong to the parent integration and need separate evidence. Original audit
draft/version `625c5c90-5fa3-4c90-9742-8af32dea3646` was not opened or changed.
