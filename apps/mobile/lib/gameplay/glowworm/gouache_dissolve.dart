import 'dart:math' as math;
import 'dart:ui';

/// D01's warm paper dissolution, in the hero's right-facing local coordinates.
/// The existing facing transform also mirrors the erosion and trailing flakes.
abstract final class GouacheDissolve {
  static void paint(
    Canvas canvas, {
    required Rect bounds,
    required double progress,
    required void Function() drawBody,
    bool reducedMotion = false,
  }) {
    final t = progress.clamp(0.0, 1.0);
    if (t == 0) {
      drawBody();
      return;
    }
    if (t >= 1) return;
    final erosion = ((t - .04) / .74).clamp(0.0, 1.0);
    if (erosion < 1) {
      final front = bounds.left - 3 + (bounds.width + 6) * erosion;
      final mask = Path()
        ..moveTo(bounds.right + 1, bounds.top - 1)
        ..lineTo(bounds.right + 1, bounds.bottom + 1);
      // A broken brush edge keeps the loss organic instead of a straight wipe.
      for (var row = 12; row >= 0; row--) {
        final tooth = math.sin(row * 2.37) * 2.4;
        // The hood/front linger while the trailing cloak and boots break away.
        final sweep =
            (row / 12 - .6) * bounds.width * .32 * math.sin(erosion * math.pi);
        mask.lineTo(
          front + tooth + sweep,
          bounds.top - 1 + (bounds.height + 2) * row / 12,
        );
      }
      mask.close();
      canvas.save();
      canvas.clipPath(mask);
      drawBody();
      canvas.restore();
    }
    // A bounded, deterministic trail. No texture allocation or radial burst.
    final count = reducedMotion ? 18 : 42;
    for (var i = 0; i < count; i++) {
      final along = i / (count - 1);
      final born = .04 + along * .7;
      final age = (t - born) / .3;
      if (age <= 0 || age >= 1) continue;
      final drift = reducedMotion ? 3.0 : 22.0 + i % 5 * 2;
      final x = bounds.left + along * bounds.width - drift * age;
      final y =
          bounds.top +
          bounds.height * (.12 + ((i * .618) % 1) * .76) -
          (reducedMotion ? 1 : 6 + i % 7) * age;
      final size = (.55 + i % 4 * .35) * (1 - age * .55);
      final flake = Path()
        ..moveTo(x - size, y)
        ..lineTo(x + size * .2, y - size * .8)
        ..lineTo(x + size, y + size * .25)
        ..lineTo(x - size * .3, y + size)
        ..close();
      canvas.drawPath(
        flake,
        Paint()
          ..color =
              (i % 3 == 0 ? const Color(0xffd9b975) : const Color(0xffeee7d7))
                  .withValues(alpha: math.min(1.0, age * 8) * (1 - age)),
      );
    }
  }
}
