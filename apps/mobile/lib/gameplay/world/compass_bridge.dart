import 'dart:math' as math;

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../movement/solid_collision_world.dart';

/// Shared geometry and heading units for the eight-cell compass bridge.
/// Only the horizontal, latched deck is a Solid Platform. The dial and needle
/// are scenery; turning never adds slopes to the kinematic movement model.
class CompassBridge {
  static const initialAngle = -math.pi / 3;
  static const deckThickness = 12.0;
  static int target(LevelEntity entity) => switch (entity.choice('direction')) {
    'east' => 250,
    'south' => 500,
    'west' => 750,
    _ => 0,
  };
  static double errorDegrees(int heading, LevelEntity entity) =>
      ((heading - target(entity) + 500) % 1000 - 500) * .36;

  /// Version 1 snapshots retain their original limited swing and early alignment.
  static double desiredAngle(int heading, LevelEntity entity) {
    final error = errorDegrees(heading, entity);
    return error.abs() <= entity.integer('toleranceDegrees')
        ? 0
        : error.clamp(-70, 70) * math.pi / 180;
  }

  /// Keep the same winding while crossing north or south. The spindle can turn
  /// through any number of revolutions without reversing at the heading seam.
  static double nearestAngle(double angle, double current) =>
      current + (angle - current + math.pi) % (2 * math.pi) - math.pi;

  static double trackingAngle(
    int heading,
    LevelEntity entity,
    double current,
  ) => nearestAngle((heading - target(entity)) * math.pi / 500, current);

  static double horizontalAngle(double current) => nearestAngle(0, current);

  static Aabb deck(LevelEntity entity) {
    final top = (entity.y + entity.height / 2) * 32.0;
    return Aabb(
      left: entity.x * 32.0,
      top: top,
      right: (entity.x + entity.width) * 32.0,
      bottom: top + deckThickness,
    );
  }
}

/// UI adapters share one conversion instead of interpreting authoring units.
int compassTarget(LevelEntity entity) =>
    entity.kind == ComponentKind.compassBridge
    ? CompassBridge.target(entity)
    : entity.integer('target');

int compassTolerance(LevelEntity entity) =>
    entity.kind == ComponentKind.compassBridge
    ? (entity.integer('toleranceDegrees') / .36).floor()
    : entity.integer('tolerance');
