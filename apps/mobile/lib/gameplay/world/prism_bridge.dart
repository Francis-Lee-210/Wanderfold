import 'dart:math' as math;

import '../../levels/level_document_v2.dart';

/// Versioned angular interpretation shared by the prism simulation and artwork.
/// Older snapshots retain their bounded input and linear target window.
abstract final class PrismBridge {
  static bool fullCircle(LevelEntity entity) => entity.definitionVersion >= 2;

  static int targetDelta(LevelEntity entity, int input) {
    final difference = input - entity.integer('target');
    return fullCircle(entity) ? (difference + 1000) % 2000 - 1000 : difference;
  }

  static bool aligned(LevelEntity entity, int input) =>
      targetDelta(entity, input).abs() <= entity.integer('tolerance');

  static double deflection(LevelEntity entity, int input) {
    final angle = targetDelta(entity, input) * math.pi / 1000;
    return fullCircle(entity)
        ? angle
        : angle.clamp(-math.pi * .38, math.pi * .38);
  }
}
