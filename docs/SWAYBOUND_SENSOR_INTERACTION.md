# Visible sensor interaction

## Approved revision, 2026-09-11

The [second review](SWAYBOUND_MECHANISM_REVIEW_ROUND_TWO.html) records the user's
19 item-by-item responses and eight phone-action storyboards. The user then
authorized implementation and local commits for M01, M02, M04, M05, M07 and M08.
The other proposed art changes, including sound/camera storyboards, remain
undecided. The live-input routing described below is a subsequent approved change.

The official campaign now uses a folding ferry, a tilt elevator and a reflective
prism bridge. The compass beacon is hidden from new placement and removed from
official routes; imported snapshots retain its definition and behavior. The
three new component kinds are additive, so legacy rail/wind/prism fixtures also
keep their identities and rules. Nine official maps and their content hashes
were updated together.

The folding bridge uses a dovetail receiver with an integrated gold pressure
clasp. Its short closure animation never moves the collision surface. N remains
above the compass, S below, W directly left and E directly right; its clasps sit
below the bridge outside the letter regions.

## Live input and angular revision, 2026-09-12

North Garden now uses compass definition 2. Its needle and board follow full
turns continuously, including across the north/south seam. Entering the accepted
arc does not force the board flat. The authored one-second hold fills the ring;
only then does the board settle to the nearest horizontal orientation and lock.
Actual heading quality and ±30-degree north tolerance determine that hold.
Version-1 compass documents retain their bounded swing and early alignment.
The archived Garden Steps asset and older fixtures keep their original hashes;
Garden Steps is no longer an official journey entry.

Prism Observatory uses prism definition 2. Relative rotation now covers a full
turn, with approximately 1:1 phone-to-reflected-beam movement at default
sensitivity outside the target capture band. The target window wraps around the
angle seam, and the beam can reach the visible scene boundary rather than ending
inside the small prefab. Its existing target −250 means about 45 degrees left
of the calibrated pose, with tolerance 75 (13.5 degrees). Needle Walk, Homeward
Light and historical prism fixtures retain definition 1 and its original bounded
interpretation. These are explicit component-version changes; existing snapshots
are not silently upgraded.

The prism's mirror reflects a visible beam towards a receiver connected directly
to its bridge. Alignment must last for the authored dwell. The bridge then
extends for 450 ms, remains locked after input ends, and becomes solid only once
fully extended and clear of the traveller. Relative rotation drives the mirror;
magnetic heading drives the compass.

The dated [implementation evidence](evidence/2026-09-11-approved-mechanisms/README.md)
records the preceding component versions, rendered states and device checks.
It does not establish physical-device acceptance for this later input revision.

## Riding the ferry and elevator

Board the deck and wait for the yellow hint while native motion calibrates a
comfortable playing pose. Tap that same hint only if system access is needed.
A fresh centred value (absolute value at most 120) held for 180 ms arms
departure; a deliberate value of at least 220 then moves the vehicle. These
normalized values use the existing motion sensitivity and dead zone. Left/right
tilt drives the ferry; forward/back tilt drives the elevator. Centre to stop.
The gold activation mark follows the deck, and only a supported rider can drive
it. Missing or stale input, jumping off, pause, focus loss and retry stop movement
and require a fresh centre before departure. Returning to an eligible deck in
active gameplay starts available input again; late callbacks cannot resume an
invalidated session. Author equivalent controls remain in the Web playtest.

Each ferry shore has two mooring fittings. Arrival locks the boat even while
tilt remains held. Step ashore and board again, centre, then tilt away to return.
Every elevator track point is a floor stop: the traveller may stay aboard,
centre again, and depart for the next floor. Track direction is monotonic but
may be authored in either order; positive tilt X always moves right and positive
tilt Y always moves up. Collision sweeps check both deck and carried traveller.

## Player experience

The [2026-09-14 mobile-flow evidence](evidence/2026-09-14-mobile-native-flow/README.md) records the unified hint, native routing, lifecycle regressions and remaining physical checks.

Every sensor action has a visible object and consequence. Gold paper marks identify
the usable ground/deck area; the selected mechanism responds continuously to
usable input and completion has a distinct shape. Linked doors have a paper
cord, while a bridge can make the route itself respond without another door.

The phone uses one short yellow instruction at the upper right for every level.
Standing on an eligible mark or boarding a carrier starts already authorized
input, except colour lenses: **Start aiming** explicitly opens their camera.
First access is requested through that action for colour, or the same hint for
other sources; calibration and
unavailable/denied input appear there too. There is no **Equivalent controls**,
**Touch controls**, or **Open… controls** route in ordinary mobile play. Those
adapters remain available to authors in the Web editor, and the retained station
transaction is documented separately for diagnostic and replay work.

