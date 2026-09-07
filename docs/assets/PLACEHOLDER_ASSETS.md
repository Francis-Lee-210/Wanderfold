# Placeholder Gameplay Assets

These images are disposable placeholders for the first playable movement slice. Code uses `GameplayAssets` keys and collision geometry is defined independently, so the team can replace any image without changing movement behaviour.

Generated with OpenAI image generation on 2026-09-05, then resized locally with macOS `sips`. The generated originals remain outside the repository in the Codex generated-images directory.

Permission basis: under the [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/) accessed 2026-09-05, as between the user and OpenAI and to the extent permitted by applicable law, the user owns generated Output and OpenAI assigns any right, title, and interest it may have in that Output. The prompts use only original geometric descriptions and no third-party reference images, names, logos, or trademarks. Output may not be unique; the team remains responsible for reviewing replacements and downstream use.

## Player

- Path: `apps/mobile/assets/gameplay/player/player.png`
- Purpose: neutral player placeholder
- Delivered size: 128x128 PNG, genuine alpha transparency; displayed at 32x32 logical pixels
- Prompt: "Use case: stylized-concept. Asset type: game character placeholder sprite. A single simple neutral capsule-shaped platformer character placeholder, full body and front-facing, made from a rounded navy capsule body, small pale circular face, two short legs, and one tiny cyan facing marker on the character's right side. Flat vector-like raster game sprite, crisp geometric shapes, minimal detail, centered on a genuinely transparent square canvas. Exactly one character; no text, shadow, scenery, border, logos, or watermark; strong silhouette suitable for a 32x32 logical sprite."
- Replacement: preserve useful transparent padding and facing readability; do not infer the 20x28 hitbox from replacement pixels.
- Presentation update (2026-09-06): the renderer finds the visible alpha bounds once at load time and fits them in a square source region, with spare vertical space above the feet. This prevents large transparent margins from shrinking the character or making it appear to float. The PNG stays unchanged; the 32x32 presentation size and 20x28 hitbox remain independent.

## Solid Platform

- Path: `apps/mobile/assets/gameplay/terrain/solid.png`
- Purpose: repeatable solid-terrain placeholder
- Delivered size: 64x64 opaque PNG; displayed at 32x32 logical pixels
- Prompt: "Use case: stylized-concept. Asset type: tileable game texture placeholder. One simple solid platform tile made of blue-gray stone blocks, filling a square canvas edge to edge, with a flat top edge, thin pale cyan highlight, and restrained stone shapes. Flat vector-like raster art, orthographic and visually repeatable; no text, objects, scenery, perspective, logos, or watermark; readable at 32x32 logical pixels."
- Replacement: keep the edge treatment visually repeatable; the solid grid, not image opacity, defines collision.

## Test-room Background

- Path: `apps/mobile/assets/gameplay/backgrounds/test-room.png`
- Purpose: low-contrast background for the debug movement harness
- Delivered size: 1024x576 opaque PNG
- Prompt: "Use case: stylized-concept. Asset type: 16:9 platformer test-room background. A quiet pale-blue sky gradient with two distant layers of rounded blue-gray hills and subtle low horizon haze. Flat vector-like raster illustration with unobtrusive central negative space. No character, terrain blocks, text, UI, sun, logos, or watermark; opaque and low contrast."
- Replacement: retain a 16:9 composition and enough contrast separation for the player, platforms, controls, and HUD.

Team members may replace or modify all three assets. Update this document when provenance, dimensions, transparency, or intended use changes.
