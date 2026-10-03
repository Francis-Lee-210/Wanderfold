# Fixed-tick run replays

A run replay supplies movement intentions and derived world inputs to the normal
V2 simulation, starting from its authored spawn. It cannot set a position, restore
a world snapshot, choose an API destination or manufacture a completion. The
normal goal collision, result queue and local API remain responsible for a pass.

## Use in the local workshop

### First demonstration: Firstlight Quay

1. Start the database, API, mail viewer and Web using the
   [local service guide](SWAYBOUND_LOCAL_BACKEND.md). Open
   `http://127.0.0.1:5173/`, register a fictional local account, follow its
   captured verification email and sign in.
2. Choose **My stages → Create stage** and open that project. Import
   [`firstlight-quay.v2.json`](../apps/mobile/assets/levels/firstlight-quay.v2.json),
   then **Save to database**. Leave its title and content unchanged for this demo.
3. Open **Playtest & results**, create a playtest, and note its saved revision,
   PIN and content hash. The expected map hash is
   `56d1b7602f05363a59c8d383f3a59811f27ceb2ebd0d897d5b9c200090e1ac7b`.
4. In the iOS simulator debug app, choose **Enter workshop playtest**, enter that
   PIN and **Load playtest**. Verify the same revision/hash. Android additionally
   needs the [explicit emulator port mapping](SWAYBOUND_ANDROID_LOCAL.md#verify-target-install-and-connect).
5. Choose **Replay this snapshot → Load matching example**, review the validated
   clip, then **Play replay from start**. The bundled source is
   [`firstlight-quay.json`](../apps/mobile/assets/replays/firstlight-quay.json).
   Playback begins at the authored spawn and reaches the goal through normal
   movement; opening or validating the clip alone produces no completion.
6. Wait for **Light restored** and **Received by the local workshop**. Refresh the
   Web results and match the saved revision/hash and **Run replay** provenance.
   Do not substitute a new playtest when retrying delivery of this result.

This is a simulator/local-service demonstration. A physical phone's
`127.0.0.1` refers to that phone, so it cannot use the Mac API through these
instructions; phone-to-Mac connectivity requires a separately configured and
verified local connection. The bundled official journey works offline.

### Other saved maps

1. Save the map in the editor and create a playtest.
2. In the mobile debug app, enter that PIN and load the verified snapshot.
3. Choose **Replay this snapshot**, paste the matching clip and select
   **Validate run replay**, or choose **Load matching example** when available. Validation does not start playback or submit a report.
4. Review the tick count and duration, then select **Play replay from start**.
5. Reaching the exit and landing displays **Light restored** and queues the result for
   this snapshot. The workshop labels movement **Run replay**; any derived world
   samples also retain `replay` provenance.

The run has no live touch, keyboard movement or sensor-station controls. Pausing
and leaving remain available. Input exhaustion before the exit pauses the room
and produces no pass; return to the playtest to load another clip. In-place
restart is disabled because a clip is indexed from the start of a fresh run.
If the final recorded input already touched the exit in midair, ordinary
gravity/collision continues with empty input until landing or death. The finish
animation and completion callback still require a supported landing. This does
not extend an exhausted clip that has not reached the exit or invent new input.
Device interruptions can clear held gameplay state: use a fresh, uninterrupted
playback when comparing deterministic results. This is a local debugging format,
not a hardware recording or an anti-cheat proof.

The debug page includes examples for the exact Firstlight, Sway and Prism campaign
snapshots, plus the preserved Firstlight/Prism snapshots with definition-1 spikes.
Current Sway uses `sway-channel.json` (734 ticks, five input steps): board the
ferry, centre the input, ride to the far berth and walk off. Current Folding Crossing uses `prism-crossing-folding-cleanup.json` (723 ticks, seven
input steps), bound to its decoration-cleaned map. The input steps are unchanged.
`prism-crossing-folding-shore.json` retains its original hash and marked-shore
snapshot in `test/fixtures/prism-crossing-folding-before-cleanup.json`; historical
replays and immutable snapshots are not rewritten. The original
`prism-crossing-folding.json` remains unchanged, with its original map preserved
in `test/fixtures/prism-crossing-folding-before-shore.json`.
`prism-crossing.json` and `prism-crossing-v2.json` remain unchanged
and bound to their historical Prism maps, preserved in the matching
`test/fixtures/prism-crossing-approved-v1.json` and `-v2.json` fixtures. Current Firstlight uses `firstlight-quay.json` and
its original clip remains in `firstlight-quay-legacy.json`. Loading one fills the
same text field and runs the same validator, then waits for **Play replay from
start**. A hash without an explicitly matching clip has no example.
This is useful for repeatable simulator checks where clipboard bridging is
unavailable; it is separate evidence from manually pasting JSON.

## Format and limits

`RunReplay.parse(text, level: document)` validates the entire bounded clip before
the game sees it. `frame(oneBasedTick)` is immutable and repeatable, so rendering
the same tick twice never consumes an edge or pulse. Flame requests a frame
inside each fixed simulation step, independently of display frame rate.

```json
{
  "schemaVersion": 1,
  "contentHash": "the exact 64-character map hash",
  "rulesVersion": "swaybound-1.station-1",
  "tickHz": 120,
  "steps": [
    {"ticks": 120, "horizontal": 1, "jump": false, "world": {}},
    {"ticks": 30, "horizontal": 1, "jump": true, "world": {}}
  ]
}
```

The example illustrates the structure; replace its hash with the verified
snapshot's hash. Maximum UTF-8 payload is 512 KiB, with 1–4096 steps and at most
72,000 ticks (ten minutes). `horizontal` is integer -1, 0 or 1; `jump` is a held
boolean, from which the adapter derives rising and falling edges. Each step's
`ticks` is a positive integer. Unknown fields and versions fail validation.

`world` maps catalogue channel-source names to normalized integer values. Only
sources used by this map are accepted, within their catalogue ranges. Omitted
channels are disabled; explicit zero is a fresh zero-valued sample. An active
pulse must occupy exactly one tick. Samples use the current simulation tick as
their sequence and always have replay origin. Clips contain no raw microphone,
camera or location data, readiness metadata or captured native provenance.

Schema 2 adds `worldTargets` to every step, with exactly the same source keys as
`world`. Each value is an entity ID that exists in the verified map and binds a
channel of that source. Playback restores that source-to-entity address rather
than broadcasting it. Empty input uses both `world: {}` and `worldTargets: {}`.
For example, a horizontal version-2 wind bound to `tiltX` can use:

```json
{"ticks": 120, "horizontal": 1, "jump": true, "world": {"tiltX": -700}, "worldTargets": {"tiltX": "wind-left"}}
```

Set the root `schemaVersion` to 2 and retain the exact snapshot hash, tick rate,
limits and rules version. A missing/extra target, unknown entity or mismatched
source fails validation. Schema 1 keeps the previous unaddressed interpretation
and its existing strict step fields. This parser expansion adds no recording UI;
station replay and checkpoint formats remain unchanged.

**Paused station transactions are not part of this format.** Station preview,
confirmation and replay have their own [normalized clip format](SWAYBOUND_STATIONS_AND_REPLAY.md).
The formats are deliberately rejected by one another's parsers. The current
ferries and elevators respond during ordinary play, so boarding, fresh neutral
input, travel and docking can use this run-input format. Playback still requires
a rider and obeys the moving activation area; it cannot bypass the carrier's
neutral-grip or docking rules. An ordinary clip does not record a paused station
preview, confirmation or its retained result.

## Reproduce the route fixtures

From `apps/mobile`, using the repository's Flutter 3.47.2 / Dart 3.13.2 toolchain:

```sh
dart run tool/record_route_replays.dart --check
flutter test --no-pub test/gameplay/input/run_replay_test.dart test/playtests/playtest_page_test.dart
```

Omit `--check` to deliberately regenerate `assets/replays/*.json` after
reviewing a map/rule change. The tool walks and jumps using intentions, checks
for a real zero-death completion, then runs the serialized clip through a fresh
simulation and compares the end state. It changes no terrain or physics. The
Firstlight fixture traverses the block, ledges, spike and gap. Sway walks onto the
ferry, sends fresh neutral input before departure, rides using derived tilt and
walks off after the far berth catches it. The second route exercises world input
during play with the activation area moving with the deck.

Tests mount the actual Flame level page at 30, 60 and 144 render frames per second,
inject conflicting live keyboard input, and check the same completion tick and
input origins. Import/review tests cover mismatched snapshots, editing after
validation, actual completion and result delivery through the queue. These are
software checks; native simulator UI and real-device evidence must be recorded
separately.

## Modification entry points

- `apps/mobile/lib/gameplay/input/run_replay.dart`: immutable codec and input adapter.
- `apps/mobile/lib/gameplay/flame/level_game.dart`: fixed-tick selection and exhaustion.
- `apps/mobile/lib/playtests/run_replay_page.dart`: paste, validate and review.
- `apps/mobile/lib/gameplay/run_completion.dart`: observed input usage.
- Mobile `playtests/protocol.dart`, contracts `playtest.ts`, Web `PlaytestPanel.tsx`:
  accepted and displayed report provenance. Keep all three aligned.

Ordinary live input retains its existing adapters. Collapsing **Equivalent
controls** keeps enabled held values; the visible **Stop equivalent input**
action clears them. Pausing, backgrounding, death, retry and exit retain their
cleanup rules.