`GameplaySensorInput` owns the selected mechanism's native input across motion,
heading, microphone, camera, proximity, ambient light, pressure and region sources.
It addresses samples to that object rather than broadcasting to another mechanism
using the same channel. Leaving the mark/deck, pause, focus loss, death, retry or a
permanent latch releases capture. Re-entering an unfinished mark in active play
starts available input again, except colour aiming, which requires a fresh tap.
Timed stability bridges and proximity wards retain
their authored lifetimes; becoming active does not make them permanent latches.

Microphone actions calibrate two seconds of quiet background before counting
sound. Game music and effects stop before acquisition and stay disabled until
the capture owner fully closes. Camera colour uses the rear camera's central
image area; shade needs a lit reference before a dark image can count. Camera
and microphone results apply directly in the running world. Missing or unreliable
input cannot count as silence, darkness, a completed hold or a substitute value.

Colour aiming displays a 72-pixel circular live preview to the left of the hint.
It uses the same rear-camera session that supplies colour samples, with no second
capture or saved photos/video. A white box marks the central half-frame used by
colour extraction; the preview retains camera orientation and aspect ratio.
**Stop aiming** releases capture, as do a permanent colour latch, leaving the mark,
changing mechanisms, pause, route exit or backgrounding. Permission alerts may
finish the user's current explicit start; returning from an actual background
requires Continue and a new Start aiming tap. See the
[colour-camera evidence](evidence/2026-09-27-colour-camera-preview/README.md).

Pressure uses real environmental readings against the map's fixed ballast;
stepping off the mark stops the island. It does not track small hand-height
changes, and some environmental values may not move the authored island upward.
Region input requests one coarse foreground reading without travel. iPhone
ambient light stays explicitly unavailable; camera luminance is a distinct source.
See the [current campaign guides](SWAYBOUND_CAMPAIGN.md) for each action and limit.

The first folding bridge in stage 1-4 lowers until it reaches the opposite shore.
Holding it there closes the gold clasp, including when the player tilts farther
in the same direction. It remains horizontal after releasing the phone, has no
crossing timer or extra linked gate, and stops sampling when locked. The yellow
hint then directs the player to cross. Other nearby unfinished mechanisms remain
eligible, and later components retain their own authored behavior.

Stage 2-1 makes the compass itself a bridge. The large N/E/S/W disc has a gold
target arc and a central board that follows the heading through full turns.
Hold within 30 degrees of north for one second to fill the ring; then the board
settles flat and both gold clasps close. It stays horizontal after input stops
or changes. The yellow hint then directs the player to cross. There is no separate
beacon or gate.

The Web author touch control is also a circular compass. Drag or tap into the gold arc,
then release: the held direction keeps the needle in place while the ring fills
from actual dwell progress. Each new station touch attempt starts opposite its
authored target, so Start alone does not solve north. Imported beacon/gate maps
retain their existing rules and direction labels.

Native and replay input use the same readout without touch adjustment. A missing
heading leaves the control readout without a live bearing; the world's north-target
needle retains its mechanical relationship to the board. Native quality, dwell
and latching still belong to the runtime. Compass input means turning a flat phone like a compass, rather
than tilting it. Keyboard arrows and accessibility increase/decrease actions turn
the equivalent dial in nine-degree steps with wraparound. The Web held-input panel also uses a circular heading dial; its values remain explicit manual input.

| Mechanism family | Action and visible feedback |
| --- | --- |
| Ferry / elevator | Board, centre and tilt to travel; visible fittings catch the deck at its stops |
| Folding bridge | Tilt lowers the board; its integrated clasp closes after a brief hold |
| Prism bridge | Relative rotation aims a reflected beam; its receiver unfolds and locks the crossing |
| Legacy rail / wind | Imported snapshots retain their platform and wind behavior |
| Stability bridge | Keeping still unfolds sections; remaining active time is visible on the bridge |
| Compass bridge v2 | Needle and board follow full turns; hold in the target arc to fill the ring, then the board settles flat and both clasps lock |
| Rotation / compass beacon | A pointer moves toward its target; compass directions use a circular dial, labelled bearing and dwell ring |
| Resonance / rhythm | A striker responds to a pulse; separate teeth record the required beats |
| Sound / quiet / pitch | Bellows inflate, crystal grows, or flower opens as the matching sound is sustained |
| Colour / shadow / ambient light | Lens and shutter show the observed input; petal/iris completion is visible |
| Proximity | Uncovering produces a visible protective ward with remaining duration |
| Pressure / region | Real pressure moves the island while the player stays on its mark; a coarse region seed forms the star chart |

In the retained diagnostic station harness, equivalent touch is explicitly labelled. This is not the ordinary phone UI. **Start input**
exposes a single-channel control with direction labels and target intervals.
Station-native collection also requires Start and any required permission; the
scene preview does not start capture automatically. **Keep result & play** stops
the station source before walking resumes.

Discrete puzzles cannot be kept before completion. Positionable platforms and
wind can be kept at the chosen setting. Back and backgrounding discard the
preview; the displayed scene immediately returns to the unchanged parent state.
Replay import/copy and normalized input details remain in an expandable section.

