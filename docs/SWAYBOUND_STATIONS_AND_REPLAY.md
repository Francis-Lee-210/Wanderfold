# Safe stations and normalized input replay

Ordinary phone gameplay uses direct native input from gold activation marks and
one compact yellow hint. Eligible, already authorized sources start in the running
world; tap the hint for first system access when needed. Camera, proximity,
pressure and region use this same flow as motion and microphone. No separate
**Use/Open… controls**, **Touch controls** or **Equivalent controls** panel is
shown on the phone. Author equivalents remain in the Web workshop. See
[current mobile interaction](SWAYBOUND_SENSOR_INTERACTION.md).

## Retained diagnostic station transaction

The following describes the retained station controller and replay harness,
including its existing explicit source selection and preview semantics. It is
not the player workflow on the phone. The Web author playtest keeps equivalent
station previews and input controls; it does not acquire native phone sensors.
The station transaction uses the existing 32 px grid and catalogue, with no
physics in Flutter widgets.

The following steps describe the paused station route:

1. Stand on static terrain or a static one-way ledge inside the marked activation area. Airborne players, moving-platform passengers, hazard overlaps and non-playing phases cannot enter.
2. Choose the source-specific station entry or **Touch controls**. The main scene remains visible beside the controls: it draws the selected preview and directly linked doors using the production renderer. The traveller, hazards, unrelated mechanisms and game clock remain paused.
3. Select **Equivalent touch**, **Native sensors**, **Synthetic fixture** or **Input replay**. Changing the selection discards the preview. If microphone, camera or location access has not been decided, the fixed primary button becomes **Allow microphone/camera/location**. Granting access leaves capture stopped; then choose **Start input**. Motion availability uses the platform's own start API and may not show a separate permission dialog.
4. **Start input** starts a fresh sampling run. Equivalent touch immediately exposes the selected slider, circular compass or pulse action; gold bands mark target intervals. On the compass, drag the needle to the labelled bearing and release; the outer ring fills while that direction is held. Each new compass touch attempt begins opposite the target. Native heading uses the same circle as a readout and requires turning a flat phone. The actual wheel, bellows, flower, bridge or other object shows its response before completion. The **Stop input** icon keeps the preview for inspection. A fresh start resets that preview to the paused room state.
5. **Keep result & play** stops the capture owner and applies the previewed mechanism and its directly connected gates. Back returns without applying it. Backgrounding cancels the preview and stops capture; returning enables Start but never resumes collection automatically.

The native status stays beside Start, outside the scrolling explanations. It
distinguishes waiting for data, centring, active input, inadequate compass
quality, missing input, denied access and interrupted startup. Tap its info
icon for the full reason and input state/value/quality. A native start failure
remains an interrupted signal until Stop or a new Start, so it cannot appear
as an idle, ready source.

The confirmed selected mechanism gets a three-second grip interval: its position, timers and held outputs remain fixed; wind force and active ward protection still affect the player. Fresh input or an upstream disable ends the hold immediately. The normal mechanism timer then continues. A resonance pulse instead commits its already-consumed gate toggle without holding/repeating the pulse. The UI keeps discrete puzzle confirmation disabled until the mechanism completes. A resonance strike is remembered after its one-tick pulse. Positionable platforms, wind and pressure lifts may be kept at a chosen value; this does not prove the subsequent jump is reachable. The pure station transaction still verifies input validity independently of the presentation readiness rule.

For a **pressure lift**, choose **Start input**, remain still while sampling or choose a manual environment value with Equivalent touch, then select **Use this sample**. This freezes the normalized environmental value and stops device collection. Adjust **Ballast** to position the island; **Balance** sets neutral ballast and holds its position. The height readout shows tiles above the island's starting position. In Pressure Lighthouse, lower ballast until the height reaches 2.0 tiles, choose Balance, then **Keep result & play**. Pressure is an environmental sample, not a hand-height measurement; squeezing the device or travelling is unnecessary.

Pressure readiness uses acquisition time, not repeated 120 Hz preview reads. The feature extractor requires at least three readings spanning one second; its bounded eight-reading average retains a separate continuity start time. The station then requires at least three distinct ready samples spanning one second, with quality at least 500/1000 and a normalized range at most 20. It retains elapsed coverage and minimum/maximum values rather than dropping the start after eight samples, so 10/20/50 Hz input can settle. Invalid input or a gap longer than three seconds resets settling. Equivalent touch can explicitly supply the environment value without this device settling window.

The accepted environment frame retains its actual native, synthetic or equivalent origin. Subsequent ballast controls compensate for the map's authored ballast and are recorded as **equivalent** normalized input; no raw pressure is saved. Playback uses those recorded frames directly, with every applied sample marked **replay**. **Stop input** keeps the frozen preview but disables adjustment; **Sample again** clears the capture and starts a fresh preview. Keep commits the preview and clears the captured value; Back, backgrounding and changing source discard it. Pending capture/Keep cleanup cannot restore an interrupted preview.

Station capture stops before movement resumes. `GameplaySensorInput` owns one
live sensor session for the selected eligible deck or gold-marked area. Leaving, a permanent latch, pause, focus loss and retry invalidate
pending starts and samples synchronously; device cleanup finishes asynchronously.
Timed stability bridges do not release ownership merely because they are active.
Returning during active phone play starts available input again; any first
access request stays behind the yellow hint. Equivalent controls remain in Web
author testing and clear at the existing pause/focus/death/retry barriers.

