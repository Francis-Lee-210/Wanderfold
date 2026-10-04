# Wanderfold Mobile

Android and iOS builds default to the deployed workshop at
`https://wanderfold.app`, including ordinary `flutter run` and Xcode builds.
Fresh builds inherit that default without an extra command-line flag. Follow the
[public API installation and test guide](../../docs/DEPLOYED_MOBILE_TESTING.md).

To use another deployment, explicitly supply
`--dart-define=SWAYBOUND_API_ORIGIN=https://YOUR_CANONICAL_HOST`. For an isolated
local workshop, use `--dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000`
(or its actual loopback port). An empty value is invalid. The configured origin
applies to temporary phone playtests and public fixed versions; QR codes and
public links cannot override it. The bundled campaign remains playable offline.
Android release builds include Internet permission. Certificate checks,
redirect rejection, capability/hash validation and result queues remain active.
See [deployment and physical-device acceptance](../../GUIDE.md); automated tests
do not establish an external-network phone result.

Ordinary workshop maps support Cave, Alpine and Round Door through the same
level screen as local and fixed public versions. Explicit indoor/outdoor Cave
scenes override the legacy headlamp inference. Alpine `mountain-modules-v1`
uses visible modules and a 24 MiB decoded-image budget; the official mountain
and older maps retain their rendering. Round Door ordinary maps have their own
scene painter, without campaign story controllers. World headlamp, slide,
light swarm, blizzard and piton input reuses the native foreground lifecycle;
gold-marked station inputs retain their eligibility rules.
All eight scenes now support gate, railPlatform (V1/V2), windField (V1/V2),
stabilityBridge, resonanceSwitch and rhythmLock; the other four use V1. Ordinary
scene rendering and transactional station previews share
`gameplay/glowworm/ordinary_gouache_scene.dart` and the six-kind theme painter.
The moving rail uses its live position for culling. Theme sprites load only the
required deferred atlas, while state draws wind, charge, countdown, cooldown and
rhythm feedback. Resonance remains gentle shake; rhythm remains microphone
onsets. Official scene entries retain their existing rendering. See the
[shared-mechanism checks and device acceptance](../../docs/evidence/2026-10-04-shared-theme-mechanisms/README.md).

Issue #140 extends ordinary maps to Sway ferry V1/V2 in all four current packs.
The existing Tilt elevator keeps its cross-theme support. Ordinary ferry drawing uses native fixed end
caps and an extensible centre, endpoint docks and live transport feedback.
Slide flow traces and fall dust retain full fine boundaries during play,
including after the cave darkness pass. Both kinds keep their current physics
and stored parameters. See [transport/reach verification](../../docs/evidence/2026-10-04-universal-transports-reach-art/README.md).

Temporary and public entry validate the reviewed per-theme component profiles
and background version before playing. Unsupported maps require a client
update. Protocol tests do not prove a physical phone completion. See [theme editor verification and device
acceptance](../../docs/evidence/2026-10-03-theme-editor/README.md).

