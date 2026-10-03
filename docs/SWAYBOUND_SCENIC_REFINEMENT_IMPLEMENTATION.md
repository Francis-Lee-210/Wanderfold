# Scenic refinement implementation record

Date: 2026-10-02 (Pacific/Auckland). Issue #91.

Source of requirements: [the full scenic refinement specification](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_REFINEMENT_SPEC.md). Work is local on `feat/91-nz-scenic-stage-5-3-round-door-5-4`. No push, pull request or merge is authorized.

## Milestones

- Complete: shared Interact control, no-jump input boundary, natural/repeatable performances, short routes, coherent checkpoint migration.
- Complete: ten expanded wardrobe walk cycles and the complete formal scene-asset set, checked against the accepted references.
- Complete: Waipoua/Te Paki staging and Abel Tasman/Rotorua sequences.
- Implemented and adapter-tested: Napier duet/dance, Queenstown automatic lookout, Milford native tilt rowing. Physical tilt feel and audio balance await device playtesting.
- Complete: Tekapo telescope/meteors followed by explicit church/aurora interaction and a final departure walk; Auckland tower-shaft countdown/fireworks; Sky Tower panorama; short orchard ending.
- Complete: continuous route, save/lifecycle regression, desktop visual inspection, signed integrated iPhone build, overwrite installation and confirmed launch. User playtest and phone performance profiling remain separate.

Each completed and checked milestone receives a local commit. Exact checks, commit IDs, asset provenance, acceptance coverage and remaining device observations will be recorded here as work completes. This progress record is not a declaration of final acceptance.

## Production boundaries

Built-in image generation supplies new raster art. Original generated PNG pixels remain in production masters; atlas regions and contact anchors are metadata. Prompts and reference hashes remain auditable. Accepted concepts are preserved. Retired hill-ending production assets are removed only when their replacement is integrated.

Movement keeps the shared deterministic simulation. Milford reuses the established motion-capture lifecycle. Shorter routes change authored distance, not ordinary walking speed. Only the solitary orchard endpoint completes 5-3; 5-4 identity and saved achievements remain intact.

## Checkpoint A — initial formal art

Accepted: nine six-frame outfit walk atlases (geothermal correction still in progress), an open-ocean surf plate, the Auckland terrace without fireworks, and the matching exterior Sky Tower panorama. All retain the established gouache treatment; references, prompts, original bytes, alpha bounds and contact anchors are recorded. No concept art is removed. These assets are prepared for the next rendering milestone; the old runtime does not use them yet.

Validation: `python3 scripts/scenic/build-art.py --check` passed for 39 original masters and 180 named sprites. Visual inspection checked wardrobe, right-facing hood surfaces, terrace visitors and the absence of a beach in the open-sea plate. Runtime animation and composition are verified in later checkpoints.

## Checkpoint B — complete authored art and audio

The remaining geothermal walking cycle, two distinct piers, continuous forest/geothermal paths, surf wake and board-carry poses, Napier duet/dance poses, Queenstown seated-pointing poses, painted meteor/aurora/firework frames, the watermill-orchard plate and modern tourists are now registered. The orchard terrain uses the exact existing 5-4 grass surface/fill sprites. The old production hill plate and prompt are removed; all accepted concept collections remain intact. The new eight-second accordion/guitar duet and fireworks cue are deterministic original synthesis with their source retained in `scripts/scenic/build-audio.py`.

Checks: `python3 scripts/scenic/build-art.py --check` passed (50 unchanged master images, 232 sprites, prompts, references and transparent atlases); `python3 scripts/scenic/build-audio.py --check` passed (10 regional loops, five effects and the duet); `git diff --check` passed. The final fireworks atlas contains painted light on transparency so the accepted skyline, tower, terrace and bystanders remain fixed throughout the show. Runtime integration and whole-route evidence follow in separate checkpoints.

## Checkpoint C — integrated eleven-scene journey

