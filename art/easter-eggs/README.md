# Chapter 5 Easter Egg Character Prompt Guide

Use this folder to prepare teammate-designed cameo characters for Swaybound's
Chapter 5. The shared requirement is the chapter's **hand-painted gouache
picture-book style**. Each teammate supplies their own character's appearance,
clothing, personality and identifying details; those details define the character.
This guide does not invent those details or add a cameo to the game automatically.

## 1. Complete the character brief

Copy the following brief into `<character-id>/brief.md`. Use a short lowercase
ID with hyphens, for example a chosen character name. Replace every bracketed
placeholder; explicitly write `none` where appropriate. Mark undecided details
`TBC` rather than silently asking the generator to invent them.

```text
Character ID and creator: [chosen ID; teammate name]
Character concept: [person, animal, imaginary creature, etc.]
Age/age range and body proportions: [creator's description]
Skin/fur/feather colour: [precise description and reference if available]
Face and identifying features: [shape, eyes, expression, marks, etc.]
Hair/headwear: [shape, colour, length; none if absent]
Clothing: [each garment, material, colour and fit]
Footwear: [type and colour]
Accessories/held objects: [item, hand/side, size; none if absent]
Personality and default expression: [creator's details]
Action/pose: [standing, walking, sitting, playing an instrument, etc.]
Facing/gaze: [right/left profile or three-quarter view; camera gaze only if wanted]
Scene and role: [proposed chapter scene and what the cameo does; TBC if undecided]
Must preserve: [the features that make this character recognisable]
Must avoid: [unwanted features, clothing or expressions]
Appearance references: [files; explain exactly what each reference establishes]
Unresolved decisions: [TBC items to resolve before the final generation]
```

Do not infer identity, skin tone or other personal characteristics from a name.
If a supplied detail is ambiguous, resolve it with its creator. The main
traveller's paper hood, hidden face, skin tone and outfits are **not** universal
requirements for Easter egg characters. Copy them only if that creator explicitly
requests them. Likewise, the traveller's eight-pose convention does not impose
eight poses on every cameo.

## 2. Select references and keep their roles separate

Use an existing chapter image as a **style reference**, plus the teammate's brief
and supplied images as **appearance references**. A style reference establishes
paint, texture, colour treatment and visual weight; it must not replace the
teammate's design with the traveller or a background NPC.

Repository style references, relative to this file:

- [Scenic forest painting](../nz-scenic-journey/production/masters/view-forest-v1.png): layered gouache vegetation, matte pigment and soft picture-book lighting.
- [Napier painting](../nz-scenic-journey/production/masters/view-napier-v1.png): warm/cool colour blocks, architectural brushwork and the chapter's world treatment.
- [Alpine traveller atlas](../alpine-ascent/production/masters/traveller-alpine-v1.png): character paint treatment and side-view readability only; do not inherit this character's hood, face or costume unless requested.
- [Scenic production gallery](../nz-scenic-journey/production/index.html): additional scene and character style comparisons.

Choose one or two relevant style images rather than unrelated references from
every chapter. Keep realistic photo references labelled as appearance-only so
they do not turn the output into a photograph.

## 3. Assemble the English generation prompt

Paste the completed brief into the template below. Replace the placeholders with
the creator's actual details. Keep the shared style paragraph, but do not keep
unrequested example accessories or actions. Attach the referenced images when
generating; filenames alone are not an image input.

```text
Use case: illustration-story.
Asset type: Swaybound Chapter 5 Easter egg character concept.

Input images:
Image 1 — STYLE ONLY: [selected existing Chapter 5 artwork].
Image 2 — CHARACTER APPEARANCE: [creator-supplied reference, if provided].
[List other references and their exact role, or omit them.]

Character identity and appearance:
[Paste the approved species/body/skin or fur/face/hair/headwear details.]

Clothing and accessories:
[Paste the approved garment, footwear and prop details, including colours.]

Pose, expression and gaze:
[Paste the creator's chosen action, personality, facing direction and gaze.]

Style/medium:
Match the existing Chapter 5 hand-painted gouache picture-book artwork:
opaque matte pigment, visible irregular brush strokes, subtle paper grain,
soft layered colour blocks, restrained painted light and shadow, and a clear
silhouette at mobile-game scale. Match the reference's brushwork and visual
weight while preserving this character's own supplied design.

Composition:
One complete character, with head, hands, shoes and all held items fully inside
the image. Leave comfortable padding. Use [creator-approved view/pose].
For a production cutout, use a genuinely transparent background; no floor,
scenery, UI, labels or painted checkerboard. For a concept with scenery, use
only [the explicitly requested setting] instead of transparency.

Identity invariants:
[List the creator's must-preserve features.]
Do not copy the main traveller's hood, facial concealment, skin tone or outfit
from a style reference unless explicitly listed above as part of this design.

Avoid:
Photorealism, glossy 3D rendering, vector-flat graphics, thick American-comic
ink outlines, text, watermarks, cropped limbs, extra fingers/limbs, floating
accessories, and [the creator's specific unwanted features].
```

For a later correction, attach the latest approved character as the **edit
target** and state `Change only [specific defect]; preserve all other approved
identity, clothing, pose, colour and brushwork.` Do not restart with an unrelated
character each time.

## 4. Prepare production poses only after the design is agreed

The number of frames follows the intended cameo action. For a walking cameo,
request an ordered walk cycle with contact, down, passing and up poses and a
consistent foot baseline. State the travel direction explicitly: when walking
right, the head, torso and feet should read as right-facing throughout. Keep
body scale, clothing details, colours, prop hand and light direction stable.
Do not turn every pose toward the camera. A front-facing greeting is a separate
optional pose, only if requested for that character.

For a sprite sheet, specify the exact rows/columns, ordering, equal cell sizes,
padding and transparent background. Inspect actual generated frame boundaries
before cropping; do not assume every painted figure respects an ideal grid.
Independent PNG poses are also acceptable. Do not stretch a character to fit a
cell or use another pose's loose accessory as the foot baseline.

## 5. Review and hand over

Check the result beside both the creator's brief and the chapter style reference:

- The creator's identity, colours, costume and requested objects are correct.
- Brushwork reads as the same gouache world, without copying the traveller's identity.
- Full silhouette and feet are visible; no loose body fragments or accidental clipping.
- Facing, hand/prop placement, body scale and grounded contact remain consistent across poses.
- The character stays readable against its proposed scene at phone size.
- Production cutouts contain real alpha transparency rather than a coloured or checkerboard background.

Suggested folder layout once a teammate supplies a design:

```text
art/easter-eggs/
  README.md
  <character-id>/
    brief.md
    references/       # supplied references approved for repository storage
    prompts/          # exact generation/edit prompts, versioned
    concepts/         # candidate concepts, clearly marked unapproved/approved
    approved/         # selected original images and production poses
    provenance.md     # tool, date, reference roles, selected output, approval notes
```

Hand over the completed brief, exact prompt, selected original PNGs and a note
identifying which design the creator approved. Record generation as AI-assisted;
do not describe generated artwork as manually painted. Keep rejected candidates
out of the game's asset manifest. Runtime placement, interaction, dialogue,
animation and asset registration are separate implementation work and are not
authorized merely by adding a prompt or image to this folder.
