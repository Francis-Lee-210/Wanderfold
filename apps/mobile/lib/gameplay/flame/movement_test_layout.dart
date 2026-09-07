import '../movement/game_tuning.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/solid_collision_world.dart';

/// A small traversal course, not a production level document.
abstract final class MovementTestLayout {
  static const tuning = GameTuning();
  static final width = tuning.worldWidthTiles * tuning.tileSize;
  static final height = tuning.worldHeightTiles * tuning.tileSize;
  static const groundRows = 5;
  static final floorRow = tuning.worldHeightTiles - groundRows;
  static final floorY = floorRow * tuning.tileSize;

  static PlayerKinematicState get spawn => playerSpawn(4, floorRow - 1);

  /// Spawn cells describe the tile containing the player's feet.
  static PlayerKinematicState playerSpawn(int x, int y) => PlayerKinematicState(
    x: (x + 0.5) * tuning.tileSize,
    y: (y + 1) * tuning.tileSize - tuning.playerHalfHeight,
    grounded: true,
  );

  static SolidTileCollisionWorld createCollisionWorld() {
    final tiles = <TileCoordinate>{};
    for (var x = 0; x < tuning.worldWidthTiles; x++) {
      if (x != 12 && x != 13) tiles.add(TileCoordinate(x, floorRow));
      for (var y = floorRow + 1; y < tuning.worldHeightTiles; y++) {
        tiles.add(TileCoordinate(x, y));
      }
    }
    tiles.add(TileCoordinate(7, floorRow - 1));
    for (var x = 17; x <= 19; x++) {
      tiles.add(TileCoordinate(x, floorRow - 2));
    }
    for (var x = 23; x <= 26; x++) {
      tiles.add(TileCoordinate(x, floorRow - 2));
    }
    for (var y = floorRow - 3; y < floorRow; y++) {
      tiles.add(TileCoordinate(30, y));
    }
    return SolidTileCollisionWorld(
      tileSize: tuning.tileSize,
      solidTiles: tiles,
    );
  }
}