The shared scene runner and Interact input now drive all eleven short scenes. Ordinary walking speed is unchanged. There is no jump, performance skip, separate boarding button, or exit-interaction button. Forest, geothermal, music and Tekapo moments can repeat after natural completion. Scene-changing terminal performances finish once; only the orchard endpoint clears 5-3.

- Waipoua: low continuous boardwalk, edge-attached plants, visible background drift, two passing kiwi and one seed-garden interaction.
- Te Paki: no added foreground plants; fast sand-ridge descent reveals the sea fully; Interact dismounts at the endpoint.
- Abel Tasman: new barnacled pier and dry entry; automatic open-sea surf shot with painted waves; carry the board to the bench, Interact to put it down, then a short exit walk.
- Rotorua: new continuous walkway and one steam-clearing interaction.
- Napier: actors contact the painted promenade; an eight-second close-up accordion/guitar duet accompanies the protagonist's dance. Pause stops audio, and Continue resumes at the sequence position.
- Queenstown: immediate six-second seated mountain-pointing performance on the background rock, followed by transition.
- Milford: separate clean pier, bench and pre-moored boat; wide mountain framing; native rightward tilt rows to an off-screen exit. Denied/unavailable motion has a labelled arrow fallback; pause/exit stops capture.
- Tekapo: retain telescope and five-second painted meteors; walk briefly to the central church, press Interact for eight-second painted aurora, then walk normally to the far-right endpoint. Arrival alone never starts the aurora.
- Auckland: calm terrace with people retained; ten one-second digits appear directly on the lower Sky Tower shaft; eight seconds of painted fireworks preserve the underlying city composition.
- Sky Tower: one central interaction, no telescope/bench; eleven-second exterior sequence starts close, pans right, then widens to the full harbour panorama before the orchard transition.
- Orchard: watermill-inspired 5-4 opening, exact reused 5-4 grass surface, four modern tourist layers disappearing with maximum forward travel. Reversing direction does not repopulate them. The short route uses ordinary speed and ends alone at the far right.

The old exact scenic content hash can migrate to the same scene's safe entrance. Unknown hashes are rejected; new checkpoints preserve interaction completion and orchard disappearance. Surf restores safely at boarding if unfinished; sandboard/boat checkpoints restore aboard. Pause/lifecycle and asset-load failures cannot commit a half-loaded scene. Opaque covers retain the old scene until the next art is ready. Scenic images decode to at most 1024 px wide without changing production PNG pixels or other chapters' default decode policy.

Validation for this milestone:

```bash
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh node scripts/scenic/build-level.mjs
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/scenic test/campaign
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
git diff --check
```

Results: eleven safe regions and campaign identity generated; 180 focused tests passed; analysis reported no issues; whitespace check passed. The normal continuous controller test traverses actual production assets from forest to orchard with no scene teleporting, completes exactly once, and uses an explicitly synthetic author-input fallback for rowing. The Tekapo regression separately proves retained meteors, explicit church interaction, restored walking and endpoint-only departure. Automated motion tests are not physical sensor evidence.

Local rollback history so far: `5e2691a` prepares initial walk cycles/backgrounds; `5f7d0bf` adds the remaining formal art/audio. The integrated runtime milestone follows those commits; full-suite, visual and device-delivery evidence is recorded separately below when complete.

## Checkpoint D — regression evidence and iPhone delivery

Runtime commit: `949831f`. Full mobile suite: 974 passed, one existing Web-only skip; focused scenic/campaign suite: 180 passed; analysis: no issues. The final continuous recording includes the latest central-church Interact and departure walk. A subsequent test-only addition verifies the native audio wrapper's non-looping duet, seek/resume, cancellation and music settings; all seven audio-backend tests passed without production-code changes.

The signed integrated `lib/main.dart` profile build passed and was installed/launched on the paired iPhone 16 Pro. The newly installed process was confirmed running. Both campaign save slots were byte-identical before and after installation/launch, preserving the user's existing 5-4 progress. No reset, teleport, fabricated completion or save upload was used.

