# Web renderer and art retirement checks

The Web generated Paper pack, preview, native painters and retired material glyphs have been removed. Shared compass pose and spike backing math live in generic modules. Mobile and shared source art remain byte-identical.

- `bash scripts/node-tool.sh node scripts/generate-paper-art.mjs --check`: passed, 78 Mobile/shared sprites and 80 retained files; pack SHA-256 `a8734d091c92ef77fa1044135859457ad4c2470f4ed3a96fc89c54e74a6d94cf`.
- `bash scripts/node-tool.sh node --check scripts/generate-paper-art.mjs`: passed.
- Focused Web Vitest: 16 files, 429 tests passed. This covers extracted math, eight-scene fifteen-component editor/desktop drawing, flame phases, retained source manifests, neutral unavailable appearance/entity/icon cases, decoration preservation, and artwork retry.
- Scoped Web ESLint: passed.
- Web `tsc -b --pretty false`: the initial integrated run exposed a retired Paper argument in `editor/core/theme-policy.test.ts:103`. That fixture was migrated to a supported theme. The final workspace typecheck passed; see [typecheck-final.txt](./typecheck-final.txt).

`mobile-art-bytes.json` records before/after SHA-256 for every protected path: 1,020 Mobile files, 81 shared Paper master/source/export files, and the brand art source. The renderer/generator snapshot had all 1,102 paths unchanged. Final current-tree verification confirms all 1,020 Mobile files and all 81 executable artwork master/source/export/brand paths remain unchanged; the sole later difference is the intended `art/paper-theatre/README.md` documentation update, explicitly recorded in the JSON. The sorted hash-map aggregate before/after is `0382a62970d97a94d041c1cf4c4e2ca3fdd4eb6d6282bf476883c4b19ccd5d47`. Hashes use file bytes, without shell-output size limits. No shared runtime, contracts, Mobile source or generation outputs were edited by this worker.

Browser and Mobile/device behavior are separate checks; this document alone records focused software and byte evidence.

## Focused command details

From `apps/web`:

```sh
bash ../../scripts/node-tool.sh node ../../node_modules/vitest/vitest.mjs run src/art/compass-pose.test.ts src/art/spike-backing.test.ts src/art/themed-mechanism-assets.test.ts src/art/themed-traversal.test.ts src/art/themed-mechanisms.test.ts src/editor/view/map-renderer.test.ts src/editor/view/map-renderer-round-door.test.ts src/editor/view/themed-editor-renderer.test.ts src/editor/view/map-overview.test.ts src/editor/view/material-icons.test.tsx src/editor/view/MapCanvas.test.tsx src/editor/view/MapThumbnail.test.tsx src/desktop-playtest/renderer.test.ts src/desktop-playtest/round-door-renderer.test.ts src/desktop-playtest/themed-renderer.test.ts src/desktop-playtest/flame-renderer.test.ts
bash ../../scripts/node-tool.sh node scripts/retained-browser-fixture.check.mjs
```

The fixture check passed synthetic Glowworm defaults, exact source immutability, ten retired-kind omission and V1/Paper query exclusions. It does not migrate production data. Browser harness syntax and scoped ESLint checks also passed; commands and browser results are recorded in the browser evidence README.
