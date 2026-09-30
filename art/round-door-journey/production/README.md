# Beyond the Round Door — production

Status: step-two production implemented and checked; user/device acceptance pending. See the [handoff](../../../docs/SWAYBOUND_CHAPTER_5_LEVEL_3_IMPLEMENTATION.md), [reuse report](../../../docs/SWAYBOUND_CHAPTER_5_REUSE_REPORT.md) and [review gallery](index.html). Selected source: [C01-C and confirmed amendments](../p1/SELECTION.md).

This pack uses the built-in image generation tool. Exact prompts live in `prompts/`; original generated pixels are copied to `masters/`. `sources.json` records actual tool output paths, source hashes and reference hashes. Unknown model metadata remains null. Runtime crops use measured atlas rectangles and preserve source pixels and alpha.

## Delivery milestones

1. Selected art, production masters, reproducible exports and visual inspection.
2. Shared flame mechanism, bounded maps, authored story/pursuit, campaign and workshop integration.
3. Full validation, route checks, visual review and reuse report.

Only checked milestones are committed locally. No push, pull request or merge is part of this work. User playtesting and final acceptance remain a separate third production step.

## Story state

The traveller starts without a cloak. Gandalf conjures the sage cloak before the round door, followed by a front-facing display. The companions cross the bridge after the player opens it. The pursuit uses an actual visible Gollum, about traveller-sized. After the return feast, Gandalf presents a magic gouache paintbrush and the traveller displays the cloak from the front again. Only that finale (or its valid skip) completes the stage.

## Art verification

Fourteen original generated PNGs were decoded and matched to their tool outputs; thirteen current masters supply 72 native sprites. The superseded Gollum atlas remains archived. The workshop export contains four generic masters and 24 sprites, excluding named characters and official scenes. `python3 scripts/round-door/measure-art.py --check` reads alpha only to verify frame anchors; it never edits PNGs. `node scripts/round-door/build-art.mjs --check` verifies byte-identical exports. Scene capture tests rendered all seven environments and both gift sequences. User/device acceptance is pending.

Three original 12-second audio loops are synthesized by `python3 scripts/round-door/build-audio.py`; existing shared game cues supply movement, checkpoint, mechanism and completion feedback. No external samples or songs are used.

The `review/` images are compact internal production checks, not a final user-acceptance archive. Browser preview uses isolated session data and equivalent sensor input.
