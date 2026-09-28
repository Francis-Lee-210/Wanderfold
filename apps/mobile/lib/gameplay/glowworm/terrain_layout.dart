import 'dart:ui';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v1.dart';
import '../../levels/level_document_v2.dart';

/// Presentation geometry. Never changes the simulation's solid/slope collision.
class TerrainEdge {
  const TerrainEdge(this.start, this.end, {this.ledge = false});
  final Offset start, end;
  final bool ledge;
  double get gradient => (end.dy - start.dy) / (end.dx - start.dx);
  double yAt(double x) => start.dy + (x - start.dx) * gradient;
  String get surface => gradient < 0
      ? 'up'
      : gradient > 0
      ? 'down'
      : 'flat';
}

/// One connected fill mask and only exposed top edges, cached per document.
class TerrainLayout {
  TerrainLayout._(LevelDocumentV2 level) {
    final slopes = level.entities
        .where((e) => e.kind == ComponentKind.slope)
        .toList();
    for (var y = 0; y < level.height; y++) {
      for (var x = 0; x < level.width;) {
        if (level.terrain[y * level.width + x] != TerrainKind.solid) {
          x++;
          continue;
        }
        final start = x;
        while (x < level.width &&
            level.terrain[y * level.width + x] == TerrainKind.solid) {
          x++;
        }
        fill.addRect(
          Rect.fromLTWH(start * 32.0, y * 32.0, (x - start) * 32.0, 32),
        );
      }
      for (var x = 0; x < level.width;) {
        bool exposed(int column) {
          final kind = level.terrain[y * level.width + column];
          if (kind == TerrainKind.empty) return false;
          if (kind == TerrainKind.oneWay) return true;
          if (y > 0 &&
              level.terrain[(y - 1) * level.width + column] !=
                  TerrainKind.empty) {
            return false;
          }
          return !slopes.any(
            (s) =>
                column >= s.x && column < s.x + s.width && y == s.y + s.height,
          );
        }

        if (!exposed(x)) {
          x++;
          continue;
        }
        final start = x, kind = level.terrain[y * level.width + x];
        while (x < level.width &&
            level.terrain[y * level.width + x] == kind &&
            exposed(x)) {
          x++;
        }
        edges.add(
          TerrainEdge(
            Offset(start * 32.0, y * 32.0),
            Offset(x * 32.0, y * 32.0),
            ledge: kind == TerrainKind.oneWay,
          ),
        );
      }
    }
    for (final s in slopes) {
      final left = s.x * 32.0, right = (s.x + s.width) * 32.0;
      final top = s.y * 32.0, bottom = (s.y + s.height) * 32.0;
      final a = Offset(left, s.flag('risesRight') ? bottom : top);
      final b = Offset(right, s.flag('risesRight') ? top : bottom);
      fill.addPolygon([
        a,
        b,
        Offset(right, bottom),
        Offset(left, bottom),
      ], true);
      edges.add(TerrainEdge(a, b));
    }
  }
  static final _cache = Expando<TerrainLayout>();
  static TerrainLayout of(LevelDocumentV2 level) =>
      _cache[level] ??= TerrainLayout._(level);
  final fill = Path();
  final edges = <TerrainEdge>[];
}
