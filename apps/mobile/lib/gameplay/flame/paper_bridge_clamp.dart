import 'dart:math' as math;
import 'dart:ui';

import '../../presentation/paper_palette.dart';

/// A shore-mounted dovetail and flush pressure plate, rather than a padlock.
/// The small plate is scenery: neither its drop nor its rebound moves a deck.
void paintPaperBridgeClamp(
  Canvas canvas, {
  required Offset shore,
  required bool extendsRight,
  required bool locked,
  required double lockedAgeMs,
  double scale = 1,
}) {
  final ink = Paint()
    ..color = PaperPalette.ink
    ..style = PaintingStyle.stroke
    ..strokeWidth = 1.2;
  final fill = Paint();
  canvas.save();
  canvas.translate(shore.dx, shore.dy);
  canvas.scale(extendsRight ? scale : -scale, scale);
  final socket = Path()
    ..moveTo(0, 0)
    ..lineTo(22, 0)
    ..lineTo(22, 19)
    ..lineTo(0, 19)
    ..lineTo(0, 13)
    ..lineTo(8, 16)
    ..lineTo(8, 5)
    ..lineTo(0, 8)
    ..close();
  canvas.drawPath(socket, fill..color = PaperPalette.moss);
  canvas.drawPath(socket, ink);
  if (locked) {
    final tongue = Path()
      ..moveTo(-7, 8)
      ..lineTo(0, 8)
      ..lineTo(7, 5.5)
      ..lineTo(7, 15.5)
      ..lineTo(0, 13)
      ..lineTo(-7, 13)
      ..close();
    canvas.drawPath(tongue, fill..color = PaperPalette.paper);
    canvas.drawPath(tongue, ink);
  }
  final t = (lockedAgeMs / 240).clamp(0.0, 1.0);
  final fall = (t / .65).clamp(0.0, 1.0);
  final rebound = t > .65 ? math.sin((t - .65) / .35 * math.pi) * -1.5 : 0.0;
  final plateY = locked ? -9 + 12 * fall * fall + rebound : -9.0;
  canvas.drawLine(
    const Offset(15, -8),
    const Offset(15, 15),
    ink..color = PaperPalette.ink.withValues(alpha: .5),
  );
  final plate = RRect.fromRectAndRadius(
    Rect.fromLTWH(-4, plateY, 24, 4),
    const Radius.circular(1),
  );
  canvas.drawRRect(plate, fill..color = PaperPalette.light);
  canvas.drawRRect(plate, ink..color = PaperPalette.ink);
  canvas.drawLine(
    Offset(-1, plateY + 1),
    Offset(16, plateY + 1),
    Paint()
      ..color = PaperPalette.paper
      ..strokeWidth = .8,
  );
  canvas.drawCircle(const Offset(15, 14), 1.6, fill..color = PaperPalette.ink);
  canvas.restore();
}
