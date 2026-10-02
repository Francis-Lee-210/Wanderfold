# Scenic device-feedback fixes

Date: 2026-10-02. Issue #91. Runtime: `35c7a57`, following `6a5e700`.

This evidence covers the correction pass after the initial refinement delivery. Requirements are recorded in the [updated specification](../../SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_REFINEMENT_SPEC.md); the [implementation record](../../SWAYBOUND_SCENIC_REFINEMENT_IMPLEMENTATION.md) separates the original release from its corrections. All changes remain local. No push, PR or merge was performed.

## Visible changes

| Feedback | Result and production-painter evidence |
| --- | --- |
| Waipoua lost its growing plant | Original 60–110-unit seedling reveal restored and kept clear of foreground ferns: [before](forest-before-growth.png), [grown](forest-revealed.png). |
| Rotorua interaction changed | Original nine-second steam reveal, gentle camera emphasis and late traveller pose restored: [reveal](geothermal-revealed.png). |
| Napier has floating sprite fragments | Per-column crop boundaries isolate the existing twelve poses, with separate role height references: [pose 0](napier-pose-0.png), [pose 1](napier-pose-1.png), [pose 2](napier-pose-2.png), [pose 3](napier-pose-3.png). Original PNG pixels are unchanged. |
| Markers follow the player; empty sandboard missing | Fixed authored gold markers and the empty boarding prop restored: [Te Paki entry](dunes-entry.png). |
| Milford bench floats; boat is separated from the pier | Deck contact and shared boat mooring coordinate corrected: [entry](milford-entry.png), [moored](milford-moored.png), [boarded without a position jump](milford-boarded.png). The painted water occludes the hull bottom. |
| Milford camera never establishes the scale | Near dock shot pulls back during the first three seconds aboard: [wide fjord](milford-wide.png). Both native and fallback input reject leftward propulsion. |
| Auckland needs whole painted countdown/show frames | Generated lower-tower [countdown](street-moment.png), [original painting used as a middle beat](street-fireworks-4.5.png), [fully expanded local climax](street-fireworks-7.0.png), [matching afterglow](street-fireworks-9.5.png). Light reaches the sky, buildings and terrace; bursts remain near the tower. |
| Procedural curtains do not match the approved concept | Ten generated four-frame gouache atlases replace particles and repeated cutouts: [wave cover](beach-closing.png), [wave-to-mist reveal](geothermal-opening.png), [steam reveal](napier-opening.png), [painted forest cover](forest-covered.png). SC-T01-W is the wave/foam style reference. |

[Watch the complete eleven-scene route](continuous-route.mp4). This is a silent desktop Flutter production-painter/controller recording at 874 × 402, sampled at 8 fps. It uses normal rightward input and required Interact actions without region teleports. Milford uses a synthetic author-input fallback, not a physical sensor. It is not an iPhone screen recording or a frame-time benchmark. All 1,162 frames cover 145.25 seconds, including curtains; run simulation time excluding covers is 120.425 seconds. The stage completes once, at the solitary orchard endpoint.

The visual suite also renders each shot at 1194 × 834. Entry, mooring, boarding and wide Milford captures were inspected specifically for deck/water contact; all Auckland show beats and outgoing/incoming curtains were inspected. [Desktop measurements](desktop-metrics.json) report 20.52–40.73 MiB of decoded images per region, below the 48 MiB per-region check. They do not measure total app memory; outgoing and prefetched art can coexist during loading. Desktop decode times are not phone performance evidence.

## Checks

Commands ran from the repository root:

```bash
python3 scripts/scenic/build-art.py --check
python3 scripts/scenic/build-audio.py --check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub
SCENIC_CAPTURE_DIR="$PWD/.tmp/issue-91/playtest-fixes/visual-second" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/scenic
SCENIC_STORY_FRAMES="$PWD/.tmp/issue-91/playtest-fixes/story-frames" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/scenic/scenic_journey_capture_test.dart
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
codesign --verify --deep --strict apps/mobile/build/ios/iphoneos/Runner.app
git diff --check
```

- Art: 67 unchanged masters, 279 named sprites; source/reference/prompt hashes and transparent atlas boundaries verified. Transition atlases additionally require four fully opaque cells.
- Audio: ten original regional loops, five effects and the accordion/guitar duet verified unchanged.
- Focused scenic suite: 27 passed. Full mobile suite: 979 passed, one existing Web-only skip. Static analysis: no issues.
- Continuous route capture: passed; all eleven scenes visited, loading curtains completed, no premature or duplicate stage completion.
- Countdown regression: three distinct one-second painted digits; pause freezes time; extra presses cannot skip the sequence; the original view, local climax and afterglow all receive fully visible holds before departure.
- Rowing regressions: negative native and fallback input cannot reverse movement; pause/stale samples/exit preserve the existing capture lifecycle. Restored boat checkpoints keep the established wide shot.
- Loading regressions: delayed decode retains the old scene under opaque cover; pause wins; failure/retry cannot commit a half-loaded region. Visual tests load the incoming scene's own art before rendering the previous theme's reveal.
- Signed integrated iOS profile build and signature verification passed.

## Device delivery and save evidence

The integrated `lib/main.dart` build was installed and launched successfully on the paired iPhone 16 Pro with `xcrun devicectl device install app` and `device process launch --terminate-existing`. `device info processes` confirmed the launched process belonged to the newly installed application URL. This verifies delivery and launch, not physical playtest acceptance.

Before installation, `device copy from --domain-type appDataContainer --domain-identifier nz.ac.auckland.cs734.swaybound --source 'Library/Application Support/swaybound/campaign-v1'` backed up both campaign slots into the ignored `.tmp/issue-91/playtest-fixes/phone-save-preinstall` directory. A corresponding post-install read is retained locally. No save was written back, reset or teleported by this correction workflow.

The before/after slots are **not byte-identical**: newer scenic continuation records appeared after delivery. Cleared-stage records, round-door access and the last-stage identity remain unchanged. A separate local test decodes both actual pre-install slots, validates their scenic content identity, restores them in the new runtime and confirms their saved Tekapo region; it passed. The private test and all device/save JSON remain ignored. The cause of the newer forest continuation is awaiting the user's confirmation; the older backup is preserved and has not overwritten current progress.

Physical tilt feel, audio balance, final visual acceptance, and device memory/frame pacing still require the user's iPhone test.

## Artwork and rollback

New raster artwork uses the built-in image generation tool. Selected original PNGs, the final prompt set and provenance are available in the [production gallery](../../../art/nz-scenic-journey/production/index.html), [playtest prompts](../../../art/nz-scenic-journey/production/prompts/playtest/) and [source registry](../../../art/nz-scenic-journey/production/sources.json). Approved concepts are unchanged. Discarded sky-wide climax and old ending alternatives are not shipped.

- `6a5e700`: restored existing moments, corrected Napier slicing, rightward-only rowing, initial pullback, fixed markers and empty sandboard.
- `35c7a57`: integrated full Auckland show plates, generated curtains, and the further Milford mooring/deck contact correction.
- The following evidence-only commit records tests, captures and delivery without changing runtime behaviour.
