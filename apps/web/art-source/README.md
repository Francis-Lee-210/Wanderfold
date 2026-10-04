# Wanderfold Web artwork sources

These are review assets generated with the built-in `image_gen` tool on 4 October
2026. All input masters are existing repository-owned mobile art. Mobile assets
are unchanged. No CLI image generation or third-party artwork was used.

- `traveller-logo-v1.png`: transparent line drawing of the 5-1 traveller's right
  profile and upper body. Header lights are separate CSS elements.
- `login-arch-v1.png`: transparent paper/gouache arch and tilt-bridge illustration
  with the original 5-1 traveller. `login-arch-generation.json` records the exact
  prompt, reference roles and hashes; the runtime asset is `../public/login-arch-v1.webp`.
- `wardrobe/*-views-v1.png`: fourteen 1536 × 1024 sheets; each has three 512 × 1024
  columns ordered left-facing, front-facing, right-facing. The front 5-1 headlamp
  is centred above the face opening. Rejected iterations are not used.
- `generation-log.json`: exact initial/correction prompts, reference paths and
  hashes, saved source and Web rendition paths, output hashes and sizes.
- Runtime renditions: `../public/traveller-logo-v1.webp` and
  `../public/journey/wardrobe/*.webp`, encoded with `cwebp -q 90 -alpha_q 100`.
  No art was repainted or composited by scripts. SVG viewBoxes display each frame.

The Glowworm wardrobe sheet has more vertical transparent padding than the other
outfits. Its Web presentation scales all three views by 1.29 around their feet,
aligning the ~673px figure to the other sheets' ~870px height and ~940px baseline.
The generated master and runtime image bytes are unchanged by this adjustment.

Outfit inventory: Glowworm Cavern; Alpine Ascent; Forest; Dunes; Beach;
Geothermal; Napier; Queenstown; Milford; Tekapo; City streets; Sky Tower;
Round Door without a cloak; Round Door with the travelling cloak. Different
animation poses and handheld props are not counted as additional costumes.

The new views extrapolate directions absent from the original side-view atlases.
They preserve the reference costume and gouache treatment, but remain generated
interpretations requiring visual review; they are not pixel-identical originals.
The workshop section uses the unchanged original 5-1 sprite instead.
