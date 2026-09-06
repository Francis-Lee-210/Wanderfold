import '../movement/game_tuning.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/solid_collision_world.dart';

/// A small traversal course, not a production level document.
abstract final class MovementTestLayout {
  static const tuning = GameTuning();
  static const width = 32 * 32.0;
  static const height = 18 * 32.0;

  static PlayerKinematicState get spawn => playerSpawn(4, 15);

  /// Spawn cells describe the tile containing the player's feet.
  static PlayerKinematicState playerSpawn(int x, int y) => PlayerKinematicState(
    x: (x + 0.5) * tuning.tileSize,
    y: (y + 1) * tuning.tileSize - tuning.playerHalfHeight,
    grounded: true,
  );

  static SolidTileCollisionWorld createCollisionWorld() {
    final tiles = <TileCoordinate>{};
    for (var x = 0; x < tuning.worldWidthTiles; x++) {
      if (x != 12 && x != 13) tiles.add(TileCoordinate(x, 16));
      tiles.add(TileCoordinate(x, 17));
    }
    tiles.add(const TileCoordinate(7, 15));
    for (var x = 17; x <= 19; x++) {
      tiles.add(TileCoordinate(x, 14));
    }
    for (var x = 23; x <= 26; x++) {
      tiles.add(TileCoordinate(x, 14));
    }
    for (var y = 13; y < 16; y++) {
      tiles.add(TileCoordinate(30, y));
    }
    return SolidTileCollisionWorld(
      tileSize: tuning.tileSize,
      solidTiles: tiles,
    );
  }
}
