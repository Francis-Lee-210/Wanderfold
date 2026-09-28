import 'dart:ui';

import '../../levels/level_document_v1.dart';
import '../../levels/level_document_v2.dart';

/// World-anchored surface runs, computed once per immutable region.
class GouacheGeometry {
  GouacheGeometry._(LevelDocumentV2 level) {
    final floorWidths = <int, int>{};
    for (var y = 0; y < level.height; y++) {
      for (var x = 0; x < level.width;) {
        final cell = level.terrain[y * level.width + x];
        final top =
            y == 0 ||
            level.terrain[(y - 1) * level.width + x] == TerrainKind.empty;
        if (cell == TerrainKind.empty || !top) {
          x++;
          continue;
        }
        final start = x;
        while (x < level.width &&
            level.terrain[y * level.width + x] == cell &&
            (y == 0 ||
                level.terrain[(y - 1) * level.width + x] ==
                    TerrainKind.empty)) {
          x++;
        }
        surfaces.add((
          Rect.fromLTRB(
            start * 32.0,
            y * 32.0,
            x * 32.0,
            cell == TerrainKind.oneWay ? y * 32.0 + 12 : level.height * 32.0,
          ),
          cell == TerrainKind.oneWay,
        ));
        if (cell == TerrainKind.solid) {
          floorWidths.update(
            y,
            (width) => width + x - start,
            ifAbsent: () => x - start,
          );
        }
      }
    }
    // Raised shelves must not lift the whole roof out of the standing phone
    // view. Anchor to the dominant ground row, independently of the camera.
    final ground = floorWidths.isEmpty
        ? level.height - 1
        : floorWidths.entries.reduce((a, b) => a.value >= b.value ? a : b).key;
    roof = ground * 32.0 - 210;
  }
  static final _cache = Expando<GouacheGeometry>();
  static GouacheGeometry of(LevelDocumentV2 level) =>
      _cache[level] ??= GouacheGeometry._(level);
  late final double roof;
  final surfaces = <(Rect, bool)>[];
}
