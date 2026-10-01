import 'dart:math' as math;

import '../../levels/scenic_stage.dart';
import '../movement/game_tuning.dart';
import '../movement/player_input_frame.dart';
import '../run_completion.dart';
import '../world/level_checkpoint.dart';
import '../world/level_simulation.dart';

enum ScenicRide { ashore, boarding, riding, landing }

/// Safe route coordinates use the shared collision/movement simulation. The
/// painter projects its supported baseline onto a scenic profile. The same
/// profile gradient supplies downhill force; it never moves collision anchors.
class ScenicRun {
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
  double facing = 1, walkDistance = 0, rideSeconds = 0, momentSeconds = 0;
  double drive = 0;
  int? activeMoment;
  ScenicRide ride = ScenicRide.ashore;
  RunInputUsage usage = RunInputUsage();
  ScenicSection get section => stage.sections[sectionIndex];
  double get width => world.geometry.width;
  double get x => world.player.x;
  double get elapsedSeconds => ticks / 120;
  bool get cinematic => activeMoment != null;
  double get leftLanding => 720;
  double get rightLanding => width - 800;
  bool get transport => section.travel != 'walk';
  bool get canBoard =>
      transport &&
      ride == ScenicRide.ashore &&
      world.player.grounded &&
      ((x - leftLanding).abs() < 170 || (x - rightLanding).abs() < 170);
  bool get canLand =>
      ride == ScenicRide.riding &&
      ((x - leftLanding).abs() < 100 || (x - rightLanding).abs() < 100) &&
      world.player.velocityX.abs() < 50;
  int? get nearbyMoment {
    if (ride != ScenicRide.ashore || !world.player.grounded) return null;
    for (var i = 0; i < 2; i++) {
      if ((momentBits & (1 << i)) == 0 && (x - momentX(i)).abs() < 180) {
        return i;
      }
    }
    return null;
  }

  double momentX(int i) => transport
      ? (i == 0 ? leftLanding : rightLanding)
      : width * (i == 0 ? .3 : .73);
  double get nearestLanding => x < width / 2 ? leftLanding : rightLanding;
  double get momentAnchor =>
      momentX(activeMoment!) +
      (section.zone == 'milford'
          ? (activeMoment == 0 ? -120 : 120)
          : section.zone == 'queenstown'
          ? 65
          : 0);
  bool get approachingMoment => cinematic && (x - momentAnchor).abs() > 3;
  bool get approachingRide =>
      (ride == ScenicRide.boarding || ride == ScenicRide.landing) &&
      (x - nearestLanding).abs() > 3;
  bool _approach(double anchor) {
    if ((x - anchor).abs() <= 3) {
      world.placeAtSafeSupport(x: anchor, feet: 480);
      return true;
    }
    final before = x;
    final direction = (anchor - x).sign;
    world.step(
      PlayerInputFrame(
        horizontal: direction * ((anchor - x).abs() / 80).clamp(.15, 1.0),
      ),
    );
    walkDistance += (x - before).abs();
    facing = direction;
    return false;
  }

  String get caption => section.moments[activeMoment ?? nearbyMoment ?? 0];
  // Smooth dunes become gentler toward the wet sand. Walkways and water remain
  // horizontally supported; only their scenic projection changes elevation.
  double profile(double position) {
    final p = (position / width).clamp(0.0, 1.0);
    return section.travel == 'sand'
        ? 32 + 110 * p + 42 * math.sin(p * math.pi * 6) * (1 - p)
        : 0;
  }

