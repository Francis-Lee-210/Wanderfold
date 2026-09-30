# ADR 0005: Reuse the fixed-step runtime for the round-door journey

Status: accepted for implementation, 2026-10-01, under the user's explicit production request.

Chapter 5-3 needs seven horizontal story regions, periodic fire and one visible pursuer. It must preserve the selected C01-C artwork, native movement and established campaign persistence. No 5-1/5-2 refactor is commissioned.

Use ordinary bounded V2 maps and `LevelSimulation` for movement, one-way collision, Folding Bridge, Prism Bridge, crumbling shelves, checkpoints and retries. Add `flameVent` as a theme-independent fixed-step hazard, shared by native and desktop. Warning and cooling are nonlethal; every reset has a clear arrival interval. Themes change materials only. Publication allowlists remain unchanged.

The official `RoundDoorRun` owns story timing, companion choreography and a deterministic visible Gollum route. Gollum contact enters the existing death/retry lifecycle; camera position never causes a capture. Use the existing hashed section-checkpoint envelope. Stable post-scene marks encode the cloak and aid result; later sections imply those prior accomplishments. Transient magic, input and pursuit clocks restart from their safe entry. Only the final feast/paintbrush scene or its explicit skip completes the stage.

Reuse `GouacheAssets`, `GouacheTerrain`, `paintGouachePrismBridge`, `CavernCapture`, keyboard/touch aggregation, paper HUD/menus, preferences and campaign storage. Load bounded asset sets per region and pause across loads. Actor proportions and renderer animation never change physical movement tuning.

User amendments: start without cloak; Gandalf magically gives it before the portal with a front reveal. After the feast he gives a magic gouache paintbrush and the traveller shows the cloak from the front again. Gollum is approximately traveller-sized. Local milestone commits are allowed after checks; no push to main, PR or merge.
