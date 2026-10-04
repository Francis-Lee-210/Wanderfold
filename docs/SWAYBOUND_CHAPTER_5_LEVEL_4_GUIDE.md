# Swaybound 5-4 — Beyond the Round Door

Numbering update, 2026-10-02: this is the existing `round-door-journey`, now displayed as **5-4**. Its maps, content hash, assets and save namespace are unchanged. The scenic 5-3 is now integrated. New saves unlock 5-4 by completing 5-3; verified legacy access and resumes are preserved by progress schema 3. The campaign has 19 story stages and four labs. Historical production/playtest records retain their original 5-3 filenames.

Updated 2026-10-01 from the user's approved [playtest feedback](SWAYBOUND_CHAPTER_5_LEVEL_3_PLAYTEST_FEEDBACK.md). That feedback and later art corrections supersede the initial concept brief. The original brief is preserved in Git history (baseline `e5646e5`); it is not the current cast, route or acceptance specification. See the [revision log](SWAYBOUND_CHAPTER_5_LEVEL_3_REVISION_LOG.md) for exact checked work and remaining device acceptance.

This revision incorporates the confirmed M01–M08 mechanisms and subsequent art feedback. The stage uses original characters and place names while retaining classical fantasy, the C01-C traveller and Chapter 5 gouache. Earlier proposals remain historical records.

## 1. Identity and art direction

**Beyond the Round Door** begins in **Willowmead**, crosses into **Cinder Reach**, and returns home. Orren asks the traveller to help Brin and Tavi escape an original cave animal. Kindness, a difficult shared crossing and a warm return carry the story.

- **Traveller:** selected C01-C, cream angular hood and small explorer proportions. No cloak in the orchard or before the gift. The sage cloak is granted at the threshold; the slender gouache paintbrush only after the feast. Walking uses profile frames; frontal poses belong to the gift scene.
- **Orren:** warm, approachable grey-robed wizard with pointed hat, long beard and wooden staff. Preserve the literary high-fantasy type, with original face, clothing details, name and dialogue. The rejected short-beard/soft-cap version is archived.
- **Brin and Tavi:** short, stocky, curly-haired, barefoot travellers with large hairy feet, distinct clothing and personalities. Avoid ordinary adult-human proportions and movie actor likenesses.
- **Cave animal:** pale ivory/mineral body, darker structural divisions, low quadruped silhouette and visible climbing/running poses. Approximately the traveller's scale; read against dark purple-grey basalt and orange lava on a phone.
- **Style:** opaque gouache, broad pigment facets, handmade contours and consistent brush scale with 5-1/5-2. Keep warm village greens/ochres and volcanic greys/violets in one painted world. Avoid glossy 3D materials or indiscriminate bloom.
- **Architecture:** original grass-roof cottages, round doors, gardens, stone water channels and timber structures. The feast has an independent foreground cottage and pergola, with lantern ropes visibly attached to its beam. Checkpoint lamps have posts/hooks/stone bases.

These changes reduce direct association with a specific adaptation. They are not a legal clearance or a guarantee about publication rights. Historical prompts/masters retain their actual provenance and are excluded from current runtime exports when superseded.

## 2. Current seven-region route

| Region | Player experience | Stable result |
| --- | --- | --- |
| 01 · The watermill orchard | Start without cloak; operate the sluice/float, cross delivery lanes, hedges and ditches. | Learn ordinary movement and M01–M02 before the story gift. |
| 02 · Before the round door | Meet Orren; closeup request, visible cloak magic, one frontal cloak pose, then walk into the door. | Cloak earned; no automatic pause menu. |
| 03 · The ash road | Observe fire; jump into thermal air and hold Jump; use a pressure plate and avoid falling basalt. | Learn M03, M04 and M06 without a pursuer. |
| 04 · The broken causeway | Lower obsidian bridge; align a mirror bridge; cross breaking lava crust; land on the first island to start rising lava, then quickly cross three equal-height islands. | Combine existing bridges/crumble with M05; no cave-animal cameo. |
| 05 · A passage for friends | Both companions occupy counterweights; open the cooperative bridge; call backward echoes, cross separated rockfall/vent/ditch challenges; operate the protected rescue crank. | All three cross the final bridge; the player raises it from the far bank; safe thank-you closeup follows. |
| 06 · A light in the stone | Jump into a broad thermal, hold the cloak over five vents and five groups of volcanic spikes, then land beside a square carved obsidian portal. | The animal stays behind the raised bridge; it does not reappear here. |
| 07 · Home among the lanterns | Approach, sit, share food, toast, stand, walk in front of the table, receive the brush from Orren in a closeup. | Raise the brush, regain control and enter the final round door to complete 5-4. Skipping the scene still requires walking to the door. |

