# ADR 0005: Reuse the fixed-step runtime for the round-door journey

Status: accepted for implementation, 2026-10-01, under the user's explicit production request.

Main integration amendment, 2026-10-01: merged PR #80 supersedes the historical
128×64 public/editor limit below. Ordinary V2 now permits at least 16×12 with
at most 16,384 cells and 524,288 canonical UTF-8 bytes; derived axis guards are
not an independently permitted rectangle. The current 180×18 rescue region
fits this budget and also parses through the ordinary entry point. Preserve the
explicit official callers and their shared validator for bundled-stage identity
and bounded 512×48 / 128-entity / 786,432-byte compatibility. Neither an art pack
nor a JSON flag grants that exception to public callers. See
[ADR 0006](0006-bound-authoring-by-resource-budget.md) for the resource-budget
proposal implemented by #80; its recorded proposed review status is unchanged.
The user's later delivery authorization permits commits and pushes to the
existing feature PR #88; merging that PR into main remains outside this task.

Chapter 5-3 needs bounded horizontal story regions, an additional playable village, environmental encounters and one visible pursuer. The approved playtest feedback supersedes the original seven-region ordering and named cast. Preserve C01-C artwork, native movement and established campaign persistence. No 5-1/5-2 refactor is commissioned.

Use bounded V2-shaped official maps and `LevelSimulation` for movement, one-way collision, Folding Bridge, Prism Bridge, crumbling shelves, checkpoints and retries. Add `flameVent` as a theme-independent fixed-step hazard, shared by native and desktop. Warning and cooling are nonlethal; every reset has a clear arrival interval. Themes change materials only. Publication allowlists remain unchanged.

The official `RoundDoorRun` owns story timing, companion choreography and a deterministic visible cave-animal route. Actor contact enters the existing death/retry lifecycle; camera position never causes capture. Use the existing hashed section-checkpoint envelope. Stable post-scene marks encode the cloak and safe aid result; later sections imply prior accomplishments. Transient magic, input and pursuit clocks restart from their safe entry. The latest user amendment supersedes scene-triggered completion: the feast/paintbrush scene (or its explicit skip) saves the brush and returns control. Only entering the final round door after that gift completes the stage.

Reuse `GouacheAssets`, `GouacheTerrain`, `paintGouachePrismBridge`, `CavernCapture`, keyboard/touch aggregation, paper HUD/menus, preferences and campaign storage. Load bounded asset sets per region. Internal resource/input transitions use a busy freeze without opening the pause menu; explicit pause invalidates pending activation. Actor proportions and renderer animation never change physical movement tuning.

The official stage may opt into a remotely controlled transport, authored external forces and timed hazard bounds. Defaults preserve ordinary V2 behavior, including existing ferry/elevator boarding semantics. Stage encounter metadata belongs to the official stage hash, is validated against its bounded maps and is not implicitly enabled by an art theme or added to public authoring capabilities. M03 uses the shared movement controller's external acceleration and collision; it does not copy slide physics or add an air-jump impulse. M06 reuses AlpineMechanics rockfall.

User amendments: start without cloak; Orren magically gives it before the portal, with one in-scene front pose. After the feast he gives a slender artist paintbrush in a two-character closeup. The original cave animal is approximately traveller-sized and light enough to read against volcanic terrain. The literary wizard/short-folk silhouettes and shared Chapter 5 gouache style remain. Checked local milestones are committed at useful rollback boundaries; no push, PR or merge.

The final route has seven regions including the new orchard. The old separate pursuit region is merged into the aid region. M07/M08 use finite authored actors and one-shot echo detours with ordinary one-way terrain. Explicit protected-body gate/bridge operations extend MechanismSimulation; the default latch semantics remain permanent. A completed aid scene is only a valid save when the far checkpoint and closed crossing agree. Raising blocks the animal at the bank throughout the animation, and original input must rearm after pause.

Latest playtest amendments: keep one input/audio session per region to avoid hint-change stalls. M08 is voice/clap-only through CavernCapture, with no button or keyboard trigger; sound calibration holds the safe entry, denied access pauses visibly, and playback is suppressed while listening. Echo targets lie on the previous bank and reverse the animal continuously. The final protective grate is replaced with an explicitly triggered, warning-first bounded fire and an upper traveller shelf; the animal recoils along its lower route. This is an opt-in FlameMechanics command; ordinary vent cycles and old chapter semantics remain unchanged. Lava maximum reaches all three islands; only the equal-height outer banks remain safe.

Latest input/presentation amendments: share `SoundPulseTrigger` with the headlamp, keeping capture/calibration unchanged. Valid nearby echo onsets cannot be discarded because of animal position; the paired source arms a continuous investigation route. Wider reverse-crank activation uses an explicit, bounded horizontal reach on `captureScenicCheckpoint`; the default reach remains zero and the saved marker is unchanged. Lava starts at the first grounded island landing. Scripted actors face their movement direction; the brush has a four-pose overhead celebration before the walk-to-door handoff. New image sources remain byte-identical and all crop/body-anchor decisions stay in manifests.

