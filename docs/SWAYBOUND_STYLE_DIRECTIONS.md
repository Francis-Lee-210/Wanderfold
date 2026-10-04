# Swaybound art direction selection

Updated: 2026-09-08. **Historical decision record:** the user authorised trying
B, **Paper Theatre**, first and switching promptly to pixel art if it proved
unworkable; this plan uses E as that fallback. Production assets had not yet
been made or accepted at the time of this record. For the current product, see
the [design overview](DESIGN_OVERVIEW.md).

[Full master plan](SWAYBOUND_MASTER_PLAN_ZH.md) · [Interactive reference gallery](SWAYBOUND_STYLE_GALLERY.html) · [Complete generation prompts](SWAYBOUND_STYLE_PROMPTS.md)

All images below are original concept references generated for this exploration
with the built-in image_gen tool. They are not screenshots of existing games,
running-game evidence or ready-to-use asset packs. The six sets use similar
side-view compositions with a small traveller, a rail platform, a wind field,
light sources, icon proposals and editor thumbnails to compare visual language.
Mechanism shapes illustrate atmosphere only; behaviour follows the master plan
and mechanism definitions.

Swaybound remained the working name. Character, naming, logo, typography and UI
would be unified after B's production trial. All six images are retained;
choosing one does not automatically delete the other proposals.

## Production decision at the time

First build a small 2D Paper Theatre tile kit: a limited number of paper layers,
clear cut-paper silhouettes and consistent shallow shadows, without physical
paper simulation. The same kit must build three different editor layouts. If
two targeted revision rounds still leave obvious seams, misleading landing
surfaces, dependence on bespoke per-level assets, or measured art-rendering
performance problems, record the evidence and switch directly to E without
asking the user to choose images again. Missing physical-device evidence or a
temporarily unavailable generation service alone does not establish that B is
unworkable.

B and E share logical tiles, semantic asset IDs, anchors and animation states.
Switching changes visual resources and rendering configuration, not the editor,
levels or collision rules. A, C, D and F remain reference archives.

## How to choose

Choose one primary style and at most one supporting direction. For example,
combine A's world with B's editor material language, or F's environments with
C's mechanism-state cues. Final assets still require one palette, pixel/line
scale, lighting approach, collision readability and typography. Do not collage
six finished styles together.

In the original comparison, **A** best matched the initial warm exploration
concept; **B** gave level creation and play the strongest shared construction
language; **C** communicated sensors and signal mechanisms most directly.
**E** was the pixel-art option; **D/F** emphasised material or atmosphere. The
implementation decision remained B first, E as fallback.

| ID | Direction | Character | Production priorities |
| --- | --- | --- | --- |
| A | Watercolour sky islands | Bright, gentle, exploratory | Soft backgrounds; sharp, recognisable footholds, hazards and mechanism states. |
| B | Paper Theatre | Light, handmade, modular | Layers must not obscure collision relationships; consistent edges and shadows. |
| C | Neon Observatory | Precise, vivid, science-fiction | Restrain glow and particles so hazard cues survive; provide reduced motion. |
| D | Clay Miniature | Warm, tactile, tabletop-like | Materials, lighting and animation need more work than flat geometry; keep collision tops clear. |
| E | Refined Pixel Ruins | Crisp, adventurous, classic | Enforce consistent pixel dimensions/scaling; generated references are not final sprite atlases. |
| F | Ink and Light | Quiet, spacious, Eastern fantasy | Separate foreground and background; never lose hazards or interactions in mist or brushwork. |

## A · Watercolour sky islands

Layered clouds, teal floating islands and warm light, with a clear character
silhouette. Suitable for retaining the initial floating-world concept with a
more illustrative presentation. Backgrounds may stay soft, but footholds,
hazards and mechanism states must remain sharp and recognisable.

![A: watercolour sky-island concept](assets/style-exploration/a-watercolour-sky.png)

## B · Paper Theatre

Cut-paper outlines, fibres and subtle layer shadows turn the world into a
constructible stage. Suitable for giving the editor and game a strong shared
visual language. Layers must not hide collision relationships; edges and
shadows need consistent rules.

![B: Paper Theatre concept](assets/style-exploration/b-paper-theatre.png)

## C · Neon Observatory

Light paths, rails and signals make sensor mechanisms visible parts of the
world. Suitable for clearly expressing the multisensor theme in a dark,
high-contrast scene. Restrain glow and particles, preserve hazard cues and
provide reduced motion.

![C: Neon Observatory concept](assets/style-exploration/c-neon-observatory.png)

## D · Clay Miniature

Clay and fabric textures, rounded characters and handmade mechanisms presented
as side-view 2D layers. Suitable for a friendly physical-toy feeling. Consistent
materials, lighting and animation cost more production effort than flat
geometry; collision top surfaces must remain explicit.

![D: Clay Miniature concept](assets/style-exploration/d-clay-miniature.png)

## E · Refined Pixel Ruins

A limited palette, readable pixel clusters, modular tiles and glowing ruins.
Suitable for clear jumping feedback, compact stages and reusable tile art.
Pixel sizes and scaling rules must be unified; a generated concept cannot
simply be sliced into a production sprite atlas.

![E: Refined Pixel Ruins concept](assets/style-exploration/e-pixel-ruins.png)

## F · Ink and Light

Ink-coloured rocks, mist, pale jade structures and a small warm light create an
airy space. Suitable for a restrained and distinctive atmosphere. Foreground
separation needs particular attention; hazards and interactive objects must
not disappear into fog and brushstrokes.

![F: Ink and Light concept](assets/style-exploration/f-ink-light.png)

## Production requirements after selection

On 2026-09-08, tile/grid-based level construction was confirmed. Art must become
reusable terrain tiles, grid-aligned mechanisms and decorative layers. A cell
of 32 logical pixels does not restrict texture resolution: tile editing can
still use paper, watercolour or other flat art.

Build a small production kit first, including top surfaces, sides, interior
fills, inner/outer corners and representative mechanisms. Use it to construct
at least three distinct editor maps; inspect joins, collision silhouettes and
phone readability before expanding. Detailed backgrounds should use reusable
layer presets so authors do not need to paint a whole illustration per map.
The concepts in this record had not passed that production validation.

1. Fix the main character's silhouette, proportions, collision reference and
   basic animation table. Visible edges do not define its collision box.
2. Produce icons, wordmark, background layers, terrain and mechanism assets.
   Retain source files, generation records, licensing and export scripts.
3. Share a semantic asset catalogue between game and editor. Each mechanism
   needs readable inactive, available, triggered and cooldown/failure states.
4. Inspect characters, footholds, spikes and buttons at target phone sizes.
   Test aspect ratios, safe areas, thumb occlusion and reduced motion.
5. UI and lettering in the images are concepts. Actual interfaces use accessible
   text and controls. Generated references are not functional acceptance evidence.

## Files and generation record

Tool: built-in image_gen through the imagegen skill; no CLI/API fallback. Each
direction was generated separately. Prompts are in
[SWAYBOUND_STYLE_PROMPTS.md](SWAYBOUND_STYLE_PROMPTS.md), with references under
`docs/assets/style-exploration/`. Regeneration requires a new versioned filename
and a recorded reason for replacement.
