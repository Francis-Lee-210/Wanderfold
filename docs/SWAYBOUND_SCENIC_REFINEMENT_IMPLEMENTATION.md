# Scenic refinement implementation record

Date: 2026-10-02 (Pacific/Auckland). Issue #91.

Source of requirements: [the full scenic refinement specification](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_REFINEMENT_SPEC.md). Work is local on `feat/91-nz-scenic-stage-5-3-round-door-5-4`. No push, pull request or merge is authorized.

## Milestones

- In progress: shared Interact control, no-jump input boundary, natural/repeatable performances, short routes, coherent checkpoint migration.
- Pending: expanded wardrobe walk cycles and formal scene assets, checked against the accepted references.
- Pending: Waipoua/Te Paki staging and Abel Tasman/Rotorua sequences.
- Pending: Napier duet/dance, Queenstown automatic lookout, Milford native tilt rowing.
- Pending: Tekapo painted meteors/aurora, Auckland countdown/fireworks, Sky Tower panorama, short orchard ending.
- Pending: continuous route, save/lifecycle regression, visual inspection, signed iPhone build and installation.

Each completed and checked milestone receives a local commit. Exact checks, commit IDs, asset provenance, acceptance coverage and remaining device observations will be recorded here as work completes. This progress record is not a declaration of final acceptance.

## Production boundaries

Built-in image generation supplies new raster art. Original generated PNG pixels remain in production masters; atlas regions and contact anchors are metadata. Prompts and reference hashes remain auditable. Accepted concepts are preserved. Retired hill-ending production assets are removed only when their replacement is integrated.

Movement keeps the shared deterministic simulation. Milford reuses the established motion-capture lifecycle. Shorter routes change authored distance, not ordinary walking speed. Only the solitary orchard endpoint completes 5-3; 5-4 identity and saved achievements remain intact.

## Checkpoint A — initial formal art

Accepted: nine six-frame outfit walk atlases (geothermal correction still in progress), an open-ocean surf plate, the Auckland terrace without fireworks, and the matching exterior Sky Tower panorama. All retain the established gouache treatment; references, prompts, original bytes, alpha bounds and contact anchors are recorded. No concept art is removed. These assets are prepared for the next rendering milestone; the old runtime does not use them yet.

Validation: `python3 scripts/scenic/build-art.py --check` passed for 39 original masters and 180 named sprites. Visual inspection checked wardrobe, right-facing hood surfaces, terrace visitors and the absence of a beach in the open-sea plate. Runtime animation and composition are verified in later checkpoints.