The former standalone pursuit region is merged into assistance. After the final rescue bridge closes, the creature remains on the opposite bank. Thanks follows the blocked pursuit, replacing the disconnected order of thanking first and being chased afterward.

## 3. Controls and encounters

Touch controls retain ordinary left/right movement and Jump. Keyboard preview uses A/D or arrows, Space to jump. Echo stones use only a short voice sound or clap on the phone; there is no echo button or E shortcut. Sensor mechanisms use the existing native capture/calibration and safe station rules. The browser's motion author controls are synthetic substitutes, not proof of hardware operation. Voice-only echoes require the phone; the current browser inspection capture does not provide microphone input or an echo substitute.

| ID | Operation | Actual effect and limits |
| --- | --- | --- |
| M01 · Watermill sluice | At the bank control, hold neutral, then tilt forward. | Water level, sluice leaf and buoyant deck move together. The maximum water/deck surface meets the left bank at y=480; jump to the right bank at y=416 (64 units higher). Pause/missing or stale input stops control and requires neutral rearming. |
| M02 · Orchard deliveries | Jump apple barrels; use four raised soil-and-stone terraces along the extended cellar and delivery routes. | Deterministic moving contact bodies enter from storage-cellar mouths. Retry gives a clear initial interval. The terrace soil/rock extends down to the floor using the shared terrain renderer. Deliveries remain in the visible foreground lane, in front of the banks. No sensor required. |
| M03 · Thermal cloak | After receiving the cloak, jump into the rising wind and hold Jump. Release to fold. | Shared vertical acceleration raises the traveller to a bounded ceiling; outside the thermal the cloak limits descent. Releasing consumes that flight until landing. No extra air jump or repeated lift pumping. |
| M04 · Pressure transfer | Step onto the linked stone plate. | One vent is temporarily sealed; the connected outlet gives a full warning before releasing diverted pressure. A dedicated basalt-and-brass pressure plate has raised/inactive and depressed/amber-lit states. It shares its artwork and drawing helper with both companion counterweights. Painted lid, linkage, flame and damage use the same state. |
| M05 · Lava tide | Landing on the first island starts the rise; quickly cross all three islands. | Lava stays low until the first grounded island landing, then rises immediately over about 3.5 seconds. Both banks and three islands have their top at y=416. The irregular painted crests reach that exact height and never exceed it; shared surface collision makes contact lethal. There are no floating warning dots. The banks lie outside the flood area, while the islands cannot shelter the player indefinitely. Four arrival offsets are covered by traversal regression. |
| M06 · Falling basalt | Observe overhead dust and the ground landing mark; move through the safe interval. | The same AlpineMechanics warning/falling body/contact/retry logic used by 5-2, with volcanic art and new route positions. All four 5-4 falls use speed 300 (previously 260); the 1.4-second warning and existing safe clear interval remain. 5-2 tuning is unchanged. |
| M07 · Companion counterweights | Wait for both friends to stand on their plates; neutral, then tilt at the third crank. | Both plates enable the crossing. Once locked, the companions leave and follow their finite authored route. This is separate from the final rescue bridge. |
| M08 · Echo stones | Make one short sound or clap near an unused listening marker. | The headlamp and echo now share the same fresh-pulse consumer as well as calibrated microphone capture. A valid onset activates the stone regardless of the animal’s current position. The paired stone on the previous bank emits rings; the animal turns back continuously, investigates briefly and resumes chasing. If it has not reached that source yet, the call remains armed until it approaches and reverses. Each pair works once per attempt. Shared microphone noise-floor calibration occurs at safe entry; no button or keyboard trigger. Denied access pauses with sensor help. |

**M03 and the existing slide:** reuse movement, collision, external force, lifecycle and state-exit infrastructure. Do not copy the slide's low collider or horizontal impulse. Ordinary 5-1 slide and 5-2 movement semantics remain unchanged.

**Route spacing and wind:** the orchard is 130 cells wide (previously 124), with 680-unit apple-barrel and 992-unit cart routes and four 128–160-unit raised refuges. Each delivery lane now has an additional eight-cell approach, separating its left-hand checkpoint lamp from the cellar mouth by over 190 world units of visible space. Three extra ground cells beyond each exit cellar support the entire 120-unit painted mouth and a soil margin; ditches and downstream checkpoints shift together. The rescue is 180 cells wide (previously 176); echoes, falls, gaps and the final fire/cranks are spread along it. Four consecutive causeway stones and three rescue stones each crack independently after 650 ms of contact, requiring continuous passage. The upward lift reuses 5-2's fine wind/snow particle painter with short, thin, upward-flowing trails and gentle lateral drift. Large painted swashes and the older smoke atlas are archived. Reduced-motion mode holds a smaller set still; 5-2 keeps its original direction, density and shape parameters. The ash-road lift and shared movement tuning are unchanged. The 64-cell return region adds a separate broad thermal over a lower hazard bed, reusing the same cloak logic and fine upward particles.

