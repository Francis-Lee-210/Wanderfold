# Contextual mechanism scenes and Paper slopes

Issue: [#93](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/93).
Local branch: `fix/93-mechanism-scenes-paper-slopes`, based on
`f9633a8e37c7782a4d1088ea09a8ef485c78dcdd`. These are local uncommitted changes.
Existing Issue #92 spike attachment work remains intact in the same checkout.

## Result and scope

The standalone `../Swaybound-Material-Atlas/index.html` deliverable beside this
repository now includes full construction examples for all ten mechanism kinds
and joined Paper/Pixel slope examples. Mechanism constructions include their
actual supporting terrain, banks, authored tracks, activation rectangles,
compatible channels and signal links where applicable. Directions use distinct
fixtures. The page explains controls and results and embeds importable JSON.

The Paper editor and Web desktop playtest use the same existing folded-paper
terrain sprites for slope bodies and the same teal top strip for their surface.
Both directions join solid ground. Placement/move previews share this drawing;
move previews evaluate the whole projected selection rather than treating old
positions as support. Static slopes skip the generic sensor-circle pass.
The overview keeps the triangular silhouette and detailed drawing remains
bounded to the viewport. Assets, authored map data, contracts and Dart physics
were not changed.

## Verification

`bash scripts/node-tool.sh npm run check` passed at the final source: 420 Web
tests in 52 files, 8 API tests, 63 contract tests and 7 local-service tests,
along with lint, types, generated artwork checks and production builds.
`git diff --check` passed.

The focused slope rendering checks cover both triangle directions, common
material/joins, resource bounds, scene extension, overview, placement/movement
ghosts, preview/commit edge masks and no runtime sensor fallback. Independent
read-only review caught the old-position move-backing mismatch; it was fixed
and four regressions were added before final browser acceptance.

The final `paper-slope-browser-check.mjs` run passed all four scenarios:
Paper and Pixel, each in Chromium and WebKit. Actual editor controls exercised
direction editing, undo/redo, placement preview and cancelled movement preview.
Real browser keyboard input reached the production compiled Dart bridge; the
traveller climbed the ascending slope onto the raised bank, descended the
opposite slope and completed the route with zero deaths. Exact export equality
confirmed the runtime preserved the editor document. The compiled runtime
SHA-256 remains `0ac0641435e29f4af885ec7453c7f11566a09f508f288268f47e036162c921d7`.

`slopes-browser-results.json` records final source hashes and per-browser
results. `paper-runtime.json` records observed starting, raised-bank and final
runtime state. PNGs show the real editor, both ghosts and runtime scene. The
two joined-slope V2 documents are fictional browser fixtures.

## Atlas capture boundary

The production editor renderer generated 103 isolated cold-page scenes from
the final source bytes: 90 main mechanism fixtures, 9 left-fold fixtures and
4 Paper/Pixel slope fixtures. All 103 passed the shared draft and playable
document parsers; 99 produced successful 600 × 420 images. Four non-Alpine
piton constructions retained the actual missing companion `sign-climbWall`
sprite errors. The page offers an explicitly labeled native Alpine
representative scene while retaining each unsupported theme's error.

Mechanism screenshots show authored construction, not an executed activation,
completed route, mobile device or physical sensor acceptance. Function prose
is derived from the current runtime source. Map validation alone cannot prove
that a route is completable. Local captures remain separate from the preserved
old main and unmerged PR #89 samples. Existing directional spike images,
27 warm-cache samples, usage classifications and editor icons remain intact.

The capture notes record full source/asset hashes, stable-source checks and
closed browser/ephemeral-server lifecycle. The contact sheet is an overview;
the standalone page contains full images, contexts and downloadable fixtures.
Browser acceptance used fictional intercepted owner records; no live user
account, database draft, mail service or publication was modified.

`Swaybound-Material-Atlas/scripts/verify-context-scenes.mjs` independently
checked the final HTML against all 103 capture fixtures and their exact image
bytes/errors. The old render data, image bytes, usage classifications and
editor icons matched the pre-change HTML. Chromium and WebKit each passed all
ten mechanism details, twelve actual fixture downloads, both Paper slope
directions, local/main version isolation and the 390px layout. No page errors
or external requests occurred. `atlas-browser-results.json` records the final
HTML hash; the `atlas-*.png` files show actual detail and phone views.
