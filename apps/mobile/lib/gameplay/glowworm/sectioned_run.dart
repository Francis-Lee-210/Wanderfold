import 'dart:math' as math;

import '../../levels/component_catalogue.dart';
import '../../levels/sectioned_stage.dart';
import '../input/world_input_frame.dart';
import '../movement/player_input_frame.dart';
import '../movement/player_kinematic_state.dart';
import '../run_completion.dart';
import '../world/level_checkpoint.dart';
import '../world/level_simulation.dart';
import 'scenic_ferry.dart';
import '../easter_eggs/meeting_detour.dart';

enum FerryPhase { approach, manual, boarding, cruise, shore, complete }

/// Whole-stage lifecycle above ordinary V2 sections. No storage, native devices,
/// Flutter, wall-clock time or rendering. Only the final shore can complete it.
class SectionedRun {
  SectionedRun(this.stage) {
    world = LevelSimulation.fromV2(stage.sections.first.document);
    world.setPaused(true);
  }
  final SectionedStage stage;
  late LevelSimulation world;
  int sectionIndex = 0, ticks = 0, deaths = 0, attempts = 1;
  int revision = 0, saveRevision = 0;
  bool paused = true, completed = false;
  FerryPhase ferryPhase = FerryPhase.approach;
  double boatX = 360, boardingSeconds = 0, cruiseSeconds = 0;
  double deathSeconds = 0;
  // Presentation distance: excludes pauses, air time and region/respawn jumps.
  double walkDistance = 0;
  double landingSeconds = 0;
  bool _slideJumpInFlight = false;
  PlayerKinematicState? deathPose;
  int? scenicMark;
  LevelCheckpoint? _rest;
  MeetingDetour? meeting;
  bool get inMeeting => meeting != null;
  bool get meetingAvailable => stage.sections.length == 4 && sectionIndex == 1;
  double get presentationWalkDistance => meeting?.distance ?? walkDistance;
  var usage = RunInputUsage();
  int get restNumber => _rest == null
      ? 0
      : stage.sections[_rest!.section].checkpoint! +
            (_rest!.local?.checkpoint ?? 0);
  StageSection get section => stage.sections[sectionIndex];
  bool get onBoat =>
      section.ferry &&
      [
        FerryPhase.manual,
        FerryPhase.boarding,
        FerryPhase.cruise,
      ].contains(ferryPhase);
  bool get cinematic =>
      section.ferry &&
      [
        FerryPhase.boarding,
        FerryPhase.cruise,
        FerryPhase.shore,
        FerryPhase.complete,
      ].contains(ferryPhase);
  bool get npcAboard => cinematic && ferryPhase != FerryPhase.boarding;
  PlayerKinematicState get player =>
      meeting?.player ??
      (deathSeconds > 0
          ? deathPose!
          : onBoat
          ? PlayerKinematicState(x: boatX - 28, y: 754, grounded: true)
          : world.player);
  double get elapsedSeconds => ticks / 120;
  double get scenicStorySeconds => cruiseSeconds * 120 / stage.scenicSeconds;
  void _load(int index) {
    meeting = null;
    final candidate = LevelSimulation.fromV2(stage.sections[index].document);
    final lamp = world.cavern?.lampSeconds;
    world.clearInput();
    world = candidate;
    if (lamp != null && world.cavern != null) world.cavern!.lampSeconds = lamp;
    sectionIndex = index;
    walkDistance = 0;
    landingSeconds = 0;
    _slideJumpInFlight = false;
    world.setPaused(paused);
    revision++;
  }

  /// Explicit author inspection; the normal campaign never invokes this path.
  void inspectSection(int index) {
    if (index < 0 || index >= stage.sections.length) {
      throw RangeError.index(index, stage.sections);
    }
    _rest = null;
    _load(index);
    setPaused(true);
  }

  void setPaused(bool value) {
    paused = value;
    world.setPaused(value);
    if (value) meeting?.clearInput();
  }

  List<LevelEvent> step(
    PlayerInputFrame input,
    WorldInputFrame signals, {
    MovementInputMode movementMode = MovementInputMode.touch,
  }) {
    if (paused || completed) return const [];
    ticks++;
    if (deathSeconds > 0) {
      deathSeconds = math.max(0, deathSeconds - 1 / 120);
      if (deathSeconds == 0) _recover();
      return const [];
    }
    usage.movement(movementMode, input);
    usage.world(signals, ticks);
    if (meeting case final room?) {
      if (room.step(input)) {
        meeting = null;
        world.placeAtSafeSupport(
          x: world.geometry.spawn.x,
          feet: world.geometry.spawn.y + world.tuning.playerHalfHeight,
        );
        world.clearInput();
        world.cavern?.facing = 1;
        walkDistance = 0;
        revision++;
      }
      return const [];
    }
    if (section.ferry) return _stepFerry(input, signals);
    // Samples are timestamped on the whole-stage clock. Retimestamp only their
    // age, never stale data, into this section's independent fixed-step clock.
    final events = _walkStep(input, _localFrame(signals));
    if (events.contains(LevelEvent.died)) {
      deaths++;
      attempts++;
      deathPose = world.player;
      deathSeconds = .45;
      world.clearInput();
      revision++;
      return const [LevelEvent.died];
    }
    if (events.contains(LevelEvent.checkpoint)) _capture();
    if (meetingAvailable &&
        input.horizontal < 0 &&
        world.player.grounded &&
        world.player.x <= 44) {
      world.clearInput();
      meeting = MeetingDetour();
      revision++;
      return const [];
    }
    if (events.contains(LevelEvent.completed)) {
      _load(sectionIndex + 1);
      return const [];
    }
    return events;
  }

