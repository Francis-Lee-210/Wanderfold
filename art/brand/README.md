# Swaybound brand

The selected **C · Light cradle** mark places the traveller's gold diamond light
inside a folded paper arch. Cream, teal, coral and gold come directly from the
shared Paper Theatre palette. The two broad forms remain readable at 16 pixels
on both light and dark surroundings.

The three planned review rounds are preserved as editable SVGs and PNG previews:

1. [Silhouettes](previews/01-silhouettes.png): A shows a lantern traveller, B a
   folded ribbon, and C a protective arch with its light.
2. [Three candidates](previews/02-candidates.png): A carries the most character
   detail; B suggests motion; C gives the light the clearest visual emphasis.
3. [16/32/64/128 pixel light and dark comparison](previews/03-small-light-dark.png):
   A loses its small hand and lantern details at 16 pixels, and B reads like an
   hourglass. C retains the arch and central diamond, so C is selected.

`source.mjs` is the editable polygon master in a 100 × 100 coordinate square.
The individual candidate SVGs and `swaybound.svg` also open in vector editors.
Translate edits to exported SVGs back into the master before regenerating.
`scripts/generate-brand.mjs` uses only Node built-ins: the same filled polygons
produce SVG and deterministic PNG output with 4× scanline supersampling.
PNGs are opaque, 8-bit RGB, with no embedded font or external renderer.

From the repository root, using the prepared Node runtime:

```sh
bash scripts/node-tool.sh node scripts/generate-brand.mjs
bash scripts/node-tool.sh node scripts/generate-brand.mjs --check
```

The exporter supplies the Web SVG/32-pixel favicon and 180-pixel touch icon,
plus these historical brand reference/preview files. `manifest.json` records
source, generator, palette and output SHA-256 hashes. Web retains Swaybound.
As of Issue #117, Mobile displays **Wanderfold** and has a separate painted
[master/export pipeline](../wanderfold-mobile-ui/production/README.md).
This generator no longer writes Mobile icons. Platform identifiers, links,
storage and signing settings are separate from display branding.

Codex authored these original polygons and exporter under the user's Swaybound
brief for use in this project. No third-party artwork, font, traced image or
downloaded asset is included. No new bitmap-generation prompt or bitmap
transformation was used; the design reuses the existing Paper Theatre direction.

Visual inspection covered the three preview sheets, the selected 1024 pixel
master and launcher-size PNGs. The generation check verifies exact output bytes;
format checks verify PNG checksums, opaque RGB dimensions and platform references.
The historical Swaybound content integration built and installed both simulator applications.
The [iOS launcher](../../docs/evidence/2026-09-09-campaign/ios-launcher.png) and
[Android app drawer](../../docs/evidence/2026-09-09-campaign/android-launcher.png)
were actually inspected and display the selected mark. iOS briefly showed a
placeholder immediately after installation; the later capture shows the correct
icon without a source change or data reset. The exact refresh cause was not proven.
Build and interaction details are recorded in the existing
[campaign evidence](../../docs/evidence/2026-09-09-campaign/README.md).
