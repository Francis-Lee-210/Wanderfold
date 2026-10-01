# Chapter 5 code reuse audit

Inspected on 2026-10-01 in `feat/66-hobbiton-mordor-journey-stage-5-3`. This is a source audit of the current checkout, not a percentage estimate or a proposal to rewrite accepted stages.

## Finding

**5-1 and 5-2 already share their core runtime and several production modules. 5-3 extends those same modules.** The three stages have separate story orchestration and painters because their ferry, mountain and round-door sequences differ. They are not three independent movement or mechanism engines.

| Responsibility | Verified reuse | Source evidence |
| --- | --- | --- |
| Movement, collision, bridges, retry | All stage runs construct `LevelSimulation.fromV2`; use the same movement tuning and `MechanismSimulation` | `apps/mobile/lib/gameplay/glowworm/sectioned_run.dart`, `alpine/alpine_run.dart`, `round_door/round_door_run.dart`, `world/level_simulation.dart` |
| Asset decoding and lifetime | Alpine directly imports 5-1's `GouacheAssets`; round-door does the same, loading only assets needed by the current region | `gameplay/glowworm/gouache_assets.dart`, `alpine/alpine_controller.dart`, `round_door/round_door_controller.dart` |
| Ground and slopes | Alpine directly uses 5-1's `GouacheTerrain` and `TerrainLayout`; round-door uses `GouacheTerrain` with a new manifest | `gameplay/glowworm/gouache_terrain.dart`, `glowworm/terrain_layout.dart`, `alpine/alpine_scene.dart`, `round_door/round_door_scene.dart` |
| Mirror bridge presentation | Alpine and round-door import `paintGouachePrismBridge` from the glowworm module | `gameplay/glowworm/gouache_prism_bridge.dart` |
| Native capture and calibration | Alpine and round-door use 5-1's `CavernCapture` and underlying `SensorSession` | The three stage controllers and `gameplay/glowworm/cavern_capture.dart` |
| Input and settings | Shared keyboard/touch adapters, input aggregation, thumb controls, preferences, HUD, menus and hint widget | Imports in `glowworm/glowworm_page.dart`, `alpine/alpine_page.dart`, `round_door/round_door_page.dart` |
| Progress and persistence | Same campaign controller/storage, input usage, completion records and section checkpoint codec | `campaign/`, `gameplay/run_completion.dart`, `world/level_checkpoint.dart` |
| Desktop playtest | Browser invokes the production Dart `LevelSimulation`; new fire phase/bounds are serialized from it | `apps/web/desktop-runtime/engine.dart` |
| Web terrain | Existing `drawGouacheTerrain` serves glowworm, alpine and round-door pack adapters | `apps/web/src/art/gouache-terrain.ts`, `round-door-pack.ts` |

Paths in the table are relative to `apps/mobile/lib/` unless a full repository prefix is shown.

## What remains separate

`SectionedRun`, `AlpineRun` and `RoundDoorRun` own different scene states, section transitions and stable narrative marks. Their controller and page classes repeat some lifecycle glue: fixed-step ticking, pause/resume, save serialization, menu selection and diagnostic sampling. Their painters own stage-specific camera composition and actor choreography. This is real duplication at the orchestration layer, even though the underlying runtime, controls and art utilities are reused.

A future scoped refactor could move the common stage shell and diagnostics into a neutral `gameplay/stages/` module, and move currently shared gouache utilities out of the `glowworm/` directory. Such a refactor needs contract tests around all three lifecycle models. It was **not performed** during this delivery, as requested.

## 5-3 additions and boundaries

- `FlameMechanics` is an additive common-runtime hazard with deterministic phases, contact bounds and a clear retry interval. Native paper and Web renderers have a fallback so changing a workshop theme cannot hide active fire.
- `CavePursuit` is an official-stage actor simulation read by its painter; it does not replace player physics or use camera position for defeat.
- `captureScenicCheckpoint` captures an occupied authored checkpoint without advancing a paused world; the existing checkpoint codec remains authoritative.
- After R31/R34, the rescue map reused the existing 5-1 bounded official validator through an explicit 5-3 factory and asset-pack check. Following merged PR #80, ordinary V2 uses a 16384-cell / 524288-byte budget; the current 180×18 rescue map fits it. The shared official validator remains bounded at 512×48 / 128 entities / 786432 bytes, and neither a theme nor a JSON flag grants that budget to public callers. ADR 0005 records the integration amendment.
- Workshop exports include generic materials, traveller and fire. Orren, Brin, Tavi, the cave animal, official background plates and narrative portals stay outside that export. Theme selection creates no actors or hazards.
- Public/API capability allowlists are unchanged. Editor validity is not publication or device-support authorization.

No 5-1 or 5-2 official map, native stage implementation, production art, route tuning or saved identity was rewritten. The two existing Web theme renderers receive only the shared additive fire painting call for user-authored maps; their original stages contain no such entity. Existing catalogue and campaign tests were updated for the explicit new type and eighteenth story stage while retaining legacy identity assertions.

## Approved feedback implementation addendum

M01 opts into bank-controlled transport while old maps retain boarding. M03 passes explicit vertical acceleration to the same movement controller; its glide state does not copy the slide collider. M04 extends shared vent timing, M05 passes timed lava bounds to shared contact handling, and M06 directly reuses AlpineMechanics rockfall. M07/M08 add finite official-stage companion/animal routes and call explicit gate/bridge operations on MechanismSimulation. Ordinary latched bridges never reverse without that call. The shared engine receives delivery/tide/animal bodies before checkpoint/goal handling; no second damage lifecycle is introduced.

CavernCapture adds an optional tilt-Y configuration for the watermill with unchanged defaults. No 5-1/5-2 route, art or story was refactored. Their full test suite remains part of the regression commands in the 5-3 revision log.


## R37–R41 presentation reuse

`paintWindParticles` now contains the existing Alpine fine wind/snow loop. Alpine calls it with the same parameters and 5-3 selects a smaller upward variant; Alpine weather bands, maps, tuning and story are unchanged. Orchard refuge supports use `GouacheTerrain.paintFill` and its ordinary exposed-edge rendering rather than new terrain art or a separate collision system. Profile brush frames and the threshold mound are specific to 5-3. The optional approach bell reuses audioplayers and the existing recording route, with a controller-side self-pulse guard; M08 still shares `SoundPulseTrigger` and capture with 5-2. The full Mobile regression suite covers these shared changes.


R42–R45: both NPC counterweights and the ash-road pressure transfer now call one `_pressurePlate` painter with the same two-state production atlas. Existing occupancy/pressure rules still own activation; the art does not create a new mechanism type. Faster 5-3 rockfalls change only authored speeds; all four continue to use AlpineMechanics, and 5-2 parameters are untouched. Longer orchard approaches and removal of the single fire-covering ledge are ordinary map edits with the existing content-hash boundary.
