# Native Paper Theatre journey artwork

Issue: [#95](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/95).
Local branch: `fix/95-paper-journey-appearance`, based on current main
`f9633a8e37c7782a4d1088ea09a8ef485c78dcdd`. These changes remain local and
uncommitted, retaining the earlier Issue #92/#93/#94 work.

Native GPT-6 Astra designed and implemented `slideZone`, `fixedLamp` and
`climbWall` in `apps/web/src/art/paper-journey.ts` and reviewed the actual
editor/runtime screenshots plus all six new atlas captures. The editor,
placement/movement previews and Paper/Pixel desktop renderer share this art.

## Design and behavior

- **Slide reach:** transparent teal boundaries and forward-right folded arrows
  show the region over independently authored slope/terrain. Actual sliding
  highlights nearby arrows and draws a 24px crouched traveller with the real
  `player.y + 8` foot anchor. Standing restores the existing 40px sprite and
  `+14` anchor. The shared core requires neutral tilt before positive/right
  tilt, slides right and stays low under a ceiling until there is room to stand.
  Learn and the runtime sensor instructions now describe this existing rule.
- **Cave safety lamp:** a folded cream/teal lantern provides soft warm artwork
  with the existing source `((x + .5) * 32, y * 32 - 12)` and configured radius.
  Only author selection/preview outlines that reach. It supplies no collision
  or damage immunity and does not invent a Paper darkness mechanic.
- **Climbable wall:** transparent paper folds and staggered grips distinguish
  the authored climb reach from independently solid wall and landing terrain.
  Actual climbing highlights grips near the traveller. The artwork creates no
  solid cap, new platform or simulated climbing state.

Light outside a one-cell lamp anchor remains visible when its real radius
intersects the viewport. Repeated region details are viewport bounded. Generic
instrument circles and the duplicate Alpine climbing-wall drawing are skipped
only for the native Paper/Pixel path; real slide activation marks remain.
No new assets, contracts, parameters, Dart physics, official maps, accounts or
database data were changed.

## Source and browser checks

`bash scripts/node-tool.sh npm run check` passed: **464 Web tests in 54 files**,
8 API tests, 63 contract tests and 7 local-service tests, plus generated-art
checks, lint, types and production builds. Astra's focused five suites passed
69 tests; focused Web typecheck, ESLint and `git diff --check` also passed.

```sh
MAP_EVIDENCE_DIRECTORY=/private/tmp/swaybound-paper-journey-qa \
  bash scripts/node-tool.sh node apps/web/scripts/paper-journey-browser-check.mjs
```

All eight scenarios passed: Paper/Pixel, slide/climb-lamp rooms and
Chromium/WebKit. Fictional maps keep the actual component default sizes and
pass the shared playable parser. Real author controls verify all three
placement previews, lamp radius edit/undo, cancelled movement and unchanged
exported documents. Real Neutral/held Tilt right starts forward sliding and
release stops it on open ground. Actual Up/Down input climbs and descends the
default wall. The production compiled Dart bridge advances its own clock;
observation wrappers leave every argument, result and state unchanged.

`journey-browser-results.json` records the final source hashes and both-browser
matrix. The compiled runtime remains
`0ac0641435e29f4af885ec7453c7f11566a09f508f288268f47e036162c921d7`.
Runtime JSON/PNGs and exported fictional fixtures are retained here. Browser
transport uses an intercepted fictional owner and in-memory revisions; no real
account, draft, API, email, publication or database was written. These checks
do not establish phone hardware acceptance or completion of every atlas route.

## Atlas evidence

The atlas records six successful cold production-renderer captures for the
three native kinds in Paper/Pixel, at unchanged default sizes. The slide scene
combines a right-descending real slope with a low arch that has 20px clearance
for the existing 16px sliding body. The lamp scene shows its full default
240px light reach. The climbing scene includes an independent backing wall
and real bottom/top landings. Every fixture passes draft and playable parsing;
static captures receive no runtime snapshot or fabricated activation.

Two original piton companion fixtures were also recaptured unchanged. With
climbing-wall art present, these now report the separate missing
`sign-piton` sprite. These actual errors remain visible in the local view, with
new provenance. The original 115 capture slots, including four older errors,
all original image bytes/indices, historical render matrix, editor icons and
official usage counts remain preserved. Current dependency errors are not
replaced by another theme's artwork. Any separate Alpine representative is
explicitly labelled and does not stand in for a successful Paper capture.

```sh
ATLAS_BASELINE_HTML=/private/tmp/swaybound-atlas-pre-journey-20261001-141922/index.html \
ATLAS_EVIDENCE_DIRECTORY=/private/tmp/swaybound-atlas-paper-journey-qa \
  bash scripts/node-tool.sh node ../Swaybound-Material-Atlas/scripts/verify-context-scenes.mjs
```

Final atlas browser verification is recorded in `atlas-browser-results.json`.

Chromium and WebKit passed: 31 actual JSON downloads per browser, all ten
mechanism details, twelve native hazard details and six native journey
details, refreshed Paper/Pixel piton errors, preserved version isolation,
390px responsive detail, zero page errors and zero external requests.
The final HTML SHA256 is
`58afae2887efff049b3880ff0ef44b70affe645669b7b8c7a6c817ac1ca85950`;
its 329 deduplicated images retain all 326 original image bytes and IDs.
