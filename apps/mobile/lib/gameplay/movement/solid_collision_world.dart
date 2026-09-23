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

  /// Downward-only surfaces. Ordinary solid worlds retain their old behaviour.
  /// A one-way implementation additionally tests the previous foot position.
  Iterable<Aabb> queryLanding(Aabb bounds, double previousFeet) =>
      query(bounds);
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
    final firstX = (bounds.left / tileSize).floor();
    final lastX = (bounds.right / tileSize).floor();
    final firstY = (bounds.top / tileSize).floor();
    final lastY = (bounds.bottom / tileSize).floor();
    // Include boundary cells conservatively; the strict overlap check below
    // rejects edge-only contact. Floor also handles negative coordinates.
    for (var y = firstY; y <= lastY; y++) {
      for (var x = firstX; x <= lastX; x++) {
        if (!solidTiles.contains(TileCoordinate(x, y))) continue;
        final tileBounds = Aabb(
          left: x * tileSize,
          top: y * tileSize,
          right: (x + 1) * tileSize,
          bottom: (y + 1) * tileSize,
        );
        if (bounds.overlaps(tileBounds)) {
          yield tileBounds;
        }
      }
    }
  }
}
