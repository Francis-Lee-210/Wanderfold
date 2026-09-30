import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui';

import '../../levels/level_document_v2.dart';
import 'gouache_assets.dart';
import 'terrain_layout.dart';

/// A theme supplies pixels and anchors; geometry and collision stay independent.
class GouacheTerrain {
  GouacheTerrain(this.assets, this.level, this.theme);
  final GouacheAssets assets;
  final LevelDocumentV2 level;
  final String theme;

  void paint(
    Canvas canvas,
    Rect view, {
    bool surfacesOnly = false,
    double surfaceDepth = 8,
    bool flatOnly = false,
    Iterable<TerrainEdge>? edges,
  }) {
    final layout = TerrainLayout.of(level);
    final config = assets.manifest['terrainThemes'][theme] as Map;
    if (!surfacesOnly) {
      canvas.save();
      canvas.clipPath(layout.fill, doAntiAlias: false);
      paintFill(canvas, view);
      canvas.restore();
    }
    for (final edge in edges ?? layout.edges) {
      if ((flatOnly && edge.gradient != 0) ||
          edge.end.dx < view.left ||
          edge.start.dx > view.right ||
          math.min(edge.start.dy, edge.end.dy) > view.bottom + 8 ||
          math.max(edge.start.dy, edge.end.dy) < view.top - 48) {
        continue;
      }
      _surface(
        canvas,
        view,
        edge,
        config,
        maxDepth: surfacesOnly ? surfaceDepth : null,
      );
    }
  }

  /// World-aligned fill also joins decorative Alpine buttresses to terrain.
  void paintFill(Canvas canvas, Rect view) {
    final config = assets.manifest['terrainThemes'][theme] as Map;
    final width = (config['fillWidth'] as num).toDouble();
    final height = (config['fillHeight'] as num).toDouble();
    final staggered = config['fillPattern'] == 'staggered';
    final blend = (config['fillBlend'] as num? ?? 0).toDouble();
    final rowStep = height - blend;
    canvas.drawRect(
      view,
      Paint()
        ..color = Color(
          0xff000000 |
              int.parse(
                (config['baseColor'] as String).substring(1),
                radix: 16,
              ),
        ),
    );
    // Both axes share one world-space phase, including underneath every slope.
    for (
      var row = (view.top / rowStep).floor() - (blend > 0 ? 1 : 0);
      row * rowStep < view.bottom;
      row++
    ) {
      // Rock strata keep their vertical direction. Offset alternate rows to
      // avoid a repeated four-way mirror pattern in the original cliff art.
      final shift = staggered && row.isOdd ? -width / 2 : 0.0;
      final y = row * rowStep;
      if (blend > 0) {
        final rowBounds = Rect.fromLTRB(
          view.left,
          y,
          view.right,
          y + height + .5,
        );
        canvas.save();
        canvas.clipRect(rowBounds);
        canvas.saveLayer(rowBounds, Paint());
      }
      for (
        var col = ((view.left - shift) / width).floor();
        col * width + shift < view.right;
        col++
      ) {
        final x = col * width + shift;
        final flipX = (col + (staggered ? row : 0)).isOdd;
        final flipY = !staggered && row.isOdd;
        canvas.save();
        canvas.translate(x + (flipX ? width : 0), y + (flipY ? height : 0));
        canvas.scale(flipX ? -1 : 1, flipY ? -1 : 1);
        assets.draw(
          canvas,
          config['fill'] as String,
          Rect.fromLTWH(0, 0, width + .5, height + .5),
          filterQuality: FilterQuality.high,
        );
        canvas.restore();
      }
      if (blend > 0) {
        // Keep the overlap/phase, but confine mixed facets to its central seam.
        canvas.drawRect(
          Rect.fromLTRB(view.left, y, view.right, y + height + .5),
          Paint()
            ..blendMode = BlendMode.dstIn
            ..shader = Gradient.linear(
              Offset(0, y),
              Offset(0, y + blend),
              const [
                Color(0x00ffffff),
                Color(0x00ffffff),
                Color(0xffffffff),
                Color(0xffffffff),
              ],
              const [0, .38, .62, 1],
            ),
        );
        canvas.restore();
        canvas.restore();
      }
    }
  }

  void _surface(
    Canvas canvas,
    Rect view,
    TerrainEdge edge,
    Map config, {
    double? maxDepth,
  }) {
    if (edge.ledge && config['ledgeSprite'] is String) {
      assets.draw(
        canvas,
        config['ledgeSprite'] as String,
        Rect.fromLTWH(
          edge.start.dx,
          edge.start.dy - 4,
          edge.end.dx - edge.start.dx,
          14,
        ),
        filterQuality: FilterQuality.high,
      );
      return;
    }
    final row = config['surfaces'][edge.surface] as Map;
    final name = row['sprite'] as String, source = assets.source(name);
    final scale = (row['scale'] as num? ?? config['ribbonScale'] as num)
        .toDouble();
    final baseline = (row['baselineStart'] as num).toDouble();
    final sourceRise = (row['baselineEnd'] as num).toDouble() - baseline;
    final width = source.width * scale;
    final depth =
        maxDepth ??
        (row['depth'] as num?)?.toDouble() ??
        (edge.ledge ? 12.0 : (config['ribbonDepth'] as num).toDouble());
    final rise = (config['ribbonRise'] as num? ?? 5).toDouble();
    canvas.save();
    canvas.clipPath(
      Path()..addPolygon([
        edge.start + Offset(0, -rise),
        edge.end + Offset(0, -rise),
        edge.end + Offset(0, depth),
        edge.start + Offset(0, depth),
      ], true),
    );
    for (
      var tile = (math.max(view.left, edge.start.dx) / width).floor();
      tile * width < math.min(view.right, edge.end.dx);
      tile++
    ) {
      final x = tile * width;
      canvas.save();
      // Remove the authored baseline incline, then align it to this slope.
      // Vertical scale stays constant: longer/steeper hills never stretch rocks.
      canvas.transform(
        Float64List.fromList([
          scale,
          edge.gradient * scale - sourceRise / source.width * scale,
          0,
          0,
          0,
          scale,
          0,
          0,
          0,
          0,
          1,
          0,
          x,
          edge.yAt(x) - baseline * scale,
          0,
          1,
        ]),
      );
      assets.draw(
        canvas,
        name,
        Rect.fromLTWH(0, 0, source.width, source.height),
      );
      canvas.restore();
    }
    canvas.restore();
  }
}
