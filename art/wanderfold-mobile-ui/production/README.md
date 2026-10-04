# Wanderfold Mobile production candidates

These assets implement owner-selected HOME-C01 v1 for Issue #117. The concept
was selected on 3 October 2026; these derived production assets and launcher icon
still require owner/device visual acceptance. They are AI-generated artwork,
not externally downloaded or commissioned third-party assets.

| Master | Purpose and source |
| --- | --- |
| `images/home-background-v1.png` | The approved landscape composition with its painted traveller removed, retaining quiet title/menu space. Runtime draws the existing 5-1 `hero-0` separately for depth motion. |
| `images/menu-frame-v1.png` | Transparent watercolor paper frame with vines/leaves; native text and rectangular hit targets remain separate. |
| `images/launcher-icon-v1.png` | Opaque square 5-1 traveller/light motif with dark teal backing. Generated from the existing C01-A identity reference. |

`prompts/` contains the exact built-in image-generation requests. `manifest.json`
records master hashes and repository-relative references. Original generated
PNG bytes are retained. The editable masters are raster PNGs; no vector source
or separately approved icon is implied.

## Exports

From the repository root, with **Pillow 12.2.0** already available:

```sh
python3 scripts/generate-wanderfold-mobile-art.py
python3 scripts/generate-wanderfold-mobile-art.py --check
```

Generation uses Lanczos resizing and opaque RGB for all 15 iOS catalogue and
five Android density icons. Runtime background/frame exports preserve their
original pixels. `exports.json` records 22 paths, dimensions, byte counts,
SHA-256 digests, source hashes and the generator hash. Check mode uses only the
Python standard library; CI does not require Pillow. No Mobile/Web dependency
or lockfile changed.

The current Android project uses legacy density resources with a single
`@mipmap/ic_launcher` declaration and no separate adaptive/round icon XML.
The square master leaves its identity/light within the central composition.
Platform mask quality and both launchers still require physical-device review.
The old brand generator now owns Web/legacy reference outputs only and cannot
restore the old Mobile icon. Web exports remain unchanged.

The native Home title is drawn separately: outlined `Wanderf`, the luminous
cyan guiding-light orb, then `ld`. Its accessible name remains `Wanderfold`.
It is a title treatment, not a replacement for the application-label string.

[Verification captures and scope](../verification/README.md) distinguish actual
native startup from isolated widget captures and physical-device acceptance.
