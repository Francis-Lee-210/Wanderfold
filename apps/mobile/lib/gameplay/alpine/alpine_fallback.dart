import 'dart:math' as math;
import 'dart:ui';

import '../../levels/component_catalogue.dart';
import '../world/level_simulation.dart';
import 'alpine_mechanics.dart';

/// Readable fallback when an author changes an alpine draft to an older theme.
/// Theme choice cannot hide a live hazard, climbable wall or attached rope.
void paintAlpineFallback(Canvas canvas, LevelSimulation world) {
  final alpine = world.alpine;
  if (alpine == null) return;
  for (final e in alpine.entities) {
    final b = Rect.fromLTWH(
      e.x * 32.0,
      e.y * 32.0,
      e.width * 32.0,
      e.height * 32.0,
    );
    if (e.kind == ComponentKind.climbWall) {
      canvas.drawRect(b, Paint()..color = const Color(0x55698a96));
      for (var y = b.top + 12; y < b.bottom; y += 32) {
        canvas.drawLine(
          Offset(b.center.dx - 10, y),
          Offset(b.center.dx + 10, y - 3),
          Paint()
            ..color = const Color(0xfff0e6d2)
            ..strokeWidth = 3,
        );
      }
    } else if (e.kind == ComponentKind.piton) {
      canvas.drawCircle(
        b.center,
        6,
        Paint()
          ..color = alpine.confirmed.contains(e.id)
              ? const Color(0xffffcf6c)
              : const Color(0xfff0e6d2),
      );
    } else if (e.kind == ComponentKind.blizzard) {
      canvas.save();
      canvas.clipRect(b);
      canvas.drawRect(b, Paint()..color = const Color(0x22475669));
      for (var i = 0; i < 40; i++) {
        final x =
            b.left +
            (i * 41 +
                    world.elapsedSeconds * (e.flag('blowsLeft') ? -100 : 100)) %
                b.width;
        final y = b.top + (i * 67) % b.height;
        canvas.drawLine(
          Offset(x, y),
          Offset(x + (e.flag('blowsLeft') ? -18 : 18), y + 3),
          Paint()
            ..color = const Color(0x99eef4f2)
            ..strokeWidth = 2,
        );
      }
      canvas.restore();
    }
  }
  for (final h in alpine.hazards) {
    final e = h.entity;
    if (h.phase == AlpineHazardPhase.warning) {
      final x = (e.x + e.width / 2) * 32, y = e.y * 32.0;
      for (var i = 0; i < 5; i++) {
        canvas.drawCircle(
          Offset(
            x + math.sin(i * 7) * 18,
            y + (world.elapsedSeconds * 35 + i * 9) % 48,
          ),
          2,
          Paint()..color = const Color(0xfff8cf75),
        );
      }
    }
    if (h.front case final f?) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTRB(f.left, f.top, f.right, f.bottom),
          Radius.circular(e.kind == ComponentKind.avalanche ? 36 : 9),
        ),
        Paint()
          ..color = e.kind == ComponentKind.rockfall
              ? const Color(0xff555663)
              : const Color(0xffe0e8ee),
      );
    }
  }
  if (alpine.anchor case final pin?) {
    canvas.drawLine(
      Offset((pin.x + .5) * 32, (pin.y + .5) * 32),
      Offset(world.player.x, world.player.y + 4),
      Paint()
        ..color = const Color(0xffd6a859)
        ..strokeWidth = 2,
    );
  }
}
