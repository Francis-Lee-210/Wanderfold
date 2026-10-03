import 'scenic_fireworks.dart';

import 'dart:math' as math;

import '../../levels/scenic_stage.dart';
import '../easter_eggs/cameo_procession.dart';
import '../movement/game_tuning.dart';
import '../movement/player_input_frame.dart';
import '../run_completion.dart';
import '../world/level_checkpoint.dart';
import '../world/level_simulation.dart';

enum ScenicRide { ashore, boarding, riding, landing }

enum ScenicSequence {
  none,
  moment,
  surf,
  carry,
  boardReady,
  putDown,
  lookout,
  meteor,
  aurora,
  countdown,
  fireworks,
  panorama,
}

/// Scene choreography around the shared fixed-step movement simulation.
/// All routes are supported; cinematic ownership never enables a jump or skip.
class ScenicRun {
  /// Re-arm only after the app validates a pending tower story and this run's
  /// normal restored checkpoint. The sidecar supplies the missing departure
  /// intent; the campaign checkpoint format and stage identity remain intact.
  void restoreStoryDeparture() {
    if (section.zone != 'tower' || sectionIndex != 9 || completed) {
      throw StateError('A tower continuation is required.');
    }
    departure = true;
    world.clearInput();
    revision++;
  }

  ScenicRun(this.stage) {
    _load(0);
  }
  final ScenicStage stage;
  late LevelSimulation world;
  int sectionIndex = 0,
      ticks = 0,
      attempts = 1,
      revision = 0,
      saveRevision = 0,
      momentBits = 0;
  bool paused = true, completed = false, departure = false;
  double facing = 1,
      walkDistance = 0,
      rideSeconds = 0,
      momentSeconds = 0,
      furthestX = 112,
      drive = 0;
  int? activeMoment;
  ScenicRide ride = ScenicRide.ashore;
  ScenicSequence sequence = ScenicSequence.none;
  RunInputUsage usage = RunInputUsage();
  CameoProcession cameos = CameoProcession();
  ScenicSection get section => stage.sections[sectionIndex];
  double get width => world.geometry.width;
  double get x => world.player.x;
  double get pageX => 55 + (x - 112) / (width - 240) * 890;
  double get elapsedSeconds => ticks / 120;
  bool get cinematic =>
      sequence != ScenicSequence.none && sequence != ScenicSequence.boardReady;
  bool get movementOwned =>
      (section.zone == 'orchard' && cameos.greeting != null) ||
      sequence != ScenicSequence.none ||
      ride == ScenicRide.boarding ||
      ride == ScenicRide.landing;
  double get leftLanding => 256;
  double get rightLanding => width - 256;
  bool get transport => section.travel != 'walk';
  bool get canBoard =>
      !movementOwned &&
      transport &&
      ride == ScenicRide.ashore &&
      (momentBits & 1) == 0 &&
      world.player.grounded &&
      (x - leftLanding).abs() < 105;
  bool get canLand =>
      section.zone == 'dunes' &&
      ride == ScenicRide.riding &&
      x >= rightLanding - 12 &&
      world.player.velocityX.abs() < 30;
  bool get canInteract =>
      !paused &&
      !departure &&
      !cinematic &&
      (canBoard ||
          canLand ||
          sequence == ScenicSequence.boardReady ||
          nearbyMoment != null);

  /// Stable world-space interaction locations, independent of player position.
  List<double> get interactionAnchors {
    if (cinematic || departure) return const [];
    if (sequence == ScenicSequence.boardReady) return [rightLanding + 48];
    if (transport) {
      if (ride == ScenicRide.ashore && (momentBits & 1) == 0) {
        return [leftLanding];
      }
      if (section.zone == 'dunes' && ride == ScenicRide.riding) {
        return [rightLanding];
      }
      return const [];
    }
    return [
      for (var i = 0; i < momentCount; i++)
        if (section.zone != 'tekapo' || i == 0 || (momentBits & 1) != 0)
          momentX(i),
    ];
  }

