import '../../levels/alpine_stage.dart';
import '../input/world_input_frame.dart';
import '../movement/player_input_frame.dart';
import '../movement/player_kinematic_state.dart';
import '../run_completion.dart';
import '../world/level_checkpoint.dart';
import '../world/level_simulation.dart';

/// Stage lifecycle and cinematic timing, independent of Flutter and device I/O.
class AlpineRun {
  AlpineRun(this.stage) {
    world = LevelSimulation.fromV2(stage.sections.first.document)
      ..setPaused(true);
  }
  final AlpineStage stage;
  late LevelSimulation world;
  int sectionIndex = 0, ticks = 0, deaths = 0, attempts = 1;
  int revision = 0, saveRevision = 0;
  bool paused = true,
      completed = false,
      sceneStarted = false,
      sceneDone = false;
  double sceneSeconds = 0, walkDistance = 0, climbDistance = 0;
  double facing = 1;
  LevelCheckpoint? _rest;
  RunInputUsage usage = RunInputUsage();
  AlpineSection get section => stage.sections[sectionIndex];
  PlayerKinematicState get player => world.player;
  bool get cinematic => section.scenic && sceneStarted && !sceneDone;
  double get sceneDuration => section.zone == 'camp' ? 30 : 48;
  double get elapsedSeconds => ticks / 120;
  bool get hasRest => _rest != null;

  void _load(int index) {
    world.clearInput();
    sectionIndex = index;
    world = LevelSimulation.fromV2(section.document)..setPaused(paused);
    sceneStarted = sceneDone = false;
    sceneSeconds = walkDistance = climbDistance = 0;
    facing = 1;
    revision++;
  }

  void setPaused(bool value) {
    paused = value;
    world.setPaused(value);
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

  List<LevelEvent> step(
    PlayerInputFrame input,
    WorldInputFrame signals, {
    double climbIntent = 0,
    MovementInputMode movementMode = MovementInputMode.touch,
  }) {
    if (paused || completed) return const [];
    ticks++;
    usage.movement(
      movementMode,
      climbIntent == 0 ? input : const PlayerInputFrame(horizontal: 1),
    );
    usage.world(signals, ticks);
    if (cinematic) {
      sceneSeconds += 1 / 120;
      if (sceneSeconds >= sceneDuration) return _finishScene();
      return const [];
    }
    final local = WorldInputFrame(
      {
        for (final entry in signals.samples.entries)
          if (signals.usable(entry.key, ticks) != null &&
              ticks - entry.value.tick <= world.ticks + 1)
            entry.key: WorldSample(
              value: entry.value.value,
              tick: world.ticks + 1 - (ticks - entry.value.tick),
              sequence: entry.value.sequence,
              quality: entry.value.quality,
              confidence: entry.value.confidence,
              saturation: entry.value.saturation,
              origin: entry.value.origin,
            ),
      },
      targets: {
        for (final e in signals.targets.entries)
          if (signals.usable(e.key, ticks) != null &&
              ticks - signals.samples[e.key]!.tick <= world.ticks + 1)
            e.key: e.value,
      },
    );
    final before = player;
    final events = world.step(
      input,
      worldInput: local,
      climbIntent: climbIntent,
    );
    if (input.horizontal != 0) facing = input.horizontal.sign;
    if (before.grounded &&
        player.grounded &&
        !events.contains(LevelEvent.died)) {
      walkDistance += (player.x - before.x).abs();
    }
    if (world.alpine?.climbing == true) {
      climbDistance += (player.y - before.y).abs();
    }
    if (events.contains(LevelEvent.died)) {
      deaths++;
      attempts++;
      revision++;
    }
    if (events.contains(LevelEvent.checkpoint)) _capture();
    if (section.scenic &&
        !sceneStarted &&
        player.grounded &&
        player.x >= (section.zone == 'camp' ? 330 : 255)) {
      sceneStarted = true;
      sceneSeconds = 0;
      world.clearInput();
      _capture();
      revision++;
    }
    if (events.contains(LevelEvent.completed)) {
      if (section.scenic && !sceneDone) return const [];
      _load(sectionIndex + 1);
      _capture(); // A visible trailhead at each new environment is a safe rest.
      return const [];
    }
    return events;
  }

  List<LevelEvent> _finishScene() {
    sceneSeconds = sceneDuration;
    sceneDone = true;
    revision++;
    if (section.zone == 'summit') {
      completed = true;
      setPaused(true);
      saveRevision++;
      return const [LevelEvent.completed];
    }
    world.placeAtSafeSupport(x: 730, feet: 480);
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
  static void validateSaved(AlpineStage stage, LevelCheckpoint saved) {
    if (!saved.sectioned ||
        saved.contentHash != stage.contentHash ||
        saved.section >= stage.sections.length ||
        (saved.scenicMark != null &&
            (!stage.sections[saved.section].scenic ||
                saved.scenicMark! > 1 ||
                saved.section == 5 && saved.scenicMark == 1))) {
      throw const FormatException('Checkpoint does not match alpine stage.');
    }
    if (saved.local case final local?) {
      LevelSimulation.fromV2(stage.sections[saved.section].document)
          .restoreSavedCheckpoint(local);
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
      world.placeAtSafeSupport(x: 730, feet: 480);
    }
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
    completed = false;
    ticks = deaths = 0;
    attempts = 1;
    _load(0);
    setPaused(true);
    saveRevision++;
  }

  RunCompletion get completion => usage.completed(
    attempts: attempts,
    durationMs: (ticks * 1000 / 120).round(),
  );
}
