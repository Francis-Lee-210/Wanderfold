# Official journey and local progress

The Home action **Play official levels** opens the offline journey. Its current
content contains eighteen story stages in five chapters. Chapter 5 uses sectioned stages around the shared V2 runtime. The original workshop exports remain historical
authoring evidence; the eight active revised stages have a reproducible generator.
Final whole-product acceptance remains separate. The shared Paper Theatre production
candidate and its remaining acceptance work are described in the
[art source guide](../art/paper-theatre/README.md).

## Mobile content cleanup (Issue #114)

The four bundled Device experiments (`uncover-lab`, `ambient-lab`,
`pressure-lab`, `region-lab`) are retired from the journey and asset bundle.
Their maps remain byte-identical test fixtures outside the bundle. Reusable
`proximityWard`, `ambientBloom`, `pressureLift` and `regionStar` behavior, Web
custom-map support, Sensor Studio and device capabilities are retained.
The experiment tab, list-selection state, independent unlock/title handling and
guide text are removed. Official manifests accept only story entries and reject
the four retired experiment IDs; historical saves cannot reopen those stages.

On load, only explicitly retired stage continuations are removed. Completion
history, best statistics and historical `lastStage` remain; the suggested
playable stage falls back to the retained story. Checkpoints for temporarily
absent content remain preserved. No profile reset or storage-format change occurs.

The fourteen campus tutorials keep required `back`/`front` decoration arrays
filled with `none`. This clears 139 dormant placements in eleven maps;
`CampusScene` already disables this layer. Terrain, entities, channels, links,
activation rectangles, tracks, all cue renderers, sensor logic and guide text
are unchanged. Retained custom-map decorations and shared artwork remain.
The eight-map generator emits empty layers so regeneration cannot restore them.

Changed map hashes deliberately use the existing checkpoint warning/restart
path; old in-progress checkpoints in those eleven maps require a fresh start.
The three unchanged tutorial maps and Chapter 5 keep their identities and
continuations. Stable completed-stage IDs retain their clears and unlocks.
No issued Level Snapshot or Approved Version is rewritten. Folding Crossing
gets a new hash-bound example replay with the same movement/input steps; the
prior example and its original map remain available for historical playback.

See [cleanup audit and verification](evidence/2026-10-03-mobile-content-cleanup/README.md)
for reference comparisons, exact commands and remaining device evidence.

## Planned story sequences

The [story CG guide](SWAYBOUND_STORY_CG_GUIDE.md) defines six future landscape
comic/picture-book sequences with automatic first playback and locked/unlocked
replay controls. This is a plan, not current gameplay. In particular, CG05 is
planned **after Sky Tower and before the existing 5-3 orchard closing**; only
the orchard's actual exit completes 5-3 and leads to 5-4. The guide covers
panel direction, continuity, phone framing, persistence, samples, production
and user device review without changing the current eighteen-stage campaign.

## Playing and progress

The journey uses a compact chapter strip and selectable paper stage cards.
Chapter numbers switch collections; the current chapter
name, stage numbers/names, and ready/cleared/locked states stay visible. The next
available story stage is selected when reopening the journey. Choose a card and
tap the fixed **Start stage** button, or **Play again** for a cleared stage.
Selecting a locked card keeps its guide available and its launch button disabled.
Cards use two columns on ordinary landscape phones and a scrolling single column
when enlarged text needs the space; the launch action stays outside that scroll.

Each card's information icon opens its summary, input details, full guide and
best results in a closeable, scrollable dialog. Reading is optional and does not
record stage entry or request sensor permission. **Journey information** holds
offline/save details and the existing explicit reset flow; a save failure still
shows a retry action directly on the journey. Pause → **Stage guide** reopens the
instructions without resuming the world. Actual completion unlocks the following story stage and offers
**Next**. Changing stages replaces the completed game route; returning goes back
to the journey. **Start stage** and **Next** enter play directly, without a
mandatory guide dialog. The debug starter room remains available independently.