This deployment integration combines the configured public API transport with
theme parsing, rendering and native mechanism input. Additional teammate-owned
QR/network changes not present in either source PR remain outside this merge. The exact scene,
background, snapshot/hash and runtime requirements are listed in the
[theme integration handoff](../../docs/SWAYBOUND_PLAYTEST_PROTOCOL.md#theme-integration-handoff).

For first-time Android/iPhone setup, your own iOS signing, controls and a focused
trial, start with the [Team Playtest Guide](../../docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#1-play-the-offline-app).
The offline campaign needs neither Node nor a backend. The author reports
manually checking levels 1-1 through 2-2; other levels need polishing. Current
campaign numbering skips 2-2, so report the stage title and commit as well.

This package contains the Android and iOS Flutter application. It uses Flutter 3.47.2 / Dart 3.13.2, Flame for presentation, and pure Dart movement/level simulation. **Play Official Levels** opens the offline journey with eighteen story stages across five chapters, guides, completion unlocks and persisted progress. Ordinary maps and bounded Chapter 5 regions use the same editor-exported V2 format; the retired Garden Steps asset remains available for historical compatibility; physical sensor and final whole-product acceptance remain separate. See [campaign operation and modification boundaries](../../docs/SWAYBOUND_CAMPAIGN.md). Home has four contained entries: **Play Official Levels**, **Workshop**, **Settings** and **More**. Workshop groups published stages and verified playtest entry; More groups help and debug-only tools. The painted Home uses the 5-1 traveller and restrained motion parallax, with a static reduced-motion fallback. See the [Wanderfold implementation and verification guide](../../docs/WANDERFOLD_MOBILE_UI_REDESIGN_GUIDE.md). Debug builds retain **The first fold**, a bundled V1 integration room. To test a map saved in the Web editor, use **Enter workshop playtest** with its QR code, test code or Swaybound link.

The four device experiment stages and built-in workshop sample are retired. The original browser export remains a regression fixture outside the app bundle.

The [campaign story CG guide](../../docs/SWAYBOUND_STORY_CG_GUIDE.md) defines six
landscape comic/picture-book sequences, automatic first playback and unlockable
replay. These stories are now integrated into the normal application with a
separate recoverable story save; see [accepted implementation and verification](../../docs/evidence/2026-10-03-story-cinematics/README.md).
The Sky Tower CG returns to the existing playable 5-3 orchard closing before 5-4.

For normal play, choose **Play Official Levels → 1-1 · Firstlight Quay → Start stage**. **More → Begin · The first fold** is a retained debug fixture. Touch and slide in the left movement half to summon the translucent joystick; press the fixed right-hand circle to jump. Alpine uses up/down sectors for climbing and 5-3 uses a sparkle Interact glyph; tapping and holding jump have different heights. Keyboard A/D or Left/Right moves, Space jumps, R opens restart options and Escape pauses. Pause, losing native window focus and backgrounding clear input; returning from the background requires Continue. In **Settings → Controls**, **Tap to hold** optionally latches a directional drag: repeat that direction or tap neutral to stop; a different direction switches. Jump toggles on repeated taps, while Interact remains momentary. This also exposes enabled accessibility actions. The default remains pointer-held movement and jump.

**Restart options**, available from the top restart icon or Pause, separates **Return to checkpoint** from **Restart entire level**. Returning restores the most recently reached checkpoint and its saved mechanism state; the option is disabled before the first checkpoint. Starting the entire level again requires choosing the explicitly labelled action and clears this run’s checkpoints and mechanisms. Official stages save the latest checkpoint and its mechanism state on this device. **Save and leave** waits for persistence; **Continue stage** restores it paused, including after app restart. Run time and input provenance continue; recovery adds one attempt and no death. Changes after the checkpoint roll back. Save failures offer retry or an explicit unsaved exit. Full restart and completion clear that stage’s continuation. Old campaign saves retain their records. Workshop and public runs keep their existing exit behaviour. See [official checkpoint continuation and verification](../../docs/evidence/2026-09-27-official-checkpoint-resume/README.md). See [recovery behaviour and checks](../../docs/evidence/2026-09-27-checkpoint-recovery/README.md).

**Take a breath**, **Restart options**, **Leave this level?**, **Stage guide**, sensor help and the completion screen share one paper panel; choosing a submenu replaces its content instead of stacking a dialog over Pause. Reading Stage guide or hardware help returns to Pause without resuming capture. Campaign stage guides, journey information, reset confirmations and checkpoint warnings reuse the same paper frame, compact spacing and button styles. Primary actions are filled, navigation actions are outlined, and destructive actions keep warning-colour outlines. Settings, its dialogs and Home submenus now share the same paper palette, button roles and restrained outlines; Controls uses a dedicated full-screen preview. **Keep playing** resumes only when the menu was opened during active play. **Back to pause** returns to Pause when opened there, or after a background/focus interruption; Continue is then required. Escape and system Back follow the same cancellation rule. Saving/restoring keeps the panel open, disables repeated actions and shows status above the return button. A failed save or restart stays in that panel for retry; **Leave without saving** uses an explicit confirmation in the same panel. Pause actions appear in this order: **Continue → Restart options → Stage guide → Settings → Return to journey** (or the current route’s return label). Continue is filled; the other actions share an outlined button style. Stage guide and Settings appear when available for that run. The unchanged small **Local map** label sits below the actions. **Tap to hold** is configured only in Settings → Controls. The body scrolls on small screens and at large text sizes. Scrollbars sit at the right edge of the paper panel, in a separate gutter outside buttons and guide text. See [menu behaviour and verification](../../docs/evidence/2026-09-27-level-menus/README.md).

**Settings** on Home and Pause saves camera/Home reduced motion, tilt/rotation sensitivity, audio and haptics immediately. **Controls** opens a static mechanism-free 5-1 pasture preview with independent joystick/action sizes and opacities, bounded action dragging, side swapping and Tap to hold. These controls use a local draft: Save waits for the serialized write, Undo restores the last saved values, and dirty Back offers Save/Discard/Keep editing. Changes preserve and pause the active level; Continue resumes it. System Reduce Motion is respected independently. See [preferences and recovery](../../docs/SWAYBOUND_PREFERENCES.md). Version 3 migrates v1/v2 settings while preserving original files; campaign/story/progress storage and platform installation identities remain unchanged.

Android display rotation is normalized at the native sensor boundary so both
landscape grips keep right tilt positive and forward tilt upward on elevators.
The shared gameplay processors and iOS mapping retain their existing semantics.
See [Android direction regression evidence](../../docs/evidence/2026-10-04-android-tilt/README.md).

On Android, short landscape windows use a chapter rail and a contained stage grid. **Story gallery**
(the book icon in Your journey) has its own page, preserving CG unlocks and replay
progress. Settings groups **Controls**, **Audio and haptics**, and **Motion and
sensors**. Controls reserves space for Save/Undo/Back and uses adjustment dialogs
when inline inspectors would cover the preview. Short pause menus arrange actions
in two columns; enlarged text and constrained windows retain accessible scrolling.
Layout follows window constraints, safe insets and text scale, with no device-model
checks. See [Android playtest follow-up evidence](../../docs/evidence/2026-10-04-android-playtest/README.md).

Android sensor dependencies keep a bounded 100 ms history so asynchronous Android gravity,
gyroscope and fused-attitude callbacks do not repeatedly clear prism alignment.
Samples retain their acquisition times; pause, reset and staleness still clear input.
Android sound effects mix with the active game's music instead of claiming permanent
audio focus from it. Android haptics respect the system touch-feedback setting. The existing iOS menu
layout, dependency sampling and audio context remain unchanged.

Chapter 5 Android checkpoint melodies, Echo replies and scenic performances also
mix without interrupting capture or the background loop. Android gameplay hints
reserve less vertical space and keep calibration/selection actions accessible;
checkpoint notices appear beside them. CG02 and ordinary 5-1 entry share the
complete atlas, including the optional meeting's actors and props on both
platforms. See [cave, audio and hint regression evidence](../../docs/evidence/2026-10-04-mobile-cave-audio-hints/README.md).

Chapter 5's updated microphone path uses raw, in-memory PCM and energy-only
extraction, avoiding speech suppression of claps and iOS voice-processing music
ducking. Two seconds of valid quiet samples establish the background; brief
knocks do not erase all progress or permanently raise the trigger threshold.
Clear short claps can trigger once, while weaker peaks require two windows.
Ordinary chapters retain pitch extraction, accept genuine silent PCM and keep
the calibrated baseline after a clipped sound. Pause, missing/poor capture,
permission and feedback-output guards remain enforced. Chapter 5 also uses
Android's bounded asynchronous motion history for prism bridges; iOS retains
its existing motion path. All background music
uses the same Foothills loudness reference; Alpine keeps a consistent playback
category across microphone-enabled scenes and quiet rests. Official Levels'
two-second sound recommendation now fits on one centred line, scaling its
compact icon/text group to the available width. See
[sound, music, entrance and notice follow-up evidence](../../docs/evidence/2026-10-04-mobile-sound-followup/README.md).

V2 gameplay uses one compact yellow instruction at the upper right and clear gold activation marks in the paper world. Stand on a mark, or board a ferry/elevator, to start the selected sensor when access is already available. If first access is needed, tap the same hint for the system request; the mechanism then responds in the running game. The hint also reports calibration, unavailable hardware and retry conditions. **Equivalent controls**, **Touch controls** and source-specific **Use/Open…** panels belong to author/diagnostic tools, not ordinary phone gameplay. The Web workshop keeps equivalent sliders, dials and pulses for author testing. See [sensor interaction](../../docs/SWAYBOUND_SENSOR_INTERACTION.md).

Motion, compass, microphone, proximity, ambient light, pressure and region input use the same foreground owner. Native samples address the selected eligible mechanism, so another object sharing its channel cannot receive them. Leaving its mark/deck, pausing, losing focus, dying or retrying releases capture. Fixed marks and version-one moving mechanisms restart available input on return during active play; version-two moving platforms require **Use platform** as described below. A permanent latch stops capture and retains its result. Timed stability bridges and proximity wards keep their authored durations. Permission denial, missing hardware and invalid readings remain explicit; they never silently become equivalent success.

For microphone mechanisms, stay quiet for two seconds while the background is calibrated, then make the required sound in the game. Music and effects stop before acquisition and resume only after capture fully closes. iPhone native ambient light is unavailable. Region Star requests one coarse foreground reading without travel or coordinate export. The pressure island uses measured environmental pressure against its authored ballast; stand on its mark to move it and step away to stop, without a mobile ballast panel. Its movement is not a hand-height measurement and depends on the actual pressure.

Folding, compass and prism bridges remain open after locking; stability bridges remain timed. Tilt and rotation centre on the playing grip; compass uses an absolute bearing. North Garden's version-2 compass follows a full turn until its dwell completes, then settles flat and locks. Prism Observatory's version-2 rotation is approximately 1:1 with the reflected beam at default sensitivity. Existing version-1 maps retain their interpretation. Ferries and elevators begin calibration onboard: centre briefly, then tilt left/right for the ferry or forward/back for the elevator. The gold mark follows the deck. Ferry moorings hold the boat until the traveller steps ashore and reboards; elevator floors require a fresh neutral grip before departure.

New editable Tilt rails, Pressure islands, Sway ferries and Tilt elevators use
component definition version 2. Their Marked shore follows the current board,
spans its width, and covers the board cell plus four cells above it. Jumping
inside that area keeps live sensor ownership; only a traveller's supported feet
are carried by the board. The logical area may extend above the map; only its
painting is clipped. Fixed version-1 snapshots and official stages retain their
authored areas and original boarding rules. Desktop equivalent controls require
a fresh operation on first entry or reentry, without stopping other objects on
the same channel. Native capture still belongs to one selected mechanism: the
supported board wins, then the previous eligible airborne owner, then the
existing selection/nearest rule. Its first eligible entry starts available
capture. Leaving the area, changing owners, pause, focus loss, death or restart
stops it; returning displays **Use platform** in the yellow hint and waits for
that tap (or an explicit mechanism choice). Late readings cannot rearm it.
The new capture recalibrates normally; a system permission alert may finish the
same explicit start, while actual backgrounding cancels it. Ferry moorings and
elevator neutral departure still apply. Version-1 reentry keeps its automatic
capture behavior.

New **Folded wind** fields use definition version 2 with `activation: null` and
control throughout their full rectangle, including during jumps. Horizontal
fields use left/right `tiltX`, vertical fields forward/back `tiltY`; optional
sustained sound drives right/up. Wind is acceleration and does not carry the
traveller. Only the current eligible owner receives native samples. Leaving,
pause, death, focus loss or backgrounding clears capture; returning starts fresh
capture with normal permission/calibration prompts. Version-1 winds keep their
fixed region and original input; editor upgrades are explicit and undoable.

A short rising pair confirms a successful mechanism activation or ferry/elevator arrival. Partial input and a held successful state do not repeat it; a source and its linked gate opening on the same tick share one confirmation. Microphone feedback waits for capture to finish, and pause, retry or leaving the game cancels pending sounds. Sound-effect and volume preferences still apply. See [audio assets and trigger rules](../../art/audio/README.md).

**Enter workshop playtest** is available in normal and debug builds: scan the workshop QR, enter the local editor PIN or paste its Swaybound link, review the verified snapshot, and play it. Opening a temporary playtest link through the operating system also prefills this page; links received during play or capture wait until returning Home. See [system-link behaviour and limits](../../docs/SWAYBOUND_SYSTEM_LINKS.md). Scanning has explicit camera startup and a PIN fallback; see [QR operation and image-fixture verification](../../docs/SWAYBOUND_MOBILE_QR.md). Completions are persisted before transmission, correlated with the exact snapshot, and retried after network failure or app restart. See [mobile playtest operation and recovery](../../docs/SWAYBOUND_MOBILE_PLAYTESTS.md) and [Android local emulator setup](../../docs/SWAYBOUND_ANDROID_LOCAL.md). Official progress is saved independently on this device.

**Published stages** is also available in normal and debug builds. Browse reviewed maps, search or filter by difficulty/input channel, or paste the Web **Copy version link** URL into **Fixed public version link → Open fixed version**. The app verifies that exact version, supported runtime/art pack and full map hash. **Play this public version** requests a separate 7-day result grant and opens the ordinary level screen; a public link contains no temporary PIN or result token. This uses the same configured API as phone playtests, defaulting to Wanderfold. See [public play and owner receipts](../../docs/SWAYBOUND_PUBLICATIONS.md).

An issued public run can finish offline. Actual completion is saved before sending in its own two-copy result queue; retries preserve the exact payload and client result ID. **Public results** shows waiting, received, expired or rejected delivery. Backgrounding pauses gameplay and new retry attempts; foregrounding or reopening restores pending delivery. Expiry retains the completion locally but stops further sends. An unfinished game is not restored after process termination. Debug public details additionally offer **Play an input replay**, through the existing validated replay UI and normal game loop, with replay provenance in the result. The 18 focused public-play tests include actual keyboard and Prism replay completion; the native iOS Prism journey has now completed through the real loopback API and matching author view. Android system-link loading and both native builds also passed; see [joint evidence](../../docs/evidence/2026-09-09-publication-api/README.md). Physical sensor acceptance remains deferred.

The V1/V2 paper renderer uses the original shared Paper Theatre vector pack with named tiles, character animations and mechanism signs. Editor reuse is verified; final dynamic presentation and device performance acceptance are tracked in [the execution ledger](../../docs/SWAYBOUND_EXECUTION_LOG.md).

The pure Dart core now additionally supports validated V2 maps, generated shared catalogue metadata, processed world-input frames and deterministic mechanism simulation through `LevelSimulation.fromV2`. It includes moving-platform transport/stop behaviour, typed signal propagation, sensor-station thresholds/timers, checkpoint mechanism restoration and stale-input barriers. The visible page renders V1 and V2; ordinary phone gameplay connects native sensors directly through one live session for the selected eligible transport or gold-marked mechanism. A separate stationary Sensor Studio exposes motion, media and one-shot coarse region acquisition with shared synthetic feature processing. See [V2 runtime rules and evidence boundaries](../../docs/SWAYBOUND_V2_RUNTIME.md).

Run a debug build and select **More → Open Movement Test Room**. Use A/D or Left/Right to move and **Space** to jump; W/Up/S/Down have no movement meaning. R resets the test room. On a phone, the left 40% of the SafeArea contains left/right movement zones; press the right 60% to jump. Holding jump produces a higher jump than tapping. Movement and jump support simultaneous pointers.

The test room contains a height ruler, a short-hop block, a coyote gap with a safe lower floor, a raised landing platform, a low ceiling, and a wall. Its debug controls are excluded from release entry points. This slice does not implement official levels, hazards, death/respawn, QR/PIN resolution, remote snapshots, or final art.

The debug room retains its full-room overview and original touch zones. Ordinary levels use a full-screen viewport with a 768 × 432 reference view: uniform scaling extends the visible world to fill wider or taller screens. Bounded follow, look-ahead, dead zones and frame-time easing keep camera movement smooth; thumb or sensor UI updates at the same canvas size preserve that follow position. Only initial layout, a real viewport resize, a checkpoint return or a manual restart can snap it. Essential controls stay inside safe areas. Bottom-boundary solid terrain continues as decorative paper to the visible lower edge, including space exposed above the touch controls, without adding colliders or filling actual pits. Physical-device comfort and frame pacing remain separate acceptance checks.

Debug builds also include **More → Open Sensor Studio**. Probing does not request access. Select a mechanism signal, choose Native API or Synthetic fixture, then explicitly Start. Microphone/location access has a separate button; granting it does not start capture. Sound level, onset and humming use short PCM windows. Retired camera channels cannot be selected. Native/Synthetic provenance, readiness, quality and all nine hardware-family capabilities are visible. Synthetic media generates in-memory PCM through the same feature pipeline. Leaving the page or backgrounding stops capture, including pending initialization. Location derives a coarse seed inside the native bridge with no coordinate export or travel requirement. The retained station harness supports native, equivalent, synthetic and replay input independently of the normal phone interface; see [sensor runtime and limits](../../docs/SWAYBOUND_SENSOR_RUNTIME.md).

## Structure

- `lib/sensors/` owns pure feature extraction, foreground collection/clock handling, synthetic fixtures and the stationary debug page.
- `packages/swaybound_sensors` (at the repository root) contains the private iOS/Android device bridge, outside the npm workspace graph.

- `lib/main.dart` configures landscape orientation and renders the Wanderfold entrance.
- `lib/preferences/` owns versioned device preferences, file storage, serialized persistence and settings UI. Gameplay consumes values without depending on storage.
- `lib/campaign/` owns curated map loading, independent progression rules, local recovery and the journey UI. `assets/levels/campaign.json` wraps ordinary editor exports with ordering and briefing metadata.
- `lib/playtests/` separates temporary PIN/QR protocol parsing, bounded configured transport, two-copy result storage, retry scheduling and entry/delivery UI.
- `lib/public_play/` owns reviewed public browsing, fixed-version validation, separate grants and durable completion delivery. It reuses the ordinary level screen and keeps public results separate from temporary playtests and campaign progress.
- `lib/gameplay/run_completion.dart` records actual movement and processed-input provenance without networking.
- `test/widget_test.dart` verifies the entrance and retained debug route.
- `lib/gameplay/movement/` contains device-independent movement rules and solid collision.
- `lib/levels/` parses immutable V1/V2 documents and verifies their canonical content identity against shared contract fixtures. Its generated catalogue is emitted by the contracts generator and checked for drift.
- `lib/gameplay/world/` constructs format-independent geometry and simulates one-way surfaces, death/respawn, checkpoints, pause, completion and processed-input V2 mechanisms.
- `lib/gameplay/level_screen.dart` owns the playable page, safe-area controls, pause/completion UI and input lifecycle.
- `lib/gameplay/audio/` owns the injected game-audio boundary and one audioplayers 6.8.1 backend, with one ambient and three effect players. Live microphone capture, sensor stations and in-game Settings await complete audio shutdown before opening. Live capture keeps music/effects disabled until its complete sensor-release barrier finishes. See [original audio, generation and lifecycle checks](../../art/audio/README.md).
- `lib/gameplay/flame/level_game.dart` adapts wall time to fixed steps and owns the bounded camera; `level_paper_scene.dart` renders the procedural paper trial without physics.
- `lib/presentation/` owns paper presentation tokens, the layered Home/motion owner and static pasture preview. `assets/levels/` contains bundled documents loaded through the same V1 parser as shared fixtures.
- `lib/gameplay/input/` contains touch/keyboard adapters and intent aggregation, plus the normalized world-input boundary and bounded input replay codec. The private `packages/swaybound_sensors` plugin provides capabilities, permissions and device readings; `MediaSensorDevice` adds in-memory microphone acquisition. `station_controller.dart` retains diagnostic preview sessions and `input/gameplay_sensor_input.dart` (`GameplaySensorInput`) owns one live sensor session for the selected eligible transport or gold-marked mechanism. `LevelScreen` owns foreground eligibility and the compact mobile hint without implementing sensor feature extraction or mechanism physics.
- `lib/gameplay/flame/` composes the fixed-step test game, rendering, and the traversable room.
- `test/gameplay/` covers controller behaviour, input, widget lifecycle, and mounted Flame integration.
- `assets/gameplay/` contains three replaceable static PNG placeholders.
- `android` and `ios` contain the required platform projects.

## Commands

Run Flutter commands from this package:

```bash
cd apps/mobile
flutter pub get
flutter run
flutter analyze
flutter test
```

Check `flutter --version` first: older SDKs cannot resolve the declared Dart constraint. Select an installed Flutter 3.47.2 SDK without changing the project's SDK constraints to accommodate a different global installation.

### Xcode after an interrupted phone launch

Open `ios/Runner.xcworkspace` for native builds. If several Swift plugins fail
with `Unable to find module dependency: 'Flutter'` after an interrupted
`flutter run`, regenerate the local configuration from the repository root:

```bash
arch -arm64 /bin/bash scripts/flutter-tool.sh build ios --debug --config-only --no-codesign --no-pub
```

Flutter temporarily overrides `CONFIGURATION_BUILD_DIR` while launching a
physical-device debug build. An interrupted launch can leave that override in
`ios/Flutter/Generated.xcconfig`: the framework is prepared in the app's output
directory while Swift packages search Xcode's normal DerivedData directory.
The configuration-only command removes that temporary override through Flutter's
own generator. Then build again in Xcode with **Product → Build** (`⌘B`). See the
[reproduction and recovery evidence](../../docs/evidence/2026-09-12-mobile-controls/README.md#2026-09-14-xcode-build-recovery).

See [movement design](../../docs/PLAYER_MOVEMENT_DESIGN.md), [asset provenance and replacement](../../docs/assets/PLACEHOLDER_ASSETS.md), and [local verification](../../docs/PLAYER_MOVEMENT_VERIFICATION.md).

The expanded runtime semantics are documented in [Swaybound runtime](../../docs/SWAYBOUND_RUNTIME.md). Mobile SHA-256 uses the explicit `crypto` 3.0.7 dependency; this promotes the existing locked package from transitive to direct, without a version upgrade.

Generated dependencies, build output, local platform settings, IDE metadata, and signing configuration must not be committed. Keep `pubspec.yaml`, `pubspec.lock`, source code, tests, assets, and required Android/iOS project files tracked.

## Run replay validation

Verified local V2 playtests support **Replay this snapshot**, with fixed-tick movement and derived world input. See [the format, usage and fixture commands](../../docs/SWAYBOUND_RUN_REPLAYS.md). Reports preserve replay provenance.

## Shared Paper Theatre artwork

The game and Web canvas now render the same generated vector pack. Presentation
uses named resources and cached pictures; maps and simulation remain independent
of the skin. See the [editable art source and regeneration guide](../../art/paper-theatre/README.md)
and its current production-candidate acceptance limits.

## Chapters 1–4: Campus comic artwork

Colour and camera brightness gameplay are retired. Camera-only `colour-garden`
is removed; `shadow-theatre` becomes 3-3 Rhythm Theatre with rhythm and traversal
retained. Mixed rooms lose only camera devices and dependencies. Old clears
remain; changed-map or removed-stage resumes restart with the existing warning.
Camera gameplay acquisition/processing/preview code is removed; historical wire
identities remain readable but cannot execute. **Workshop QR scanning remains**
through `lib/playtests/qr_capture.dart` and `qr_decoder.dart`, with its own camera owner, decoder and PIN fallback.
See [review corrections](../../docs/evidence/2026-10-02-campus-comic-review/README.md).

The integrated campaign uses main's schema-v3 progress format, including scenic
5-3 and legacy access to 5-4. Existing v1/v2 saves migrate through the same reader;
v3 saves remain readable and unknown future formats cannot be overwritten.
Continuations for temporarily absent stages remain preserved. See
[save compatibility checks](../../docs/evidence/2026-10-02-campus-save-compatibility/README.md).
Courtyard signage now matches Hiwa's bilingual layout. At the user's request,
the subsequent darker terrain, red mechanism art and extra character registration
were reverted; the earlier artwork remains active. See
[the selective rollback](../../docs/evidence/2026-10-02-campus-art-rollback/README.md).

The subsequent background-only colour-hold pass replaces eight campus settings
while retaining that foreground. Complete landscape panoramas fit proportionally
inside the display safe area; newly painted scene extensions fill spare space.
Visible cyan/magenta print offsets are retained. Cropped background panning is removed without changing camera following, map geometry or
character scale. See
[phone-ratio previews and checks](../../docs/evidence/2026-10-02-campus-background-color-holds/README.md).

Use the normal `lib/main.dart` entry: **Home → Play Official Levels → Chapters
1–4**. The fourteen campus stages use the same `LevelHud`, `ThumbControls`,
`LevelMenuPanel`, settings and campaign completion actions as Chapter 5. The
stage title and Attempt text have no background fill. Completing **4-4 ·
Homeward Light** offers **Next · 5-1 · Glowworm Cavern**; Chapter 5 retains its
current four-stage order. See [official integration verification](../../docs/evidence/2026-10-02-campus-official-integration/README.md).

The fourteen official tutorial stages select `CampusAppearance` at the campaign
entry point. The existing simulation, collision geometry, animation states and
mechanism painter drive the comic atlas. Chapter 5 and public levels keep their
existing appearance. North Garden uses a clock face with
12 meaning north; it still uses the same compass input and locking thresholds.

The [production sources](../../art/campus-comic/production/README.md) preserve
the original generated PNGs, prompts, references and crop/anchor measurements.
Run `python3 scripts/campus-comic/build-art.py --check` from the repository root
to verify the byte-preserving exports. Only assets needed by the current campus
scene are decoded; the game owns and disposes them on exit.

From the repository root, capture all fourteen actual entry screens with:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter \
SWAYBOUND_CAMPUS_ART_CAPTURE=../../art/campus-comic/production/review/p2 \
bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_art_test.dart
```

See the [review gallery](../../art/campus-comic/production/review/index.html) and
[verification record](../../docs/evidence/2026-10-02-campus-comic-integration/README.md).
Widget captures use simulated sensors; they do not certify real-phone sensor
behaviour or frame performance.

## Chapter 5-1: Glowworm Cavern

The official offline journey now includes `glowworm-cavern` after 4-4. It uses
`assets/levels/glowworm-cavern.stage.json` to bind four continuous regions (outside, entrance, depths and underground river)
under one completion identity, with six checkpoints inside those regions. See [the bilingual guide](../../docs/SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md),
[four-region bounds decision](../../docs/adr/0003-bound-four-continuous-glowworm-regions.md)
and [current verification and device checklist](../../docs/evidence/2026-09-28-glowworm-four-regions/README.md).

`lib/gameplay/glowworm/` separates pure deterministic mechanics/stage lifecycle,
native capture, controller ownership and gouache rendering. New mechanics also
execute in the desktop Dart runtime. Existing ordinary levels retain their
renderer and sensor defaults. Remote publication/PIN snapshot support has not
been expanded by this offline addition.

Run the full application with `flutter run --profile --target lib/main.dart -d <device-id>`.
Home, journey, settings and earlier chapters remain available. Chapter 5 follows
4-4 under the existing unlock rules; its paper menu includes guide, checkpoint
recovery, full restart, settings and save/leave confirmation.

For a debug/profile direct entry, without unlocking or changing journey saves:

```bash
flutter run --profile --target lib/glowworm_main.dart -d <device-id>
```

Native preview saves are separate under `swaybound/glowworm-production-preview`.
The inspection entry defaults to **Full cave lighting · test only** so the
route and background can be reviewed without the darkness mask. Toggle it off
in Pause to check normal lighting. This changes presentation only and is absent
from the ordinary campaign/release route. Light footprints themselves now pass
through terrain and low arches without tile-shaped shadows.
The pause menu's **Copy test report** includes frame timings, stage identity and
whether inspection lighting was active.
The latest [cave-review revision](../../docs/evidence/2026-09-28-glowworm-cave-review/README.md)
connects the cave roof, uses hanging stalactites for slide passages, removes
lateral currents while retaining their assets, and redraws the ferry. **The mirror
alcove** now has a required light bridge between level banks: stand on its gold
mark, rotate like a steering wheel to align the beam, hold briefly, then cross.
The official campaign remains `lib/main.dart`; the older P2 prototype remains
`lib/glowworm_p2_main.dart`. Do not use P2 evidence as production acceptance.

From the repository root, check/export assets and build a local author preview:

```bash
node scripts/glowworm/build-art.mjs --check
python3 scripts/glowworm/verify-legacy.py
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/glowworm/build-preview.sh
python3 -m http.server 8767 --bind 127.0.0.1 --directory apps/mobile/build/glowworm-production-web
```

Open `http://127.0.0.1:8767/`. `?section=1` opens the entrance, `?section=2` the depths and
`?section=3` the underground river (zero-based author inspection). Browser controls
are explicitly equivalent input with session-only saves, not hardware evidence.
The Web editor accepts ordinary V2 maps within 16,384 cells and 512 KiB of
canonical JSON, including the nine component definitions. A region document may
be imported only if it independently satisfies those ordinary limits; importing
a document does not confer official stage identity or trusted provenance. `node scripts/glowworm/build-level.mjs` regenerates
the official `.region.json` maps and manifest after building contracts. Their
official-only cap is 512×48 cells, 128 entities and 786432 canonical bytes; public
V2 uses the separate [authoring resource budget](../../docs/adr/0006-bound-authoring-by-resource-budget.md). Historical small maps live in test fixtures.

## Chapter 5-2: Alpine Ascent

The official journey includes **5-2 · Alpine Ascent** after Glowworm Cavern.
Use `flutter run --profile --target lib/main.dart -d <device-id>` for Home,
Chapter 5, ordinary paper menus and journey saves. Completing 5-1 unlocks 5-2;
its checkpoints and final sunrise completion use the same campaign storage.

Six bounded regions climb through rain, snow, camp, the upper mountain,
protected cliffs and sunrise. Three ordinary climbing regions include short
consecutive crumbling-stone runs. Upper-mountain snowballs use readable warnings
and clear crossing intervals. Up/Down climbs walls; short sounds set pitons or
light the torch. Sustained voice resists wind only on the authored snow slope.

The separate `lib/alpine_main.dart` debug/profile entry keeps isolated saves,
region inspection and diagnostic reports. It does not unlock campaign stages.
See [playtest instructions](../../docs/ALPINE_PLAYTEST.md) and the
[guide](../../docs/SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md).

Web themes reuse horizontal materials, timber/rock bridges and crumbling stones.
Official mountains and camp/summit scenes remain outside the editor. Current art,
concept references, prompts and reproduction instructions live in
[the production pack](../../art/alpine-ascent/production/README.md).
Historical 5-2 evidence and unused art trials have been removed; final evidence
will be prepared after user confirmation.


## Campaign comic and picture-book stories

The normal Home → **Play Official Levels** flow includes six stories: the new
profile introduction, entry to 5-1, completion of 5-1 and 5-2, departure from Sky
Tower within 5-3, and completion of 5-4. Sky Tower's story returns to the playable
orchard before 5-3 can finish. Journey story controls unlock at those boundaries
and allow standalone replay. Existing profiles receive eligible replays without
an introductory backlog. Workshop/public play does not trigger official stories.

Each complete page leads into separately illustrated phone landscape shots.
Pause, previous/next, transcript and skip support reading at your own pace;
returning from interruption keeps the story paused. Story saves are independent
of campaign schema 3. Explicit **Reset journey** resets both stores; ordinary
retry/replay never resets gameplay progress.

See [implementation and verification](../../docs/evidence/2026-10-03-story-cinematics/README.md)
and [production art gallery](../../art/story-cg/production/review/index.html).
Check the asset package with `python3 scripts/story-cg/build-art.py --check` from
the repository root. Use the regular `lib/main.dart` build for device review.

## Chapter 5-4: Beyond the Round Door

Use **`lib/main.dart`** for the integrated application: Home → Play official
levels → Chapter 5 → **5-4 · Beyond the Round Door**, unlocked after the scenic 5-3 (legacy access is retained).
For a signed device test package, run from the repository root:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
```

`lib/round_door_main.dart` is an isolated inspection entry with separate saves;
installing that target opens only the preview, without Home or the journey.
Both entries now use the same `paperTheme()` and the stage reuses `LevelHud`,
`ThumbControls`, `LevelMenuPanel`, settings and campaign save/completion handling.
See [campaign/UI verification](../../docs/evidence/2026-10-01-round-door-campaign/README.md).

The normal `lib/main.dart` campaign places **5-4** after The Colours Along the Way. It includes seven connected regions: a watermill orchard, Orren’s cloak gift, thermal flight, linked vents, lava tide, basalt rockfall, Brin and Tavi’s cooperative crossing and echo-assisted escape, a final bridge raised from the far bank, and the return feast/paintbrush finale. The orchard is now 108 cells wide with four raised refuges, and the rescue route is 176 cells wide. Official long-map parsing reuses the existing bounded 5-1 path without changing public editor limits. Upward gouache wind particles mark the cloak lift; three/four-rock crumbling sequences require quick passage. Landing on the first lava island starts the irregular-surface rise. Echo stones share the headlamp sound input; the final bridge has a wider reverse crank. After the brush-raising scene, control returns and entering the last round door completes the stage. Completing scenic 5-3 unlocks it for new saves; verified legacy access and round-door continuations are retained without pre-clearing 5-3.

See the [current guide](../../docs/SWAYBOUND_CHAPTER_5_LEVEL_4_GUIDE.md) and [revision log](../../docs/SWAYBOUND_CHAPTER_5_LEVEL_3_REVISION_LOG.md) for the isolated preview, exact checks and remaining device acceptance, and the [Chapter 5 reuse audit](../../docs/SWAYBOUND_CHAPTER_5_REUSE_REPORT.md) for shared code and the remaining orchestration duplication.

## Chapter 5-3: The Colours Along the Way

The normal campaign includes eleven short, safe scenic scenes: Waipoua, Te Paki, Abel Tasman, Rotorua, Napier, Queenstown, Milford, Tekapo, Auckland street, Sky Tower interior and a separate watermill-orchard closing scene. The former Jump control is Interact; this stage never jumps. Performances finish naturally, while the forest, geothermal, music and telescope moments remain repeatable. Milford uses the established native rightward-tilt rowing capture, with a labelled arrow fallback when hardware is unavailable. Scene outfits, painted sky-animation frames, an original accordion/guitar duet and opaque themed loading transitions complete the route. The round-door journey remains 5-4 with unchanged content identity and progress. Known pre-refinement 5-3 saves recover at the entrance of the same scene.

Implementation, local checkpoints and verification are recorded in [the refinement implementation record](../../docs/SWAYBOUND_SCENIC_REFINEMENT_IMPLEMENTATION.md).

The integrated 5-3 page uses the same `LevelHud`, `SensorGameplayHint`,
`ThumbControls` and `LevelMenuPanel` as the other Chapter 5 stages. Pause exposes
Continue, Restart options, Stage guide, Settings and Return to journey. Recovery
offers Return to checkpoint and Restart entire level; leaving after a failed
save requires an explicit unsaved-exit confirmation. Interact replaces Jump
inside the shared controls, and performances still finish without a skip action.
Completion uses the campaign save status and Next button to enter 5-4. See
[the Chapter 5 UI verification](../../docs/evidence/2026-10-02-scenic-chapter-ui/README.md).

Run the normal app using `lib/main.dart`. A separate inspection target uses isolated native preview saves and never unlocks campaign progress:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh run --profile --target lib/scenic_main.dart -d <device-id>
```

The preview pause menu can select a region. For local browser inspection:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/scenic/build-preview.sh
python3 -m http.server 8769 --bind 127.0.0.1 --directory apps/mobile/build/scenic-production-web
```

The temporary browser wrapper leaves the mobile platform configuration unchanged. Browser preview saves are session-only; native preview saves use `swaybound/scenic-production-preview`. Use touch arrows or A/D to move, and the single **Interact** button, E or Space for contextual actions. This stage has no jumping or skip control. Surfing owns its movement; Milford uses rightward tilt with an arrow fallback when motion is unavailable. Tekapo retains its telescope/meteor interaction, followed by an explicit church/aurora interaction and a walk to the far-right endpoint. Only the far-right orchard exit, after the four cameo NPCs have departed, completes 5-3.

See the [implementation and test handoff](../../docs/SWAYBOUND_SCENIC_IMPLEMENTATION.md), [production gallery](../../art/nz-scenic-journey/production/index.html), and [design guide](../../docs/SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md). Device performance and the user's complete playtest remain separate acceptance steps.

## Chapter 5 teammate Easter eggs

The final 5-3 orchard now has four teammate cameos who walk left, greet the
traveller and leave before the far-right completion. The final 5-4 feast adds
their table on the left. At the start of 5-1's Glowworm Cavern, walking all the
way left enters an optional project meeting; walking right returns to the normal
cavern start. See the [review routes, artwork, saves and local recovery guide](../../docs/SWAYBOUND_EASTER_EGGS_IMPLEMENTATION.md)
and [runtime captures](../../docs/evidence/2026-10-03-teammate-cameos/README.md).

## Mobile artwork exports

Wanderfold runtime art and launcher sources are tracked in
[the production asset directory](../../art/wanderfold-mobile-ui/production/README.md).
Generation uses `python3 scripts/generate-wanderfold-mobile-art.py` from the root
with Pillow 12.2.0; `--check` needs only standard-library Python 3 and is included
in `npm run check:art`. No new application package or lockfile is required.
`scripts/generate-brand.mjs` owns Web/legacy references and no longer exports
Mobile icons. Display labels are Wanderfold; original application IDs, the
`swaybound` link scheme and save roots remain stable.

## Owner playtest feedback, 4 October 2026

The joystick now fades while idle and appears immediately at a fresh eligible
touch; Jump uses an upward arrow. Controls has larger inline adjustment panels,
a full painted preview and an outlined Back action. Chapter 5 uses material
activation/locked cues, scene-matched `Slide!` signs, regional soundscapes and
checkpoint melodies. Gameplay adds differentiated haptics, compact outlined
scene names, short hint/dialogue text and centred 1.6-second death notices; full
traversal instructions remain in Take a breath → Stage guide. Scenic 5-3 keeps
its Interact-only contract and the original accordion/guitar duet. See
[implementation, exact checks and phone delivery](../../docs/evidence/2026-10-04-wanderfold-playtest-feedback/README.md)
and [original audio synthesis/ownership](../../art/audio/chapter5/README.md).

The subsequent owner corrections replace procedural Chapter 5 cue decorations
with generated gouache signs, latch housings/pins and the Alpine safety rope,
matched to existing painted props. Automatic Chapter 5 scene/resource/story
handoffs keep their busy gates without displaying Take a breath; actual pause,
background and recovery still require Continue. Weather is quieter and sparse,
Auckland uses gentle crowd cheering, and Te Paki uses sea only. Scenic walking
effects are removed. Sky Tower's flat title and Attempt are white; Milford Sound
is unchanged. See [current artwork, audio and delivery evidence](../../docs/evidence/2026-10-04-wanderfold-painted-assets-feedback/README.md).

## Campaign entry and regional artwork follow-up (#130)

Each Home → **Play Official Levels** entry shows a black, two-second sound
recommendation with a white headphones icon before the usual story/campaign
flow. The interval pauses in the background. All gameplay titles, Attempt counters
and death notices use flat white text. Friends Crossing now loads its chase
ledge artwork based on the actual map entities. Production-atlas sweeps cover
all 42 official maps/regions. The retirement audit confirms Device experiments
and Built-in workshop sample remain absent while ordinary chapter selection,
Workshop play and old-save compatibility remain supported. See
[verification and captures](../../docs/evidence/2026-10-04-mobile-scene-polish/README.md).

The shared painted-atlas renderer also isolates missing decoded sheets: a
visible paper placeholder remains until a bounded repair restores the original
art. Recovery retains decode limits, repaints stationary views and discards
late results after disposal. Missing-sheet diagnostics remain visible to tests;
normal production sweeps require zero recovery events. Official campaign
landings are silent while landing haptics remain enabled. The orchard sluice
uses its painted artwork without the former flat green overlay. Follow-up
fault-injection evidence is included in the verification record above.

The next 5-1 review removes the single Depths spike overlapping its first Slide
sign, with exact migration for known checkpoints and unchanged slide geometry.
Ferry shore movement now forwards jump/landing feedback. Android native capture
also preserves the next stage's listener when the completed route disposes;
iOS keeps its existing native lifecycle. See [reproduction and validation](../../docs/evidence/2026-10-04-depths-ferry-handoff/README.md).

### Rightward Slide preservation

Slide definition version 2 and the Workshop direction upgrade are withdrawn.
All new and existing supported Slide reaches use V1's speed-only parameters.
The shared gesture, low-ceiling behavior, sign approach, fresh-neutral checks
and proximity input selection are restored to the pre-merge Mobile revision
`90862d8`. Other Workshop mechanisms remain available. Retired V2 snapshots are
rejected without rewriting them; official map bytes and save identities stay
unchanged. Rendering derives read-only rightward cue metadata and cannot alter
input ownership or movement.

### Quiet calibration with speaker music

Chapter 5 temporarily lowers simultaneous background playback during its two
quiet seconds, then restores the original gain over 0.4 seconds and checks
about 0.6 seconds of the restored music before enabling sound actions. The
brief second phase says **Stay quiet while music returns.** Checkpoint melodies
wait until ready. Pause, leaving and scene changes cancel pending restoration;
volume preferences and both platforms' native recording/haptic settings stay
unchanged. Music-off and non-listening scenes retain their existing behavior.