  int get momentCount => switch (section.zone) {
    'forest' || 'geothermal' || 'napier' || 'street' || 'tower' => 1,
    'tekapo' => 2,
    _ => 0,
  };
  int? get nearbyMoment {
    if (movementOwned || ride != ScenicRide.ashore || !world.player.grounded) {
      return null;
    }
    for (var i = 0; i < momentCount; i++) {
      if (section.zone == 'tekapo' && i == 1 && (momentBits & 1) == 0) {
        continue; // The telescope and meteors precede the church interaction.
      }
      final reach = section.zone == 'tekapo' ? 80 : 105;
      if ((x - momentX(i)).abs() < reach) return i;
    }
    return null;
  }

  double momentX(int i) => section.zone == 'tekapo'
      ? (i == 0 ? 320 : width * .44)
      : section.zone == 'tower'
      ? width * .5
      : 352;
  double get momentDuration => section.zone == 'geothermal'
      ? 9
      : section.zone == 'napier'
      ? 8
      : 5;
  double get nearestLanding => x < width / 2 ? leftLanding : rightLanding;
  double get momentAnchor => momentX(activeMoment ?? 0);
  bool get approachingMoment =>
      cinematic &&
      [
        ScenicSequence.moment,
        ScenicSequence.meteor,
        ScenicSequence.aurora,
        ScenicSequence.countdown,
        ScenicSequence.panorama,
      ].contains(sequence) &&
      (x - momentAnchor).abs() > 3;
  bool get approachingRide =>
      (ride == ScenicRide.boarding || ride == ScenicRide.landing) &&
      (x - (ride == ScenicRide.boarding ? leftLanding : rightLanding)).abs() >
          3;
  String get caption => section.moments.isEmpty
      ? section.hint
      : section.moments[(activeMoment ?? nearbyMoment ?? 0).clamp(
          0,
          section.moments.length - 1,
        )];
  String get interactionHint =>
      section.zone == 'orchard' && cameos.greeting != null
      ? 'A moment to say hello · ${cameos.greeting!.character.index + 1}/4'
      : sequence == ScenicSequence.boardReady
      ? 'Interact to put down the board'
      : canLand
      ? 'Interact to leave the sandboard'
      : canBoard
      ? 'Interact to board'
      : nearbyMoment != null
      ? 'Interact to enjoy this moment'
      : section.hint;
  bool get readyToLeave => switch (section.zone) {
    'forest' ||
    'geothermal' ||
    'napier' ||
    'dunes' ||
    'beach' => (momentBits & 1) != 0,
    'tekapo' => (momentBits & 2) != 0,
    'orchard' => cameos.allExited,
    _ => false,
  };

  double profile(double position) => section.travel == 'sand'
      ? 180 *
            ((position - leftLanding) / (rightLanding - leftLanding)).clamp(
              0.0,
              1.0,
            )
      : 0;
  double slope(double position) =>
      (profile(position + 2) - profile(position - 2)) / 4;
  double get ridingBob => section.travel == 'surf'
      ? math.sin(elapsedSeconds * 2.4) * 6
      : section.travel == 'row'
      ? math.sin(elapsedSeconds * 1.2) * 1.5
      : 0;

  void _load(int index) {
    sectionIndex = index;
    world = LevelSimulation.fromV2(section.document)..setPaused(paused);
    departure = false;
    ride = ScenicRide.ashore;
    rideSeconds = 0;
    activeMoment = null;
    momentSeconds = 0;
    momentBits = 0;
    walkDistance = 0;
    facing = 1;
    furthestX = x;
    cameos = CameoProcession();
    sequence = section.zone == 'queenstown'
        ? ScenicSequence.lookout
        : ScenicSequence.none;
    revision++;
  }

  void setPaused(bool value) {
    paused = value;
    world.setPaused(value);
  }

  void _move(double horizontal, {GameTuning tuning = const GameTuning()}) {
    final before = x;
    final events = world.step(
      PlayerInputFrame(horizontal: horizontal),
      movementTuning: tuning,
    );
    walkDistance += (x - before).abs();
    furthestX = math.max(furthestX, x);
    if (horizontal != 0) facing = horizontal.sign;
    if (events.contains(LevelEvent.checkpoint)) saveRevision++;
    // A goal can already be touched in a restored/inspected far-edge state.
    // Keep that pending completion until the farewell procession has left.
    if ((events.contains(LevelEvent.completed) ||
            world.phase == LevelPhase.completed) &&
        readyToLeave) {
      _depart();
    }
  }