The duplicate compass lesson **Garden Steps** (`three-bearings`, formerly 2-2)
was removed from the official journey on 2026-09-12. Chapter two now contains
**2-1 North Garden → 2-2 Prism Observatory → 2-3 Chime Relay**. These are display
positions: Prism Observatory's stored map title remains `2-3 · Prism Observatory`
and Chime Relay's remains `2-4 · Chime Relay`. Cards, guides, the game HUD and
**Next** use the current campaign number; imported maps and historical snapshots
retain their original title and content identity. Renumbering alone changes no
map hash.

Clearing North Garden now unlocks Prism Observatory directly. Next/unlock follow
the active story order and stable IDs, so an existing save last played in Garden
Steps continues at the next available stage. Loading does not rewrite the save:
its Garden Steps record, bests and last-stage ID remain intact until normal play
updates the last-stage field. The archived `three-bearings.v2.json` stays bundled
at its original path and hash, and its deterministic route remains a historical
compatibility check. It contributes neither a card nor a required completion to
the active journey; no progress reset or record deletion is needed.

Touch, keyboard, equivalent, native, synthetic and replay inputs earn the same
progress. Records retain the modes actually reported by the runtime. The four
retired device experiments retain their historical completion records without
gating story progress; their components remain available to custom maps.

The journey records cleared stages, the last entered stage, best elapsed time
and fewest attempts. The two best statistics are independent and may come from
different runs. Stable stage IDs preserve unlocks after an official map update;
best statistics belong to the exact map hash and start afresh when the updated
map is completed. Completion is driven by the runtime transition, never by merely
opening a stage or displaying its result page.

Progress saves automatically on this device, separately from settings, workshop
drafts and playtest delivery. Failed writes explicitly remain session-only, with
**Retry saving progress**. Failed reads preserve the existing files and permit
session play; **Retry loading progress** merges that session's completions with
the restored save, retaining better results for the same map. **Reset journey
progress** requires an explicit confirmation and preserves the previous save
directory before starting a new journey.

## In-level recovery

The top restart icon, keyboard **R**, and Pause → **Restart options** open the
same choice. **Return to checkpoint** restores the latest reached checkpoint’s
player position and captured mechanism state, including gates, latches and
timers. Changes made after that checkpoint are rolled back. The checkpoint stays
available; returning counts another attempt, keeps elapsed run time and adds no
death. Before reaching a checkpoint, this option is disabled.

**Restart entire level** is the explicit confirmation to clear this run’s
checkpoints and reset its mechanisms. The dialog explains this before the
action. Cancelling leaves the world intact and returns to its previous playing
or paused state. A background or native-focus interruption keeps it paused
until **Continue**. Recovery waits for sensor capture and audio to close, then
clears held and stale input before restoring the world.

Official stages now retain one continuation per stage on this device. Reaching
a new checkpoint automatically saves its anchor, visited markers and captured
mechanism world. Pause, backgrounding and **Save and leave** also update run
statistics without replacing that captured world with post-checkpoint changes.
The explicit exit waits for the serialized write. A forced termination can only
recover the last successful write; background flush is best effort.

**Continue stage**, also shown in the guide, restores the latest checkpoint into
a fresh, paused simulation. Continue resumes movement and new sensor acquisition.
The run keeps elapsed ticks, deaths and input provenance; recovery adds one
attempt, matching the existing voluntary checkpoint return. Time away does not
count. Live samples, held input, capture handles and sensor sequence numbers are
not restored. Changes after the checkpoint roll back.

The selector's **Start from beginning** and in-game **Restart entire level**
require confirmation and persist removal before starting over. Completion updates
its record and clears that stage's continuation in the same saved generation.
Other stages' checkpoints and existing bests remain. No checkpoint means the
next entry starts at the beginning; the exit dialog says so. A failed save keeps
the current game paused with retry and a separately confirmed **Leave without
saving** option. A changed map/rules version or invalid continuation warns and
starts that stage afresh while preserving completion records. Workshop and public
runs do not opt into this local official-stage storage.

