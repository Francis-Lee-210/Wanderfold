# Campus comic production artwork

Date: 2026-10-02. Production pixels for the approved C01-A v4 direction.
Runtime integration and final device acceptance are tracked separately; these
masters alone do not prove a completed level or a hardware test.

## Contents

- Two transparent character sheets: 16 poses covering idle, four run phases,
  jump, fall, landing, operating, riding, boarding, setback, recovery and finish.
  The renderer mirrors side-profile poses for left travel. V4 retains the v2
  face/hair and v3 slim, debranded cream/teal/rust high-top shoes.
- Eight landscape panoramas: Courtyard, ClockTower, Hiwa, harbour, Auckland dusk,
  workshop, library and theatre. Each is authored near 19.5:9. The former thin
  interior strips are superseded by complete room compositions. Landmarks are
  never repeated tiles.
- Two transparent mechanism sheets: bridge girder, ferry hull/tiller, lift frame,
  and a separate ClockTower rim/hand/hub. Bright activation and state indicators
  remain drawn from the simulation, above the new body art.
- Six concrete, brick, steel, limestone, timber and theatre material swatches.
- Transparent path-light checkpoints, open doorways, sharp mechanical hazards
  and control housings. Runtime feedback remains separate and state-driven.

Hiwa v2 adds the user-requested **UNIVERSITY OF AUCKLAND** and
**Waipapa Taumata Rau** sign. Its superseded unsigned v1 remains as provenance.
Courtyard v2 matches Hiwa v2's placement on the same building: a single smaller
Māori line, left aligned below the two English lines, inside the original upper
cream facade band. The rejected foreground readability pass remains recoverable
in commit `e3bf64f`; materials, mechanisms and character edges still use the
earlier approved version.
The exterior is based on the [facade supplier's project photograph](https://www.thermosash.co.nz/project-gallery/education/university-of-auckland-recreation-and-wellness-centre-hiwa/).
The supplier reference is archived only as art research and is not bundled in
the application. The invented exterior lift is a game device, not a claim about
the real building. The earlier user courtyard photograph is not relabelled.

## Background colour holds

The user approved the courtyard sample and requested the same selective comic
treatment across the campus backgrounds, initially with **no commit before
inspection**. The later official-integration request authorizes committing the
artwork, pushing the feature branch and creating a PR; device acceptance remains
separate. See [current integration evidence](../../../docs/evidence/2026-10-02-campus-official-integration/README.md).
Current plates are Courtyard v4, Hiwa v4, ClockTower v3, harbour v3, city v3 and
three standalone interior v2 panoramas. Bright facades and the corrected signs
remain. Slate-blue background inks, quieter window/leaf detail and larger colour
groups reduce competition with the existing foreground. Regional Ben-Day dots
and clear directional cyan/magenta misregistration remain; there is no global grey opacity filter.

The user then requested stronger visible CMYK registration and rejected the
flat side matte. The final masters extend the actual scene on all four edges;
the full original composition occupies the central region. The presenter fits
the central 80% inside the display safe area, including breathing room around
the requested central 70% subject composition. Painted extensions fill the rest
of the supported 16:9 through 21:9 phone screen. No solid fill, edge mirroring,
blur or stretched strip is used. Outer extension visibility varies with aspect
ratio; landmark composition stays inside the safe frame.

The background no longer pans a cropped slice as the camera moves. Foreground
terrain and HUD still occlude scenery normally; their placement, collision and
character scale are unchanged. This is not a promise that background objects
remain unobstructed by gameplay geometry. Source rectangles use each original
PNG's measured dimensions without resampling.
The intermediate interior atlas and courtyard study are generation references
only, excluded from the runtime bundle. Every active PNG is a byte-preserving
copy from the built-in image-generation tool. Exact prompts are in `prompts/`;
`sources.json` records their verbatim text and hashes.

The [review gallery](review/index.html) compares captured gameplay against
`8cc75f8` and includes four phone aspect ratios. See the
[verification record](../../../docs/evidence/2026-10-02-campus-background-color-holds/README.md)
for checks and remaining device acceptance.

## Reproducible export

```sh
python3 scripts/campus-comic/build-art.py
python3 scripts/campus-comic/build-art.py --check
```

Run from the repository root. The exporter copies original PNG bytes to the
Mobile-only package and writes named source rectangles. It does not crop,
recompress, resize or paint images and does not export a Web editor package.
Sources, exact prompts, references, source filenames, dimensions, hashes and
review status are recorded in `sources.json`. `measurements.json` defines the
runtime crops, foot anchors and source scale. Character reference heights give
an upright height of 56 world units (13% of the 432-unit reference viewport).
Bent knees shorten the body without resizing the head. Material swatches repeat
at a fixed world scale. Moving bridge decks stretch a dedicated narrow girder
region to the authoritative width and 12-unit contact height; folding sections
use the same part under their existing local transforms. Character edges use
only the original CMYK registration and halftone pixels, with no expanded cream
keyline. Prop rectangles follow the actual generated layout and retain
transparent gutters, rather than assuming a perfect requested grid.

All generated masters were visually inspected. Transparent character frames
were also drawn over alternating light/dark grounds by the actual Flutter image
decoder. Sprite bounds, PNG dimensions and byte-identical exports were checked.
Phone entry screenshots and animation/route evidence belong to the subsequent
integration review; sensor input in automated tests is not physical-device play.

The three CG sequences, Chapter 5 scenic additions and renumbering are excluded.