See [the verification record and full route recording](evidence/2026-10-02-scenic-refinement/README.md) for exact commands, scene captures, acceptance coverage and desktop decoded-image measurements. Actual iPhone motion feel, audio balance, full visual acceptance and memory/frame-time profiling remain unverified here; the implementation is ready for the user's device test.

Rollback checkpoints are separate: `5e2691a` for initial art preparation; `5f7d0bf` for the remaining formal assets/audio; `949831f` for the complete playable integration; the following evidence/test commit adds no production changes. The art commits are asset preparation checkpoints, not complete playable refinement releases. Use `949831f` as the first complete refined-runtime baseline, or recover individual asset files from the earlier milestones. All commits remain local; no push, PR or merge was performed.

## Device-feedback correction pass — 2026-10-02

The first device review found regressions that the previous static screenshots did not establish as correct. Waipoua's original growing seedling had been reduced from a 60–110-unit reveal to 24–48 units and obscured by foreground foliage. Rotorua's original nine-second reveal, camera easing and late traveller pose had been shortened/omitted. These were not requested deletions. The correction restores those authored moments, including the original seedling and geothermal bench, while retaining the requested single-hotspot layouts.

Napier's generated performance atlas has irregular row boundaries. Equal quarter-height slicing included adjacent feet/hood fragments. Explicit per-column crop cells now isolate all twelve existing poses without altering the PNG; each role uses its own reference body height. Milford clamps negative rowing intent at both the native adapter and run boundary, starts at the near dock, and pulls back during the first three seconds aboard. Restored boat checkpoints use the established wide framing.

The user's additional feedback restores world-fixed gold interaction markers and an empty sandboard at boarding. The marker positions come from authored interaction/boarding/landing anchors, not the moving protagonist. Tests cover marker stability while approaching, negative native and fallback rowing input, the full nine-second repeatable geothermal moment, and preserved restored boat state.

First correction milestone checks: 26 scenic tests passed; production visual captures checked all four Napier choreography rows, forest growth and Milford near/wide framing; static analysis and the unchanged-master/metadata exporter check passed. Auckland's new three-second fully painted countdown/fireworks and generated transition frames are the next correction milestone, not part of this first claim.

## Painted show and transition correction milestone

Auckland now uses whole gouache city plates for the lower-tower 3/2/1 countdown and a twelve-second sequence: launch, bloom, the original `view-street-v1.png`, a fully expanded local tower-centred climax, its matching afterglow, and calm night. Reflected light is painted into the sky, buildings, terrace and spectators. The initial sky-wide climax was rejected by the user; only its corrected local version and the ending derived from it are registered. Runtime text digits and the transparent fireworks overlay are retired from the scene.

All ten transition themes now use generated opaque four-frame atlases. The wave cover and foam-to-mist reveal reference SC-T01-W. A moving clip boundary and image crossfades reveal the painted content; the prior particle, foam-cutout and repeated-kiwi curtain code is removed. Both sides of each transition decode its atlas, so committing the incoming scene cannot discard the artwork required to finish the reveal. The loading transaction and pause/retry handling remain intact.

Further Milford feedback identified that the previous static near/wide check did not establish proper deck contact. The bench and standing traveller now use the actual deck contact height. A shared mooring coordinate keeps the boat immediately beside the pier before and after boarding. The hull is lowered into the water and its bottom is occluded by the existing painted water. The three-second pullback and rightward-only motion remain intact. Entry, moored, boarded and wide shots were inspected again at the landscape phone viewport.