  List<LevelEvent> _walkStep(PlayerInputFrame input, WorldInputFrame signals) {
    final before = world.player;
    final wasSliding = world.cavern?.sliding ?? false;
    final events = world.step(input, worldInput: signals);
    final after = world.player;
    if (events.contains(LevelEvent.jumped)) {
      _slideJumpInFlight = wasSliding;
    }
    landingSeconds = math.max(0, landingSeconds - world.tuning.fixedStep);
    if (events.contains(LevelEvent.died)) {
      _slideJumpInFlight = false;
      landingSeconds = 0;
    } else if (!after.grounded) {
      landingSeconds = 0;
    } else if (!before.grounded) {
      if (_slideJumpInFlight && before.velocityY > 40) landingSeconds = .14;
      _slideJumpInFlight = false;
    }
    if (before.grounded &&
        after.grounded &&
        !(world.cavern?.sliding ?? false) &&
        !events.contains(LevelEvent.died)) {
      walkDistance += (after.x - before.x).abs();
    }
    return events;
  }

  WorldInputFrame _localFrame(WorldInputFrame input) => WorldInputFrame({
    for (final entry in input.samples.entries)
      if (input.usable(entry.key, ticks) != null &&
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
  });

  List<LevelEvent> _stepFerry(PlayerInputFrame input, WorldInputFrame signals) {
    const dt = 1 / 120;
    switch (ferryPhase) {
      case FerryPhase.approach:
        if (world.player.x >= 290) {
          ferryPhase = FerryPhase.manual;
          world.clearInput();
          revision++;
          return const [];
        }
        final events = _walkStep(input, _localFrame(signals));
        if (events.contains(LevelEvent.checkpoint)) _capture();
        if (events.contains(LevelEvent.died)) {
          deaths++;
          attempts++;
          _recover();
        }
        return events.where((e) => e != LevelEvent.completed).toList();
      case FerryPhase.manual:
        final tilt = signals.usable(ChannelSource.tiltX, ticks)?.value ?? 0;
        boatX = (boatX + tilt / 1000 * 76.8 * dt).clamp(360, 1440);
        if (boatX >= 1439.9) {
          ferryPhase = FerryPhase.boarding;
          boardingSeconds = 0;
          revision++;
        }
      case FerryPhase.boarding:
        boardingSeconds += dt;
        if (boardingSeconds >= 3) {
          ferryPhase = FerryPhase.cruise;
          scenicMark = 0;
          _capture();
          revision++;
        }
      case FerryPhase.cruise:
        cruiseSeconds = math.min(
          stage.scenicSeconds.toDouble(),
          cruiseSeconds + dt,
        );
        boatX = 1440 + 2210 * ScenicFerry.travelFraction(scenicStorySeconds);
        final mark = scenicStorySeconds >= 100
            ? 2
            : scenicStorySeconds >= 40
            ? 1
            : 0;
        if (scenicMark != mark) {
          scenicMark = mark;
          _capture();
        }
        if (cruiseSeconds >= stage.scenicSeconds) {
          _dock();
          scenicMark = 3;
          _capture();
        }
      case FerryPhase.shore:
        final events = _walkStep(input, WorldInputFrame.empty);
        if (events.contains(LevelEvent.completed)) {
          completed = true;
          ferryPhase = FerryPhase.complete;
          paused = true;
          revision++;
          return const [LevelEvent.completed];
        }
        // Walking resumes here; keep jump/landing feedback after disembarking.
        return events;
      case FerryPhase.complete:
        break;
    }
    return const [];
  }

  void _dock() {
    ferryPhase = FerryPhase.shore;
    boatX = 3650;
    world.placeAtSafeSupport(x: boatX - 28, feet: 768);
    world.setPaused(paused);
    revision++;
  }

  void skipToDock() {
    if (!section.ferry || ferryPhase != FerryPhase.cruise || completed) {
      return;
    }
    setPaused(true);
    scenicMark = 3;
    cruiseSeconds = stage.scenicSeconds.toDouble();
    _dock();
    _capture();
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
      'scenicMark': scenicMark,
    });
    saveRevision++;
  }

  LevelCheckpoint? snapshot() => _rest == null
      ? null
      : LevelCheckpoint.decode({
          ..._rest!.toJson(),
          'ticks': ticks,
          'attempts': attempts,
          'deaths': deaths,
          'inputModes': usage.modes,
        });
  void _recover() {
    deathSeconds = 0;
    deathPose = null;
    final saved = snapshot();
    final wasPaused = paused;
    ferryPhase = FerryPhase.approach;
    boatX = 360;
    boardingSeconds = cruiseSeconds = 0;
    scenicMark = null;
    _load(saved?.section ?? 0);
    if (saved?.local case final local?) world.restoreSavedCheckpoint(local);
    if (saved?.scenicMark case final mark?) _restoreScenic(mark);
    world.cavern?.reset(world.ticks);
    world.setPaused(wasPaused);
    paused = wasPaused;
    revision++;
  }

  void _restoreScenic(int mark) {
    scenicMark = mark;
    ferryPhase = FerryPhase.cruise;
    cruiseSeconds =
        (mark == 0
            ? 0
            : mark == 1
            ? 40
            : 100) *
        stage.scenicSeconds /
        120;
    boatX = 1440 + 2210 * ScenicFerry.travelFraction(scenicStorySeconds);
    if (mark == 3) {
      cruiseSeconds = stage.scenicSeconds.toDouble();
      _dock();
    }
  }

  void restore(LevelCheckpoint saved) {
    saved = migrateSaved(stage, saved);
    validateSaved(stage, saved);
    _rest = saved;
    ticks = saved.ticks;
    attempts = saved.attempts + 1;
    deaths = saved.deaths;
    usage.include(RunInputUsage.fromModes(saved.inputModes));
    paused = true;
    _recover();
    setPaused(true);
  }

  /// Migrate only the three known hazard-removal revisions. All surviving
  /// entities, terrain, rest positions and state must still validate exactly.
  static LevelCheckpoint migrateSaved(
    SectionedStage stage,
    LevelCheckpoint saved,
  ) {
    const original =
        '1a28ea49efc5d4e7745fd666ab109a351e543813973cf20e044c509f692108e7';
    const sheepTrail =
        '17472142c94cc5717c87ff23cdbc7facce05a9e0472774ce1a82d2af786858d9';
    const entrance =
        '6635453bc566e1e7331df96286ac3877538a4192b52e0fb7433f95740bfed2d1';
    const revised =
        '00d77cef69b1757f721dbd786091b08520045b734e876920280d5acdae324305';
    if (!saved.sectioned ||
        !{original, sheepTrail, entrance}.contains(saved.contentHash) ||
        stage.contentHash != revised) {
      return saved;
    }
    final data = saved.toJson()..['contentHash'] = revised;
    final removed = <String>[];
    String? previousLocal;
    if (saved.section == 0 && saved.contentHash == original) {
      previousLocal =
          'd10aaf6516f4e79c4d408351a5ef3d780c0e1d1b17cba538fea3feffb77acd30';
      removed.addAll(['spikeUp-2', 'spikeUp-12', 'spikeUp-13', 'spikeUp-14']);
    } else if (saved.section == 1 && saved.contentHash != entrance) {
      previousLocal =
          '535e3d530aec461652f5b889221e0159cd0a66a0a453416e2a2cb9e7d5276f0a';
      removed.add('spikeUp-27');
    } else if (saved.section == 2) {
      previousLocal =
          '62a16f1ddaa26c2e3252da7dd8d7b1495c0400e760a196856a195c89827ac57e';
      removed.add('spikeUp-39');
    }
    if (previousLocal != null) {
      final local = saved.local;
      if (local?.contentHash != previousLocal) {
        throw const FormatException(
          'Unknown hazard-removal checkpoint revision.',
        );
      }
      final localData = local!.toJson();
      final mechanisms = localData['mechanisms'] as Map;
      for (final id in removed) {
        if (!mechanisms.containsKey(id)) {
          throw const FormatException('Missing previous hazard entity.');
        }
        mechanisms.remove(id);
      }
      data['local'] = localData
        ..['contentHash'] = stage.sections[saved.section].document.contentHash;
    }
    final migrated = LevelCheckpoint.decode(data);
    validateSaved(stage, migrated);
    return migrated;
  }

  static void validateSaved(SectionedStage stage, LevelCheckpoint saved) {
    if (!saved.sectioned ||
        saved.contentHash != stage.contentHash ||
        saved.section >= stage.sections.length ||
        stage.sections[saved.section].checkpoint == null ||
        saved.toJson().containsKey('scenicCameos') ||
        (saved.scenicMark != null && !stage.sections[saved.section].ferry)) {
      throw const FormatException('Checkpoint does not match this stage.');
    }
    if (saved.local case final local?) {
      LevelSimulation.fromV2(stage.sections[saved.section].document)
          .restoreSavedCheckpoint(local);
    } else {
      throw const FormatException('A visible rest is required.');
    }
  }

  void returnToRest() {
    if (completed) return;
    attempts++;
    _recover();
    setPaused(true);
  }

  void restart() {
    _rest = null;
    usage = RunInputUsage();
    deathSeconds = 0;
    deathPose = null;
    completed = false;
    ticks = deaths = 0;
    attempts = 1;
    ferryPhase = FerryPhase.approach;
    boatX = 360;
    boardingSeconds = cruiseSeconds = 0;
    scenicMark = null;
    _load(0);
    setPaused(true);
    saveRevision++;
  }

  RunCompletion get completion => usage.completed(
    attempts: attempts,
    durationMs: (ticks * 1000 / 120).round(),
  );
}
