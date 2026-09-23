import 'dart:math' as math;
import 'dart:ui';

import '../../presentation/paper_palette.dart';
import '../world/mechanism_simulation.dart';

/// A gold standing mark, not another platform. Its broken edges and separate
/// paper folds deliberately avoid suggesting a new continuous walking surface.
/// Moving transports supply their translated activation bounds through [view].
void paintPaperActivationArea(
  Canvas canvas,
  MechanismView view, {
  bool nearby = false,
  bool selected = false,
}) {
  final area = view.activationBounds;
  if (area == null) return;
  final bounds = Rect.fromLTRB(area.left, area.top, area.right, area.bottom);
  if (bounds.isEmpty) return;
  final solved =
      view.locked || (view.active && view.entity.parameters['latch'] == true);
  final engaged = selected && !solved;
  final accent = solved ? PaperPalette.moss : PaperPalette.light;
  final fill = Paint();
  final line = Paint()
    ..style = PaintingStyle.stroke
    ..strokeCap = StrokeCap.round;

  canvas.save();
  // Every visible mark remains within the same region used by the simulation.
  canvas.clipRect(bounds);
  canvas.drawRect(
    bounds,
    fill
      ..color = accent.withValues(
        alpha: solved
            ? .045
            : engaged
            ? .22
            : nearby
            ? .15
            : .11,
      ),
  );
  final outline = bounds.deflate(1.5);
  for (final x in [outline.left, outline.right]) {
    for (var y = outline.top + 15; y < outline.bottom - 14; y += 16) {
      canvas.drawLine(
        Offset(x, y),
        Offset(x, math.min(y + 7, outline.bottom - 14)),
        line
          ..color = accent.withValues(alpha: solved ? .3 : .75)
          ..strokeWidth = engaged ? 2.5 : 1.5,
      );
    }
  }
  for (var x = outline.left + 20; x < outline.right - 19; x += 18) {
    canvas.drawLine(
      Offset(x, outline.top),
      Offset(math.min(x + 7, outline.right - 19), outline.top),
      line
        ..color = accent.withValues(alpha: solved ? .3 : .8)
        ..strokeWidth = 1.5,
    );
  }
  // Ink-backed corner folds stay readable against light terrain and purple sky.
  for (final corner in [
    outline.topLeft,
    outline.topRight,
    outline.bottomLeft,
    outline.bottomRight,
  ]) {
    final dx = corner.dx == outline.left ? 12.0 : -12.0;
    final dy = corner.dy == outline.top ? 12.0 : -12.0;
    final fold = Path()
      ..moveTo(corner.dx + dx, corner.dy)
      ..lineTo(corner.dx, corner.dy)
      ..lineTo(corner.dx, corner.dy + dy);
    canvas.drawPath(
      fold,
      line
        ..color = PaperPalette.ink.withValues(alpha: solved ? .2 : .72)
        ..strokeWidth = engaged ? 5.5 : 4.5,
    );
    canvas.drawPath(
      fold,
      line
        ..color = accent.withValues(alpha: solved ? .55 : 1)
        ..strokeWidth = engaged ? 3.5 : 2.5,
    );
  }

  final center = Offset(bounds.center.dx, bounds.bottom - 14);
  // Separate folded paper tabs lead to the standing emblem. The gaps leave the
  // real deck or terrain edge visible, including an authored gap under a zone.
  for (var x = bounds.left + 23; x < bounds.right - 15; x += 24) {
    if ((x - center.dx).abs() < 24) continue;
    canvas.drawPath(
      Path()
        ..moveTo(x - 5, bounds.bottom - 6)
        ..lineTo(x, bounds.bottom - 2)
        ..lineTo(x + 5, bounds.bottom - 6),
      line
        ..color = accent.withValues(alpha: solved ? .35 : .9)
        ..strokeWidth = engaged ? 3 : 2,
    );
  }
  final badge = Path()
    ..moveTo(center.dx - 17, center.dy)
    ..lineTo(center.dx, center.dy - 12)
    ..lineTo(center.dx + 17, center.dy)
    ..lineTo(center.dx, center.dy + 12)
    ..close();
  canvas.drawPath(
    badge,
    fill
      ..color = engaged
          ? PaperPalette.light
          : PaperPalette.paper.withValues(alpha: solved ? .6 : .95),
  );
  canvas.drawPath(
    badge,
    line
      ..color = accent.withValues(alpha: solved ? .55 : 1)
      ..strokeWidth = 2,
  );
  if (solved) {
    canvas.drawPath(
      Path()
        ..moveTo(center.dx - 6, center.dy)
        ..lineTo(center.dx - 1, center.dy + 4)
        ..lineTo(center.dx + 7, center.dy - 5),
      line
        ..color = PaperPalette.ink.withValues(alpha: .7)
        ..strokeWidth = 2,
    );
  } else {
    // Two shoe soles read as "stand here" without a label or another HUD card.
    for (final left in [true, false]) {
      canvas.save();
      canvas.translate(center.dx + (left ? -4 : 4), center.dy);
      canvas.rotate(left ? -.18 : .18);
      if (!left) canvas.scale(-1, 1);
      canvas.drawPath(
        Path()
          ..moveTo(-1.5, 6)
          ..quadraticBezierTo(-3, 6, -3, 4)
          ..lineTo(-3, -2)
          ..cubicTo(-3, -7, 3, -7, 3, -3)
          ..quadraticBezierTo(3, 0, 1, 2)
          ..lineTo(1, 4.5)
          ..quadraticBezierTo(1, 6, -1.5, 6)
          ..close(),
        fill..color = PaperPalette.ink,
      );
      canvas.restore();
    }
  }
  canvas.restore();
}
