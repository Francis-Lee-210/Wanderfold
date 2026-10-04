# Beyond the Round Door — production

Playtest revision implemented; device and user acceptance are recorded separately. See the [approved feedback](../../../docs/SWAYBOUND_CHAPTER_5_LEVEL_3_PLAYTEST_FEEDBACK.md), [revision log](../../../docs/SWAYBOUND_CHAPTER_5_LEVEL_3_REVISION_LOG.md) and [review gallery](index.html). The original implementation handoff is a historical baseline.

The current cast is Orren, Brin, Tavi and an original pale cave animal. C01-C keeps the cream angular hood, sage cloak and ordinary side-view movement. The cloak appears only after the wizard's gift; the pointed artist paintbrush appears only after the final feast. Original role names replace the baseline's named literary characters in visible copy. Legacy asset/region IDs remain provenance or compatibility details, not public character identities.

The user retained classic high-fantasy silhouettes, short curly-haired barefoot companions, and the **opaque gouache** treatment of Chapters 5-1 and 5-2. The first short-bearded/capped wizard and ordinary-human travellers were rejected. Later wizard revisions aligned the pigment facets with those chapters and softened his expression. These drafts remain archived and are never exported as current art.

All images use the built-in image generation tool. `sources.json` records exact tool output paths, prompts, reference files and current/archive status; `toolReferences`, where present, records original external paths before byte-identical reference copies were placed in the repository. Unknown model metadata stays null. `measure-art.py` only reads pixels to measure alpha and anchors. Generated pixels are not recolored, repainted, composited or resized by scripts. Runtime crops and transforms are declared in manifests.

There are 49 preserved generation masters, 32 current native masters / 151 logical sprites and 17 generic Web masters / 96 sprites after the ordinary ferry revision. Superseded named movie-like character masters are removed from runtime export directories; history remains under `masters/` with archived status. Exact counts are checked by the build scripts.

M01 watermill and M02 orchard deliveries now form the playable pre-cloak region. M03 thermal/glide, M04 pressure transfer, M05 lava tide and M06 basalt rockfall are implemented and checked in the volcanic course. M07–M08 now share a complete rescue route with counterweights, three voice-only backward echo diversions, an initial protective grate and a final upper shelf over bounded ground fire and far-bank reversal of the same folding bridge. The feast foreground has a separate cottage/pergola layer with connected lantern suspension; checkpoint lamps have painted ground supports. `review/` contains actual painter captures, not proof of device input, performance or user acceptance.

The original story-art handoff committed checked stages locally and did not include a push, pull request or merge. Original synthesized audio and shared game cues are retained; later ordinary-map work is recorded below.

The R17–R23 preview and signed iPhone Profile package were built, installed and successfully launched. User playthrough acceptance remains pending; the earlier lock-screen failure is historical. Browser access was denied during this handoff, so `review/browser-preview.png` remains historical evidence only. Current captures use the real painter with each region’s actual loaded asset set. See the revision log for exact commands and limits.

Latest follow-up: the watermill maximum now meets its left bank; the threshold portal contains the final exit; lava reaches three equal-height islands. Feast seating/contact anchors and the brush-only crop were corrected without changing any master pixels. Updated painter evidence includes the endpoint and warning/active fire shelf. See the revision log for current verification rather than treating the earlier device build as current.

R24–R30 adds four isolated profile brush poses, preserving C01-C and the Chapter 5 gouache treatment. The first atlas draft is archived because an overhead brush intruded into an adjacent cell; v2 has generous gutters. Body-height/pivot overrides keep the traveller the same size when the brush rises above the hood. The floating-cloak crop now excludes the preceding row and includes the full right edge. The feast returns control after the celebration and only the final door completes the stage. See the revision log for current checks and device evidence.

R24–R30 handoff: the 312.6 MB signed iPhone Profile build was installed and launched successfully. The source and bundled maps/manifest/brush atlas match byte-for-byte. Local implementation rollback point: `4671228`. Physical playthrough acceptance remains pending.

