import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';

void main() {
  test('query excludes edge contact and includes small boundary overlaps', () {
    final world = SolidTileCollisionWorld(
      tileSize: 32,
      solidTiles: {
        const TileCoordinate(-1, 0),
        const TileCoordinate(0, 0),
        const TileCoordinate(1, 0),
        const TileCoordinate(0, 1),
      },
    );
    expect(
      boxes(world.query(const Aabb(left: 0, top: 0, right: 32, bottom: 32))),
      {(0.0, 0.0, 32.0, 32.0)},
    );
    expect(
      boxes(
        world.query(const Aabb(left: -0.01, top: 1, right: 0.01, bottom: 2)),
      ),
      {(-32.0, 0.0, 0.0, 32.0), (0.0, 0.0, 32.0, 32.0)},
    );
    expect(
      boxes(world.query(const Aabb(left: -32, top: 0, right: 0, bottom: 32))),
      {(-32.0, 0.0, 0.0, 32.0)},
    );
    expect(
      world.query(const Aabb(left: 64, top: 0, right: 96, bottom: 32)),
      isEmpty,
    );
  });

  test('query matches a full-scan reference across sparse signed grids', () {
    final random = Random(734);
    for (final tileSize in [16.0, 32.0, 37.5]) {
      final tiles = <TileCoordinate>{
        for (var i = 0; i < 300; i++)
          TileCoordinate(random.nextInt(41) - 20, random.nextInt(41) - 20),
      };
      final world = SolidTileCollisionWorld(
        tileSize: tileSize,
        solidTiles: tiles,
      );
      final reference = [
        for (final tile in tiles)
          Aabb(
            left: tile.x * tileSize,
            top: tile.y * tileSize,
            right: (tile.x + 1) * tileSize,
            bottom: (tile.y + 1) * tileSize,
          ),
      ];
      for (var i = 0; i < 500; i++) {
        final left = (random.nextDouble() * 50 - 25) * tileSize;
        final top = (random.nextDouble() * 50 - 25) * tileSize;
        final bounds = Aabb(
          left: left,
          top: top,
          right: left + random.nextDouble() * 5 * tileSize,
          bottom: top + random.nextDouble() * 5 * tileSize,
        );
        final expected = boxes(reference.where(bounds.overlaps));
        final actual = world.query(bounds).toList();
        expect(boxes(actual), expected, reason: 'tileSize=$tileSize, query=$i');
        expect(actual.length, expected.length, reason: 'no duplicate solids');
        expect(world.overlaps(bounds), expected.isNotEmpty);
      }
    }
  });

  test('empty and far-away queries return no solids', () {
    const bounds = Aabb(left: -1, top: -1, right: 1, bottom: 1);
    expect(SolidTileCollisionWorld.empty().query(bounds), isEmpty);
    final world = SolidTileCollisionWorld(
      tileSize: 32,
      solidTiles: {const TileCoordinate(100000, -100000)},
    );
    expect(world.query(bounds), isEmpty);
  });
}

Set<(double, double, double, double)> boxes(Iterable<Aabb> values) => {
  for (final box in values) (box.left, box.top, box.right, box.bottom),
};
