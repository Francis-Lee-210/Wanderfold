# V2 deterministic gameplay runtime

## Current boundary

The pure Dart runtime now parses V2 maps and simulates the catalogue's static objects, moving mechanisms and processed-sensor stations. `LevelSimulation.fromV2` composes static geometry, mechanism collision, player movement and room lifecycle. It rejects incomplete playable documents. V1 simulation and its keyboard/touch contracts remain intact.

The **Built-in workshop sample** entrance opens the fixed `assets/levels/workshop-trial.v2.json` bundled with the app. It retains the original browser-exported integration room. **Enter workshop playtest** opens a saved Web-editor snapshot through its QR code, test code or Swaybound link. `LevelGame.v2` connects the same simulation to the sixteen story stages, four independent labs and verified workshop snapshots. Native sensor adapters are selected through paused safe stations; temporary playtest completion uses the result queue and local API. The original V1 entrance remains available. See [current campaign evidence](evidence/2026-09-09-campaign/README.md) and [station operation](SWAYBOUND_STATIONS_AND_REPLAY.md). Physical acquisition and device performance remain separate acceptance work.

## Shared document identity

The TypeScript catalogue generator now emits `apps/mobile/lib/levels/generated/component_catalogue_data.dart`. This compiled JSON metadata is generated from the same channel/component declarations used by the editor, including ranges, allowed footprints, parameters, ports and format bounds. `--check` compares its tracked contents without regenerating them during tests. Never edit the generated Dart file manually.

`LevelDocumentV2.parse` checks exact keys, bounded sizes, integer fields, parameter types, footprints, terrain occupancy, activation rectangles, tracks, channels, references and the acyclic signal graph. Its default is playable mode; `playable: false` is only for validating authoring drafts. Validated data is detached and recursively immutable. The typed model's canonical bytes and SHA-256 match the shared TypeScript catalogue and the actual browser-exported map.

`canonicalLevelJson` orders keys by UTF-16 code units and normalizes integer-valued numbers. Valid Swaybound documents contain only bounded integers. This is not a general implementation of ECMAScript floating-point serialization. Shared vectors cover Unicode, astral key ordering, control characters and negative zero. Unsupported JSON objects, nonfinite values, unpaired surrogates, cycles and excessive nesting are rejected before document traversal.

## World input clock and lifecycle

`PlayerInputFrame` remains the traveller's movement/jump intent. Its sibling `WorldInputFrame` contains only processed channel values and provenance. A `WorldSample` carries normalized value, simulation tick, pulse sequence, quality, confidence, saturation, readiness and origin (`native`, `equivalent`, `replay`, `synthetic`). Raw audio/video and physical location coordinates do not belong in these frames.

Input adapters must map their timestamps to the simulation clock and provide current samples. At the standard 120 Hz, a reading older than 60 ticks (0.5 seconds) is stale. Future, missing, denied, calibrating, unreliable and zero-quality samples are unusable. A mechanism additionally requires the traveller inside its activation rectangle and its enabled input to be true. Per-mechanism quality/confidence/saturation gates may be stricter.

Continuous inputs are sampled once per fixed step. Pulses use monotonically increasing sequence numbers and are consumed once by each bound consumer, allowing broadcast without repeated activation. Consumers observe sequence changes even while outside their area or disabled, so entering later cannot replay an old pulse. Native/equivalent adapters must send a fresh zero-valued heartbeat for pulse channels when there is no pulse; a stale channel is not a valid rhythm stream.

Pause freezes room and mechanism advancement. Input clearing raises a minimum acceptable sample tick. Respawn advances room time while mechanism state is frozen; restoring a checkpoint raises this barrier through the **end** of respawn. Pulses produced during death cannot fire after respawn. Reset/restoration never lowers an already established input barrier.

## Signal ordering and station rules

Each step evaluates a stable topological order, using ASCII entity identifiers for independent ties. Outputs are cleared and recomputed before downstream receivers run, so enabled/open signals propagate in the same step. No scripts or expressions are evaluated from map data.

