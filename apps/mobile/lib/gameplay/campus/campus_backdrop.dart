import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter/painting.dart' show EdgeInsets;

import '../glowworm/gouache_assets.dart';

/// Fits the complete original composition inside the display's safe area.
/// Painted extensions fill the surrounding screen without a solid-colour matte.
class CampusBackdrop {
  // Masters put the original scene in the central 70%. Fit the central 80%
  // to retain breathing room around landmarks; the painted outer 10% fills
  // screen-ratio differences without stretching or repeating architecture.
  static const compositionFraction = .8;

  static Rect fit(Size source, Rect viewport, EdgeInsets safeInsets) {
    final available = safeInsets.deflateRect(viewport);
    if (available.isEmpty || source.isEmpty) return Rect.zero;
    final scale = math.min(
      available.width / (source.width * compositionFraction),
      available.height / (source.height * compositionFraction),
    );
    return Rect.fromCenter(
      center: available.center,
      width: source.width * scale,
      height: source.height * scale,
    );
  }

  static void paint(
    Canvas canvas,
    GouacheAssets assets,
    String backdrop,
    Rect viewport,
    EdgeInsets safeInsets,
  ) {
    final name = 'backdrop-$backdrop';
    final target = fit(assets.source(name).size, viewport, safeInsets);
    if (target.isEmpty) return;
    canvas.save();
    canvas.clipRect(viewport);
    assets.draw(canvas, name, target);
    canvas.restore();
  }
}
