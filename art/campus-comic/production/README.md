# Campus comic production artwork

Date: 2026-10-02. Production pixels for the approved C01-A v4 direction.
Runtime integration and final device acceptance are tracked separately; these
masters alone do not prove a completed level or a hardware test.

## Contents

- Two transparent character sheets: 16 poses covering idle, four run phases,
  jump, fall, landing, operating, riding, boarding, setback, recovery and finish.
  The renderer mirrors side-profile poses for left travel. V4 retains the v2
  face/hair and v3 slim, debranded cream/teal/rust high-top shoes.
- Courtyard, ClockTower, Hiwa, harbour and Auckland dusk panoramas, plus a
  three-strip workshop/library/theatre atlas. Landmarks are never repeated tiles.
- Two transparent mechanism sheets: bridge girder, ferry hull/tiller, lift frame,
  and a separate ClockTower rim/hand/hub. Bright activation and state indicators
  remain drawn from the simulation, above the new body art.
- Six concrete, brick, steel, limestone, timber and theatre material swatches.
- Transparent path-light checkpoints, open doorways, sharp mechanical hazards
  and control housings. Runtime feedback remains separate and state-driven.

Hiwa v2 adds the user-requested **UNIVERSITY OF AUCKLAND** and
**Waipapa Taumata Rau** sign. Its superseded unsigned v1 remains as provenance.
Courtyard v2 now uses the same sign layout: two English lines followed by a
single smaller, left-aligned Māori line inside the upper cream facade band.
It uses both the original courtyard plate and Hiwa v2 as references; no panel
extends over the lower glazing. Superseded courtyard v1 remains in `masters/`
for provenance but is no longer bundled in the app.
The exterior is based on the [facade supplier's project photograph](https://www.thermosash.co.nz/project-gallery/education/university-of-auckland-recreation-and-wellness-centre-hiwa/).
The supplier reference is archived only as art research and is not bundled in
the application. The invented exterior lift is a game device, not a claim about
the real building. The earlier user courtyard photograph is not relabelled.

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
the original halftone pixels plus cyan/magenta plates offset by 1.6 world units
in opposite horizontal directions (0.5 vertically), with no cream keyline.
Prop rectangles follow the actual generated layout and retain
transparent gutters, rather than assuming a perfect requested grid.

The v2 material and mechanism sheets use graphite/violet ground, narrow warm
contact edges, vermilion bridge/ferry/lift bodies, and a dark-faced red clock.
Ben-Day dots and visible CMYK edges distinguish playable surfaces from pale
campus architecture. The new sheets retain existing geometry, tracks, pivot
positions, state cues and controls. Exact generation prompts are under
`prompts/`; generated master bytes are unchanged in the Mobile export.

All generated masters were visually inspected. Transparent character frames
were also drawn over alternating light/dark grounds by the actual Flutter image
decoder. Sprite bounds, PNG dimensions and byte-identical exports were checked.
Phone entry screenshots and animation/route evidence belong to the subsequent
integration review; sensor input in automated tests is not physical-device play.

The three CG sequences, Chapter 5 scenic additions and renumbering are excluded.