**Orchard streams:** both jumping ditches have a flowing gouache water surface below the banks. The existing water texture drifts horizontally with small highlights, clipped to a gently changing wave contour. World-space phases remain stable as the camera moves; terrain masks the water beneath the soil. The watermill basin shares the painter but retains its independently controlled level. Crests never rise above that level. Pause freezes the clock; reduced motion keeps a static irregular surface. This is presentation only: jumping, void failure, map hashes and continuation stay unchanged.

**Fire:** a clear mouth, warning sparks, full active flame and cooling are distinct states. Only active fire damages. Fit the whole painted flame within its authoritative collision bounds; never crop off its tip to fit an undersized opening.

**Bridges/crumble:** bridges use red-veined obsidian, visible pivots and a linked crank. The mirror has a visible control and projected alignment. Cooling-lava shelves have six painted cracking/collapse frames, driven by shared crumble progress.

## 4. Rescue safety and progression

The initial gate gives a physical barrier during cooperative calibration. It releases shortly after the crossing locks. The animal is faster than the traveller on open ground; echoes, obstacles and correct movement provide the margin. Normal-input traversal and an additional one-second hesitation are regression scenarios; actual phone comfort still needs user testing.

The final approach has a floor-level fire with a full 1.2-second warning and a bounded 10-second burn. The traveller and companions jump onto an upper stone shelf; the animal stays on the lower floor and recoils from the fire. This buys time for calibration, lowering, crossing and raising. The single small shelf that covered the fire mouth is removed; the four-cell upper escape shelf remains. The final flame now occupies a tall 32-by-64 authored region rather than a flattened 64-by-32 region. The shelf moves one cell right and sits 32 units above the floor, separated from the fire by one clear cell; normal jump physics can clear the full flame and land on it. The road extends four cells; 256 units of clear ground separate the shelf end from the lowering activation. Companions finish their descent onto supported ground before waiting. Echo and rockfall positions are separated. The player and both companions must cross. At the far-bank crank, stop, hold neutral, then tilt left to raise the same bridge in reverse. A 128-unit control zone, progress bar, wider neutral tolerance and left-hold hysteresis tolerate normal handheld variation and brief sample gaps. Pausing or sustained input loss still clears the gesture. The same checkpoint codec stores the central safe marker from within this wider station.

- Closing is refused while a protected actor occupies the crossing, including an airborne body over the deck.
- The pursuer is stopped at the left bank from the start of raising, not only after the leaf becomes upright.
- All companions remain on the far bank; the safe exit opens only after closure.
- The same-scene thank-you shot spaces the three characters apart and removes gameplay labels from the closeup.
- Mid-route, open far-bank, closed-before-thanks and completed-thanks saves have authored safe recovery arrangements. No duplicate companions, reopened closed bridge or cinematic damage.
- Pause/background invalidates held reverse input; fresh neutral is required on return. Ordinary previously locked bridges remain locked unless this explicit stage operation releases them.

## 5. Scene presentation

**Cloak gift:** Orren approaches visibly, explains the request and casts. Show the cloak's magic travel and settling onto the traveller. The cloak crop excludes neighboring boots and includes both edges. Hold one frontal cloak frame inside the world, then resume profile movement. There is no separate right-side character card. The round door sits at the far-right endpoint, embedded in a broad grassy mound and stone arch grounded on the high bank, and surrounds the actual exit trigger.

**Thanks:** begin only after the shared crossing is secured. Freeze the threat, walk into clear positions and frame the companions and traveller together. Scripted facing follows the actual movement direction, independently of the player’s last input. A legal skip reaches the same safe saved result. Both companions retain the exact final cinematic positions during gameplay, pause, retry and saved continuation; rendering and recovery share the endpoint calculation.

**Feast:** foreground house, seated hip/chair contact, table, crockery and hands must have consistent depth. After standing, render the traveller in front of the table while walking toward Orren. The brush transfer uses a closeup containing both characters, visible magic and a thin shaft/ferrule/tapered bristles. A remade low feast table retains its natural source aspect ratio, with low dishes that leave the companions visible. Furniture and actor feet meet the visible grass contact line, and a shorter chair supports the seated hip. The brush crop excludes the adjacent cloak fragment without changing the original source pixels. Four new profile poses admire, lift, hold the brush overhead and lower it, with a constant body scale. The camera stays in the scene. Dedicated held-brush profile frames cover the closeup walk, controlled movement in either direction, jump and fall; the brush is part of the hand pose, not a separately offset prop. After the gift, hand control back at a saved safe position with the brush visible; the final round door is the completion trigger.

