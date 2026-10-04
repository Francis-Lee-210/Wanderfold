# Chapter 5 gouache cues

Issue #117's third device-feedback pass uses **generated raster assets**, matched
against the existing Alpine and Round Door gouache masters. The owner rejected
the first generated drafts; only the three repainted **v2** sheets ship.

- Runtime masters and source-rectangle manifest: `apps/mobile/assets/art/chapter-cues/`.
- Generation and revision prompts: [prompts.md](prompts.md).
- Tool: built-in `image_gen`, 4 October 2026. No stock images or third-party artwork.
- Style references: existing `alpine/alpine-props-v2.png` and
  `round-door/volcanic-props-v2.png`. Their established provenance is unchanged.
- `cue-signs-v2.png`: woodland, limestone, snowy timber and basalt signs;
  painted cross/check states and exact `Slide!` lettering.
- `cue-hardware-v2.png`: four matching empty latch housings and separate pins.
- `cue-glyphs-rope-v2.png`: painted operation symbols, light variants, piton
  fitting and a straight braided rope tile.

The original 1536 × 1024 RGBA pixels are retained unchanged. Logical crops select
sprites without baking any existing backgrounds into them. Fully transparent
negative space is retained; a few generated edge pixels have alpha 1/255. The
runtime decodes at 1024 pixels wide, adds about 8 MiB to an affected scene's image
budget and releases the images with their owning chapter scene. Home, scenic
5-3, Alpine camp/summit and Round Door threshold/feast do not load the cue sheets.

Station signs read the actual neutral/heading/origin readiness gates. A check
means the nearby station is armed or its mechanism has completed, never merely
that a sensor stream is available. The existing hint bar explains the operation.
A housing stands at the bridge hinge; the far-end hardware appears only with a
usable deck so it cannot float over an open gap. The pin descends over 460 ms
and retains its final frame. Compass bridges do not have folding progress;
prism pin timing follows the 450 ms light-materialization interval. Reduced
motion displays the seated frame immediately. No lock sound is emitted.

The safety rope repeats the original painted fibre tile along the existing
quadratic tether path, with the painted piton fitting at its real anchor.
Collision, reach, fall arrest and checkpoint protection are unchanged.

Verify hashes, RGBA headers, packaged master inventory and all crop bounds with
`node scripts/check-chapter-cue-art.mjs` (also part of `npm run check:art`). Flutter
checks alpha, cross/check pixels and the compass pin's retained/reduced-motion
frames. Scene captures remain separate from owner phone visual acceptance.