See [continuation checks and screenshots](evidence/2026-09-27-official-checkpoint-resume/README.md).
**Play again** on the completed screen can still start directly.

See [recovery tests and screenshots](evidence/2026-09-27-checkpoint-recovery/README.md).

## Current map bundle

The 2026-09-11 mechanism revision changed nine maps and their guides. Eight of
those authored maps remain in the official journey after the duplicate compass
lesson was retired. The manifest contains each exact current canonical hash;
its campaign position is separate from the map title. Earlier workshop
snapshots, result receipts and historical replays retain their original identities.

The official story now uses `ferryPlatform`, `tiltElevator` and `prismBridge` for
the approved transport and reflected-light lessons. No official map retains
`railPlatform`, `windField`, `prismWheel` or `compassBeacon`. Their legacy workshop
support is independent of these authored routes. The existing folding map,
chapter-three mechanisms and four device laboratories retained their map bytes
in that mechanism revision. The later uniform-mark revision below updates only
their authored activation rectangles and corresponding content identities.
North Garden and Prism Observatory opt into their current version-2 bridge
definitions; the archived Garden Steps and later prism lessons retain their
previous definitions. Existing sound, rhythm and stability settings in
the revised maps are preserved; their linked output or access route changes only
where the approved transport/bridge replacement requires it.

| Stage and stable ID | Current route | Preserved lesson / recovery |
| --- | --- | --- |
| 1-2 · Sway Channel (`sway-channel`) | Walk onto the ferry, centre then tilt right, ride to its caught far berth, and walk off | The near lantern restores the original berth after a fall |
| 1-3 · Foldlift Walk (`windridge-walk`) | Ride the elevator from row 22 to row 18; jump from its right edge to the broad first column | The original two higher-column jumps and spike-lined deep pits; upper lantern recovery |
| 2-2 · Prism Observatory (`prism-observatory`) | Reflect light leftward to build the local bridge, cross it, then jump the thorn and short final break | Relative rotation target −250, tolerance 75 and 350 ms hold; the far lantern saves the bridge |
| 2-3 · Chime Relay (`chime-relay`) | Climb the sound terrace, fill the bellows, pass its door, jump the short break and final thorn | Existing sound threshold 120, 250 ms charge and latch; the repeated heading detour is removed |
| 4-1 · Campus Lift (`wind-and-colour`) | Board the enabled elevator and ascend to the ridge | Boarding control, normal ridge jumps and the existing checkpoints; camera colour gate removed |
| 4-2 · Needle Walk (`needle-walk`) | Form the prism bridge, cross to a safe lantern, then charge and cross the separate temporary stability bridge | Existing 600 ms stability charge and 3.5 s hold; recharge from the safe shore if it expires |
| 4-3 · Resonant Isles (`resonant-isles`) | Complete two beats, board the enabled ferry, ride to the middle island, then jump to the higher shore | Existing 500 ms rhythm interval and tolerance, island lanterns and final thorn |
| 4-4 · Homeward Light (`homeward-light`) | Elevator → local prism bridge → rhythm terrace → upper city terrace → harbour jumps | Earlier results are saved at later lanterns; the repeated heading gate is removed |

Coordinates above are zero-based tile rows. All spikes in the current bundle use
definition 2 tall teeth. Foldlift retains full spike floors at x=14–15 and x=18–19,
y=21, and adds a visible thorn beside the elevator exit. Terrain columns
extend through the map bottom; empty elevator shafts and crossing gaps remain
intentional physical openings.

### Campus comic camera retirement (2026-10-02)

Chapters 1–4 now contain fourteen stages. The camera-only `colour-garden` is
removed from the bundle and journey. Former 3-4 retains the `shadow-theatre` ID
as **3-3 · Rhythm Theatre**, with its rhythm station, final gate, traversal,
hazards and checkpoints intact. Both brightness stations, their gates, channels
and links are removed. **4-1 · Campus Lift** retains its elevator; Homeward Light
retains elevator, prism and rhythm. These mixed rooms remove only camera devices
and dependencies. The other eleven retained tutorial maps remain byte-identical
to the frozen baseline.

