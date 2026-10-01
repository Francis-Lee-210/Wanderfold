import 'dart:math' as math;

import '../../levels/round_door_course.dart';
import '../../levels/component_catalogue.dart';
import '../input/world_input_frame.dart';
import '../input/sound_pulse_trigger.dart';
import '../movement/solid_collision_world.dart';
import '../world/flame_mechanics.dart';
import '../world/level_simulation.dart';
import 'cave_pursuit.dart';

class RescueFriend {
  RescueFriend(this.name, this.x);
  final String name;
  double x, feet = 480;
  bool walking = false;
  Aabb get body =>
      Aabb(left: x - 10, right: x + 10, top: feet - 28, bottom: feet);
}

/// Finite choreography along the official route, not a separate movement engine.
/// Checkpoints resume at authored safe arrangements; bridges/gates persist in
/// the existing mechanism checkpoint, with no second checkpoint codec.
class RoundDoorRescue {
  RoundDoorRescue(this.course, this.pursuit)
    : friends = [
        RescueFriend('brin', course.plates[0] - 70),
        RescueFriend('tavi', course.plates[1] - 65),
      ];
  final RoundDoorRescueCourse course;
  final CavePursuit pursuit;
  final List<RescueFriend> friends;
  final Set<int> usedEchoes = {};
  bool fireStarted = false, closing = false, closed = false;
  bool _thanksDone = false;
  double thanksX(int index) => course.farCheckpoint + 103 + index * 58;

  /// The scene and resumed gameplay share the same final actor positions.
  void finishThanks() {
    _thanksDone = true;
    for (var i = 0; i < friends.length; i++) {
      friends[i]
        ..x = thanksX(i)
        ..feet = 480
        ..walking = false;
    }
  }

  double entryReleaseSeconds = 0;
  final _soundPulse = SoundPulseTrigger();
  int _missingTiltTicks = 0;
  int neutralTicks = 0, reverseTicks = 0;
  bool reverseReady = false;
  double echoSeconds = 0;
  int? lastEcho;
  void clearInput() {
    _soundPulse.reset();
    _missingTiltTicks = 0;
    neutralTicks = reverseTicks = 0;
    reverseReady = false;
  }

  bool get platesOccupied => List.generate(
    2,
    (i) => (friends[i].x - course.plates[i]).abs() < 1,
  ).every((v) => v);
  bool allFar(LevelSimulation w) => friends.every(
    (f) => f.x > w.mechanisms!.view(course.rescueBridge).bounds.right + 24,
  );
  bool atFarControl(LevelSimulation w) =>
      w.player.grounded &&
      course.farControl.overlaps(w.player.hitbox(w.tuning));
  bool canThank(LevelSimulation w) => closed && allFar(w) && atFarControl(w);
  int? nearbyEcho(LevelSimulation w) {
    if (closed || !pursuit.active) return null;
    for (var i = 0; i < course.echoes.length; i++) {
      final x = course.echoes[i];
      if (!usedEchoes.contains(i) && (w.player.x - x).abs() < 96) {
        return i;
      }
    }
    return null;
  }

  bool _strikeEcho(LevelSimulation w) {
    final i = nearbyEcho(w);
    if (i == null) return false;
    pursuit.divert(course.echoTargets[i]);
    usedEchoes.add(i);
    lastEcho = i;
    echoSeconds = 2.8;
    return true;
  }

  void restoreAtCheckpoint(LevelSimulation w, {bool thanksDone = false}) {
    _thanksDone = false;
    final m = w.mechanisms!, x = w.player.x;
    usedEchoes.clear();
    closing = false;
    neutralTicks = reverseTicks = 0;
    reverseReady = false;
    fireStarted = false;
    _soundPulse.reset();
    _missingTiltTicks = 0;
    echoSeconds = 0;
    lastEcho = null;
    entryReleaseSeconds = m.view(course.coopBridge).active ? .7 : 0;
    closed =
        x >= course.farCheckpoint - 32 && !m.view(course.rescueBridge).active;
    if (x >= course.farCheckpoint - 32) {
      final right = m.view(course.rescueBridge).bounds.right;
      friends[0].x = right + 50;
      friends[1].x = right + 105;
      pursuit.reset(
        startX: closed
            ? m.view(course.rescueBridge).bounds.left - 30
            : course.fireShelf.left - 108,
      );
      pursuit.start();
      pursuit.seconds = 2;
    } else if (x >= course.midCheckpoint - 32) {
      friends[0].x = course.midCheckpoint + 45;
      friends[1].x = course.midCheckpoint + 95;
      pursuit.reset(startX: course.midCheckpoint - 368);
      pursuit.start();
      for (var i = 0; i < course.echoes.length; i++) {
        if (course.echoes[i] < x) usedEchoes.add(i);
      }
    } else {
      for (var i = 0; i < 2; i++) {
        friends[i].x = course.plates[i] - 70;
      }
      pursuit.reset();
    }
    for (final f in friends) {
      f.feet = friendFeet(f.x);
      f.walking = false;
    }
    m.setGateOpen(course.entryGate, m.view(course.coopBridge).active);
    m.setGateOpen(course.exitGate, closed);
    if (thanksDone) finishThanks();
  }

