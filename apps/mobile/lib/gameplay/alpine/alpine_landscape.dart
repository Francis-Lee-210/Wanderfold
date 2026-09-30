import 'dart:math' as math;
import 'dart:ui';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_terrain.dart';

/// The official ascent owns painted mountain mattes. Theme-only snapshots
/// render ordinary terrain and never grow automatic mountain silhouettes.
class AlpineLandscape {
  static String? plateFor(String? officialZone) => switch (officialZone) {
    'foothills' => 'stage-painted-rain-v1-preview',
    'snowline' => 'stage-painted-snow-v1-preview',
    'upper' => 'stage-painted-upper-v1-preview',
    'cliff' => 'stage-painted-cliff-v1-preview',
    _ => null,
  };

  static void paint(
    Canvas c,
    GouacheAssets assets,
    LevelDocumentV2 level,
    Rect view, {
    String? officialZone,
  }) {
    final plate = plateFor(officialZone);
    if (plate == null) return;
    // A small full-composition fallback while the cache decodes the visible
    // material-composite rows. The accepted alpha still defines the valley.
    assets.draw(
      c,
      plate,
      const Rect.fromLTWH(0, 0, 1024, 2176),
      filterQuality: FilterQuality.high,
    );
  }

  // Remove almost transparent export fringe, retaining RGB/brushwork. The
  // generated rock interiors (alpha >= 251) become fully opaque at rendering.
  static const opaqueRock = ColorFilter.matrix([
    1,
    0,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    0,
    1.1,
    -10,
  ]);

  static void cliff(
    Canvas c,
    GouacheAssets assets,
    LevelDocumentV2 level,
    LevelEntity e,
    Rect view, {
    bool official = false,
  }) {
    final b = Rect.fromLTWH(
      e.x * 32.0,
      e.y * 32.0,
      e.width * 32.0,
      e.height * 32.0,
    );
    if (!b.inflate(40).overlaps(view)) return;
    if (!official) {
      // Imported legacy walls remain visible inside their authored footprint.
      c.save();
      c.clipRect(b);
      GouacheTerrain(assets, level, 'ice-rock').paintFill(c, b.intersect(view));
      c.restore();
    }
    final left =
        e.x > 0 && level.terrain[e.y * level.width + e.x - 1].name == 'solid';
    final edge = official
        ? (e.x < 10 ? b.right - 30 : b.left + 30)
        : left
        ? b.left + 18
        : b.right - 18;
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
        Rect.fromLTWH(-14, -10, 28 + n % 3 * 4, 20 + n % 2 * 7),
        colorFilter: opaqueRock,
        filterQuality: FilterQuality.high,
      );
      c.restore();
    }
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