Existing clears, including `colour-garden`, remain in history. Active-order
unlock and Next skip the removed stage. Removed-stage resumes and old hashes for
`shadow-theatre`, `wind-and-colour` and `homeward-light` use the existing warning
and restart path; other resumes survive. No save-format migration is needed.
The 4-1/4-4 generator remains unchanged by the brightness follow-up; Rhythm
Theatre is hand-authored and checked against the frozen map by a delta test.

Camera capture, feature extraction, previews and game input are removed. Legacy
wire identities stay readable for old drafts/history, but cannot run on Mobile or
desktop or create new shared snapshots. The Web palette hides both retired
components; old drafts remain editable. QR scanning keeps its independent camera
owner, frame decoder, permissions and PIN fallback. See the
[correction evidence](evidence/2026-10-02-campus-comic-review/README.md).

### Uniform marked shores

The 2026-09-14 revision gives all 24 fixed activation areas in the sixteen
applicable current stages a **3 × 2 tile** footprint (96 × 64 world units).
Each mark ends at its original solid standing floor. A bridge's mark stays
beside its approach edge; small sensor objects sit near the middle of their
mark. Every full footprint has three supporting solid cells and two clear rows,
without intersecting a hazard. The visible mark and native input eligibility
read the same authored rectangle.

The five ferry/elevator marks keep their original dimensions and still travel
with their decks. Pressure Lab's island moves, but its control mark remains on
the fixed shore, so that mark uses the standard size. Firstlight has no sensor
mark. Across all nineteen maps, this revision changes no terrain, tracks,
checkpoints, goals, sensor thresholds or link behavior.

The Web editor uses 3 × 2 as the default for a new fixed marked shore and keeps
its location and size editable. Imported documents are not normalized at parse
or runtime. The sixteen changed bundled assets have new manifest hashes;
historical snapshots and replays keep their original content. Folding Crossing
has a separately hash-bound current replay; see [replay identities](SWAYBOUND_RUN_REPLAYS.md).
The eight-stage generator uses a `shore(x, floor)` helper to keep regenerated
fixed marks on the same standard. Campaign tests check dimensions, solid support,
clear standing room and hazards in addition to the existing actual route tests.

### Sensor actions on the phone

Every stage uses a gold activation mark and one short yellow hint at the upper
right. Stand on the mark or board the carrier: available, authorized input starts
in the running game. Tap the same hint if first system access is needed. It also
shows calibration, failures and hardware limitations. Leaving, pausing, losing
focus, dying or retrying releases capture; returning in active play restarts
available input. A permanent latch retains its result and ends collection.
Equivalent sliders, dials and pulses are for the Web author playtest; ordinary
mobile play has no separate **Use/Open… controls**, **Touch controls** or
**Keep result & play** route. Native samples address only the selected mechanism.

| Input / mechanism | In-world action | Result and limit |
| --- | --- | --- |
| Folding bridge | Centre the playing grip, then tilt towards the far shore | Hold against the shore until the clasp locks; the bridge stays open |
| Compass bridge | Turn a flat phone toward the gold north arc | Hold until the ring fills; north is an absolute bearing |
| Prism bridge | Rotate from the calibrated grip to aim reflected light at its receiver | The sections unfold and lock after a valid hold |
| Temporary stability bridge | Hold still on its gold mark | Charge the crossing, then cross during its timed hold |
| Microphone | Allow access through the hint if needed, stay quiet for two seconds, then make the required sound | A latched mechanism stops capture and keeps its result; missing sound data never means quiet |
| Proximity | Briefly cover and uncover the proximity area while standing on the mark | The ward starts immediately with its authored five-second duration; an iPhone screen may darken while covered |
| Pressure | Remain on the mark while real pressure settles and moves the island; step off to stop it | Movement depends on pressure versus authored ballast; no hand-height tracking or mobile ballast slider |
| Ambient light | Let ordinary room light reach a supported device's light sensor | iPhone native ambient light is unavailable; camera brightness is a different source |
| Region star chart | Tap the hint for one coarse foreground location reading if needed | A valid seed forms the chart; no travel or background tracking, and no fake seed after denial |