| Component | Implemented behaviour |
| --- | --- |
| Traveller start / exit / rest lantern | Foot-centre spawn anchor, single completion, checkpoint respawn |
| Four spike directions | Definition 1 preserves V1 half-cell regions; definition 2 fills free-standing cells. Both retain side insets and outward extension from solid terrain |
| Paper gate | Unlinked gate retains its open state. A linked held `open` is the current baseline; a simultaneous `toggle` pulse flips that baseline once. Closure waits while overlapping the traveller |
| Tilt rail | Signed tilt drives clamped distance along its authored horizontal track at configured maximum speed |
| Pressure island | Signed `(pressure − ballast)` drives its authored vertical track; this is processed input, not a promise of physical centimetre-scale altimetry |
| Folded wind | Enabled, usable tilt or audio input applies configured horizontal force or upward-positive vertical assistance inside the field. Combined acceleration is bounded to ±1200 logical px/s² per axis |
| Folding bridge | `tiltX` continuously lowers a hinged board toward its authored direction; half-second full-travel rate limit, then configured alignment dwell locks it permanently. Only a clear, locked horizontal board has solid collision |
| Steady light bridge | Charge above threshold, tolerate configured wobble grace, then expose a temporary one-way surface for the hold duration. Materialization waits until the traveller is clear |
| Resonance stone | One motion pulse, per-consumer sequence handling and cooldown; outputs a one-step pulse |
| Prism wheel | Relative rotation target/tolerance dwell, optional latch |
| Compass windmill | Circular heading target/tolerance, minimum quality, dwell and latch |
| Echo bellows | Relative sound threshold and charge duration, optional latch |
| Quiet crystal | Usable relative sound at or below the entry threshold begins charging; threshold plus hysteresis is tolerated during charging. Higher or unusable input resets unfinished dwell; optional latch preserves completion |
| Rhythm lock | Distinct beat count, interval/tolerance, timeout reset and optional latch |
| Pitch bloom | Target/tolerance plus confidence gate, dwell and latch |
| Ambient light bloom | High-light entry threshold, lower exit hysteresis, dwell and latch; remains distinct from camera brightness |
| Uncover ward | A proximity-release pulse grants timed hazard shielding; falling outside the map still causes death |
| Region constellation | Uses the authored default seed visually until a usable derived region sample selects a seed and activates its output |

Disabling a mechanism clears transient charge, beat and hysteresis state and removes its output; latched completion is retained for re-enabling. Timed durations count down on normal game steps. Missing sensor input does not invent motion. Completed latches remain useful after the traveller leaves a station.

## Moving collision and checkpoints

Dynamic platforms have a 12-pixel-thick collision body within their grid footprint. Their position changes continuously; the saved grid anchor and track remain immutable. Gate collision uses the full authored rectangle. Light bridges only support downward landing and do not become side/ceiling walls.

A rider is identified by foot contact with the old platform top. Carrying translates the traveller before its own movement step. Proposed platform and rider displacements are swept against static terrain and other dynamic solids. A platform stops if it would push a non-rider or carry its rider into an obstacle. This initial rules version prevents crushing instead of killing or embedding the player. Gate closing and bridge materialization also avoid creating collision inside the traveller.

Checkpoints capture mechanism positions, latch/progress/timer state and the traveller's respawn anchor. Death and a voluntary **Return to checkpoint** restore that captured state; **Restart entire level** resets the room and mechanisms to their initial state. Voluntary return retains visited checkpoints and elapsed run time, counts another attempt without adding a death, and preserves the caller’s pause state. It has no effect before a checkpoint or after completion. Death still takes priority over checkpoint/goal contact in the same tick. Input sequence/time barriers prevent stale actions after restoration. Official campaign play can also serialize the captured checkpoint world and cumulative run statistics. Cold restoration validates the exact map hash and checkpoint rules, starts paused, and clears live input/sequence state before new acquisition. Workshop/public sessions do not use campaign continuation storage.

The additive `foldingBridge` definition does not change `stabilityBridge` or old
snapshot/replay semantics. Its x/y/width define the final horizontal span; right
folds from the left hinge and left folds from the right. Validators reserve the
empty rectangle above the span for its full upward sweep. `target` defaults to
650, `tolerance` to 100 and `dwellMs` to 500. The directed tilt must reach
`target - tolerance` to finish lowering; stronger tilt still closes the clasp.
The station's gold target area includes that entire range through full tilt.
Missing, opposite or insufficient input clears unfinished alignment; after
locking, input release leaves a 12-pixel solid board.
Checkpoint restoration saves its state and a full restart resets it. `MechanismView`
exposes the actual signed `inputValue`, `foldProgress`, `locked`, `materialized`,
remaining time and rhythm beat age for presentation. `MechanismStation.preview`
is the authoritative fork for read-only station rendering, including linked gates.