  bool _approach(double anchor) {
    if ((x - anchor).abs() <= 3) {
      world.placeAtSafeSupport(x: anchor, feet: 480);
      return true;
    }
    _move((anchor - x).sign * ((anchor - x).abs() / 60).clamp(.2, 1.0));
    return false;
  }

  void _start(ScenicSequence next, {int? moment}) {
    sequence = next;
    activeMoment = moment;
    momentSeconds = 0;
    world.clearInput();
    revision++;
  }

  void board() {
    if (!paused && canBoard) {
      ride = ScenicRide.boarding;
      rideSeconds = 0;
      world.clearInput();
      revision++;
    }
  }

  void land() {
    if (!paused && canLand) {
      ride = ScenicRide.landing;
      rideSeconds = 0;
      revision++;
    }
  }

  void interact() {
    if (!canInteract) return;
    if (canBoard) {
      board();
      return;
    }
    if (canLand) {
      land();
      return;
    }
    if (sequence == ScenicSequence.boardReady) {
      _start(ScenicSequence.putDown);
      return;
    }
    final i = nearbyMoment;
    if (i == null) return;
    _start(switch (section.zone) {
      'tekapo' => i == 0 ? ScenicSequence.meteor : ScenicSequence.aurora,
      'street' => ScenicSequence.countdown,
      'tower' => ScenicSequence.panorama,
      _ => ScenicSequence.moment,
    }, moment: i);
  }

  void enjoy() => interact();
  void _finishMoment() {
    momentBits |= 1 << (activeMoment ?? 0);
    world.captureScenicCheckpoint(horizontalReach: 64);
    _start(ScenicSequence.none);
    saveRevision++;
  }

  void _depart() {
    if (departure) return;
    departure = true;
    world.clearInput();
    revision++;
  }

  void _sequenceStep() {
    if (sequence == ScenicSequence.boardReady) return;
    if (approachingMoment && !_approach(momentAnchor)) return;
    momentSeconds += 1 / 120;
    switch (sequence) {
      case ScenicSequence.moment:
        if (momentSeconds >= momentDuration) {
          _finishMoment();
        }
      case ScenicSequence.meteor:
        if (momentSeconds >= 5) _finishMoment();
      case ScenicSequence.aurora:
        if (momentSeconds >= 8) _finishMoment();
      case ScenicSequence.lookout:
        if (momentSeconds >= 6) _depart();
      case ScenicSequence.countdown:
        if (momentSeconds >= 3) _start(ScenicSequence.fireworks);
      case ScenicSequence.fireworks:
        if (momentSeconds >= ScenicFireworks.duration) _depart();
      case ScenicSequence.panorama:
        if (momentSeconds >= 11) _depart();
      case ScenicSequence.surf:
        // Authored surfing owns movement. Touch/keyboard cannot steer this shot.
        if (x < rightLanding - 170) _move(1);
        if (momentSeconds >= 8) _start(ScenicSequence.carry);
      case ScenicSequence.carry:
        if (_approach(rightLanding + 48)) _start(ScenicSequence.boardReady);
      case ScenicSequence.putDown:
        if (momentSeconds >= .9) {
          ride = ScenicRide.ashore;
          momentBits |= 1;
          _start(ScenicSequence.none);
          world.captureScenicCheckpoint(horizontalReach: 64);
          saveRevision++;
        }
      case ScenicSequence.none || ScenicSequence.boardReady:
        break;
    }
  }