Latest route-length amendment (R31–R36): the orchard is 108 cells wide and the rescue region is 176; both stay continuous within the existing seven-region structure. Reuse ADR 0003's bounded official parser implementation via an explicit `officialRoundDoorRegion` / `parseOfficialRoundDoorRegion` entry point checking `round-door-gouache-v1` (512×48 cells, 128 entities, 786432 bytes). This supersedes this ADR's original ordinary-size constraint solely for the official offline stage. Public/editor parsing remains 128×64 and a theme or JSON flag cannot opt in. Existing 5-1 and 5-2 maps are unchanged. One-way stone refuges reuse existing collision; groups of three/four basalt shelves reuse independent cavern cracking timers. The irregular lava ceiling and contact use the same bounded surface strips. Harmless upward wind particles replace the rejected smoke plume; their animation does not alter cloak physics.


Presentation/input amendment (R37–R41): extract Alpine's existing fine wind-particle loop into `paintWindParticles`; Alpine uses unchanged defaults, while 5-3 opts into short upward trails. Ground the orchard's existing one-way terraces with the same soil/rock painter behind foreground deliveries. Replace the isolated threshold door setting with a grounded mound and use hand-held brush animation frames. In response to the requested bell cue, the playback-suppression rule now has one bounded exception: a preloaded 140 ms approach chime on the same recording audio route. Suppress its onset and short acoustic tail, remembering their pulse sequences so late delivery cannot trigger an echo. Music/ordinary effects remain silent during capture; no microphone restart or audio context change occurs at a stone. Mute keeps the in-world glow and voice input available. The right-side Listening overlay is removed. All route geometry, physics, progression and save identities remain unchanged in this amendment.


Readability amendment (R42–R45): the orchard grows from 108 to 124 cells by adding an eight-cell clear checkpoint approach before each delivery lane. Keep delivery lengths, periods, refuge sizes and shared terrain/one-way mechanics. Delete only the single small ledge above the rescue fire mouth; preserve the upper four-cell crossing. M04 and both M07 counterweights now use the same two-state pressure-plate atlas and painter. Increase the four authored 5-3 rockfall speeds from 260 to 300 while retaining 1400 ms warnings and AlpineMechanics' safe-cycle bound. No shared-engine behavior, 5-1/5-2 map, or publication capability change. Regenerated map/stage/campaign hashes use the existing mismatch/restart behavior for older 5-3 checkpoints.
# Owner audio amendment — 4 October 2026

Issue #117's second physical-device feedback supersedes the earlier approach-bell
presentation rule. Echo stones now answer only after a successfully consumed
player pulse, with a two-second original melodic phrase. Mere proximity stays
silent. The player is preloaded before capture, uses the existing `playAndRecord`
route, and never restarts the microphone. A 2.4-second output/tail guard rejects
self-generated pulse sequences while preserving motion. Pause/death cancels the
phrase. Continuous rescue background music remains suppressed; mechanism locks
and jumps are silent. Lantern Feast uses the existing 5-3 orchard soundtrack.


Ordinary-map amendment, 2026-10-04: the approved [shared-mechanism extension](0004-alpine-ascent-and-reusable-themes.md#2026-10-04-ordinary-shared-mechanism-amendment)
explicitly expands Round Door authoring/execution to gate, railPlatform,
windField, stabilityBridge, resonanceSwitch and rhythmLock across pastoral and
volcanic scenes. The existing gate crops are reused. New ordinary-map rendering
and station previews use thematic wood/basalt roles and live mechanism state;
the official `RoundDoorRun` path and story identity retain their own painter.
This supersedes earlier unchanged-publication-allowlist statements solely for
these ordinary component combinations, under the existing snapshot protocols.

## Ordinary universal traversal amendment — 4 October 2026

The approved [universal traversal amendment](0004-alpine-ascent-and-reusable-themes.md#2026-10-04-universal-traversal-amendment)
adds flame vents, versioned directional slide reaches, compass bridges,
dangerous fall reaches, tilt elevators and all four spike orientations to both
ordinary Round Door scenes, for a 22-kind authoring/execution union. Existing
shared mechanisms and their versions remain supported. These authored entities
run through `LevelSimulation`; the theme supplies appearance only. No ordinary
map invokes `RoundDoorRun`, acquires the cloak, starts a story encounter or
inherits official lava/animal controllers.

New slides default to V2 Both; legacy V1 slides keep their exact speed-only
parameters and original rightward rules. Only the selected, undoable upgrade
adds V2 Right. Fixed snapshots, import/open/recovery/restore/theme operations
and official stage recipes preserve their existing component versions and
hashes. Runtime crouch/drive/ownership is transient and is not checkpoint or
publication data. Fall checks use the actual collision body, so crouching does
not enlarge a dangerous reach.

The existing playtest/publication/report protocols and pack identity remain
unchanged. Release matching Web/Mobile code and atlases before enabling these
ordinary combinations in the production API. Automated local verification does
not establish physical phone sensing, public deployment or owner acceptance.

## Ordinary universal ferry amendment — 4 October 2026

Issue #140 extends both ordinary scenes to `ferryPlatform` V1/V2, producing a
23-kind authoring union and explicit matching API/Dart runtime profiles.
Pastoral oak/limestone and volcanic dark timber/basalt ferry parts use the
ordinary shared painter, endpoint docks and authoritative transport state.
The full-bounds slide-flow/fall-dust presentation follows the
[shared amendment](0004-alpine-ascent-and-reusable-themes.md#2026-10-04-universal-transport-and-reach-presentation-amendment).
Official story controllers, encounter identity and transport rules retain
their existing scope.
