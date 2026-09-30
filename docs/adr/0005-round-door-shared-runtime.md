# ADR 0005: Reuse the fixed-step runtime for the round-door journey

Status: accepted for implementation, 2026-10-01, under the user's explicit production request.

Chapter 5-3 needs bounded horizontal story regions, an additional playable village, environmental encounters and one visible pursuer. The approved playtest feedback supersedes the original seven-region ordering and named cast. Preserve C01-C artwork, native movement and established campaign persistence. No 5-1/5-2 refactor is commissioned.

Use ordinary bounded V2 maps and `LevelSimulation` for movement, one-way collision, Folding Bridge, Prism Bridge, crumbling shelves, checkpoints and retries. Add `flameVent` as a theme-independent fixed-step hazard, shared by native and desktop. Warning and cooling are nonlethal; every reset has a clear arrival interval. Themes change materials only. Publication allowlists remain unchanged.

The official `RoundDoorRun` owns story timing, companion choreography and a deterministic visible cave-animal route. Actor contact enters the existing death/retry lifecycle; camera position never causes capture. Use the existing hashed section-checkpoint envelope. Stable post-scene marks encode the cloak and safe aid result; later sections imply prior accomplishments. Transient magic, input and pursuit clocks restart from their safe entry. Only the final feast/paintbrush scene or its explicit skip completes the stage.

Reuse `GouacheAssets`, `GouacheTerrain`, `paintGouachePrismBridge`, `CavernCapture`, keyboard/touch aggregation, paper HUD/menus, preferences and campaign storage. Load bounded asset sets per region. Internal resource/input transitions use a busy freeze without opening the pause menu; explicit pause invalidates pending activation. Actor proportions and renderer animation never change physical movement tuning.

The official stage may opt into a remotely controlled transport, authored external forces and timed hazard bounds. Defaults preserve ordinary V2 behavior, including existing ferry/elevator boarding semantics. Stage encounter metadata belongs to the official stage hash, is validated against its bounded maps and is not implicitly enabled by an art theme or added to public authoring capabilities. M03 uses the shared movement controller's external acceleration and collision; it does not copy slide physics or add an air-jump impulse. M06 reuses AlpineMechanics rockfall.

User amendments: start without cloak; Orren magically gives it before the portal, with one in-scene front pose. After the feast he gives a slender artist paintbrush in a two-character closeup. The original cave animal is approximately traveller-sized and light enough to read against volcanic terrain. The literary wizard/short-folk silhouettes and shared Chapter 5 gouache style remain. Checked local milestones are committed at useful rollback boundaries; no push, PR or merge.