Game music and effects stop before microphone acquisition and resume only after
the complete capture owner closes. Camera, microphone, location and other
sources follow the same gameplay lifecycle. Device permissions are not sensor
readiness: unavailable hardware, denied access, calibration, stale data and poor
quality remain distinguishable. The four device components remain reusable; unsupported phone
hardware does not become supported through a UI change. Authors can test
ambient light, manual region seeds and pressure/ballast alternatives in the Web
editor. These checks do not establish physical sensor behavior.

### Riding a carrier

The traveller controls a ferry or elevator while standing on its deck in the
ordinary game loop. The gold activation mark moves with the carrier. Boarding
starts available motion input; hold a comfortable grip for calibration and watch
the same yellow hint used by every other mechanism. No separate control panel
or Keep-result step is needed.

A fresh neutral grip is required on boarding: `abs(input) <= 120` continuously
for 180 ms. `abs(input) >= 220` can then start travel. Positive `tiltX` goes right;
positive `tiltY` goes up. Returning to neutral stops partway. Missing samples or
leaving the deck stop immediately and require a new neutral grip before moving.
The physical elevator gesture raises the phone's far edge to ascend and lowers
it to descend.

The ferry automatically catches at its first/last berth. Continued tilt cannot
send it away; the rider must leave and board again before rearming a return trip.
An empty ferry stays still. Every elevator track point is a floor stop; a rider
can centre for 180 ms while remaining onboard to continue to the next floor.
The current three campaign lifts use two stops each. Track points are strictly
monotonic, and shafts are clear of terrain throughout their travel.

### Local bridge lessons

Folding Crossing keeps stable ID `prism-crossing`. Its six-cell bridge lowers
from the near-shore hinge, locks and remains usable without further input. The
map contains no linked second gate. Its far lantern saves the locked bridge.
The separate clasp revision changed only its presentation. The later uniform
marked-shore edit has its own current map/replay identity; the earlier map and
replay remain available as historical fixtures.

Stand on the gold near-shore mark and tilt to lower the folding bridge. The
yellow hint shows calibration and the required action. Locking applies directly
to the running level and stops capture. Leaving or pausing releases native input;
return to the mark in active play to continue an unfinished crossing.

North Garden (`north-garden`) is the official north-facing compass-disc lesson.
The official Mobile comic appearance uses 12 at the top, 9 at the left and 3 at the right. The target is 12 (north); the generic public renderer retains N/W/E.
The gold arc accepts ±30 degrees. The version-2 board follows the needle
through full turns while aiming; entering the arc does not flatten it early. Hold inside the arc for one second to fill the ring; the board then
settles level with the banks and the clasps lock. The whole 8 × 8 footprint is kept
free of terrain; the deck is four rows below the component origin. An unlocked disc supplies no
stepping stones, and its gap exceeds an ordinary jump. Stand on the gold mark
and watch the needle and bridge align as the phone turns. The locked bridge
persists after the phone turns away or input stops; native heading is not
recentered into an artificial north. The Web author dial remains available for
equivalent testing.
Previously recorded
[North Garden editor and simulator evidence](evidence/2026-09-10-compass-bridge/README.md)
remains specific to the earlier map version.