  double slope(double position) =>
      (profile(position + 2) - profile(position - 2)) / 4;
  double get ridingBob => section.travel == 'surf'
      ? math.sin(elapsedSeconds * 2 + x / 190) * 8
      : section.travel == 'row'
      ? math.sin(elapsedSeconds + x / 250) * 2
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
    revision++;
  }

  void setPaused(bool value) {
    paused = value;
    world.setPaused(value);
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
      world.clearInput();
      revision++;
    }
  }

  void enjoy() {
    final i = nearbyMoment;
    if (!paused && i != null) {
      activeMoment = i;
      momentSeconds = 0;
      world.clearInput();
      revision++;
    }
  }

  void finishMoment() {
    if (activeMoment == null) return;
    if (approachingMoment) {
      // Skipping shortens the performance, not the walk to its safe anchor.
      momentSeconds = 9;
      return;
    }
    world.placeAtSafeSupport(x: momentAnchor, feet: 480);
    world.captureScenicCheckpoint(horizontalReach: 32);
    momentBits |= 1 << activeMoment!;
    activeMoment = null;
    momentSeconds = 0;
    revision++;
    saveRevision++;
  }

  void step(
    PlayerInputFrame input, {
    MovementInputMode movementMode = MovementInputMode.touch,
  }) {
    if (paused || completed || departure) return;
    ticks++;
    usage.movement(movementMode, input);
    if (cinematic) {
      if (!_approach(momentAnchor)) return;
      momentSeconds += 1 / 120;
      if (momentSeconds >= 9) finishMoment();
      return;
    }
    if (ride == ScenicRide.boarding || ride == ScenicRide.landing) {
      if (!_approach(nearestLanding)) return;
      rideSeconds += 1 / 120;
      if (rideSeconds >= .65) {
        ride = ride == ScenicRide.boarding
            ? ScenicRide.riding
            : ScenicRide.ashore;
        rideSeconds = 0;
        revision++;
        world.captureScenicCheckpoint(horizontalReach: 32);
        saveRevision++;
      }
      return;
    }
    drive = input.horizontal;
    var horizontal = input.horizontal;
    // Enter water/dunes only after deliberate boarding. A broad landing is a
    // real stop; walking backwards is always possible and never causes death.
    if (transport && ride == ScenicRide.ashore) {
      if (x >= leftLanding && x < rightLanding - 200 && horizontal > 0) {
        horizontal = 0;
      }
      if (x > leftLanding + 200 && x <= rightLanding && horizontal < 0) {
        horizontal = 0;
      }
    }
    if (ride == ScenicRide.riding) {
      if (x <= leftLanding && horizontal < 0) horizontal = 0;
      if (x >= rightLanding && horizontal > 0) horizontal = 0;
    }
    final riding = ride == ScenicRide.riding;
    if (riding && horizontal > 0) {
      horizontal *= ((rightLanding - x) / 450).clamp(0.0, 1.0);
    }
    if (riding && horizontal < 0) {
      horizontal *= ((x - leftLanding) / 450).clamp(0.0, 1.0);
    }
    final tuning = !riding
        ? const GameTuning()
        : switch (section.travel) {
            'sand' => GameTuning(
              moveSpeed: 310 + (slope(x) * 2200).clamp(-95, 100),
              groundAcceleration: 180,
              groundDeceleration: 140,
            ),
            'surf' => const GameTuning(
              moveSpeed: 245,
              groundAcceleration: 120,
              groundDeceleration: 110,
            ),
            _ => const GameTuning(
              moveSpeed: 185,
              groundAcceleration: 85,
              groundDeceleration: 95,
            ),
          };
    final before = x;
    final events = world.step(
      PlayerInputFrame(
        horizontal: horizontal,
        jumpPressed: !riding && input.jumpPressed,
        jumpHeld: !riding && input.jumpHeld,
        jumpReleased: !riding && input.jumpReleased,
      ),
      movementTuning: tuning,
      accelerationX: riding && section.travel == 'sand' && horizontal > 0
          ? slope(x) * 220
          : 0,
    );
    walkDistance += (x - before).abs();
    if (horizontal != 0) facing = horizontal.sign;
    if (events.contains(LevelEvent.checkpoint)) saveRevision++;
    if (events.contains(LevelEvent.completed)) {
      departure = true;
      revision++;
    }
  }

  /// Called only when the controller has full opaque cover and decoded art.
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
        });
  static void validateSaved(ScenicStage stage, LevelCheckpoint saved) {
    if (!saved.sectioned ||
        saved.contentHash != stage.contentHash ||
        saved.section >= stage.sections.length ||
        saved.deaths != 0 ||
        saved.scenicMark == null) {
      throw const FormatException('Checkpoint does not match scenic journey.');
    }
    if (saved.local case final local?) {
      if (local.deaths != 0) {
        throw const FormatException('Invalid scenic death record.');
      }
      LevelSimulation.fromV2(stage.sections[saved.section].document)
          .restoreSavedCheckpoint(local);
    }
  }

  void restore(LevelCheckpoint saved) {
    validateSaved(stage, saved);
    _load(saved.section);
    ticks = saved.ticks;
    attempts = saved.attempts + 1;
    usage = RunInputUsage.fromModes(saved.inputModes);
    momentBits = saved.scenicMark!;
    if (saved.local case final local?) world.restoreSavedCheckpoint(local);
    if (transport && x > leftLanding + 170 && x < rightLanding - 170) {
      ride = ScenicRide.riding;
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