R31–R36: the orchard/rescue regions are longer, raised refuges and groups of three/four independently cracking basalt slabs reuse the existing platform mechanics, and the lava has a shared irregular render/contact edge with no warning dots. `updraft-wind-v2` supplies four isolated mint/white gouache swashes animated as sparse upward particles. `rising-ash-v1` is archived because the user found it looked like dangerous smoke. `feast-table-v3` is a naturally low long table, drawn at its source aspect ratio and grounded at the same grass baseline as the actors. The taller v2 is archived because it obscured the companions in the real painter. All four new master PNGs remain byte-identical to generation outputs; no pixel post-processing. Current evidence and phone handoff are recorded in the revision log.

Latest R31–R36 handoff: signed 313.9 MB Profile build installed and launched on the paired iPhone. The local preview was rebuilt; both bundles contain byte-matching maps, wind atlas, table and manifest. Full native regression: 924 passed / 1 existing skip; final focused regression: 46 passed / 42 painter captures. Physical playthrough acceptance remains pending.


R37–R41: `threshold-mound-v1` supplies the grassy mound and stone arch at the threshold; `hero-brush-motion-v1` supplies four profile walking frames, jump and fall with the brush held in the hand. Both were generated with the built-in image tool, using the existing production art as references. Exact prompts are in [`prompts/threshold-mound-v1.txt`](prompts/threshold-mound-v1.txt) and [`prompts/hero-brush-motion-v1.txt`](prompts/hero-brush-motion-v1.txt); originals are preserved byte-for-byte under `masters/`, with runtime crops/anchors in the manifests. `updraft-wind-v2` is now archived: the user found its painted swashes too large and unnatural. The runtime instead shares Alpine's fine wind particles, shortened and flowing upward. Grounded orchard terraces reuse existing soil/rock, with deliveries in front. A deterministic original 140 ms approach bell is generated by `scripts/round-door/build-audio.py`; the world marker glows and the right-side Listening chip is removed. Revision-log Milestone H records verification and device delivery separately.


Latest R37–R41 handoff: local rollback point `5a2f520`; native regression 929 passed / 1 existing skip, final 5-3 focused suite 51 passed and Alpine suite 33 passed. The review directory has 49 painter captures. The local preview and signed 316.9 MB Profile package were rebuilt, with 12 selected asset/map files matching source bytes. The paired iPhone reconnected on 2026-10-01; installation and process launch succeeded. See Milestone H in the revision log for exact commands. Physical playthrough acceptance remains pending.


R42–R45: [`masters/pressure-plate-v1.png`](masters/pressure-plate-v1.png) is a dedicated two-state basalt-and-brass floor mechanism, generated with the built-in image tool using the existing volcanic props as a style/material reference. The exact prompt is [`prompts/pressure-plate-v1.txt`](prompts/pressure-plate-v1.txt). The original PNG remains byte-identical; crops and state dimensions are declared in metadata. Ash-road pressure transfer and both companion counterweights share this atlas and one painter, at natural aspect ratio with the base recessed into the ground face. The single ledge obscuring the final fire is removed. Both orchard checkpoint approaches have extra space, and all four volcanic rockfalls move about 15% faster. `review/` contains 52 painter captures; see Milestone I for exact automated checks and device delivery.

Latest R42–R45 handoff: implementation rollback point `cf271f1`. Static analysis and root checks passed; native tests 932 passed / 1 existing skip, 5-3 focused tests 54 passed. The updated preview and signed 318.2 MB Profile build contain byte-matching source maps, campaign, pressure-plate atlas and manifest. Installation and launch on the paired iPhone succeeded. User playthrough acceptance remains pending.


R46–R50: the full cellar footprints now have supporting banks; the final rescue flame is taller and separated from the shifted landing shelf and crank. Thank-you actor endpoints persist after the scene and saved continuation. The extended return route reuses M03 to glide above five vents and five spike groups to a square carved obsidian gate. New built-in image generations are [`masters/obsidian-portal-v1.png`](masters/obsidian-portal-v1.png) and [`masters/volcanic-spikes-v1.png`](masters/volcanic-spikes-v1.png), with exact prompts in [`prompts/obsidian-portal-v1.txt`](prompts/obsidian-portal-v1.txt) and [`prompts/volcanic-spikes-v1.txt`](prompts/volcanic-spikes-v1.txt). Both source PNGs remain unchanged; measured crops and aspect-preserving game transforms are metadata. The original volcanic props and landscape supply the gouache style references. See revision-log Milestone J for check and delivery evidence.

