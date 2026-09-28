import 'dart:ui';

/// Presentation anchors for the sheltered back-bank mooring. The boat's
/// deterministic berth and cinematic timing remain owned by SectionedRun.
class GouacheMooring {
  static const bank = Rect.fromLTWH(1440, 445, 600, 400);
  static const waiting = Offset(1590, 754);
  static const bankEnd = Offset(1530, 754);
  static const waterY = 790.0;
  // The plate joins the roof above the viewport and ends in a broken limestone
  // buttress, rather than exposing the rectangular right edge of its canvas.
  static final bankOutline = Path()
    ..moveTo(bank.left, bank.top)
    ..lineTo(bank.right - 18, bank.top)
    ..lineTo(bank.right - 29, 520)
    ..lineTo(bank.right - 14, 548)
    ..lineTo(bank.right - 38, 591)
    ..lineTo(bank.right - 25, 620)
    ..lineTo(bank.right - 52, 667)
    ..lineTo(bank.right - 35, 710)
    ..lineTo(bank.right - 61, 750)
    ..lineTo(bank.right - 48, 783)
    ..lineTo(bank.right - 78, bank.bottom)
    ..lineTo(bank.left, bank.bottom)
    ..close();

  static double walkProgress(double progress) =>
      ((progress - .12) / .70).clamp(0.0, 1.0);

  static double settleProgress(double progress) {
    final t = ((progress - .82) / .12).clamp(0.0, 1.0);
    return t * t * (3 - 2 * t);
  }

  static double gangwayExtension(double progress) => progress < .12
      ? (progress / .12).clamp(0.0, 1.0)
      : (1 - (progress - .94) / .06).clamp(0.0, 1.0);

  static Offset boatEnd(double boatX) => Offset(boatX + 32, 765);

  static Offset guideFoot(double boatX, double progress) {
    final end = boatEnd(boatX);
    final x = waiting.dx + (end.dx - waiting.dx) * walkProgress(progress);
    final ramp = ((bankEnd.dx - x) / (bankEnd.dx - end.dx)).clamp(0.0, 1.0);
    final y = waiting.dy + (end.dy - waiting.dy) * ramp;
    return Offset(x, y + 28 * settleProgress(progress));
  }
}