The level's `GameAudio` owner blocks new music/effects and awaits all existing
players stopping before live microphone capture, a station or Settings/device
calibration can open. Music and effects remain disabled until the complete
microphone owner closes, including subscriptions and native resources; an early
recorder-disposed flag is not the release barrier. After closure, audio resumes
only for an eligible foreground, focused, current and unpaused game. An audio
stop failure prevents acquisition and reports a retry. Station entry failures
leave the level paused. Kept-result feedback starts after station capture closes
and gameplay resumes. See [the audio lifecycle boundary](../art/audio/README.md).

Compass definition 2 follows a full turn while heading dwell fills the ring;
only a completed hold settles the board horizontally and locks it. Version 1
keeps its previous early alignment. Prism definition 2 uses full-turn relative
input and a wrapped target window, with approximately 1:1 phone-to-beam movement
at default sensitivity; version 1 keeps its original bounded response. North
Garden and Prism Observatory explicitly use version 2. Existing assets, archived
Garden Steps and historical replays keep their original version and identity.

## Module boundaries

- `LevelSimulation.nearbyStations` checks static support and the authored activation area. `beginStation` also requires a paused room.
- `MechanismSimulation.beginStation` clones the pure mechanism state with an owner revision lease. The fork advances only the selected mechanism and direct gate recipients. Confirm commits only those states; cancel, a new transaction, reset or a world step invalidates the lease. No capture API enters this module.
- `GameplaySensorInput` owns selected live capture. The level owns the compact
  yellow hint, foreground eligibility, target presentation and audio gating. Targeted
  `WorldInputFrame` samples are accepted only by the matching entity.
- `StationController` owns source selection, `SensorSession`, fixed-step preview advancement, recording/replay and cleanup. Pending permission/start work uses generation checks. Preview input provenance is merged into a run only when confirmed.
- `StationPage` owns route, foreground state, camera preview and explicit player actions. Its explicit `initialInput` overrides the stored default. The level passes the displayed mechanism first, including where activation areas overlap. `StationScenePreview` draws the current transaction through `LevelPaperScene`; interrupted transactions immediately display the unchanged parent world. `MechanismLesson` supplies actions and consequences; `StationEquivalentControl` shows the selected input and authored target bands. These modules neither move the player nor implement mechanism rules.
- `world_input_replay.dart` owns a bounded immutable normalized-input codec, recorder and player. It imports no Flutter, device, file or network API.

## Replay format version 1

One local clip can contain up to 7,200 fixed-step ticks (60 seconds at 120 Hz), 20,000 samples and 2 MiB of UTF-8 JSON. Unknown fields, malformed values, duplicate channels/rows, excessive nesting or mismatched map/entity/rules identity are rejected before playback. The version must be an integer.

Top-level fields are `version`, `mapHash`, `entityId`, `rulesVersion`, `channels`, `endReason` and `frames`. Station rules are `swaybound-1.station-1`; the retained V2 map rules remain `swaybound-1`. A frame is a list of rows:

```text
[channelIndex, normalizedValue, ageTicks, sequence, quality,
 confidence, saturation, readinessName, originalOriginName]
```

Every tick is retained, including empty gaps. Readiness, age, quality and event sequence survive replay; already-stale and future samples are omitted, never freshened. Playback rebases age to the new fixed-step clock and does not loop. Every played sample has origin **replay**, regardless of the recorded origin strings. Imported origin metadata is descriptive, not attestation of physical hardware use.

The clip records world input only: no player trajectory, raw audio/image buffer, physical coordinates, credentials or permission operation. It applies to the current paused mechanism state. Identical starting state plus identical input yields identical mechanism evolution; a clip is not a full saved game and does not promise the same outcome from an altered starting state.

The most recent clip per mechanism stays in the current level route across station visits/retries. **Input details & replay → Copy input replay / Import replay** allows an explicit portable JSON copy. Closing the level/app does not preserve an automatic replay library; durable campaign/replay collection remains separate work. An imported clip must match the exact map content hash and mechanism, so changing the saved map requires a new clip.

## Verification boundary

Tests cover static support, paused time/player/unrelated states, cancellation and revision invalidation, held gates/ward/wind, upstream disable, pulse non-repetition, catalogue input mechanisms, normalized replay metadata and bounds, pending native start interruption and the mounted level route. Foreground restoration has a widget regression because real simulator permission UI exposed a disabled-Start refresh bug.

Pressure-specific tests cover the controls, distinct acquisition windows at 10/20/50 Hz, cleanup races, provenance and actual Pressure Lighthouse completion through the formal station controller and replay using ordinary movement. Their injected sensor readings establish deterministic input behavior, not physical barometer accuracy or availability.

Actual simulator and source-only build evidence is recorded in [the station evidence folder](evidence/2026-09-08-stations/README.md). Native API output from system-simulated locations is not physical GPS evidence. Physical motion/media quality, comfort, production campaign/device labs and production art/audio remain unverified by this milestone.

The subsequent [visible-feedback revision](evidence/2026-09-09-sensor-feedback/README.md) records the folding lesson, production-scene controls, object-specific feedback, ground coverage, and updated local verification.
