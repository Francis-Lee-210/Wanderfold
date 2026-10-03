# Brand assets

## Wanderfold Web identity

The current Web identity is **Wanderfold · Workshop**. Its static mark is an
open storybook made from two folded page outlines and a shared spine. The lower
page edges quietly suggest a W. Ink `#223C42` outlines the pages, surface
`#FFF9ED` fills them, and one blue edge `#3D8794` carries a little colour into
the journey. Raster icons sit on paper `#F0E6D2`.

[`web-source.mjs`](web-source.mjs) is the independent editable polygon master in
a 100 × 100 coordinate square. [`wanderfold.svg`](wanderfold.svg) is its vector
export, with a transparent outer background for the Web headers. The matching
public files are `apps/web/public/wanderfold.svg`, `wanderfold-32.png` (favicon)
and `wanderfold-180.png` (touch icon). The Web master does not change the mobile
launcher master or exports below.

The existing exporter and check command generate both identities:

```sh
bash scripts/node-tool.sh node scripts/generate-brand.mjs
bash scripts/node-tool.sh node scripts/generate-brand.mjs --check
```

`manifest.json` records the Web master hash, palette and generated-file hashes
alongside the original mobile identity. The PNG renderer remains dependency-free:
4× scanline supersampling, opaque 8-bit RGB and deterministic Node zlib. Root
`check:art` includes the brand generation check.

The [small-size comparison](previews/wanderfold-small-light-dark.png) presents
16, 32, 64 and 128 pixel icons on light and dark surroundings. Visual inspection
confirmed that the two pages and shared spine remain recognizable at 16 pixels;
the blue edge is distinct at 32 pixels. The touch icon was also inspected at its
actual 180 pixel size. The new master and exports are original code-authored
polygons under the Wanderfold brief, with no third-party artwork, fonts, traced
images or generated bitmap assets.

## Existing Swaybound mobile identity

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

The exporter fills every existing iOS AppIcon slot from `Contents.json`, replaces
the five existing Android mipmap launcher sizes, and retains the original
Swaybound Web SVG/32 pixel favicon and 180 pixel touch icon as compatibility
assets. `manifest.json` records source, generator, palette and generated-file
SHA-256 hashes. These original source and export bytes remain unchanged by the
Wanderfold Web identity. Mobile display names, platform bundle identifiers and
signing settings remain separate from this Web branding change.

Codex authored these original polygons and exporter under the user's Swaybound
brief for use in this project. No third-party artwork, font, traced image or
downloaded asset is included. No new bitmap-generation prompt or bitmap
transformation was used; the design reuses the existing Paper Theatre direction.

Visual inspection covered the three preview sheets, the selected 1024 pixel
master and launcher-size PNGs. The generation check verifies exact output bytes;
format checks verify PNG checksums, opaque RGB dimensions and platform references.
The subsequent content integration built and installed both simulator applications.
The [iOS launcher](../../docs/evidence/2026-09-09-campaign/ios-launcher.png) and
[Android app drawer](../../docs/evidence/2026-09-09-campaign/android-launcher.png)
were actually inspected and display the selected mark. iOS briefly showed a
placeholder immediately after installation; the later capture shows the correct
icon without a source change or data reset. The exact refresh cause was not proven.
Build and interaction details are recorded in the existing
[campaign evidence](../../docs/evidence/2026-09-09-campaign/README.md).
