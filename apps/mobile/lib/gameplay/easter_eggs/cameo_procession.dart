import 'dart:math' as math;

import '../world/level_checkpoint.dart';
import 'cameo.dart';

class CameoWalker {
  CameoWalker(this.character, this.x);
  final Cameo character;
  double x, distance = 0;
  int greetingTicks = 0;
  bool greeted = false;
  bool get greeting => greetingTicks > 0;
  bool get exited => x <= CameoProcession.exitX;
  double get greetingSeconds =>
      (CameoProcession.greetingDuration - greetingTicks) / 120;
}

/// Harmless actors use the fixed-step clock, never the painter or player fade.
/// Positions are in the scenic painter's stable 1000-unit page coordinates.
class CameoProcession {
  static const startX = [230.0, 388.0, 546.0, 704.0];
  static const minimumGap = 82.0;
  static const speed = 120.0;
  static const exitX = -86.0;
  static const greetingDuration = 240;
  final walkers = [
    for (final cameo in Cameo.values) CameoWalker(cameo, startX[cameo.index]),
  ];
  bool get allExited => walkers.every((actor) => actor.exited);
  CameoWalker? get greeting =>
      walkers.where((actor) => actor.greeting).firstOrNull;
  bool waiting(CameoWalker actor) => greeting != null && !actor.greeted;

  /// Returns movement ownership for this tick, including the last greeting tick.
  bool step(double travellerX) {
    var host = greeting;
    if (host == null) {
      final next = walkers
          .where((actor) => !actor.greeted && !actor.exited)
          .firstOrNull;
      if (next != null && (next.x - travellerX).abs() <= 62) {
        next.greeted = true;
        next.greetingTicks = greetingDuration;
        host = next;
      }
    }
    for (var i = 0; i < walkers.length; i++) {
      final actor = walkers[i];
      if (actor.exited) continue;
      if (actor == host) {
        actor.greetingTicks--;
        continue;
      }
      // Already greeted friends continue out; the remaining queue waits its turn.
      // Older saves may contain two concurrent greetings: finish them in order.
      if (host != null && (!actor.greeted || actor.greeting)) continue;
      var next = math.max(exitX, actor.x - speed / 120);
      if (i > 0 && !walkers[i - 1].exited) {
        next = math.max(next, walkers[i - 1].x + minimumGap);
      }
      actor.distance = startX[i] - next;
      actor.x = next;
    }
    return host != null;
  }

  List<Map<String, Object>> snapshot() => [
    for (final actor in walkers)
      {
        'x': actor.x,
        'distance': actor.distance,
        'greetingTicks': actor.greetingTicks,
        'greeted': actor.greeted,
      },
  ];

  static void validate(Object? value) {
    if (value is! List || value.length != Cameo.values.length) {
      throw const FormatException('Expected four orchard cameos.');
    }
    double? previous;
    for (var i = 0; i < value.length; i++) {
      final row = checkpointMap(value[i]);
      if (row.length != 4) throw const FormatException('Invalid cameo record.');
      final x = checkpointNumber(row['x'], min: exitX, max: startX[i]);
      final distance = checkpointNumber(
        row['distance'],
        min: 0,
        max: startX[i] - exitX,
      );
      final greeting = checkpointInt(row['greetingTicks'], 0, greetingDuration);
      final greeted = checkpointBool(row['greeted']);
      if ((distance - (startX[i] - x)).abs() > .001 ||
          (greeting > 0 && !greeted) ||
          (x == exitX && greeting > 0) ||
          (previous != null &&
              previous > exitX &&
              x - previous < minimumGap - .001)) {
        throw const FormatException('Inconsistent cameo progression.');
      }
      previous = x;
    }
  }

  void restore(Object? value) {
    validate(value);
    final rows = value as List;
    for (var i = 0; i < rows.length; i++) {
      final row = checkpointMap(rows[i]), actor = walkers[i];
      actor.x = (row['x'] as num).toDouble();
      actor.distance = (row['distance'] as num).toDouble();
      actor.greetingTicks = row['greetingTicks'] as int;
      actor.greeted = row['greeted'] as bool;
    }
  }

  /// Old saves already dismissed their visitors through travel-driven fading.
  void restoreLegacyDeparture() {
    for (final actor in walkers) {
      actor.x = exitX;
      actor.distance = startX[actor.character.index] - exitX;
      actor.greeted = true;
    }
  }
}
