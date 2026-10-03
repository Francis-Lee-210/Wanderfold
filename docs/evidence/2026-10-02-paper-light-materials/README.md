# Paper light materials — Issue #97

Scope: requested steady light bridge, bank-mounted prism devices and guiding
light colony appearance in Paper Theatre/Pixel, plus their three shared palette
icons and current standalone atlas previews. All earlier uncommitted artwork,
editor and icon changes are retained. No commits, pushes, PRs or merges.

## Design and mechanics

The original shared Canvas artwork in `apps/web/src/art/paper-light-materials.ts`
serves authoring, placement/move ghosts and desktop playtest. The steady bridge
has thin separated light panels, a continuous materialized 12px one-way top,
real remaining-time underside tabs and coral dispersal near expiry. Visual
perforations/slivers never introduce gaps, falling-platform physics or a hazard.
Actual expiration removes support, so a traveller still on the span falls.

Paper/Pixel prism mirror and receiver centres lie 22px outside the gap on the
two authored solid banks, at the unchanged bottom-row deck height. Their bases
are visual furniture. The existing footprint, span, v1 linear and v2 wrapped
alignment/locking behavior are unchanged. Visual bounds include 40px horizontal
bank overhang and folded strips down to deckY + 34; a regression covers a view
that sees only the dangling strips.

Guiding colonies use folded cream wings, teal heads and warm lantern abdomens.
Their resting source is the first cell centre, independently of region size.
Runtime artwork consumes raw `cavern.swarms` positions/remaining time/radius,
without ID/order inference, stationary duplicates or fabricated flight states.
The resting light is 50px; active illumination uses the existing configured
radius. Light supplies neither support nor damage immunity.

The three SVGs use the same cues. All other 51 SVG byte strings are unchanged;
54-item coverage, standalone decorative markup and distinct geometry remain.
32/64px candidate contact sheets and actual runtime images were reviewed by
parent and Astra. Implementation and final visible scenes passed design review.

## Verification

- Six focused legal rooms retain default dimensions 4×1, 6×3 and 2×2, pass the
  real playable document parser, and keep all original parameters.
- Focused artwork/render regressions: 96 passed; Web typecheck, focused ESLint
  and diff whitespace checks passed. The new icons' existing eight tests passed.
- `MAP_EVIDENCE_DIRECTORY=/private/tmp/swaybound-paper-light-materials-final-qa bash scripts/node-tool.sh node apps/web/scripts/paper-light-materials-browser-check.mjs`
  passed all 12 cases: three materials × Paper/Pixel × Chromium/WebKit.
- Real controls charge the steady bridge, move the traveller onto it, observe
  timed expiry and genuine falling; the prism aligns, locks, persists after
  input stops and reaches the goal with zero deaths; the colony moves from
  x=464 to x=555.67 after a sound pulse at unchanged y/radius and zero deaths.
- Looking, selection, searching and running retain the exact authored map.
  No page errors, unexpected fixture requests or outside requests were allowed.
- `bash scripts/node-tool.sh npm run check` passed after the final bounds repair:
  490 Web tests/56 files, eight API tests, contracts/local-services tests,
  art checks, lint, typechecks and production builds. Full output is saved in
  `project-check.log`. The pre-existing Vite bundle-size warning remains.
- The 12-case report source hashes were independently compared with the final
  working tree. Served compiled runtime hashes match the unchanged production
  SHA256 `0ac0641435e29f4af885ec7453c7f11566a09f508f288268f47e036162c921d7`.

The browser harness uses a fictional verified owner and intercepted in-memory
transport. It observes production bridge commands/responses without changing
arguments, state, clocks or physics. This proves local artwork and equivalent
browser input behavior; it does not claim phone sensor or mobile artwork tests,
authentication/database acceptance or deployment. Saved maps and accounts were
not changed. Early colony harness clicks used Brush mode; the final run explicitly
uses the real Select tool before inspecting regions and proves JSON unchanged.

## Atlas evidence

- The rebuilt standalone atlas contains six native current Paper/Pixel captures
  of these three materials. `atlas-captures.json` retains the legal default-size
  rooms, images, crop context and source provenance; `atlas-capture-notes.json`
  records stable source hashes and closed capture-browser/server lifecycles.
- The colony's current first image is a new production-rendered close view of
  its resting source, golden activation area and solid foot placement. Its
  complete room remains available through the atlas's JSON download.
- `atlas-browser-results.json` records Chromium and WebKit passes: six current
  card/detail/comparison/download checks, 12 historical main/PR #89 checks,
  477 exact SVG comparisons, all 54 overview icons, keyboard focus return and
  no horizontal overflow at 390px, for each browser. Page errors, outside
  requests and source mismatches are zero.
- The previous 329 image entries retain exact bytes and indices. All 20 prior
  scene kinds, 123 capture slots and original fixtures remain exact, as do
  historical root data and statistics. The atlas now has 332 unique images,
  21 scene kinds and 129 slots: 123 image records plus the same six explicit
  historical errors. The existing `sign-piton` renderer error is preserved.
- Three production SVGs changed; the other 51 are byte-identical. The prior
  three SVGs and their complete provenance are retained in `previousRevision`.
- The parent independently compared the final HTML with its passed report,
  checked the original image bytes/indices and 635 existing `imageId`
  references, compared every original scene and fixture, and matched the
  capture/icon source hashes to the final working tree.
- Final HTML: 30,595,655 bytes; SHA256
  `4e2850e2f5da575092a8ea9e50abcc73a42df35931445c334fe0eb18d386bc1b`.
  Report SHA256:
  `0b103787bafe4b991a0518ec1559ae000b84f3a43b9b3d0ded4389be7de3c70d`.

`atlas-six-scenes.png` compares the actual current captures; the three
`atlas-paper-*.png` files show their real atlas details. Atlas evidence covers
static authoring presentation. The separate 12-case runtime report above
covers actual charging, expiry, crossing and colony flight through real input.