  void step(
    PlayerInputFrame input, {
    MovementInputMode movementMode = MovementInputMode.touch,
  }) {
    if (paused || completed || departure) return;
    ticks++;
    if (section.zone == 'orchard') {
      final host = cameos.greeting;
      if (cameos.step(pageX)) {
        // Own movement, not pause: the greeting and departing friends keep time.
        // Reset velocity as well as ignoring intent, so a held arrow cannot slide
        // the traveller through the encounter or keep the walking pose active.
        world.placeAtSafeSupport(x: x, feet: 480);
        drive = 0;
        final target = cameos.greeting ?? host;
        if (target != null) facing = target.x < pageX ? -1 : 1;
        return;
      }
    }
    // Jump is rejected here as well as in the page, for every input adapter.
    usage.movement(
      movementMode,
      PlayerInputFrame(horizontal: input.horizontal),
    );
    if (sequence != ScenicSequence.none) {
      _sequenceStep();
      return;
    }
    if (ride == ScenicRide.boarding || ride == ScenicRide.landing) {
      final landing = ride == ScenicRide.landing;
      if (!_approach(landing ? rightLanding : leftLanding)) return;
      rideSeconds += 1 / 120;
      if (rideSeconds >= .6) {
        ride = landing ? ScenicRide.ashore : ScenicRide.riding;
        rideSeconds = 0;
        if (landing) momentBits |= 1;
        if (section.zone == 'beach' && !landing) _start(ScenicSequence.surf);
        world.captureScenicCheckpoint(horizontalReach: 64);
        revision++;
        saveRevision++;
      }
      return;
    }
    var horizontal = input.horizontal;
    drive = horizontal;
    if (transport &&
        ride == ScenicRide.ashore &&
        (momentBits & 1) == 0 &&
        x >= leftLanding &&
        horizontal > 0) {
      horizontal = 0;
    }
    final riding = ride == ScenicRide.riding;
    if (riding) rideSeconds += 1 / 120;
    if (riding && section.zone == 'milford') {
      horizontal = horizontal.clamp(0.0, 1.0);
    }
    if (riding && section.zone == 'dunes') {
      if (horizontal > 0) {
        horizontal *= ((rightLanding - x) / 100).clamp(0.0, 1.0);
      }
      if (horizontal < 0 && x <= leftLanding) horizontal = 0;
    }
    if (!riding && !readyToLeave && x >= width - 200 && horizontal > 0) {
      horizontal = 0;
    }
    _move(
      horizontal,
      tuning: riding
          ? switch (section.travel) {
              'sand' => const GameTuning(
                moveSpeed: 310,
                groundAcceleration: 340,
                groundDeceleration: 700,
              ),
              'row' => const GameTuning(
                moveSpeed: 185,
                groundAcceleration: 180,
                groundDeceleration: 150,
              ),
              _ => const GameTuning(),
            }
          : const GameTuning(),
    );
    if (section.zone == 'milford' && riding && x >= width - 180) _depart();
  }

  void commitNext() {
    if (!departure || sectionIndex + 1 >= stage.sections.length) {
      throw StateError('No next scenic region.');
    }
    _load(sectionIndex + 1);
    saveRevision++;
  }

  void finish() {
    if (departure && sectionIndex == stage.sections.length - 1) {
      completed = true;
      setPaused(true);
      revision++;
    }
  }

  LevelCheckpoint? snapshot() => completed
      ? null
      : LevelCheckpoint.decode({
          'version': 2,
          'rules': 'swaybound-1/section-checkpoint-1',
          'contentHash': stage.contentHash,
          'section': sectionIndex,
          'ticks': ticks,
          'attempts': attempts,
          'deaths': 0,
          'inputModes': usage.modes,
          'local': world.exportCheckpoint(inputModes: usage.modes)?.toJson(),
          'scenicMark': momentBits,
          'scenicFurthest': furthestX,
          if (section.zone == 'orchard') 'scenicCameos': cameos.snapshot(),
        });

  /// Rebase only the shipped pre-refinement content onto the same scene entry.
  /// A route rewrite invalidates its local markers, but not journey progress.
  static LevelCheckpoint migrateSaved(
    ScenicStage stage,
    LevelCheckpoint saved,
  ) {
    if (!saved.sectioned || saved.contentHash != _legacyStageHash) return saved;
    if (saved.section >= _legacySectionHashes.length ||
        saved.deaths != 0 ||
        saved.scenicMark == null) {
      throw const FormatException('Invalid legacy scenic checkpoint.');
    }
    final local = saved.local;
    if (local != null &&
        (local.contentHash != _legacySectionHashes[saved.section] ||
            local.deaths != 0 ||
            local.checkpoint > 7 ||
            local.visited.any((index) => index > 7) ||
            local.mechanisms.isNotEmpty)) {
      throw const FormatException('Invalid legacy scenic region.');
    }
    return LevelCheckpoint.decode({
      ...saved.toJson(),
      'contentHash': stage.contentHash,
      'local': null,
      'scenicMark': 0,
    });
  }