Checks at this checkpoint: `python3 scripts/scenic/build-art.py --check` passed (67 unchanged masters, 279 named sprites); `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/scenic` passed all 27 tests; `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub` reported no issues; `git diff --check` passed. The new timed regression verifies the complete three-digit countdown, pause freezing, actual inclusion of the original painting, local climax and afterglow, and no early skip on extra Interact presses. Visual tests render every outgoing curtain and the incoming reveal after loading the next region, as well as all fireworks beats. Complete-suite, continuous-video and device delivery results follow separately.

## Correction-pass delivery

Runtime rollback points are `6a5e700` and `35c7a57`. Full mobile regression passed 979 tests with one existing Web-only skip; the scenic suite passed 27; analysis, artwork/audio verification and signed iOS build passed. The complete eleven-scene production-controller recording finishes once at the orchard. The integrated build was installed and launched on the paired iPhone; its process matches the new installation.

The [correction evidence](evidence/2026-10-02-scenic-playtest-fixes/README.md) includes exact commands, the full recording, new show/transition/contact captures, and save boundaries. Both pre-install campaign slots remain backed up and restore correctly to their saved Tekapo region in the new runtime. Post-install continuation records differ and are awaiting user confirmation; cleared records and access flags remain unchanged. No save overwrite or progress teleport was performed. Physical playtest acceptance and phone performance measurements remain open.

## Second presentation-polish pass

Latest scope: implement feedback items 1 and 3–7. Item 2 (slower transitions, frame cropping/aspect ratio and possible independent phone-shaped frames) is discussion only in Codex. The user explicitly deferred item 8 (tourists walking left out of the orchard); the existing NPC behaviour and assets are unchanged. No new generated art is integrated in this pass.

Waipoua’s foreground ferns now keep fixed screen positions while the existing kiwi motion and slight background drift continue. Empty and occupied sandboards use the same 55-unit body reference and tilt. Fixed interaction dots use scene-specific contrasting colours with paired dark/light outlines. Walking frame distance changes from 14 to 24 logical units, reducing frame-change frequency by about 42% without changing movement speed. Tekapo renders gravel as small 3:2 tiles, mirrored at adjoining edges, and seats the telescope/church foundations slightly into that surface. Sky Tower’s first-person exterior composition omits the traveller from its first crossfade frame.

Focused validation: 28 scenic tests passed; analysis reported no issues. The new rendering regression first proves that the normal tower view contains the actor, then confirms that changing actor geometry cannot affect even the first exterior frame. Phone- and tablet-sized visual renders were inspected for ground contact, texture proportions, sandboard size and marker contrast. Transition rendering/timing and the orchard NPC block were compared with the previous commit and are unchanged.

Second-polish delivery: runtime commit `c66cc3a`; 980 full-suite tests passed with one existing Web-only skip, 28 focused scenic tests passed, analysis and signed integrated iOS build/signature checks passed. The paired iPhone installation and new process launch were confirmed. Both campaign save slots were byte-identical before and after this delivery. See [the scoped screenshots and verification record](evidence/2026-10-02-scenic-presentation-polish/README.md). Transition implementation and orchard NPC changes remain deferred exactly as requested.
## Widescreen transition and steam visibility refinement — 2026-10-02

The user approved the previously discussion-only transition proposal. All ten
original atlases are retained, with forty precise source crops independently
outpainted at the left/right edges. The runtime uses separate approximately
2.17:1 frames decoded at 1024 pixels each. Two outpaint candidates with obvious
rectangular joins were replaced before acceptance. Final prompts and reproducible
crop provenance are part of the production pack, with a comparison gallery.

Transitions now last approximately 4.8 seconds: 1.1 cover, 2.6 full-screen
four-frame display, and 1.1 reveal. Every frame has a complete hold. Delayed
loading retains the last opaque frame, and all phases freeze on pause. Other
viewport ratios keep the full undistorted painting over a soft painted surround.
Rotorua uses stronger painted steam, keeps the dense opening, and clears it
gradually during the established nine-second interaction. Its camera emphasis,
late pose, bench and repeatable hotspot remain. Orchard NPC walking remains
explicitly deferred.