The three prism bridges each span eight cells. Their emitter, mirror, receiver
and resulting deck belong to the same prefab. A calibrated relative rotation
moves the reflected beam; dwelling on the target permanently forms the deck.
They use `relativeRotation`, not absolute compass heading. The deck is at the
component's bottom row (`y + 2`); the corresponding banks and full gap match it.
Prism Observatory uses version 2: a full turn wraps continuously and the
relative phone turn maps approximately 1:1 to the reflected beam at default
sensitivity. Its target is about 45 degrees left of the calibrated pose. Needle
Walk and Homeward Light retain version 1 and their rightward targets. These replace old prism/gate pairs without introducing
additional tall gates. Stand on the gold mark while the starting grip calibrates,
then rotate to see the beam respond in ordinary gameplay. All bridge sections
must finish unfolding before crossing. The completed bridge stays open after
input stops. Authors retain equivalent rotation testing in the Web editor.

Needle Walk's second crossing is a separate stability bridge. Stand on its gold
mark and hold still after input becomes ready. Its existing 600 ms charge,
250 ms grace and 3.5 s hold are unchanged. It does not acquire the prism bridge's
permanent lock. Cross promptly, or return to the mark and recharge when it expires.

## Authoring and modification boundaries

- `scripts/generate-campaign-levels.mjs` is the authoring source for these eight
  active revised maps and their briefings. Its small room helpers describe ordinary
  V2 terrain, components, links and checkpoint placements. Edit this source,
  regenerate, and review the resulting map/manifest diff together. It does not
  overwrite the other eleven official maps, the archived Garden Steps map, or
  historical workshop saves. Prism definitions are selected explicitly: only
  Observatory uses version 2; Needle Walk and Homeward Light keep version 1.
- `apps/mobile/assets/levels/campaign.json` owns ordering, stable IDs, guides,
  asset names and expected canonical identities. Generated entries receive their
  current hash automatically; preserve each stage ID when changing its content.
- `apps/mobile/assets/levels/*.v2.json` are the actual playable documents. For an
  editor-authored change to a generated stage, reconcile the export back into
  its generator definition before accepting it; `--check` detects divergence.
- `apps/mobile/test/campaign/approved_campaign_routes.dart` contains directed
  traversal intentions through the eight active authored maps and the archived
  Garden Steps route. It uses normal movement,
  derived inputs and checkpoint logic; it does not teleport or edit world state.
  The campaign tests reuse those routes and add wrong-input, docking, expiry and
  recovery assertions.
- `apps/mobile/lib/campaign/campaign_library.dart` validates manifest/map pairs
  before offering them for play. `campaign_progress.dart` owns immutable unlock
  and statistics rules; `campaign_storage.dart` owns bounded file recovery;
  `campaign_controller.dart` owns the serialized asynchronous save lifetime.
- `campaign_page.dart` owns journey selection and stage transitions;
  `campaign_stage_card.dart` owns the compact selectable card;
  `campaign_stage_guide.dart` owns the optional guide dialog.
  Reusable gameplay guides/completion callbacks stay independent of campaign
  storage in `apps/mobile/lib/gameplay/level_screen.dart`.

From the repository root, build the current contracts before generating or
checking authored maps:

```sh
bash scripts/node-tool.sh npm run build --workspace @journalocracy/contracts
bash scripts/node-tool.sh node scripts/generate-campaign-levels.mjs --check
```

Omit `--check` to regenerate the eight active maps and their manifest entries.
New stages must remain playable V2 documents, receive a canonical identity, and have an
actual traversal check. Official metadata accepts `kind: story` only.
Editor round-trip and physical-device acceptance should
be recorded when performed; generation and simulated traversal do not imply them.

## File format and recovery

Application Support contains `swaybound/campaign-v1/progress-0.json` and
`progress-1.json`. Each successful write switches to the other file, regardless
of business-generation parity. The controller can coalesce pending updates, so
versions such as 1, 3 and 5 still leave the two most recent successful snapshots
in separate files. A temporary file is flushed and renamed over the target;
only a successful rename advances the remembered slot. Failed writes retry the
same target and retain the preceding successful snapshot.

