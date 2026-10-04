# Artwork proportions, generated login illustration and mobile names

Local, uncommitted follow-up. No commit, PR, push, merge or deployment.

## Wardrobe proportions

The 5-1 sheet has substantially more transparent vertical padding. At an alpha
threshold of 32, the left/front/right figures occupy 672/673/674 pixels of the
1024px canvas, versus 870/870/871px in the Alpine sheet. The renderer now applies
the same 1.29 scale to all three Glowworm views, anchored at their feet, placing
the baseline at 940px. Their resulting heights are approximately 867/868/869px.

A nested SVG isolates the selected atlas column before scaling, while the outer
SVG allows the expanded cape to remain visible. A narrow-screen inset protects
the cape from the page edge. Generated source/runtime images were not changed.
Manual checks covered all three desktop views and the 390px front view; the
headlamp, hood, cape and boots remain complete. A 546px narrow view was also
inspected. Scene/model/scroll behaviour remains covered by the existing tests.

![Glowworm at the corrected scale](glowworm-scale-left-desktop.jpg)
![Alpine comparison at the same desktop size](glowworm-scale-reference-alpine.jpg)
![Glowworm front view on a phone-width page](glowworm-scale-front-mobile.jpg)

## Login illustration

Replaced the inline SVG in `PaperArch.tsx` with `public/login-arch-v1.webp`.
The built-in image_gen tool used the original mobile 5-1 atlas for character
identity and the existing login-page screenshot for palette and composition.
The image retains the paper/gouache arch, tilted bridge and warm hanging lights.

- Master: `apps/web/art-source/login-arch-v1.png`, 1355 × 1161, RGBA.
- Runtime: `apps/web/public/login-arch-v1.webp`, 161,258 bytes, alpha preserved.
- [Exact prompt, references, hashes and conversion](../../../apps/web/art-source/login-arch-generation.json).
- The final image loaded with the expected natural dimensions at 1280 × 900 and
  390 × 844, with no horizontal page overflow. The form behaviour was unchanged.

![Generated login illustration on desktop](generated-login-arch-desktop.jpg)
![Generated login illustration on mobile](generated-login-arch-mobile.jpg)

## Mobile names

All ten distinct 5-3 outfit locations and scene headings were checked against
`apps/mobile/assets/levels/nz-scenic-journey.stage.json`. Its labels also match
the fetched `origin/main` version. The UI uses the location in the dropdown and
the matching scene subtitle beside the character. The orchard reuses the forest
outfit in mobile and is not a separate costume.

| Previous location label | Current mobile location |
| --- | --- |
| Forest | Waipoua |
| Dunes | Te Paki |
| Beach | Abel Tasman |
| Geothermal | Rotorua |
| Milford Sound | Milford |
| City streets | Auckland |

Napier, Queenstown, Tekapo and Sky Tower retain their location names; their scene
subtitles now also match mobile. 5-4 uses the campaign's **Beyond the Round Door**,
with `(cloak)` identifying the second outfit. Stable art IDs/paths remain intact.

The in-app browser exposed all fourteen corrected options. Selecting Auckland
displayed its matching outfit and **The sky city** scene title.

![Corrected wardrobe options](wardrobe-mobile-names-menu.jpg)
![Auckland outfit and canonical scene title](wardrobe-auckland-name.jpg)

## Validation

| Command/check | Result |
| --- | --- |
| `npm run lint --workspace @journalocracy/web` | Passed after final labels |
| `VITEST_MAX_WORKERS=2 npm run test --workspace @journalocracy/web` | Passed: 80 files / 790 tests after illustration and scale changes, before final label-only edits |
| `VITEST_MAX_WORKERS=2 npm run test --workspace @journalocracy/web -- src/home/TravellerWardrobe.test.tsx src/home/JourneyHome.test.tsx` | Passed after final labels: 2 files / 7 tests |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build --workspace @journalocracy/web` | Passed after final labels, including TypeScript and shared Dart runtime; existing Vite chunk-size advisory |
| Read-only comparison of Web location + title with mobile section `label` | All 10 represented 5-3 locations match |
| `git diff --check` | Passed |

Browser checks used the Codex in-app browser and fictional loopback fixtures at
5200/5212 (earlier desktop comparisons also used 5198). No real account, production
backend, mobile runtime, native device or standalone WebKit acceptance is claimed.
