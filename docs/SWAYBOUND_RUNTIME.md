# Swaybound runtime

## Current implementation boundary

`LevelDocumentV1` loads the historical 32 × 18 room. `LevelGeometry.fromV1` turns its terrain and objects into format-independent geometry. `LevelSimulation` owns fixed-step gameplay state; Flutter, Flame, input adapters and result transport remain outside it. The new `LevelScreen` loads a bundled document into `LevelGame`, while the existing debug screen still uses its original movement-room harness. The campaign runtime also handles V2 mechanisms and transports; their authoring semantics are described in the campaign and sensor guides. Physical sensor acceptance remains separate from deterministic simulation checks.

`swaybound-1` is the initial executable simulation rules identifier. Call `step` exactly once per 1/120-second tick using the default `GameTuning`; presentation will accumulate wall time and consume input edges once. A completed simulation emits one completion event and then stops advancing. This is local gameplay completion, not evidence that any API received a result.

## Coordinates and collision

- Origin is the top-left, positive x rightward and positive y downward. Cells are 32 logical pixels; image size does not change collision.
- A V1 spawn denotes the bottom-centre of its cell. The player centre is 14 pixels above this anchor with default tuning; the collision half-width is 10 pixels. Goal triggers cover their authored cells.
- Solid terrain blocks on every side. Movement sweeps an axis-aligned box across each axis displacement, horizontal first, preventing a fast displacement from skipping an intervening solid tile.
- One-way terrain never blocks horizontal or upward movement. On descent it catches the player only if the previous feet were at or above the surface within 0.01 pixels. The support probe applies the same condition. Walking off still uses existing coyote time; Space remains the only keyboard jump key.
- Directional spikes retain five-pixel side insets. V1 and V2 component definition 1 use the outward half-cell. V2 spike definition 2 fills the complete free-standing cell from tip to base. Both retain the original half-cell interior and ten-pixel protrusion when overlaid on solid terrain. The shared paper renderer follows these exact envelopes.
- Hazard checks occur after fixed-step movement. Current bounded walking/falling displacement is smaller than these hazard regions. Future dash, moving hazards and moving-solid crush require additional sweep/carry handling rather than assuming this implementation covers them.

## Events and lifecycle

Death takes priority over goal or checkpoint on the same tick. Leaving the map horizontally or below its bottom also causes death; jumping above the map does not. Death emits once, freezes movement for 0.35 simulation seconds, and respawns with zero velocity and no buffered input. Attempts start at one and increment when a respawn occurs; deaths and manual retries are distinct.

Touching the goal in midair records arrival and stops horizontal movement, but
does not complete or freeze the simulation. The traveller retains vertical
momentum and settles with normal gravity and collision; new movement, jump and
wind acceleration cannot interrupt this final landing. `awaitingGoalLanding`
exposes that short interval. Only supported ground contact emits the single
completion event, which starts the finish animation, sound and result callback.
Death still takes priority and clears pending arrival; Retry also clears it.
Pause suspends the landing without treating it as a completed run.

Checkpoint geometry is available to future format adapters. Entering a previously unvisited checkpoint records its bottom-centre as the respawn anchor and emits one checkpoint event. Death preserves checkpoint progress. Manual restart clears checkpoints, restores the original spawn and increments attempts; elapsed time and deaths remain cumulative for the current run. Starting a new run constructs a new simulation.

Pause freezes ticks and respawn delay. Clearing input removes buffered jumps and cuts a held rising jump once. The presentation layer must also clear adapter pointer/key state and pending sampled edges on pause/focus loss; the pure simulation cannot release operating-system input by itself.

## Full-screen mobile presentation

`LevelGame` uses the entire canvas with a maximum-size viewport. The 768 × 432
reference view determines a uniform zoom; wider screens reveal more world on the
horizontal axis and taller screens reveal more vertically. Camera following,
bounds, culling and ground continuation all consume the actual visible world
size. Artwork and collision units are never stretched. A short map may end
within the view; its surrounding paper backdrop continues to the screen edge.
The historical debug Movement Test Room keeps its original fixed viewport.

The camera eases with elapsed frame time and retains its position across
same-size `GameWidget` rebuilds, including thumb presses, releases and sensor
state changes. Flame calls `onGameResize` during those rebuilds even when the
canvas dimensions are unchanged. Only initial layout, an actual viewport
resize and an explicit restart may snap the follow position. This preserves
the full-screen field of view without interrupting vertical jump tracking.

Controls and HUD remain inside the device safe area. `ThumbControls` supplies
64/76/88-pixel square keys, a left/right pair at one edge and a separate jump key
at the other, respecting mirrored controls and stored inset/lift preferences.
Its centre is inert. Camera tracking keeps the traveller above the controls,
including raised and large layouts. Settings uses the same component for its
preview. See [preferences](SWAYBOUND_PREFERENCES.md) and the
[local visual checks](evidence/2026-09-14-workshop-and-mobile-layout/README.md).

## Evidence

The mobile test suite reads the exact shared V1 starter and invalid fixtures from `packages/contracts/fixtures/v1`, compares canonical bytes/SHA-256, and checks immutable parsing. Runtime tests replay the starter to one completion, compare repeated deterministic runs, and exercise one-way ascent/landing, swept wall collision, death-before-goal, timed respawn, checkpoint retry and pause. These tests do not constitute simulator UI, physical sensor or complete editor/API-flow evidence.

The new page tests also drive movement intent through the real widget/Flame adapter to completion and retry, verify pause/fresh-input behaviour, keyboard semantics and actual camera displacement. The renderer consumes simulation state only; it cannot award completion. The fixed-step adapter retains pending input edges until consumed and caps a render frame at eight steps. The following camera uses the `Viewfinder.position` setter because its getter returns a copy; tests check actual displacement, not merely that an unchanged camera remains in bounds.

[Simulator screenshots and limits](evidence/2026-09-08-level-page/README.md) record the first integrated iOS run. UI drag delivery is not yet verified; synthetic widget input is a separate evidence category.