## Module boundaries

- `MechanismSimulation` owns fixed-step input, mechanism state, outputs and
  collision. `MechanismView` exposes input, progress, timers and other read-only
  values for presentation. A new component kind preserves existing snapshots.
- `TransportMotion` owns deliberate departure, route stops and docking. Its
  cloneable state participates in checkpoints; collision and rider carrying stay
  in the shared simulation used by Mobile and desktop playtesting.
- `GameplaySensorInput` owns one native sensor session and source priority for
  the selected eligible transport or marked-area puzzle. `LevelScreen` connects
  foreground eligibility to that owner and presents one compact yellow hint. `WorldInputFrame.targets` scopes live native input to the selected
  entity, and `MechanismSimulation` enforces it. These widgets own no physics.
- `StationController` owns the temporary simulation transaction, explicit source
  lifecycle and completion readiness. Preview and confirmation share one fork.
- `StationScenePreview` draws that fork with the same `LevelPaperScene` used in
  gameplay. It does not advance physics or create a second collision model.
- `paper_mechanisms.dart` and its shape helper draw object-specific feedback and
  links. Art never creates a traversable surface before the simulation does.
- `world/compass_bridge.dart` owns cardinal conversion and deck geometry;
  `flame/paper_compass_bridge.dart` reads the simulation pose and draws the
  shared disc, pointer, board and clasps. The board turns at a bounded speed;
  version 2 completes heading dwell before settling flat, while version 1 retains
  its early horizontal alignment. Missing, stale, weak or off-target input
  resets an unfinished hold. A latched deck waits for an
  intersecting traveller to clear before adding collision.
- `world/prism_bridge.dart` owns versioned wrapped target acceptance and beam
  deflection. The live and station sensor owners select the version-2 full-turn
  normalization only for an opted-in prism; legacy snapshots keep version 1.
- `MechanismLesson` contains player instructions; `StationEquivalentControl`
  presents the selected channel and parameter-derived target areas.
- `CompassDial` owns circular presentation, pointer gestures, keyboard and
  accessible adjustment. `StationCompassControl` connects it to the real preview;
  neither changes heading validation or generates native samples.
- The shared component catalogue defines editor placement and validation. The
  folding bridge exposes its grid anchor, length and fold direction, with a
  visible swept area in the editor.

## Authoring a compass bridge

Place **Compass bridge** over an eight-cell gap. Its fixed 8 × 8 footprint
reserves the entire disc; its deck sits four rows below the placement row.
Terrain and other components cannot occupy that footprint. The runtime adds
only the horizontal 12-pixel deck after locking: the rim, needle and turning
board have no collision. No sloped-platform physics is introduced.

The editor creates a 4 × 2 activation area on the near bank. Move that area to
a reachable, statically supported shore when arranging the map. Authors choose
north/east/south/west, tolerance from 15–45 degrees (default 30), a hold from
500–3000 ms (default 1000), and minimum heading quality. The target arc follows
those parameters in both renderers. The optional held `active` output remains
available for later linked puzzles; North Garden needs no link.

In the diagnostic station harness, keeping a result stops capture and installs the same previewed state.
Cancelling discards it. Checkpoints save the latch; whole-level Retry resets it.
`compassBridge` versions 1 and 2 remain supported. New version-2 placement uses
full-turn tracking followed by hold-then-settle locking; saved version-1 and
beacon/gate documents retain their identity and behavior.

## Ground coverage

The camera reserves space for touch controls. In small or low rooms this can
expose pixels below the authored map. `paper_terrain.dart` continues columns
whose last authored cell is solid, using the same connected paper tiles, to the
visible lower edge. It does not extend empty columns, one-way ledges, suspended
platforms or colliders. Terrain heights, jump tuning and map identity remain
unchanged by this presentation correction.

## Validation boundary

Focused tests exercise the actual scene at phone-sized layouts, progressive
sensor input and linked-door previews, wrong-input confirmation, cancellation,
input cleanup, terrain coverage and open pits. The folding lesson has a replay
through the normal deterministic runtime. See the [dated evidence report](evidence/2026-09-09-sensor-feedback/README.md) for
commands, screenshots, full-suite results and native simulator verification.
Equivalent/synthetic tests do not establish physical sensor comfort or quality.
The [compass follow-up](evidence/2026-09-09-compass-dial/README.md) records the
North Garden interaction, accessible dial checks and compact-layout screenshots.
That report predates the bridge redesign. The [compass bridge evidence](evidence/2026-09-10-compass-bridge/README.md)
records the earlier version-1 map, editor export, responsive touch tests and
simulator crossing using a labelled synthetic input source. Current tests add
full-turn tracking, version preservation, selected-mechanism routing and live
microphone ownership. Injected PCM and sensor fixtures verify the application
path; they do not establish physical-device input quality.
