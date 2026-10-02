import 'dart:math' as math;
import 'dart:ui';

import '../../presentation/paper_atlas.dart';
import '../../presentation/paper_palette.dart';
import '../world/mechanism_simulation.dart';
import 'paper_bridge_clamp.dart';

/// The pressure plate settles after the simulation has locked the bridge.
/// Its animation never changes the authoritative 12-pixel walking surface.
void paintPaperFoldingBridge(
  Canvas canvas,
  MechanismView view,
  Rect rect,
  PaperAtlas atlas,
) {
  final leftHinge = view.entity.choice('foldDirection') == 'right';
  final hinge = Offset(leftHinge ? rect.left : rect.right, rect.top);
  final shore = Offset(leftHinge ? rect.right : rect.left, rect.top);
  // A small hinge plate sits inside the starting bank.
  canvas.drawRRect(
    RRect.fromRectAndRadius(
      Rect.fromLTWH(hinge.dx - (leftHinge ? 12 : 4), hinge.dy + 3, 16, 12),
      const Radius.circular(2),
    ),
    Paint()..color = PaperPalette.moss,
  );
  if (view.materialized) {
    atlas.platform(canvas, Rect.fromLTWH(rect.left, rect.top, rect.width, 12));
  } else {
    canvas.save();
    canvas.translate(hinge.dx, hinge.dy);
    final angle = -math.pi / 2 + view.foldProgress.clamp(0, 1) * math.pi / 2;
    if (!leftHinge) canvas.scale(-1, 1);
    canvas.rotate(angle);
    if (!atlas.mechanismPart(
      canvas,
      'bridge-fold',
      Rect.fromLTWH(0, 0, rect.width, 12),
    )) {
      for (var x = 0.0; x < rect.width; x += 16) {
        canvas.drawRect(
          Rect.fromLTWH(x + 1, 2, 14, 8),
          Paint()..color = PaperPalette.paper.withValues(alpha: .72),
        );
        canvas.drawPath(
          Path()
            ..moveTo(x + 2, 3)
            ..lineTo(x + 8, 9)
            ..lineTo(x + 14, 3),
          Paint()
            ..color = view.blocked ? PaperPalette.danger : PaperPalette.moss
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2,
        );
      }
    }
    canvas.restore();
  }
  paintPaperBridgeClamp(
    canvas,
    shore: shore,
    extendsRight: leftHinge,
    locked: view.locked,
    lockedAgeMs: view.lockedAgeMs,
  );
  canvas.drawCircle(
    hinge,
    4.5,
    Paint()..color = view.locked ? PaperPalette.light : PaperPalette.ink,
  );
  canvas.drawCircle(hinge, 1.8, Paint()..color = PaperPalette.paper);
  // Progress belongs beside the contact, not in a floating door-like frame.
  for (var i = 0; i < 3; i++) {
    final x = shore.dx + (leftHinge ? 1 : -1) * (4 + i * 6);
    canvas.drawCircle(
      Offset(x, shore.dy + 24),
      1.6,
      Paint()
        ..color = (i + .5) / 3 <= view.progress
            ? PaperPalette.light
            : PaperPalette.ink.withValues(alpha: .3),
    );
  }
}
