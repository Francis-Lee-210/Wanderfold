import 'dart:ui';

import 'gouache_assets.dart';

/// Repaints only the exposed wooden paddle over the near gunwale, using the
/// exact same atlas frame and transform as the guide's hands behind the hull.
class GouachePaddle {
  const GouachePaddle(this.frame, this.target, this.opacity);
  final String frame;
  final Rect target;
  final double opacity;

  static const outlines = <String, List<Offset>>{
    'npc-row-0': [
      Offset(632, 452),
      Offset(680, 449),
      Offset(941, 770),
      Offset(941, 831),
      Offset(760, 831),
      Offset(686, 584),
    ],
    'npc-row-1': [
      Offset(1400, 450),
      Offset(1460, 441),
      Offset(1728, 781),
      Offset(1728, 860),
      Offset(1590, 860),
      Offset(1505, 623),
    ],
  };

  Path foregroundPath(GouacheAssets assets) {
    final source = assets.source(frame);
    return Path()..addPolygon([
      for (final p in outlines[frame]!)
        Offset(
          target.left + (p.dx - source.left) * target.width / source.width,
          target.top + (p.dy - source.top) * target.height / source.height,
        ),
    ], true);
  }

  void paint(Canvas canvas, GouacheAssets assets) {
    canvas.save();
    canvas.clipPath(foregroundPath(assets));
    assets.draw(canvas, frame, target, opacity: opacity);
    canvas.restore();
  }
}