Reading selects the highest valid checksummed generation and remembers its
actual file index, including after restart or recovery from a corrupt copy.
Writing through a newly opened storage instance first performs that read.
Temporary files are not treated as committed saves. A failed read blocks slot
selection until a successful reload or explicit reset. The filenames and checksum method are retained. Schema v2 adds per-stage
continuations; schema v1 (including parity-based saves) still loads without
rewriting it until a subsequent change is saved.
An invalid copy produces a visible recovery notice. Malformed UTF-8/JSON,
checksum failures and oversized files can fall back to the previous copy.
A future integer schema version refuses automatic fallback/write so an older
application cannot overwrite newer progress. Explicit reset preserves the whole
directory as `campaign-v1.preserved-<timestamp>` before clearing the remembered
slot and creating fresh files. The first successful save creates one copy; the
second creates the backup. See [slot recovery regression evidence](evidence/2026-09-27-campaign-save-slots/README.md).

The codec limits each save to 2 MiB, 256 completion records and 64 continuations
of at most 128 KiB each. It validates statistics, IDs, content hashes and
input-mode names, and rejects duplicate completion rows. Continuations also
validate their format/rules version, checkpoint markers and mechanism state
against the bundled map. An invalid continuation is isolated from valid
completion records; a bad whole-file checksum uses normal slot recovery. This is
local corruption detection, not anti-cheat or a public leaderboard. One
app-owned controller serializes writes; cross-process synchronization and cloud
save merging are outside this milestone.

## Verification

The retained authored maps validate against the current playable V2 contract. Their
pure Dart routes complete with grounded exits and zero deaths, through the
actual game loop. Directed campaign tests repeat each route for equivalent,
synthetic, replay and native-tagged normalized input, then exercise absent/wrong
signals, ferry docking and moving activation, elevator interruption/rearming,
spike-pit recovery, prism persistence, and the unchanged sound/stability/rhythm
thresholds. A native tag is provenance metadata, not physical acquisition.

From `apps/mobile`, the routes and formal current replay can be reproduced with
the configured Dart SDK:

```sh
dart run test/campaign/approved_campaign_routes.dart
dart run tool/record_route_replays.dart --check
flutter test --no-pub test/campaign
```

The Sway replay now boards the ferry, samples neutral, rides under live derived
tilt and walks off the caught berth: 734 ticks in five serialized input steps.
It is bound to the new Sway map hash. The Firstlight and historical Prism clips
are unchanged; see [run replay identity and validation](SWAYBOUND_RUN_REPLAYS.md).

The wider campaign tests cover all eighteen story stages and archived Garden
Steps compatibility, progress save/recovery, continuous display numbering, and
widget-driven completion and Next/guide navigation. Dated
[campaign evidence](evidence/2026-09-08-campaign/README.md) and
[expanded-content evidence](evidence/2026-09-09-campaign/README.md) describe their
own earlier map identities. This revision's generated maps and deterministic
input checks do not claim a fresh editor export or real-phone acceptance.


## Chapter 5 extension

The current playable sequence is **5-1 Glowworm Cavern → 5-2 Alpine Ascent → 5-3 The Colours Along the Way → 5-4 Beyond the Round Door**, with normal completion unlocks. The round-door stage keeps `round-door-journey`, its existing content hash, checkpoints and results. Only entering the final door after the paintbrush gift completes it; the feast or skipping that scene alone does not. See the [current 5-4 guide](SWAYBOUND_CHAPTER_5_LEVEL_4_GUIDE.md).

**5-3 is now playable**, giving **18 story stages**. The four labs were subsequently retired in #114. New journeys complete 5-3 to unlock 5-4. Progress schema 3 retains earlier clears and a dedicated legacy round-door access flag; schema 1/2 Alpine completion or validated round-door resume evidence preserves old access without inventing scenic completion. The two-slot checksum/recovery scheme and round-door content hash are unchanged. See the [scenic implementation](SWAYBOUND_SCENIC_IMPLEMENTATION.md). The [historical 5-3 handoff](SWAYBOUND_CHAPTER_5_LEVEL_3_IMPLEMENTATION.md) remains a record of round-door production before renumbering.
