# Wanderfold Home Scene Concept

Selected concept **HOME-C01 v1**, generated on 3 October 2026 for
[Issue #117](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/117).
The owner selected this scene direction on 3 October 2026. It is not an approved
production master, a layered parallax asset or a running application screenshot.

![Wanderfold Home scene concept with the traveller on the left and quiet title and menu space on the right](images/home-scene-v1.png)

## Composition

The existing 5-1 traveller stands on the left against a warm pasture and river
valley. The cream hood, teal cloak, ochre accent, backpack and unlit keepsake
lantern retain the established identity. Broad matte gouache shapes, restrained
watercolor atmosphere and distant blue-gray hills follow the selected Chapter 5
references.

The upper-right sky is reserved for the **Wanderfold** title. The right-middle
sky and subdued valley provide space for the primary menu. The prompt proposes
a title rectangle at 57–89% width / 12–30% height and a menu rectangle at
60–88% width / 36–80% height. These are composition targets, not verified UI
layout bounds. The final menu will still need SafeArea, text-scale, contrast and
phone-aspect-ratio checks.

No title, menu, button or layout guide is baked into the image. Implement the
exact Home title **Wanderfold** as separate UI. The concept suggests foreground,
traveller and distant layers; those layers must be produced separately after
selection before a motion effect can be implemented.

## Generation and provenance

- Tool: OpenAI built-in `image_gen`, generation with identity/style references.
- Original PNG: 1672 × 941 pixels, approximately 16:9.
- [Exact generation prompt](prompts/home-scene-v1.txt).
- [Reference roles, hashes and generation record](manifest.json).
- Generated pixels are unchanged. The original tool output is retained; this
  project copy was verified byte-for-byte.
- Visual inspection confirmed the character/style, one-scene composition,
  absence of baked-in text and relatively quiet right-side space. No application
  or physical-phone acceptance was performed.

The reference roles are explicit: selected C01-A for identity, selected K01 v3
for exterior materials/palette/brushwork, and the existing 5-1 hero atlas for
costume continuity. None of these reference sources was edited.

See the [Mobile UI redesign guide](../../../../docs/WANDERFOLD_MOBILE_UI_REDESIGN_GUIDE.md)
for the full scope and later implementation requirements. Keep this candidate
outside the runtime asset bundle until it is selected and converted into the
required production assets.