A separate English `art/easter-eggs/README.md` helps teammates provide their
own character details and write prompts. It shares the chapter's gouache
medium without imposing the main traveller's identity. No cameo asset or
gameplay placement is invented or integrated.

Focused integration checks passed: 33 scenic tests, static analysis, and the
exporter's 107-master/319-sprite verification. The continuous normal-input
journey reaches all eleven scenes and completes exactly once. Peak decoded
images remain within the existing 48 MiB per-scene budget. The full mobile suite
passed 985 tests with one existing Web-only skip. The signed integrated profile
build was installed and launched on the paired iPhone; both campaign slots were
byte-identical before and after delivery. Local checkpoints are `18895c2` for
the teammate guide and `777a994` for the art/runtime integration. A final export
check also fixed nondeterministic ordering of reused terrain entries; both
manifests retain identical data and now pass under different Python hash seeds.
No push, pull request or merge was performed. See the
[verification record](evidence/2026-10-02-scenic-widescreen/README.md).

## Rotorua steam overlay rollback — 2026-10-02

The visibility correction reused `transition-steam-0` with a soft mask, alpha
fade and slow translation over the geothermal scene. The user rejected that
approach and requested a rollback. Only `_steam` and its call are restored from
the version before `777a994`: the original translucent moving ovals, pool
bubbles and nine-second clearing behaviour return. All independent widescreen
frames, 4.8-second transitions, teammate prompt documentation and unrelated
scene refinements remain unchanged. Orchard NPC walking is still deferred.

Verification: the focused rendering test passed, analysis reported no issues,
and the full mobile suite passed 985 tests with one existing Web-only skip.
See the [rollback evidence](evidence/2026-10-02-scenic-widescreen/README.md#rotorua-only-rollback).
This rollback has not been reinstalled on the iPhone.

## Chapter 5 UI integration — 2026-10-02

The scenic stage was already registered in the official campaign between Alpine
Ascent and Beyond the Round Door. This pass completes its presentation and menu
integration with the other Chapter 5 stages: the shared `LevelHud` remains visible
during performances, `SensorGameplayHint` replaces the separate centred hint,
and the existing `ThumbControls` keeps the single Interact action instead of Jump.
The scenic-only rounded HUD background and standalone cinematic pause button
are removed. Dark scenes use the shared HUD's existing light-text option.

Pause, restart, guide, sensor help, exit and unsaved confirmation use the shared
`LevelMenuPanel`, modal barrier, button styles and navigation conventions.
The pause menu contains Continue/Play again, Restart options, Stage guide,
Settings and Return to journey. Submenus return to pause, including with Escape;
R opens Restart options. Settings returns paused. The guide uses eleven shared
`LevelGuideStep` rows. Completion retains campaign save status and the Next 5-4
action; scene-inspection controls remain absent from the normal campaign.

Return to checkpoint reuses the existing checkpoint codec and safe scene-entry
rules, counts an attempt without a death, and stays paused. It cancels any
uncommitted transition decode and retains the last local marker if the ordinary
world has already crossed its goal. Entire-level restart still returns to
Waipoua. Pending writes disable duplicate menu actions, while the pause control
remains available during an autosave. Save failure keeps the route open; leaving
without saving requires a separate confirmation.

No artwork, scenic choreography, transition timing, stage hash, unlock rule or
save format is changed. The Rotorua overlay rollback remains in place, and the
deferred orchard NPC work remains untouched. See the
[UI and campaign verification](evidence/2026-10-02-scenic-chapter-ui/README.md).

Verification passed: 18 focused scenic tests, five campaign widget tests, 991
full mobile tests with one existing Web-only skip, and static analysis without
issues. The campaign test resumes saved 5-3, triggers its actual completion
callback and opens 5-4 through the shared Next button. Production-widget
screenshots confirm the shared gameplay, pause, guide, restart and completion
presentation. Native build verification is recorded in the linked evidence.
