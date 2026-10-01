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

`masters/` contains 27 original PNGs; `prompts/` contains the final prompt sets.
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

The export validates 27 masters and 123 named sprites, all prompt/reference
hashes, PNG dimensions, source bounds and alpha transparency. Runtime loading
and composition are separately checked by the scenic scene capture test.
Device playtesting remains a separate acceptance step.

## Device-feedback artwork revision

The production gallery includes seven new full-city Auckland plates: tower-shaft 3/2/1, launch, bloom, a local tower-centred expanded climax, and its matching afterglow. The original `view-street-v1.png` remains a performance beat. The discarded sky-wide climax is not shipped; its generation identifier/hash is retained only as provenance for the accepted lighting reference. `sky-fireworks` is a historical unused atlas and is no longer decoded by Auckland.

Ten opaque 2×2 transition atlases provide forty generated gouache keyframes. SC-T01-W supplies the wave/foam/mist style reference. The renderer loads only the current outgoing and prior incoming transition themes, retains the incoming atlas across scene commit, and crossfades full paintings under a moving clip boundary. No transition particle or repeated kiwi-sprite renderer remains. Local Waipoua wildlife is preserved. All selected PNGs are unchanged built-in image-generation outputs; final prompts are in `prompts/playtest/` and source/reference hashes are in `sources.json`.
