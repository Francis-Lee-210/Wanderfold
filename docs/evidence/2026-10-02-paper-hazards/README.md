# Native Paper Theatre hazard artwork

Issue: [#94](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/94).
Local branch: `fix/94-paper-hazard-appearance`, based on
`f9633a8e37c7782a4d1088ea09a8ef485c78dcdd`. These are local uncommitted changes.
The existing Issue #92 spike work and Issue #93 mechanism/slope work are retained.

## Appearance and scope

Native GPT-6 Astra designed and implemented six hazard appearances and reviewed
the actual editor, desktop-runtime and atlas screenshots before signing off.
`art/paper-hazards.ts` serves Paper Theatre and the shared Pixel renderer:

- The cracking limestone ledge has an eight-pixel folded support, teal rim and
  coral fractures. Actual normalized `cavern.cracks` changes it and removes it
  at collapse.
- The low limestone arch uses the twelve existing fractional collision columns
  connected to the ceiling. Folded material and teal cut edges match terrain.
- Rockfall and avalanche have transparent descent lanes and distinct warning
  motifs. Filled rock/snow masses use only real falling-front bounds.
- Blizzard ribbons follow the configured direction and actual storm state.
- The dangerous fall reach has a transparent coral wash and sparse downward
  marks. It adds no solid floor or invented death plane.

Editor placement/movement previews and desktop playtest share this art. Native
hazards bypass generic device rings and the duplicate Alpine hazard pass.
Rendering is viewport bounded and does not mutate map or simulation state.
Existing spikes, feeding threads and other themes retain their previous paths.
No new assets, catalogue entries, Dart physics, contracts or official maps were
changed. Original atlas render snapshots, icons and usage statistics are kept.

## Source and browser verification

`bash scripts/node-tool.sh npm run check` passed: 444 Web tests in 53 files,
8 API tests, 63 contract tests and 7 local-service tests, plus lint, types,
generated-art checks and production builds. The focused native hazard/editor/
runtime/terrain pass had 49 tests in four files. `git diff --check` passed.

```sh
MAP_EVIDENCE_DIRECTORY=/private/tmp/swaybound-paper-hazards-qa \
  bash scripts/node-tool.sh node apps/web/scripts/paper-hazards-browser-check.mjs
```

All eight scenarios passed: Paper/Pixel, region/crumble fixtures, Chromium/
WebKit. Both fictional documents retain all six default component sizes,
including the 24 x 64 fall reach, and pass shared playable parsing. Tests use
real editor controls, six placement previews and exact exported JSON equality.
The production compiled Dart runtime advances its own animation clock and
produces warning states, actual 28px rock and 72px snow fronts, and a supported
ledge that cracks, collapses and leaves the traveller falling. Observation
wrappers pass documents, commands and results through unchanged.

`hazards-browser-results.json` records browser results and exact final source
hashes. The compiled runtime SHA-256 remains
`0ac0641435e29f4af885ec7453c7f11566a09f508f288268f47e036162c921d7`.
The two runtime JSON files retain observed states; PNGs show editor regions,
placement previews and real runtime states. Paused runtime screenshots preserve
the real falling/collapsed state, including the application's pause overlay.

Browser transport is a fictional verified owner with intercepted in-memory API
records. No real account, draft, database, mail service or publication was
written. Route completion and physical sensor/device acceptance are outside
these appearance checks.

## Atlas capture boundary

The atlas adds twelve cold production-editor captures: six hazards in Paper
and Pixel. Every complete authored fixture passed draft and playable parsing;
all twelve images rendered successfully at unchanged default entity sizes.
No active runtime snapshot or falling front was supplied for static captures.
The full-height fall region needs a tall room, so its whole-room thumbnail is
small; the downloadable fixture can be inspected at detail zoom in the editor.

`atlas-paper-hazards-contact.png` contains the twelve captured scenes.
`atlas-paper-hazards-notes.json` records exact source bytes, stable capture
checks and closed ephemeral-server/browser lifecycle. The standalone atlas
embeds full fixture documents and images, local capture provenance and design/
usage descriptions. The older 103 mechanism/slope scenes keep their original
capture provenance, including four explicit companion climb-wall errors.

```sh
ATLAS_BASELINE_HTML=/private/tmp/swaybound-atlas-pre94-20261002-023154/index.html \
ATLAS_EVIDENCE_DIRECTORY=/private/tmp/swaybound-atlas-paper-hazards-qa \
  bash scripts/node-tool.sh node ../Swaybound-Material-Atlas/scripts/verify-context-scenes.mjs
```

Final atlas verification passed in Chromium and WebKit. It checked exact
images and fixtures for all 115 scene slots: 111 successful images and the four
preserved climb-wall errors. The previous 103 scenes, their provenance, old
render snapshots, image indices/bytes, icons and usage classifications match
the pre-change HTML. Each browser confirmed all eight used hazards in both
Paper themes, twelve new hazard details, ten mechanism details and 24 actual
fixture downloads, plus version isolation and the 390px layout. There were
zero page errors or external requests. `atlas-browser-results.json` records
the final HTML SHA-256; `atlas-*.png` files show the final page.
