import '../../levels/level_document_v1.dart';
import '../../levels/level_document_v2.dart';
import '../../levels/component_catalogue.dart';
import '../movement/game_tuning.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/solid_collision_world.dart';

/// A format-independent input to simulation. Format adapters own JSON details;
/// neither the simulation nor collision geometry depends on sprite dimensions.
class LevelGeometry {
  LevelGeometry({
    required this.width,
    required this.height,
    required this.spawn,
    required this.goal,
    required this.collision,
    required List<Aabb> hazards,
    List<Aabb> checkpoints = const [],
  }) : hazards = List.unmodifiable(hazards),
       checkpoints = List.unmodifiable(checkpoints);

  final double width;
  final double height;
  final PlayerKinematicState spawn;
  final Aabb goal;
  final SolidCollisionWorld collision;
  final List<Aabb> hazards;
  final List<Aabb> checkpoints;

  LevelGeometry withCollision(SolidCollisionWorld world) => LevelGeometry(
    width: width,
    height: height,
    spawn: spawn,
    goal: goal,
    collision: world,
    hazards: hazards,
    checkpoints: checkpoints,
  );

  factory LevelGeometry.fromV2(
    LevelDocumentV2 level, {
    GameTuning tuning = const GameTuning(),
  }) {
    final solids = <TileCoordinate>{};
    final oneWays = <TileCoordinate>{};
    for (var index = 0; index < level.terrain.length; index++) {
      final coordinate = TileCoordinate(
        index % level.width,
        index ~/ level.width,
      );
      if (level.terrain[index] == TerrainKind.solid) solids.add(coordinate);
      if (level.terrain[index] == TerrainKind.oneWay) oneWays.add(coordinate);
    }
    Aabb bounds(LevelEntity entity) => Aabb(
      left: entity.x * 32.0,
      top: entity.y * 32.0,
      right: (entity.x + entity.width) * 32.0,
      bottom: (entity.y + entity.height) * 32.0,
    );
    final spawn = level.entities.singleWhere(
      (entity) => entity.kind == ComponentKind.playerSpawn,
    );
    final goal = level.entities.singleWhere(
      (entity) => entity.kind == ComponentKind.goal,
    );
    final hazards = <Aabb>[];
    for (final entity in level.entities) {
      final box = bounds(entity);
      final onSolid =
          level.terrain[entity.y * level.width + entity.x] == TerrainKind.solid;
      final hazard = _spikeBounds(
        entity.kind.name,
        box,
        onSolid: onSolid,
        fullHeight: entity.definitionVersion == 2,
      );
      if (hazard != null) hazards.add(hazard);
    }
    return LevelGeometry(
      width: level.width * 32.0,
      height: level.height * 32.0,
      spawn: PlayerKinematicState(
        x: (spawn.x + .5) * 32,
        y: (spawn.y + 1) * 32 - tuning.playerHalfHeight,
      ),
      goal: bounds(goal),
      collision: LevelTileCollisionWorld(
        tileSize: 32,
        solidTiles: solids,
        oneWayTiles: oneWays,
      ),
      hazards: hazards,
      checkpoints: level.entities
          .where((entity) => entity.kind == ComponentKind.checkpoint)
          .map(bounds)
          .toList(),
    );
  }

  factory LevelGeometry.fromV1(
    LevelDocumentV1 level, {
    GameTuning tuning = const GameTuning(),
  }) {
    const tile = 32.0;
    final solids = <TileCoordinate>{};
    final oneWays = <TileCoordinate>{};
    for (var index = 0; index < level.terrain.length; index++) {
      final coordinate = TileCoordinate(index % 32, index ~/ 32);
      switch (level.terrain[index]) {
        case TerrainKind.solid:
          solids.add(coordinate);
        case TerrainKind.oneWay:
          oneWays.add(coordinate);
        case TerrainKind.empty:
          break;
      }
    }
    Aabb cell(LevelObjectV1 object) => Aabb(
      left: object.x * tile,
      top: object.y * tile,
      right: (object.x + 1) * tile,
      bottom: (object.y + 1) * tile,
    );
    final hazards = <Aabb>[];
    for (final object in level.objects) {
      final bounds = cell(object);
      final onSolid =
          level.terrain[object.y * 32 + object.x] == TerrainKind.solid;
      final hazard = _spikeBounds(
        object.kind.name,
        bounds,
        onSolid: onSolid,
        fullHeight: false,
      );
      if (hazard != null) hazards.add(hazard);
    }
    return LevelGeometry(
      width: 32 * tile,
      height: 18 * tile,
      // Authored anchor is the bottom-centre of the spawn cell.
      spawn: PlayerKinematicState(
        x: (level.spawn.x + 0.5) * tile,
        y: (level.spawn.y + 1) * tile - tuning.playerHalfHeight,
      ),
      goal: cell(level.goal),
      collision: LevelTileCollisionWorld(
        tileSize: tile,
        solidTiles: solids,
        oneWayTiles: oneWays,
      ),
      hazards: hazards,
    );
  }
}

/// Version 2 free-standing spikes fill their cell from tip to base. Insets across the
/// teeth remain forgiving; a spike embedded in solid terrain retains its
/// existing ten-pixel protrusion and half-cell interior.
Aabb? _spikeBounds(
  String kind,
  Aabb cell, {
  required bool onSolid,
  required bool fullHeight,
}) {
  final depth = fullHeight && !onSolid ? 32.0 : 16.0;
  final protrusion = onSolid ? 10.0 : 0.0;
  return switch (kind) {
    'spikeUp' => Aabb(
      left: cell.left + 5,
      top: cell.top - protrusion,
      right: cell.right - 5,
      bottom: cell.top + depth,
    ),
    'spikeDown' => Aabb(
      left: cell.left + 5,
      top: cell.bottom - depth,
      right: cell.right - 5,
      bottom: cell.bottom + protrusion,
    ),
    'spikeLeft' => Aabb(
      left: cell.left - protrusion,
      top: cell.top + 5,
      right: cell.left + depth,
      bottom: cell.bottom - 5,
    ),
    'spikeRight' => Aabb(
      left: cell.right - depth,
      top: cell.top + 5,
      right: cell.right + protrusion,
      bottom: cell.bottom - 5,
    ),
    _ => null,
  };
}

class LevelTileCollisionWorld extends SolidTileCollisionWorld {
  LevelTileCollisionWorld({
    required super.tileSize,
    required super.solidTiles,
    required Set<TileCoordinate> oneWayTiles,
  }) : _oneWays = SolidTileCollisionWorld(
         tileSize: tileSize,
         solidTiles: oneWayTiles,
       );

  final SolidTileCollisionWorld _oneWays;

  @override
  Iterable<Aabb> queryLanding(Aabb bounds, double previousFeet) sync* {
    yield* query(bounds);
    for (final tile in _oneWays.query(bounds)) {
      if (previousFeet <= tile.top + 0.01) yield tile;
    }
  }
}
