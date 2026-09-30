# Painted mountain rims and varied geology

The current 5-2 foreground preserves the accepted dual-peak silhouettes and
native local gouache artwork. `originals/` and `provenance.json` retain the 48
selected rim paintings and six interior variants, with exact prompts. Unselected
trials and temporary reference crops are removed.

`edge-layout.json` places six overlapping bands on each bank in rain, snow,
upper ascent and cliff. `contours/` retains the four exact alpha-input plates
required by the final bake. Only their alpha is read during composition; their
historical panorama RGB never enters the output. `route-layout.json` retains
the art-calibration geometry; live collision/routes are generated independently
by `scripts/alpine/build-level.mjs`. `composition.json` describes the selected
sources and fixed placements.

The compositor builds opaque interiors from nine retained geology inputs under
`../production/masters/` and the six new interior variants, then places whole rim
patches with narrow minimum-error rock seams. It keeps original paint detail,
connected snow cornices and natural rock chips. No super-resolution, sharpening,
scanline deformation or broad alpha feather is applied to the final artwork.

Four 3072 × 6528 plates export at three pixels per world unit into 17 unique rows
per region with one-pixel bleed. Export density is not a claim that a whole plate
was generated natively at that size. The runtime uses bounded row loading; raw
rim and interior layers are never composited every game frame.

Reproduce from the repository root using the prepared Flutter/Node toolchain:

```sh
bash scripts/flutter-tool.sh test --no-pub ../../scripts/alpine/bake-painted-edges.dart --reporter expanded
python3 scripts/alpine/audit-painted-edges.py
bash scripts/node-tool.sh node scripts/alpine/register-painted-edges.mjs
bash scripts/node-tool.sh node scripts/alpine/build-art.mjs
bash scripts/node-tool.sh node scripts/alpine/build-art.mjs --check
```

`baked/` and `guides/` are disposable, ignored regeneration outputs. The selected
runtime source rows live in `../production/masters/`. Remove temporary bake
outputs after registration when no further art review is needed. None are
required to build or run the application. The user-authorized
[final visual evidence](../../../docs/evidence/2026-09-30-alpine-final/README.md)
records the accepted revision; intermediate capture sets are not retained.
