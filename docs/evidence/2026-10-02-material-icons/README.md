# Shared map-material vector icons

Issue: [#96](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/96).
Local branch: `feat/96-material-icons`, based on verified main
`f9633a8e37c7782a4d1088ea09a8ef485c78dcdd`. Changes remain local and
uncommitted, preserving the earlier spike, slope, hazard and journey work.

Native GPT-6 Astra designed original vector artwork in
`apps/web/src/editor/view/material-icons.tsx`. The actual current catalogue has
**54 choices: 45 components, three terrain choices and six decoration choices**.
The legacy compass beacon remains unavailable for new placement, leaving 53
choices in the standard editor palette. The previous atlas snapshot contained
53 entries and omitted the subsequently added `flameVent`; the current icon
overview includes that material as a separately sourced supplement.

## Design and integration

All icons use a 40-unit viewBox at 32px. Dark ink, teal, cream, coral and amber
match the existing Paper Workshop palette. Geometry identifies each material
independently of colour. Physical pieces use filled silhouettes; regions use
open reach corners; spike teeth and their support rotate together; slide
arrows face right. Lights, sensor stations and the two clearing choices remain
distinct. Selected controls keep a light backing to preserve outline contrast.

`MaterialIcon` is used directly in category and search controls for components,
terrain and decoration. Labels, pointer capture, drag, keyboard and paint-layer
handling remain on the original buttons. The graphic is decorative and creates
no extra keyboard stop. Icons have no text, font, image, external SVG reference,
runtime dependency or animation. Runtime artwork, contracts, physics, official
maps, accounts and database data are unchanged by this icon task.

The atlas serializes the same production React component with Vite SSR and
ReactDOMServer, validates a strict SVG element/attribute whitelist and embeds
the exact markup with SHA256 hashes. Current source provenance is separate
from the historical glyph metadata and runtime captures. All 54 icons appear
in the overview at 32px or 64px. The additional flame-vent icon has its actual
1×3 default size, five cycle parameters and source-backed usage explanation;
absence from the historical images/usage snapshot is not treated as unused.
An icon does not replace or conceal an existing runtime-art error.

Astra reviewed every icon at both sizes and four actual editor screenshots.
Final visual signoff passed without further changes.

## Focused and real-browser evidence

```sh
bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- \
  src/editor/Workshop.test.tsx src/editor/view/material-icons.test.tsx
```

Both files passed, **62 tests**, including eight new checks for exact canonical
coverage, standalone SVG/accessibility, unique geometry without colour or ID,
all four spike orientations and deterministic SSR bytes. Focused Web typecheck,
ESLint and `git diff --check` passed.

```sh
MAP_EVIDENCE_DIRECTORY=/private/tmp/swaybound-material-icons-qa \
  bash scripts/node-tool.sh node apps/web/scripts/material-icons-browser-check.mjs
```

Chromium and WebKit both passed. Each verifies all 53 actual palette choices at
32px, drawing bounds, names and decorative accessibility, real pointer input
at the icon centre, click placement, drag placement as one undoable operation,
keyboard activation, no additional SVG focus stop, cross-category search,
terrain/rear-decoration paint layers, the import-only beacon, exact Alpine
restrictions, theme consistency, 1024px desktop layout and the existing narrow
screen fallback. Browsing and undo/restored themes preserve the original map.

`editor-browser-results.json` records final production source hashes, all
cross-checked against current files. Screenshots, observed SVG bytes and the
fictional source map are retained here. The harness uses intercepted fictional
owner requests and in-memory revisions; it writes no real account, draft,
database, publication, email or external API. No phone hardware or every-stage
playthrough acceptance is claimed.

## Required project checks

`bash scripts/node-tool.sh npm run check` passed: **472 Web tests in 55 files**,
8 API tests, 63 contract tests and seven local-service tests, plus generated-art
checks, lint, types and production builds. The full suite ran once after the
actual SVG visual signoff and production source freeze. The existing bundle
size warning is unchanged. No application source changed after these checks.

## Final atlas verification

Chromium and WebKit each passed 477 theme-card checks, all 53 historical
material details, the 54-icon overview, the sourced flame-vent supplement,
keyboard focus return, 32/64px toggle and 390px layout. Page errors and
external requests were zero. `atlas-icons-browser-results.json` records
this dedicated suite.

The context suite also passed in both browsers: 31 real JSON downloads each,
all mechanism/hazard/journey details, historical version isolation, honest
piton errors and responsive details. `atlas-context-browser-results.json`
records 123 scene-evidence slots: 117 image records and six explicit errors.
Independent comparisons retained all 329 original image bytes and IDs, all
original references, historical rendering/usage data, all scene/fixture data
and historical icon fields. Only current icon metadata was appended.

Final HTML SHA256:
`e51541135ae99a744630072e76714550f40905e0a5ddce7ccdd373073316d221`.
Current SVG-set SHA256:
`6b669d78371f329e2af050766f8c588b0fabf8bcdff76361ad8dd5464dbb3222`.
Final SVG capture metadata and source hashes are saved in
`current-material-icons.json`; actual overview and editor screenshots accompany
the reports. The local atlas is served at `http://127.0.0.1:8788/`.

## Inspector icon follow-up (2 October 2026)

The selected-material heading and every Scene contents row now use the same
`MaterialIcon` SVG source as the palette. The heading keeps its 38 × 43 px
backing card with a 32 px drawing; Scene contents uses a 24 px drawing. Names,
coordinates and decorative SVG accessibility remain intact. The obsolete
Inspector glyph table was removed from `paper-renderer.ts`.

The focused Inspector and icon unit suites passed **54 tests**, including both
Inspector placements for all 45 component kinds and the import-only compass
beacon:

```sh
bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- \
  src/editor/view/Inspector.test.tsx src/editor/view/material-icons.test.tsx
```

The extended `material-icons-browser-check.mjs` passed in Chromium and WebKit.
Each browser made **38 explicit Inspector assertions**: 19 at the wide layout
and 19 at 1024 px, checking both fixture materials, matching icon IDs, 24/32 px
geometry, accessible-hidden SVGs, labels and coordinates. The complete 53-icon
palette scenario passed in both browsers as well. `inspector-follow-up/browser-results.json`
records the results and source hashes.

Screenshots: [Chromium wide](inspector-follow-up/chromium/all-palette-materials/editor-inspector-icons.png),
[Chromium 1024 px](inspector-follow-up/chromium/all-palette-materials/editor-1024-details.png),
[WebKit wide](inspector-follow-up/webkit/all-palette-materials/editor-inspector-icons.png),
[WebKit 1024 px](inspector-follow-up/webkit/all-palette-materials/editor-1024-details.png).
