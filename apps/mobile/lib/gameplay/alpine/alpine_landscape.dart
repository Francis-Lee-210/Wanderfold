import 'dart:math' as math;
import 'dart:ui';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_terrain.dart';

/// Painted mountain roots behind the authored surfaces, including one-way rock.
/// These forms are presentation only: they never create hidden head colliders.
class AlpineLandscape {
  static final _cache = Expando<List<(Rect, Rect, int)>>();

  static List<(Rect, Rect, int)> supports(LevelDocumentV2 level) =>
      _cache[level] ??= _supports(level);

  static List<(Rect, Rect, int)> _supports(LevelDocumentV2 level) {
    final shelves = <Rect>[];
    for (var row = 0; row < level.height; row++) {
      var col = 0;
      bool edge(int x) =>
          level.terrain[row * level.width + x].name == 'oneWay' ||
          level.terrain[row * level.width + x].name == 'solid' &&
              (row == 0 ||
                  level.terrain[(row - 1) * level.width + x].name != 'solid');
      while (col < level.width) {
        if (!edge(col)) {
          col++;
          continue;
        }
        final start = col;
        while (col < level.width && edge(col)) {
          col++;
        }
        shelves.add(
          Rect.fromLTWH(start * 32.0, row * 32.0, (col - start) * 32.0, 0),
        );
      }
    }
    return [
      for (var i = 0; i < shelves.length; i++)
        () {
          final top = shelves[i];
          final lower =
              shelves
                  .where(
                    (s) =>
                        s.top > top.top &&
                        s.top - top.top <= 128 &&
                        (s.center.dx - top.center.dx).abs() <= 150,
                  )
                  .toList()
                ..sort(
                  (a, b) =>
                      ((a.center.dx - top.center.dx).abs() + a.top - top.top)
                          .compareTo(
                            (b.center.dx - top.center.dx).abs() +
                                b.top -
                                top.top,
                          ),
                );
          final foot =
              lower.firstOrNull ??
              Rect.fromLTWH(
                top.left - 28,
                level.height * 32.0 + 80,
                top.width + 56,
                0,
              );
          return (top, foot, i);
        }(),
    ];
  }

  static void paint(
    Canvas c,
    GouacheAssets assets,
    LevelDocumentV2 level,
    Rect view,
  ) {
    void sprite(String id, Rect b, {double opacity = 1}) => assets.draw(
      c,
      id,
      b,
      opacity: opacity,
      filterQuality: FilterQuality.high,
    );
    for (final (top, foot, index) in supports(level).reversed) {
      if (top.top > view.bottom || foot.top + 80 < view.top) continue;
      // A mantle shelf is part of its crag, not a second freestanding column.
      if (level.entities.any(
        (e) =>
            e.kind == ComponentKind.climbWall &&
            e.y * 32 == top.top &&
            (top.right == e.x * 32 || top.left == (e.x + e.width) * 32),
      )) {
        continue;
      }
      final lowerY = foot.top + 80;
      final path = Path()
        ..addPolygon([
          Offset(top.left + 4, top.top + 7),
          Offset(top.right - 4, top.top + 7),
          Offset(top.right + 12, top.top + 48),
          Offset(foot.right + 18, lowerY),
          Offset(foot.left - 18, lowerY),
          Offset(top.left - 12, top.top + 60),
        ], true);
      final b = Rect.fromLTRB(
        math.min(top.left, foot.left) - 20,
        top.top + 7,
        math.max(top.right, foot.right) + 20,
        lowerY,
      );
      c.save();
      c.clipPath(path);
      GouacheTerrain(assets, level, 'ice-rock').paintFill(c, b.intersect(view));
      c.restore();
      // Side buttresses introduce distinct peaks without covering the route lip.
      if (index % 5 == 1 && level.themeId != 'alpine-rain') {
        final left = top.center.dx < level.width * 16;
        final x = left ? top.left - 148 : top.right - 34;
        sprite(
          'crag-${index % 3}',
          Rect.fromLTWH(
            x,
            top.top - 70,
            180,
            math.max(620, lowerY - top.top + 100),
          ),
          opacity: .78,
        );
      }
    }
  }

  static void cliff(
    Canvas c,
    GouacheAssets assets,
    LevelDocumentV2 level,
    LevelEntity e,
    Rect view,
  ) {
    final b = Rect.fromLTWH(
      e.x * 32.0,
      e.y * 32.0,
      e.width * 32.0,
      e.height * 32.0,
    );
    if (!b.inflate(130).overlaps(view)) return;
    final left =
        e.x > 0 && level.terrain[e.y * level.width + e.x - 1].name == 'solid';
    final sign = left ? 1.0 : -1.0, edge = left ? b.left + 18 : b.right - 18;
    final outer = left ? b.left - 32 : b.right + 32;
    final bottom = level.height * 32.0 + 100;
    final silhouette = Path()
      ..addPolygon([
        Offset(edge, bottom),
        Offset(edge - sign * 9, b.bottom - 55),
        Offset(edge + sign * 6, b.top + b.height * .6),
        Offset(edge - sign * 4, b.top + 70),
        Offset(outer, b.top + 3),
        Offset(edge + sign * 32, b.top - 39),
        Offset(edge + sign * 74, b.top - 18),
        Offset(edge + sign * 135, b.top + 140),
        Offset(edge + sign * 205, bottom),
      ], true);
    c.save();
    c.clipPath(silhouette);
    GouacheTerrain(assets, level, 'ice-rock').paintFill(c, view);
    c.restore();
    // Natural broken ledges replace the former bright ladder strokes.
    for (var n = 0; n < e.height; n++) {
      final y = b.bottom - n * 32 - 12;
      if (y < view.top - 40 || y > view.bottom + 40) continue;
      final x = edge + math.sin(n * 2.3) * 7;
      c.save();
      c.translate(x, y);
      c.scale(n.isEven ? 1 : -1, 1);
      assets.draw(
        c,
        'hold-${n % 2}',
        Rect.fromLTWH(-14, -9, 28 + n % 3 * 4, 18 + n % 2 * 7),
        filterQuality: FilterQuality.high,
      );
      c.restore();
    }
    // Each peak has a different hand-painted summit silhouette.
    final variant = (e.x + e.y) % 3;
    final x = left ? edge + 12 : edge - 146;
    c.save();
    c.clipRect(Rect.fromLTRB(x, b.top - 125, x + 138, b.top + 100));
    assets.draw(
      c,
      'crag-$variant',
      Rect.fromLTWH(x, b.top - 115, 138, 470),
      filterQuality: FilterQuality.high,
    );
    c.restore();
  }
}