**Pause and saves:** automatic checkpoint writes and asset/input transitions do not open `Take a breath`. The controller only reconfigures native input/audio on region changes, explicit resume or a microphone-active retry; changing a hint or entering a story no longer tears down the session. Microphone retries still invalidate native queued buffers. True region asset/input loads can still use an internal busy freeze. Sound calibration holds simulation at safe entry and live listening suppresses music and ordinary effects to avoid self-triggering. An optional 140 ms bell announces each unused echo once on approach; it is preloaded before capture and respects effects/volume settings. Its playback and a short acoustic tail discard audio pulses, including delayed copies of the same sequence, while fresh subsequent voice input remains usable. The marker also glows in the world; no right-side Listening chip remains. Explicit Pause or backgrounding still opens the menu and wins over pending activation. Failed saves stay visible and retryable. Only touching the final feast door after the gift completes the stage. All scene skips return control; the post-gift checkpoint restores the brush without repeating the feast or completing early.

## 6. Shared runtime and storage boundaries

Follow [ADR 0005](adr/0005-round-door-shared-runtime.md) and the [reuse audit](SWAYBOUND_CHAPTER_5_REUSE_REPORT.md).

- `LevelSimulation`, `PlayerMovementController` and `MechanismSimulation` remain the authority for player physics, bridges, moving platforms, contact, checkpoints and retry.
- `RoundDoorRun` owns scene timing and stage order. `RoundDoorEncounters`, `CloakGlide` and `RoundDoorRescue` are bounded official-stage encounters, not replacement movement engines.
- M01's bank control is opt-in; default ferry/elevator boarding is unchanged. External acceleration/hazards default to zero/empty. Bridge reversal and story gate commands are explicit calls.
- Reuse `GouacheAssets`, `GouacheTerrain`, prism painting, `CavernCapture`, input aggregation, thumb controls, paper menus, preferences, audio and campaign storage.
- Long official regions reuse the trusted 5-1 validator through an explicit 5-4 factory with an asset-pack check (512×48 cells, 128 entities, 786432 bytes). Following merged PR #80, ordinary public/editor parsing uses a 16384-cell / 524288-byte budget, so the current 180×18 rescue map also fits ordinary parsing. The official entry remains for bounded bundled-stage compatibility; a JSON flag or art pack cannot grant its larger budget to public callers. Existing 5-1/5-2 maps are untouched.
- Encounter metadata is validated and included in the stage content hash. The revised route uses `swaybound-1/round-door-2`. Old route saves are rejected explicitly; unrelated campaign records are preserved.
- Official story actors, rescue choreography, thermals and custom course metadata are not implicitly added to public Web authoring or publication capabilities. Themes change appearance only.
- No rewrite of 5-1/5-2 official maps or story implementations is commissioned. Shared opt-in changes must retain their existing regression coverage.

## 7. Production records and validation

The [production pack](../art/round-door-journey/production/README.md) records original generated masters, exact prompts, references, alpha/anchor measurements, exports and review captures. Use the built-in image tool for pixel generation/editing; preserve originals byte-for-byte. Runtime crops and transforms are declared in manifests. Do not edit source pixels with post-processing scripts.

From the repository root, with Flutter 3.47.2 / Dart 3.13.2 and Node 24.20.0:

```bash
python3 scripts/round-door/measure-art.py --check
npm run check:round-door
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh
```

The isolated debug/profile target is `lib/round_door_main.dart`; it uses separate preview save storage and does not pre-clear the campaign. The normal target remains `lib/main.dart`, with 5-4 unlocked by completion of scenic 5-3 for new saves. Browser inspection can select `?section=0` through `?section=6`; it is not a normal progression shortcut.

For integrated Chapter 5 acceptance, build **`lib/main.dart`**, not the isolated
inspection target:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
```

Home, Chapter 5 selection, the 5-3 unlock and legacy access, shared paper controls/menus, settings,
checkpoint recovery and final-door completion must be checked through this route.
The inspection entry shares `paperTheme()` with the main app but retains separate
saves and diagnostics. See [campaign integration evidence](evidence/2026-10-01-round-door-campaign/README.md).

Automated checks establish deterministic state and rendered composition. They do not establish touch comfort, motion calibration, sustained physical-device performance or visual acceptance. Record those separately in the revision log after actual testing.

Local checked milestones may be committed whenever useful for rollback. **Do not push, open a PR or merge.**