  static void validateSaved(ScenicStage stage, LevelCheckpoint saved) {
    if (!saved.sectioned ||
        saved.contentHash != stage.contentHash ||
        saved.section >= stage.sections.length ||
        saved.deaths != 0 ||
        saved.scenicMark == null) {
      throw const FormatException('Checkpoint does not match scenic journey.');
    }
    if ((saved.scenicFurthest ?? 0) >
        stage.sections[saved.section].document.width * 32) {
      throw const FormatException('Scenic travel exceeds this region.');
    }
    if (saved.local case final local?) {
      if (local.deaths != 0) {
        throw const FormatException('Invalid scenic death record.');
      }
      LevelSimulation.fromV2(stage.sections[saved.section].document)
          .restoreSavedCheckpoint(local);
    }
    if (saved.scenicCameos case final cameos?) {
      if (stage.sections[saved.section].zone != 'orchard') {
        throw const FormatException('Cameos belong to the orchard only.');
      }
      CameoProcession.validate(cameos);
    }
  }

  void restore(LevelCheckpoint saved) {
    saved = migrateSaved(stage, saved);
    validateSaved(stage, saved);
    _load(saved.section);
    ticks = saved.ticks;
    attempts = saved.attempts + 1;
    usage = RunInputUsage.fromModes(saved.inputModes);
    momentBits = saved.scenicMark!;
    if (saved.local case final local?) world.restoreSavedCheckpoint(local);
    furthestX = math.max(x, saved.scenicFurthest ?? x);
    if (saved.scenicCameos case final state?) {
      cameos.restore(state);
    } else if (section.zone == 'orchard' && furthestX > 160) {
      cameos.restoreLegacyDeparture();
    }
    if (transport && (momentBits & 1) == 0 && x >= leftLanding - 32) {
      // An unfinished surf performance restarts safely at the boarding point;
      // sand/boat checkpoints resume aboard without an impossible shore lock.
      if (section.zone == 'beach') {
        world.placeAtSafeSupport(x: leftLanding, feet: 480);
        ride = ScenicRide.ashore;
      } else {
        ride = ScenicRide.riding;
        if (section.zone == 'milford') rideSeconds = 3;
      }
    }
    setPaused(true);
  }

  void restart() {
    ticks = 0;
    attempts = 1;
    completed = false;
    usage = RunInputUsage();
    _load(0);
    setPaused(true);
    saveRevision++;
  }

  void inspect(int index) {
    if (index < 0 || index >= stage.sections.length) {
      throw RangeError.index(index, stage.sections);
    }
    _load(index);
    setPaused(true);
  }

  RunCompletion get completion => usage.completed(
    attempts: attempts,
    durationMs: (elapsedSeconds * 1000).round(),
  );
}

const _legacyStageHash =
    '56be6341c81326812890fa46c9e6f4b0955756b7c49955a03ba388ff1c460f3d';
const _legacySectionHashes = [
  'b6c7d4c2a85835180e7cd4e95c18c8ac42c26db4813cf598965e7e5b4a546ff9',
  'c12095f210b25c7ca7028d963f1bfb3bf9db1c7b2b7f3e88543128d200050219',
  '2b41598a8eda7da4a83c91dde121c1b35a30733112407c0c5725fe12751148d5',
  'fd8f4f05b788226c85fb86bb3dadd6c6751d865706dec2003eb05ea1f2612bd4',
  'a4e4639cce70b2b4c16818179c6b097e28d5cba4ef4dc58797927c128f8a9226',
  '4f11faafd8affae089a467644c988fa41f7b428fec4136e8938968105bf21274',
  '8ad6e0edf473f5c49fc9d64bd6b701307a9ad8a8f2e30b7e351fd913458f6d70',
  'a9625a750624c21c6f4861bc9184be535b4f4133470117e4a46e12f1da7221c0',
  '7911c063f92373426529a3ae3cbc0f2ae06b45c516473f1e6130ae0060d59232',
  '87127f049b9db748341df89401d72aadd9a20f39fc8e63c8fe1ab182d7ce84b6',
];