  /// Companions use the upper fire shelf; the cave animal stays on the floor.
  double friendFeet(double x) {
    final shelf = course.fireShelf;
    if (x >= shelf.left - 120 && x <= shelf.right + 64) {
      if (x < shelf.left) {
        final u = (x - shelf.left + 120) / 120;
        return 480 + (shelf.top - 480) * u - 64 * math.sin(u * math.pi);
      }
      if (x <= shelf.right) return shelf.top;
      return shelf.top +
          (480 - shelf.top) *
              (1 - math.cos((x - shelf.right) / 64 * math.pi / 2));
    }
    return pursuit.routeFeet(x);
  }

  WorldInputFrame prepare(LevelSimulation w, WorldInputFrame signals) {
    final m = w.mechanisms!, dt = w.tuning.fixedStep;
    final coop = m.view(course.coopBridge),
        bridge = m.view(course.rescueBridge);
    if (w.player.x >= 344) pursuit.start();
    echoSeconds = math.max(0, echoSeconds - dt);
    if (_soundPulse.take(signals, w.ticks + 1)) _strikeEcho(w);
    if (!fireStarted && !closed && w.player.x >= course.fireShelf.left - 100) {
      w.flames!.warnAndBurn(course.protectionVent);
      fireStarted = true;
    }
    for (var i = 0; i < friends.length; i++) {
      if (_thanksDone) break;
      final f = friends[i];
      var target = !coop.active
          ? course.plates[i]
          : bridge.active || closed
          ? bridge.bounds.right + 50 + i * 55
          : math.min(
              w.player.x + 80 + i * 40,
              bridge.bounds.left - 152 + i * 40,
            );
      // Finish an authored hop even if the player stops alongside it. Otherwise
      // a follower's ahead-of-player target can suspend it partway down an arc.
      final shelf = course.fireShelf;
      if (target >= shelf.left - 120 && target < shelf.left) {
        target = shelf.left;
      }
      if (target > shelf.right && target < shelf.right + 64) {
        target = shelf.right + 64;
      }
      final waiting =
          w.flames?.views.any(
            (v) =>
                (v.phase == FlamePhase.warning ||
                    v.phase == FlamePhase.active) &&
                v.entity.id != course.protectionVent &&
                v.bounds.left > f.x &&
                v.bounds.left - f.x < 48,
          ) ??
          false;
      final before = f.x;
      if (!waiting && f.x < target) f.x = math.min(target, f.x + 228 * dt);
      f.feet = friendFeet(f.x);
      f.walking = f.x > before;
    }
    if (coop.active) entryReleaseSeconds += dt;
    m.setGateOpen(course.entryGate, coop.active && entryReleaseSeconds >= .7);
    if (atFarControl(w) && w.player.velocityX.abs() < 30 && bridge.active) {
      final sample = signals.usable(ChannelSource.tiltX, w.ticks + 1);
      if (sample == null) {
        // Brief scheduling gaps must not erase a deliberate gesture. A pause,
        // departure or sustained loss still requires a new neutral hold.
        if (++_missingTiltTicks > 12) {
          neutralTicks = reverseTicks = 0;
          reverseReady = false;
        }
      } else {
        _missingTiltTicks = 0;
        if (!reverseReady) {
          neutralTicks = sample.value.abs() <= 200 ? neutralTicks + 1 : 0;
          reverseReady = neutralTicks >= 22;
        } else if (allFar(w)) {
          final held = sample.value <= (reverseTicks > 0 ? -350 : -450);
          reverseTicks = held ? reverseTicks + 1 : 0;
          if (reverseTicks >= 30 &&
              m.closeFoldingBridge(
                course.rescueBridge,
                protectedBodies: [
                  w.player.hitbox(w.tuning),
                  ...friends.map((f) => f.body),
                  pursuit.hitbox,
                ],
              )) {
            closing = true;
          }
        }
      }
    } else if (!closing) {
      neutralTicks = reverseTicks = _missingTiltTicks = 0;
      reverseReady = false;
    }
    if (!coop.active &&
        !platesOccupied &&
        signals.samples.containsKey(ChannelSource.tiltX)) {
      return WorldInputFrame(
        signals.samples,
        targets: {...signals.targets, ChannelSource.tiltX: course.rescueBridge},
      );
    }
    return signals;
  }

  void afterStep(LevelSimulation w) {
    final m = w.mechanisms!, bridge = m.view(course.rescueBridge);
    if (closing && bridge.foldProgress <= .001) {
      closing = false;
      closed = true;
    }
    m.setGateOpen(course.exitGate, closed);
    double? barrier;
    for (final id in [course.entryGate]) {
      final gate = m.view(id);
      if (!gate.active && gate.bounds.left > pursuit.x) {
        barrier = barrier == null
            ? gate.bounds.left
            : math.min(barrier, gate.bounds.left);
      }
    }
    // Reserve the left bank as soon as the latch is released. Waiting until
    // the leaf is upright lets the animal enter the unsupported span mid-fold.
    if (closing || closed) barrier = bridge.bounds.left - 8;
    final fire = w.flames!.views.firstWhere(
      (v) => v.entity.id == course.protectionVent,
    );
    final fear =
        fireStarted &&
        (fire.phase == FlamePhase.warning || fire.phase == FlamePhase.active);
    pursuit.step(
      w.flames?.views ?? const [],
      barrierX: barrier,
      fearAt: fear ? fire.bounds.left : null,
    );
  }
}
