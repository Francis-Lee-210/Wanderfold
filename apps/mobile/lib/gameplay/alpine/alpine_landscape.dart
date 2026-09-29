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
    'foothills' => 'stage-rain-mountain',
    'snowline' || 'upper' => 'stage-snow-mountain',
    'cliff' => 'stage-cliff-mountain',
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
    if (officialZone == 'cliff') {
      _shoulder(c, assets, view, 480, 160, 160, 2, false);
      _shoulder(c, assets, view, 384, 224, 96, 1, false);
      // Three authored crags align their painted shoulders with the three
      // climb transitions. The long roots continue past the bottom camera.
      _cliffMass(c, assets, const Rect.fromLTWH(-20, 260, 440, 2400));
      _cliffMass(
        c,
        assets,
        const Rect.fromLTWH(240, 830, 600, 2200),
        flip: true,
      );
      _cliffMass(c, assets, const Rect.fromLTWH(-20, 1380, 440, 1800));
      for (final (x, y, w, i) in const <(int, int, int, int)>[
        (10, 9, 1, 0),
        (12, 27, 1, 1),
        (10, 44, 1, 2),
        (8, 58, 3, 1),
        (4, 60, 6, 0),
      ]) {
        _shoulder(c, assets, view, x * 32.0, y * 32.0, w * 32.0, i, false);
      }
      return;
    }
    // One hand-painted silhouette in world space, not a mask made from shelves.
    // Its cropped lower edge extends below every legal camera position.
    final body = Rect.fromLTWH(
      0,
      0,
      level.width * 32.0,
      level.height * 32.0 + 128,
    );
    if (!body.overlaps(view)) return;
    assets.draw(c, plate, body, filterQuality: FilterQuality.high);
    // This is the official route's art layout, deliberately not an algorithm
    // which grows mountains from arbitrary editor tiles. Each shoulder is
    // placed against a verified landing; bridge gaps keep their own artwork.
    const shoulders = <(int, int, int)>[
      (3, 60, 5),
      (10, 60, 3),
      (13, 58, 3),
      (16, 56, 3),
      (19, 54, 3),
      (22, 52, 5),
      (19, 50, 3),
      (13, 46, 3),
      (10, 44, 3),
      (7, 42, 3),
      (3, 40, 4),
      (7, 38, 3),
      (16, 38, 4),
      (20, 36, 3),
      (23, 34, 3),
      (26, 32, 4),
      (23, 30, 3),
      (20, 28, 3),
      (17, 26, 3),
      (14, 24, 3),
      (11, 22, 3),
      (8, 20, 3),
      (5, 18, 4),
      (8, 16, 3),
      (10, 14, 4),
      (20, 14, 4),
      (24, 12, 3),
      (27, 10, 3),
      (24, 8, 3),
      (21, 6, 3),
    ];
    final rain = officialZone == 'foothills';
    for (var i = shoulders.length - 1; i >= 0; i--) {
      final (x, y, w) = shoulders[i];
      if (officialZone == 'upper' && const [24, 22, 20, 18].contains(y)) {
        continue;
      }
      _shoulder(c, assets, view, x * 32.0, y * 32.0, w * 32.0, i % 3, rain);
    }
    if (officialZone == 'upper') {
      _shoulder(c, assets, view, 128, 576, 64, 1, false);
    }
  }

  static void _shoulder(
    Canvas c,
    GouacheAssets assets,
    Rect view,
    double x,
    double y,
    double width,
    int variant,
    bool rain,
  ) {
    final (left, right, top) = rain
        ? const [
            (92.0, 310.0, 88.0),
            (84.0, 301.0, 88.0),
            (152.0, 345.0, 88.0),
          ][variant]
        : const [
            (152.0, 365.0, 193.0),
            (134.0, 389.0, 193.0),
            (137.0, 367.0, 193.0),
          ][variant];
    final sprite = 'stage-${rain ? 'rain' : 'snow'}-buttress-$variant';
    final source = assets.source(sprite), scale = width / (right - left);
    final target = Rect.fromLTWH(
      x - left * scale,
      y - top * scale,
      source.width * scale,
      source.height * scale,
    );
    final image = assets.images[assets.manifest['sprites'][sprite]['asset']]!;
    // Continue the lower geology at its original aspect ratio, overlapping
    // painted strata rather than stretching a column to the map bottom.
    if (width >= 64) {
      var rootY = target.bottom - 100 * scale, row = 0;
      while (rootY < 2304) {
        final part = assets.source(
          'stage-${rain ? 'rain' : 'snow'}-buttress-${(variant + row) % 3}',
        );
        final crop = Rect.fromLTWH(
          part.left,
          part.top + 700,
          part.width,
          part.height - 700,
        );
        final rootScale = scale * (1 + math.min(row * .18, .9));
        final w = crop.width * rootScale, h = crop.height * rootScale;
        final root = Rect.fromLTWH(target.center.dx - w / 2, rootY, w, h);
        if (root.overlaps(view)) {
          _blendRock(c, image, crop, root, fadeTop: true);
        }
        rootY += h * .78;
        row++;
      }
    }
    if (target.overlaps(view)) _blendRock(c, image, source, target);
  }

  static void _blendRock(
    Canvas c,
    Image image,
    Rect source,
    Rect target, {
    bool fadeTop = false,
  }) {
    c.saveLayer(target, Paint());
    c.drawImageRect(
      image,
      source,
      target,
      Paint()..filterQuality = FilterQuality.high,
    );
    c.drawRect(
      target,
      Paint()
        ..blendMode = BlendMode.dstIn
        ..shader = Gradient.linear(
          target.topLeft,
          target.topRight,
          const [
            Color(0x00ffffff),
            Color(0xffffffff),
            Color(0xffffffff),
            Color(0x00ffffff),
          ],
          const [0, .10, .90, 1],
        ),
    );
    c.drawRect(
      target,
      Paint()
        ..blendMode = BlendMode.dstIn
        ..shader = Gradient.linear(
          target.topLeft,
          target.bottomLeft,
          [
            Color(fadeTop ? 0x00ffffff : 0xffffffff),
            const Color(0xffffffff),
            const Color(0xffffffff),
            const Color(0x00ffffff),
          ],
          const [0, .18, .82, 1],
        ),
    );
    c.restore();
  }

  static void _cliffMass(
    Canvas c,
    GouacheAssets assets,
    Rect target, {
    bool flip = false,
  }) {
    final image = assets.images['stage-cliff-mountain-v1']!;
    c.save();
    c.saveLayer(target, Paint());
    if (flip) {
      c.translate(target.left + target.right, 0);
      c.scale(-1, 1);
    }
    c.drawImageRect(
      image,
      const Rect.fromLTWH(0, 260, 390, 1514),
      target,
      Paint()..filterQuality = FilterQuality.high,
    );
    c.drawRect(
      target,
      Paint()
        ..blendMode = BlendMode.dstIn
        ..shader = Gradient.linear(
          target.topLeft,
          target.topLeft + const Offset(0, 65),
          const [Color(0x00ffffff), Color(0xffffffff)],
        ),
    );
    c.restore();
    c.restore();
  }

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
    final edge = left ? b.left + 18 : b.right - 18;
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
