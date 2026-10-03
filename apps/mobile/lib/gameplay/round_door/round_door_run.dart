import '../../levels/round_door_stage.dart';
import '../input/world_input_frame.dart';
import '../movement/player_input_frame.dart';
import '../movement/player_kinematic_state.dart';
import '../run_completion.dart';
import '../world/level_checkpoint.dart';
import '../world/level_simulation.dart';
import 'cave_pursuit.dart';
import 'round_door_encounters.dart';
import 'cloak_glide.dart';
import 'round_door_rescue.dart';

/// Story ownership only: movement, bridges, crumbling stones and retry physics
/// remain in LevelSimulation. The portable section checkpoint is reused.
class RoundDoorRun {
  RoundDoorRun(this.stage) {
    _load(0);
  }
  final RoundDoorStage stage;
  late LevelSimulation world;
  late RoundDoorEncounters encounters;
  late CloakGlide glide;
  late CavePursuit pursuit;
  RoundDoorRescue? rescue;
  int sectionIndex = 0,
      ticks = 0,
      deaths = 0,
      attempts = 1,
      revision = 0,
      saveRevision = 0;
  bool paused = true,
      completed = false,
      sceneStarted = false,
      sceneDone = false;
  double sceneSeconds = 0, walkDistance = 0, facing = 1;
  LevelCheckpoint? _rest;
  int _minimumInputTick = 0;
  RunInputUsage usage = RunInputUsage();
  RoundDoorSection get section => stage.sections[sectionIndex];
  PlayerKinematicState get player => world.player;
  bool get cinematic => sceneStarted && !sceneDone;
  bool get hasRest => _rest != null;
  bool get hasCloak =>
      sectionIndex > 1 ||
      (section.zone == 'threshold' &&
          (sceneDone || (cinematic && sceneSeconds >= 11)));
  bool get hasBrush =>
      completed ||
      (section.zone == 'feast' && (sceneDone || sceneSeconds >= 26));
  double get elapsedSeconds => ticks / 120;
  double get sceneDuration => switch (section.zone) {
    'threshold' => 18,
    'companions' => 10,
    _ => 32,
  };
  double get sceneAnchor => section.course.rescue?.farCheckpoint ?? 350;
  double get afterSceneAnchor =>
      section.course.rescue?.afterScene ??
      (section.zone == 'feast' ? 656 : 650);
  void _load(int index) {
    _minimumInputTick = ticks + 1;
    sectionIndex = index;
    world = LevelSimulation.fromV2(
      section.document,
      remotelyControlledTransports: {?section.course.watermill},
    )..setPaused(paused);
    encounters = RoundDoorEncounters(section.course);
    glide = CloakGlide(section.course.thermals);
    pursuit = CavePursuit(hops: section.course.rescue?.hops ?? const []);
    rescue = section.course.rescue == null
        ? null
        : RoundDoorRescue(section.course.rescue!, pursuit);
    sceneStarted = sceneDone = false;
    sceneSeconds = walkDistance = 0;
    facing = 1;
    pursuit.reset();
    revision++;
  }

  void setPaused(bool value) {
    if (value) {
      _minimumInputTick = ticks + 1;
      rescue?.clearInput();
    }
    paused = value;
    world.setPaused(value);
  }

  List<LevelEvent> step(
    PlayerInputFrame input,
    WorldInputFrame signals, {
    MovementInputMode movementMode = MovementInputMode.touch,
  }) {
    if (paused || completed) return const [];
    ticks++;
    usage.movement(movementMode, input);
    usage.world(signals, ticks);
    if (cinematic) {
      sceneSeconds += 1 / 120;
      if (sceneSeconds >= sceneDuration) return _finishScene();
      return const [];
    }
    var local = WorldInputFrame(
      {
        for (final e in signals.samples.entries)
          if (e.value.tick >= _minimumInputTick &&
              signals.usable(e.key, ticks) != null &&
              ticks - e.value.tick <= world.ticks + 1)
            e.key: WorldSample(
              value: e.value.value,
              tick: world.ticks + 1 - (ticks - e.value.tick),
              sequence: e.value.sequence,
              quality: e.value.quality,
              confidence: e.value.confidence,
              saturation: e.value.saturation,
              origin: e.value.origin,
            ),
      },
      targets: {
        for (final e in signals.targets.entries)
          if (signals.samples[e.key]!.tick >= _minimumInputTick &&
              signals.usable(e.key, ticks) != null &&
              ticks - signals.samples[e.key]!.tick <= world.ticks + 1)
            e.key: e.value,
      },
    );
    final before = player;
    var lift = 0.0;
    if (world.phase == LevelPhase.playing) {
      encounters.step();
      encounters.preparePressure(world);
      lift = glide.prepare(player, input, world.tuning, hasCloak: hasCloak);
      local = rescue?.prepare(world, local) ?? local;
      rescue?.afterStep(world);
    }
    final events = world
        .step(
          rescue?.closing == true ? PlayerInputFrame.idle : input,
          worldInput: local,
          encounterHazards: [
            ...encounters.hazards,
            if (rescue != null &&
                !rescue!.closed &&
                pursuit.active &&
                pursuit.seconds >= 1.2)
              pursuit.hitbox,
          ],
          accelerationY: lift,
        )
        .toList();
    encounters.prepareTide(world);
    glide.settle(player);
    if (input.horizontal != 0) facing = input.horizontal.sign;
    if (before.grounded &&
        player.grounded &&
        !events.contains(LevelEvent.died)) {
      walkDistance += (player.x - before.x).abs();
    }
    if (events.contains(LevelEvent.died)) {
      encounters.reset();
      glide.reset();
      deaths++;
      attempts++;
      revision++;
    }
    if (events.contains(LevelEvent.respawned)) {
      rescue?.restoreAtCheckpoint(world, thanksDone: sceneDone);
    }
    if (rescue case final aid?) {
      final farIndex = world.geometry.checkpoints.indexWhere(
        (b) => (b.left + b.right) / 2 == aid.course.farCheckpoint,
      );
      if (world.phase == LevelPhase.playing &&
          aid.atFarControl(world) &&
          !world.isCheckpointVisited(farIndex) &&
          world.captureScenicCheckpoint(horizontalReach: 64)) {
        events.add(LevelEvent.checkpoint);
      }
    }
    if (events.contains(LevelEvent.checkpoint)) _capture();
    final storyReady = rescue != null
        ? rescue!.canThank(world)
        : player.grounded && player.x >= sceneAnchor;
    if (section.scenic && !sceneStarted && storyReady) {
      if (rescue != null &&
          !world.captureScenicCheckpoint(horizontalReach: 64)) {
        throw StateError('Closed crossing must save at its far-bank control.');
      }
      sceneStarted = true;
      sceneSeconds = 0;
      world.clearInput();
      _capture();
      revision++;
    }
    if (events.contains(LevelEvent.completed)) {
      if (section.scenic && !sceneDone) return const [];
      if (sectionIndex + 1 < stage.sections.length) {
        _load(sectionIndex + 1);
        _capture();
      } else if (sceneDone && hasBrush) {
        completed = true;
        setPaused(true);
        saveRevision++;
        return const [LevelEvent.completed];
      }
      return const [];
    }
    return events;
  }

