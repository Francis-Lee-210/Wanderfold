import 'dart:ui';

import 'flame_mechanics.dart';
import 'level_simulation.dart';

/// Readable fallback when a workshop map changes away from the gouache pack.
void paintFlameFallback(Canvas c, LevelSimulation world) {
  for (final f in world.flames?.views ?? <FlameView>[]) {
    final b = f.bounds, x = (b.left + b.right) / 2;
    c.drawOval(
      Rect.fromCenter(
        center: Offset(x, b.bottom - 2),
        width: b.right - b.left + 8,
        height: 10,
      ),
      Paint()..color = const Color(0xff493640),
    );
    if (f.phase == FlamePhase.active) {
      c.drawPath(
        Path()
          ..moveTo(b.left, b.bottom)
          ..quadraticBezierTo(b.left + 4, b.top + 24, x, b.top)
          ..quadraticBezierTo(b.right - 3, b.top + 30, b.right, b.bottom)
          ..close(),
        Paint()..color = const Color(0xffff843c),
      );
      c.drawPath(
        Path()
          ..moveTo(x - 5, b.bottom)
          ..lineTo(x, b.top + 18)
          ..lineTo(x + 5, b.bottom)
          ..close(),
        Paint()..color = const Color(0xffffdb80),
      );
    } else if (f.phase == FlamePhase.warning) {
      c.drawOval(
        Rect.fromCenter(center: Offset(x, b.bottom - 3), width: 20, height: 5),
        Paint()..color = const Color(0xffffc363),
      );
      c.drawLine(
        Offset(x, b.bottom - 25),
        Offset(x, b.bottom - 15),
        Paint()
          ..color = const Color(0xffffc363)
          ..strokeWidth = 3,
      );
    } else if (f.phase == FlamePhase.cooling) {
      c.drawCircle(
        Offset(x, b.bottom - 12 - f.progress * 14),
        5,
        Paint()..color = const Color(0x66877c85),
      );
    }
  }
}
