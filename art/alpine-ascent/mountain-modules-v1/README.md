# Ordinary Alpine mountain modules v1

These 20 opaque decorative frames are separate from official Alpine Ascent
mountains. They create no collision, routes or hazards. Each scene has top and
bottom four-row caps, two eight-row middles and a one-row connector. Logical
width is 1024 (32 cells), density 2, with one physical pixel of bleed. Source
artwork is cropped and resized isotropically; mountains are never squashed.
Narrow smooth fog bands normalise module edges; connectors retain 12% source
texture to avoid repeating visible fog stripes.

All source artwork was made with the built-in `image_gen` tool on 2026-10-03.
Repository rain/snow mountain masters were style references, not replaced edit
targets. No downloaded stock artwork was used. Exact prompts, untouched native
outputs, crop measurements and source/frame hashes are preserved in `prompts/`,
`sources/`, `sources.json` and generated `provenance.json`. Native output sizes
are recorded separately from runtime export sizes.

Layout is frozen in the matching TypeScript/Dart `alpineModuleLayout`: place the
bottom at H−4, alternate A/B upward, put remaining rows below the top cap.
Changing H changes placement count, never a module's proportions. Published v1
pixels, export parameters and this layout must stay immutable; use a new version
for later art or placement changes.

Regeneration (Pillow required only for source export):

```sh
python3 scripts/alpine/export-mountain-modules.py
python3 scripts/alpine/render-module-proof.py
bash scripts/node-tool.sh node scripts/alpine/build-mountain-modules.mjs
bash scripts/node-tool.sh node scripts/alpine/build-mountain-modules.mjs --check
```

Normal CI checks need no Pillow. The Node exporter checks opaque pixels, exact
matching edge rows, horizontal bleed, sprite bounds and decoded per-scene
budgets, then compares tracked manifests and both runtime exports. Source files
are production regeneration inputs. Official asset exporters do not touch this
separate runtime root.