  List<LevelEvent> _finishScene() {
    sceneSeconds = sceneDuration;
    sceneDone = true;
    rescue?.finishThanks();
    revision++;
    world.placeAtSafeSupport(x: afterSceneAnchor, feet: 480);
    if (!world.captureScenicCheckpoint()) {
      throw StateError('A story handoff must occupy its authored checkpoint.');
    }
    _capture();
    return const [];
  }

  void skipScene() {
    if (cinematic && sceneSeconds >= 3) _finishScene();
  }

  void _capture() {
    _rest = LevelCheckpoint.decode({
      'version': 2,
      'rules': 'swaybound-1/section-checkpoint-1',
      'contentHash': stage.contentHash,
      'section': sectionIndex,
      'ticks': ticks,
      'attempts': attempts,
      'deaths': deaths,
      'inputModes': usage.modes,
      'local': world.exportCheckpoint(inputModes: usage.modes)?.toJson(),
      'scenicMark': section.scenic ? (sceneDone ? 1 : 0) : null,
    });
    saveRevision++;
  }

  LevelCheckpoint? snapshot() => completed || _rest == null
      ? null
      : LevelCheckpoint.decode({
          ..._rest!.toJson(),
          'ticks': ticks,
          'attempts': attempts,
          'deaths': deaths,
          'inputModes': usage.modes,
        });
  static void validateSaved(RoundDoorStage stage, LevelCheckpoint saved) {
    if (!saved.sectioned ||
        saved.toJson().containsKey('scenicCameos') ||
        saved.contentHash != stage.contentHash ||
        saved.section >= stage.sections.length ||
        (saved.scenicMark != null &&
            (!stage.sections[saved.section].scenic || saved.scenicMark! > 1))) {
      throw const FormatException(
        'Checkpoint does not match round-door stage.',
      );
    }
    final section = stage.sections[saved.section];
    final restored = LevelSimulation.fromV2(section.document);
    if (saved.local case final local?) {
      restored.restoreSavedCheckpoint(local);
    }
    if (section.zone == 'feast' &&
        saved.scenicMark == 1 &&
        (saved.local == null || restored.player.x < 656)) {
      throw const FormatException(
        'Brush gift requires its post-feast checkpoint.',
      );
    }
    if (section.course.rescue case final rescue?) {
      final bridge = restored.mechanisms!.view(rescue.rescueBridge);
      if (saved.scenicMark == 1 &&
          (saved.local == null ||
              restored.player.x < rescue.afterScene - 32 ||
              bridge.active ||
              bridge.foldProgress > .001 ||
              !restored.mechanisms!.view(rescue.exitGate).active)) {
        throw const FormatException('Aid scene requires a secured crossing.');
      }
    }
  }

  void restore(LevelCheckpoint saved) {
    validateSaved(stage, saved);
    ticks = saved.ticks;
    attempts = saved.attempts + 1;
    deaths = saved.deaths;
    usage = RunInputUsage.fromModes(saved.inputModes);
    _rest = saved;
    _recover();
  }

  void _recover() {
    final saved = snapshot();
    _load(saved?.section ?? sectionIndex);
    if (saved?.local case final local?) world.restoreSavedCheckpoint(local);
    if (saved?.scenicMark == 1) {
      sceneStarted = sceneDone = true;
      sceneSeconds = sceneDuration;
      world.placeAtSafeSupport(x: afterSceneAnchor, feet: 480);
    }
    rescue?.restoreAtCheckpoint(world, thanksDone: sceneDone);
    setPaused(true);
  }

  void returnToRest() {
    if (!completed) {
      attempts++;
      _recover();
    }
  }

  void restart() {
    _rest = null;
    usage = RunInputUsage();
    ticks = deaths = 0;
    attempts = 1;
    completed = false;
    _load(0);
    setPaused(true);
    saveRevision++;
  }

  void inspectSection(int index) {
    if (index < 0 || index >= stage.sections.length) {
      throw RangeError.index(index, stage.sections);
    }
    _rest = null;
    completed = false;
    _load(index);
    setPaused(true);
  }

  RunCompletion get completion => usage.completed(
    attempts: attempts,
    durationMs: (elapsedSeconds * 1000).round(),
  );
}
