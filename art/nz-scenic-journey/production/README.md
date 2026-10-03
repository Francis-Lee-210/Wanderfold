# Scenic journey production artwork

Production assets for Issue #91, generated with the built-in `image_gen` tool.
The approved concept collection remains in `../p1/` and is unchanged.

## Direction and corrections

- All walking, sitting and vehicle heads follow the right-facing top-row head
  orientation in `art/alpine-ascent/production/masters/traveller-alpine-v1.png`.
  Its original prompt and the 5-1 / round-door prompts informed the new prompts.
  Only frame eight of each clothing atlas may turn toward the viewer to wave.
- The four selected SC-C02 clothing sheets provide the ten outfits. Exposed
  skin follows R04/R05's light warm peach; leather gloves remain dark brown.
- Auckland preserves the approved terrace, bystanders, balustrade, lamps,
  left-hand building and illuminated tower. The second Auckland scene preserves
  the observation-deck floor, ceiling, windows, mullions and safety rail.
- The rejected split-hood generation chain and the stripped Auckland plates,
  including their production prompts, were deleted at the user's request.
  No concept sheet, multi-scene clothing sheet or earlier chapter asset was deleted.

## Files and provenance

`masters/` contains the original selected PNGs; `prompts/` contains the final prompt sets.
`sources.json` records source filenames, exact hashes, reference hashes and any
superseded local-edit input hash. Superseded incorrect outputs are not retained.
The input screenshot copies in `references/` were supplied by the user for the
eighth pose. Generation is not a claim of third-party photographic provenance.

`scripts/scenic/build-art.py` reads alpha bounds and exports unchanged image
bytes to the mobile-only asset pack. Runtime source rectangles select frames;
the build does not recolour, redraw, flatten or cut up the original PNGs.
Standing scale is retained for crouching and seated poses. Vehicle scale is
retained for empty and occupied variants.

```bash
python3 scripts/scenic/build-art.py
python3 scripts/scenic/build-art.py --check
```

The export reports the current master/sprite counts and validates all prompt/reference
hashes, PNG dimensions, source bounds and alpha transparency. Runtime loading
and composition are separately checked by the scenic scene capture test.
Device playtesting remains a separate acceptance step.

## Device-feedback artwork revision

The production gallery includes seven new full-city Auckland plates: tower-shaft 3/2/1, launch, bloom, a local tower-centred expanded climax, and its matching afterglow. The original `view-street-v1.png` remains a performance beat. The discarded sky-wide climax is not shipped; its generation identifier/hash is retained only as provenance for the accepted lighting reference. `sky-fireworks` is a historical unused atlas and is no longer decoded by Auckland.

Ten opaque 2×2 transition atlases provide the approved original gouache keyframes. SC-T01-W supplies the wave/foam/mist style reference. These original atlases are preserved. The runtime now uses the independent widescreen derivatives described below. No transition particle or repeated kiwi-sprite renderer remains. Local Waipoua wildlife is preserved. Final original-atlas prompts are in `prompts/playtest/` and source/reference hashes are in `sources.json`.

## Independent widescreen transitions

Forty files named `transition-<theme>-wide-<0..3>-v1.png` expand the existing
paintings sideways to approximately 2.17:1. Each was edited individually with
the built-in `image_gen` tool, using one lossless 836 × 470 source crop. The
source columns begin at x=0 and x=836; the rows begin at y=0 and y=471, keeping
the intervening edge row out of the crops. `referenceCrop` records the exact
rectangle and PNG hash; the exporter reproduces that crop to verify provenance.
No generated production PNG is recoloured, resized or repainted by the exporter.
Outpainting is generative: composition/style preservation is visually reviewed,
not a claim that every central pixel is byte-identical to the source crop.

Final prompts are in `prompts/widescreen/`. [The comparison gallery](widescreen.html)
shows the retained original atlas beside its four independent derivatives.
The old atlas sprites have explicit `-original-` names; runtime transition
sprites retain `transition-<theme>-<0..3>` and refer to separate files.

The renderer decodes each frame at 1024 pixels wide instead of taking a
roughly 512 × 288 quadrant from a downscaled atlas. It retains only the current
outgoing and previous incoming themes per scene. Auckland no longer decodes
unused nature/town/terrain/path atlases beside its city performance plates.
The per-scene decoded-image budget remains checked in the continuous journey.

Each transition lasts about 4.8 seconds: 1.1 cover, 2.6 display, 1.1 reveal.
Four 0.425-second complete holds and three 0.3-second crossfades fill the display
phase. Delayed loading holds the last opaque painting. Phone-sized frames fit
without stretching; other aspect ratios retain the entire painting over a soft
painted surround. The steam paintings are used for scene transitions only;
Rotorua's interaction retains its original procedural steam rendering after
the user rejected the temporary transition-image overlay.
