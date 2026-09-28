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

  void paint(Canvas canvas, Rect view) {
    final layout = TerrainLayout.of(level);
    final config = assets.manifest['terrainThemes'][theme] as Map;
    final width = (config['fillWidth'] as num).toDouble();
    final height = (config['fillHeight'] as num).toDouble();
    canvas.save();
    canvas.clipPath(layout.fill, doAntiAlias: false);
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
      var row = (view.top / height).floor();
      row * height < view.bottom;
      row++
    ) {
      for (
        var col = (view.left / width).floor();
        col * width < view.right;
        col++
      ) {
        final x = col * width, y = row * height;
        canvas.save();
        canvas.translate(
          x + (col.isOdd ? width : 0),
          y + (row.isOdd ? height : 0),
        );
        canvas.scale(col.isOdd ? -1 : 1, row.isOdd ? -1 : 1);
        assets.draw(
          canvas,
          config['fill'] as String,
          Rect.fromLTWH(0, 0, width + .5, height + .5),
        );
        canvas.restore();
      }
    }
    canvas.restore();
    for (final edge in layout.edges) {
      if (edge.end.dx < view.left ||
          edge.start.dx > view.right ||
          math.min(edge.start.dy, edge.end.dy) > view.bottom + 8 ||
          math.max(edge.start.dy, edge.end.dy) < view.top - 48) {
        continue;
      }
      _surface(canvas, view, edge, config);
    }
  }

  void _surface(Canvas canvas, Rect view, TerrainEdge edge, Map config) {
    final row = config['surfaces'][edge.surface] as Map;
    final name = row['sprite'] as String, source = assets.source(name);
    final scale = (config['ribbonScale'] as num).toDouble();
    final baseline = (row['baselineStart'] as num).toDouble();
    final sourceRise = (row['baselineEnd'] as num).toDouble() - baseline;
    final width = source.width * scale;
    final depth = edge.ledge ? 12.0 : (config['ribbonDepth'] as num).toDouble();
    canvas.save();
    canvas.clipPath(
      Path()..addPolygon([
        edge.start + const Offset(0, -5),
        edge.end + const Offset(0, -5),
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