Latest R46–R50 handoff: implementation rollback point `eacb8b8`; 937 native tests passed / 1 existing skip, 59 focused checks and 60 painter frames. Static analysis and root checks passed. The rebuilt preview and signed 322.2 MB iPhone Profile app contain 12 byte-matching selected source maps/art files. Installation and launch succeeded; physical user acceptance remains pending.

R51 reuses the unchanged `water-face` from `painted-fluids-v1` for both orchard jumping ditches and the controlled watermill basin. Mirrored source repeats drift continuously behind an animated irregular surface, with small moving highlights. Terrain supplies the banks and occlusion. Reduced motion freezes the current while keeping the wavy silhouette. No new raster generation, map, physics or save-identity change. The review set now has 64 current stage captures, including two times, reduced motion and the second ditch. See Milestone K for checks and delivery.

R51 delivery: static analysis and the complete mobile suite passed (937 tests, 1 existing skip). The local preview and signed 322.2 MB iPhone package were rebuilt; installation and launch succeeded. The unchanged source maps, manifest and reused water PNG match both bundles. Full evidence is in revision-log Milestone K; phone appearance remains user acceptance.

## Shared themed mechanics

[`masters/shared-mechanisms-v1.png`](masters/shared-mechanisms-v1.png) is one new
1536×1024 native RGBA output from built-in `image_gen.imagegen`. Its exact
request is [`prompts/shared-mechanisms-v1.txt`](prompts/shared-mechanisms-v1.txt).
The `sources.json` row and generated `measurements.json` record the tool source,
hashes, local style references, native alpha and reviewed crops. Four
`shared-*` sprites provide a village deck, resonance stone, rhythm lock box and
rail fitting; four `volcanic-shared-*` variants use basalt, scorched timber and
iron. `shared-gate-frame` and `shared-gate-leaf` alias the unchanged approved
`rescue-gate-v1` crops.

The new master and exports preserve the original bytes without pixel edits.
Its `deferred: true` metadata keeps official scenes from decoding it unless
requested. It adds 6 MiB of source RGBA when used. The original shared-six exports were 29 Mobile
masters / 123 logical sprites and 14 Web masters / 68 sprites, with 46 preserved
generation masters. The read-only measurement script resolves historical
machine paths through the already recorded reference hashes; old provenance
paths and measurements remain unchanged.

## Universal traversal

`universal-components-v1` is one unchanged 1536×1024 built-in imagegen RGBA
output. Its exact prompt, existing village/volcanic style references, hashes
and seven isolated-object crop measurements are retained. Village vents,
wood/iron rings and supported stakes have corresponding basalt/iron variants;
the crouched traveller retains the cream angular hood and sage cloak. Four
spike directions rotate the canonical upward fang.

`universal-flames-v1` is a byte-identical deferred reuse of `flame-frames-v1`,
with its original six cells and measured ink bounds/anchors. Warning, active
fire and cooling are separate authoritative phases. Exporters never repaint
or remove alpha pixels. The two deferred additions cost 12 MiB of source RGBA
when requested. The traversal revision exported 31 Mobile masters / 143 sprites and 16 Web
masters / 88 sprites; 48 provenance masters remain recorded. Historical story
sprites, scene entrances and measurements stay intact.

## Ordinary ferry transport

Issue #140 adds [`masters/ordinary-ferries-v1.png`](masters/ordinary-ferries-v1.png),
one native transparent 1536×1024 output from built-in `image_gen.imagegen`.
Its [exact prompt](prompts/ordinary-ferries-v1.txt) references the existing
shared-mechanism atlas. `sources.json` and the read-only `measurements.json`
record the output path, hashes, reviewed object rectangles and section splits.
The pastoral row uses weathered village timber and brass; the volcanic row
uses dark charred timber with muted iron/brass fittings. Source pixels and alpha
remain byte-identical to the generated output.

The `shared-ferry-*` and `volcanic-shared-ferry-*` roles supply fixed end caps,
a stretchable middle and endpoint mooring. Both renderers anchor the body at
the collision surface, use 24-world-pixel caps and a 28-pixel body height, and
support 2–8-cell platforms. Authoritative movement and Marked Shore rules remain
unchanged. This deferred atlas adds 6 MiB of source RGBA when requested; official
story controllers retain their existing component boundaries. See the
[transport/reach evidence](../../../docs/evidence/2026-10-04-universal-transports-reach-art/README.md).