## Evidence and modification points

The Dart suite consumes every shared valid/invalid component fixture, shared mutation and canonical vector. Separate simulation tests exercise thresholds, signal precedence, broadcast/cooldown, quality gates, rhythm timing, bridge timing, wind-assisted jumping, continuous platform carry/stop, shielding, checkpoint restoration and pause/respawn input barriers.

The exact editor-authored artifact `docs/evidence/2026-09-08-editor/authored-map.v2.json` retains canonical hash `552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645` in Dart and completes deterministically in `LevelSimulation`. This map has a traversable floor and does not exercise every mechanism; dedicated synthetic fixtures test those behaviours separately. Neither result proves the required end-to-end API/simulator/result journey.

Change authoring metadata in `packages/contracts/src/catalogue.ts` and explicitly regenerate fixtures/compiled metadata. Change validation structure in both TS and Dart, extending shared fixtures. Input adapters target `WorldInputFrame`; they do not mutate player intent or mechanism state. Gameplay changes belong in `MechanismSimulation` and the collision/movement modules. Presentation reads immutable `MechanismView` objects and owns rendering/widgets. Keep publication support separate until the matching renderer/assets, controls and playable examples are delivered.

## Mobile presentation and equivalent input

`LevelGame` has separate V1 and V2 constructors. `contentHash` exposes the loaded identity without callers assuming a schema version. `LevelScreen.v2` accepts an already validated immutable document; campaign and snapshot transport reuse this entrance without duplicating gameplay. The debug integration-room asset is byte-identical to `docs/evidence/2026-09-08-editor/authored-map.v2.json`; the campaign has its own ordinary V2 exports and manifest.

`EquivalentWorldInput` is an independent adapter alongside keyboard/touch player input. Sources are restricted to the loaded map. Channels start disabled; sliders hold an explicit virtual value, pulse buttons enqueue one event per fixed tick and send zero-valued heartbeats between events. Sequence numbers remain monotonic through input clearing. The adapter samples UI state each fixed tick and tags it `equivalent`; do not reuse this clock strategy to relabel stale hardware readings as fresh.

`EquivalentControls` owns only its expanded/selected presentation state. Multiple source controls can remain enabled after selecting another. Collapsing the panel preserves enabled held values. **Stop equivalent input** clears all channels and values; pause, focus loss, death and retry also clear input. Values are normalized according to the shared catalogue. Permission prompts, calibration and native hardware streams are not implemented by this widget.

`LevelPaperScene` owns tile/decorative culling, landscape and traveller rendering; `paper_mechanisms.dart` reads immutable mechanism views for dynamic positions, gate opening, bridge materialization, activity/progress and block feedback. Activation corners and platform tracks come from authored geometry. Both clients use the shared Paper Theatre production pack, including directional spikes and a seed-derived constellation. The [bounded local visual gate](../art/paper-theatre/README.md#acceptance-status) passed; physical readability and phone performance remain unverified.

The following camera accounts for the bottom control surface and physical safe area. Flame `size` is the virtual viewport; use `canvasSize` for Flutter pixels when converting overlay height through fixed-resolution scaling/letterboxing. Collision bounds remain unchanged; extra camera space below the map avoids hiding the traveller under the controls.

Pause offers optional **Tap to hold controls**, off by default. Each direction/jump button toggles its held pointer intent; switching direction releases the other direction. The same touch adapter produces movement frames, and pause/background/death/retry/completion clear held intents. Semantics explicitly marks these toggle controls enabled on iOS. Keyboard remains A/D/arrows for movement and Space only for jump.

Camera colour and brightness mechanisms were retired on 2026-10-02. Their
contract identifiers remain for reading older documents; simulation explicitly
rejects them and their channels. Runtime mechanics, input collection and previews
are removed. QR playtest scanning remains independent. See [current retirement
evidence](evidence/2026-10-02-campus-comic-review/README.md).
