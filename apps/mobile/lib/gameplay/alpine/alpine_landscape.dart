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
          final top = shelves[i],
              bottom = level.height * 32.0 + 128,
              depth = bottom - top.top;
          final sign = top.center.dx < level.width * 16 ? -1.0 : 1.0;
          final drift = depth * .70 * sign;
          return (
            top,
            Rect.fromLTRB(
              top.left + drift - 130,
              bottom,
              top.right + drift + 130,
              bottom,
            ),
            i,
          );
        }(),
    ];
  }

  /// Includes the full silhouette, even when its shelf has left the camera.
  static Rect supportBounds(Rect top, Rect foot) => Rect.fromLTRB(
    math.min(top.left - 70, foot.left),
    top.top + 7,
    math.max(top.right + 70, foot.right),
    foot.top,
  );

  static void paint(
    Canvas c,
    GouacheAssets assets,
    LevelDocumentV2 level,
    Rect view,
  ) {
    for (final (top, foot, _) in supports(level).reversed) {
      if (!supportBounds(top, foot).overlaps(view)) continue;
      // A mantle shelf is part of its crag, not a second freestanding column.
      if (level.entities.any(
        (e) =>
            e.kind == ComponentKind.climbWall &&
            e.y * 32 == top.top &&
            (top.right == e.x * 32 || top.left == (e.x + e.width) * 32),
      )) {
        continue;
      }
      final lowerY = foot.top;
      final depth = lowerY - top.top,
          sign = foot.center.dx < top.center.dx ? -1.0 : 1.0;
      final shoulder = math.min(110.0, depth * .25),
          flank = math.min(300.0, depth * .6);
      final path = Path()
        ..addPolygon([
          Offset(top.left + 4, top.top + 7),
          Offset(top.right - 4, top.top + 7),
          Offset(top.right + sign * shoulder * .7 + 25, top.top + shoulder),
          Offset(top.right + sign * flank * .7 + 65, top.top + flank),
          Offset(foot.right, lowerY),
          Offset(foot.left, lowerY),
          Offset(top.left + sign * flank * .7 - 65, top.top + flank),
          Offset(top.left + sign * shoulder * .7 - 25, top.top + shoulder),
        ], true);
      final b = supportBounds(top, foot);
      c.save();
      c.clipPath(path);
      GouacheTerrain(assets, level, 'ice-rock').paintFill(c, b.intersect(view));
      c.restore();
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
    final fullBounds = Rect.fromLTRB(
      b.left - 420,
      b.top - 125,
      b.right + 420,
      level.height * 32.0 + 128,
    );
    if (!fullBounds.overlaps(view)) return;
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
        Offset(edge + sign * 250, b.top + math.min(480, bottom - b.top - 40)),
        Offset(edge + sign * 400, bottom),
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
    final cap = Rect.fromLTWH(x, b.top - 115, 138, 470);
    c.saveLayer(cap, Paint());
    assets.draw(c, 'crag-$variant', cap, filterQuality: FilterQuality.high);
    c.drawRect(
      cap,
      Paint()
        ..blendMode = BlendMode.dstIn
        ..shader = Gradient.linear(
          Offset(0, b.top + 30),
          Offset(0, cap.bottom),
          const [Color(0xffffffff), Color(0x00ffffff)],
        ),
    );
    c.restore();
    c.restore();
  }

  /// Thick snow follows the same authored slope used by collision on any snow theme.
  static void snowSlopes(
    Canvas c,
    GouacheAssets assets,
    LevelDocumentV2 level,
    Rect view,
  ) {
    if (level.themeId == 'alpine-rain') return;
    for (final e in level.entities.where(
      (e) => e.kind == ComponentKind.slope,
    )) {
      final left = e.x * 32.0, right = (e.x + e.width) * 32.0;
      final high = e.y * 32.0, low = (e.y + e.height) * 32.0;
      final a = Offset(left, e.flag('risesRight') ? low : high),
          b = Offset(right, e.flag('risesRight') ? high : low);
      final bounds = Rect.fromLTRB(left, high - 5, right, low + 110);
      if (!bounds.overlaps(view)) continue;
      c.save();
      c.clipPath(
        Path()..addPolygon([
          a,
          b,
          b + const Offset(0, 100),
          a + const Offset(0, 100),
        ], true),
      );
      GouacheTerrain(
        assets,
        level,
        'snow-slope',
      ).paintFill(c, bounds.intersect(view));
      c.restore();
      c.drawLine(
        a,
        b,
        Paint()
          ..color = const Color(0xfff3f5f5)
          ..strokeWidth = 5
          ..strokeCap = StrokeCap.round,
      );
    }
  }
}
