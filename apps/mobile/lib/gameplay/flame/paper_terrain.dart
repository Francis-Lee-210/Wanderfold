import 'dart:math' as math;
import 'dart:ui';

import '../../levels/level_document_v1.dart';
import '../../presentation/paper_atlas.dart';

/// Bottom-boundary solids continue as paper scenery beneath the authored map.
/// Empty columns and one-way ledges stay open; this creates no collision tiles.
void paintPaperTerrain(
  Canvas canvas,
  PaperAtlas atlas,
  List<TerrainKind> terrain,
  int columns,
  Rect visible,
) {
  final rows = terrain.length ~/ columns;
  final startX = math.max(0, (visible.left / 32).floor());
  final endX = math.min(columns - 1, (visible.right / 32).floor());
  final startY = math.max(0, (visible.top / 32).floor());
  final endY = (visible.bottom / 32).floor();
  for (var row = startY; row <= endY; row++) {
    for (var column = startX; column <= endX; column++) {
      final belowMap = row >= rows;
      final sourceRow = belowMap ? rows - 1 : row;
      final kind = terrain[sourceRow * columns + column];
      if (kind == TerrainKind.empty ||
          (belowMap && kind != TerrainKind.solid)) {
        continue;
      }
      final oneWay = kind == TerrainKind.oneWay;
      final mask = oneWay
          ? ledgeArtMask(terrain, columns, column, row)
          : solidArtMask(terrain, columns, column, sourceRow) |
                (belowMap
                    ? 5
                    : row == rows - 1
                    ? 4
                    : 0);
      atlas.draw(
        canvas,
        '${oneWay ? 'ledge' : 'solid'}-$mask',
        Rect.fromLTWH(column * 32.0, row * 32.0, 32, oneWay ? 12 : 32),
      );
    }
  }
}
