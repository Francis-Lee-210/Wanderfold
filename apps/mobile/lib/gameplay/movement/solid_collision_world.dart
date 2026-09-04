import 'game_tuning.dart';

class Aabb {
  const Aabb({
    required this.left,
    required this.top,
    required this.right,
    required this.bottom,
  });

  final double left;
  final double top;
  final double right;
  final double bottom;

  factory Aabb.player({
    required double centerX,
    required double centerY,
    required GameTuning tuning,
  }) => Aabb(
    left: centerX - tuning.playerHalfWidth,
    top: centerY - tuning.playerHalfHeight,
    right: centerX + tuning.playerHalfWidth,
    bottom: centerY + tuning.playerHalfHeight,
  );

  Aabb translated(double x, double y) =>
      Aabb(left: left + x, top: top + y, right: right + x, bottom: bottom + y);

  Aabb expanded(double amount) => Aabb(
    left: left - amount,
    top: top - amount,
    right: right + amount,
    bottom: bottom + amount,
  );

  bool overlaps(Aabb other) =>
      left < other.right &&
      right > other.left &&
      top < other.bottom &&
      bottom > other.top;
}

abstract class SolidCollisionWorld {
  Iterable<Aabb> query(Aabb bounds);

  bool overlaps(Aabb bounds) => query(bounds).any(bounds.overlaps);
}

class TileCoordinate {
  const TileCoordinate(this.x, this.y);

  final int x;
  final int y;

  @override
  bool operator ==(Object other) =>
      other is TileCoordinate && other.x == x && other.y == y;

  @override
  int get hashCode => Object.hash(x, y);
}

class SolidTileCollisionWorld extends SolidCollisionWorld {
  SolidTileCollisionWorld({
    required this.tileSize,
    required Set<TileCoordinate> solidTiles,
  }) : solidTiles = Set.unmodifiable(solidTiles);

  SolidTileCollisionWorld.empty() : tileSize = 32, solidTiles = const {};

  final double tileSize;
  final Set<TileCoordinate> solidTiles;

  @override
  Iterable<Aabb> query(Aabb bounds) sync* {
    for (final tile in solidTiles) {
      final tileBounds = Aabb(
        left: tile.x * tileSize,
        top: tile.y * tileSize,
        right: (tile.x + 1) * tileSize,
        bottom: (tile.y + 1) * tileSize,
      );
      if (bounds.overlaps(tileBounds)) {
        yield tileBounds;
      }
    }
  }
}
