# The Colours Along the Way — scenes and wardrobe review

2026-10-02 · Issue #91 · **Presented environments, ten scene outfits and skin
corrections confirmed; one new wave-transition board for review.**

Open [the visual gallery](index.html). The new transition sheet appears first,
followed by four confirmed wardrobe sheets with front and right-profile views.
The same cream diamond-hooded
traveller wears clothing suited to each scene; there is no longer an A/B
uniform choice for the whole stage.

## New transition proposal

**SC-T01-W — The Wave Becomes Steam:** one six-panel concept sheet for the
R03 bay → R04 geothermal transition. A turquoise/cream foreground wave sweeps
left to right, fully covers the view, becomes creamy mist, then continues right
to reveal the next scene. The accepted beach and geothermal outfits swap behind
full cover. The geothermal landscape here is a transition preview, not the
separate unproduced SC-K04 keyframe.

The transition awaits user confirmation. The painting proposes a full-cover
phase for loading, but does not implement or validate animated coverage. Sand
dust and kiwi/fern studies remain future work.

## Accepted wardrobes and skin corrections

| Board | Scenes and clothing |
| --- | --- |
| SC-C02-01 | Waipoua explorer vest/daypack; Te Paki light covered sand clothing; Abel Tasman short-sleeve beach shirt and beach shorts. |
| SC-C02-02 | Rotorua light windbreaker; Napier city waistcoat; Queenstown knitwear and gilet. |
| SC-C02-03 | Milford rainwear with an external life jacket; Tekapo warm short coat and mittens. |
| SC-C02-04 | Auckland evening street clothes; separate slightly formal suit for the Sky Tower interior. |

The user accepted the clothing designs and requested consistent skin matching
R04/R05. The reference is the light warm exposed skin at R04's neck/ankles and
R05's wrists, not their dark brown leather gloves. The hood's dark face shadow
also remains unchanged.

SC-C02-01 v3 corrects the beach limbs and small exposed skin gaps; SC-C02-04 v3
corrects the tower outfit's bare hands. The R04/R05 reference sheet and the
covered/gloved Milford–Tekapo sheet retain their original v1 bytes. Corrected
pixels have now been confirmed by the user. This remains concept art, not a
motion sheet or production sprite atlas.

## Accepted environment directions

The user is satisfied with the five scene concepts already shown. Keep SC-K01
Waipoua v1, SC-K02 Te Paki v1, SC-K03 Abel Tasman v2, SC-K09 street fireworks v1
and SC-K09B observation deck v1. Their original PNGs are unchanged. Their
provisional character clothing will be updated after the skin correction review.

[SELECTION.md](SELECTION.md) records the exact feedback and approval scope.
SC-C01-A/B are retained as historical identity/style references, not pending
uniform choices. The four little backgrounds on those sheets are generic
readability tests, not approved NZ geography. Superseded surf, glove and skin
versions are retained in the manifest for provenance and omitted from the
current review gallery. Older prompts describing dark bare limbs are historical
only; the R04/R05 skin specification in STYLE_BIBLE.md takes precedence.

## Style and scope

[The visual baseline](STYLE_BIBLE.md) preserves the existing Chapter 5 opaque
gouache medium and traveller. All boards are baked concepts, not layered
masters, collision maps, animation evidence, production sprites or iPhone
acceptance. No magical cloak or paintbrush appears before the 5-4 gift sequence.

The nine-region plan remains intact. Rotorua, Napier, Queenstown, Milford and
Tekapo environment keyframes have not been drawn or approved yet. After
transition review, continue those environments, update the traveller in retained
scenes, and develop transport/action/transition boards. The three narrative CG
sequences and Chapters 1–4 comic remake remain outside this batch. No Web
editor assets or capabilities are added.

The safe boardwalk, prone sandboard and low-wave surfing have visible support
in the landscape concepts. Actual idle/braking/transition safety still requires
implementation and phone checks. Forest kiwi are a storybook performance.
Te Paki's coastline reveal and Abel Tasman's surfing/landing are composites.
Sky Tower's street plate adapts the supplied photo framing, not a surveyed
street model. The accepted deck direction remains an illustrative mood study:
its window geometry and city/harbour relief need reference verification before
production. The [SkyCity page](https://skycityauckland.co.nz/sky-tower/) was
checked for the observation experience, not as proof of that drawn layout.

## Files and provenance

- [Manifest](manifest.json): exact versions, approval scope, wardrobe policy,
  statuses, dimensions, SHA-256, untouched output paths and reference roles.
- `images/`: original generated PNGs; no scripted pixel post-processing.
- `prompts/`: complete, verbatim prompt for every generated version.
- Generator: built-in `image_gen`, not the CLI/API fallback.
- Inputs: existing Chapter 5 art, the cream-hooded traveller reference, user
  Sky Tower photographs and explicit edit targets, recorded per board.

Runtime bundles do not reference this directory. Accepted environment direction
is distinct from production approval. Original generated bytes are copied into
this worktree and verified against the image tool's saved files.

For a local gallery, from the repository root:

```bash
python3 -m http.server 8781 --bind 127.0.0.1
```

Open `http://127.0.0.1:8781/art/nz-scenic-journey/p1/index.html`.
The static gallery has no external dependencies and records no selections;
review decisions are documented from the conversation.

See the [scenic guide](../../../docs/SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md)
and [numbering verification](../../../docs/evidence/2026-10-02-scenic-preparation/README.md).
