import 'dart:math' as math;
import 'dart:ui';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../../presentation/paper_palette.dart';
import '../world/mechanism_simulation.dart';

String slideDirection(LevelEntity entity) => entity.definitionVersion == 1
    ? 'right'
    : entity.parameters['direction'] as String? ?? 'both';

/// Reach marks stay open: neither a slide region nor a high-fall warning is a
/// landing surface. The active arrow follows the runtime's selected owner.
void paintSlideReachCue(
  Canvas canvas,
  MechanismView state,
  Rect visible, {
  String? ownerId,
  int driveDirection = 0,
  bool crouched = false,
  Color ink = PaperPalette.ink,
  Color accent = PaperPalette.light,
}) {
  final b = state.bounds;
  final rect = Rect.fromLTRB(b.left, b.top, b.right, b.bottom);
  final owner = ownerId == state.entity.id;
  final direction = slideDirection(state.entity);
  final paint = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 1.5
    ..color = ink.withValues(alpha: .55);
  for (final x in [rect.left + 8, rect.right - 8]) {
    final mark = Offset(x, math.max(rect.top + 12, visible.top + 12));
    if (!visible.inflate(12).contains(mark) || mark.dy > rect.bottom) continue;
    canvas.drawPath(
      Path()
        ..moveTo(x, mark.dy - 6)
        ..lineTo(x, mark.dy + 6)
        ..moveTo(x - 4, mark.dy - 6)
        ..lineTo(x + 4, mark.dy - 6),
      paint,
    );
  }
  final center = Offset(
    visible.width < 48
        ? visible.center.dx
        : rect.center.dx.clamp(visible.left + 24, visible.right - 24),
    math.max(rect.top + 14, visible.top + 14),
  );
  if (center.dy > rect.bottom || !visible.inflate(16).contains(center)) return;
  final signs = direction == 'both' ? [-1, 1] : [direction == 'left' ? -1 : 1];
  for (final sign in signs) {
    final responding = owner && driveDirection == sign;
    final at = center + Offset(signs.length == 2 ? sign * 12.0 : 0, 0);
    canvas.save();
    canvas.translate(at.dx, at.dy);
    if (sign < 0) canvas.rotate(math.pi);
    canvas.drawPath(
      Path()
        ..moveTo(-8, 0)
        ..lineTo(8, 0)
        ..moveTo(2, -5)
        ..lineTo(8, 0)
        ..lineTo(2, 5),
      paint
        ..color = responding ? accent : ink.withValues(alpha: .65)
        ..strokeWidth = responding ? 3 : 1.5,
    );
    canvas.restore();
  }
  if (owner) {
    canvas.drawCircle(
      center + const Offset(0, 15),
      crouched && driveDirection == 0 ? 4 : 3,
      Paint()
        ..style = crouched && driveDirection == 0
            ? PaintingStyle.stroke
            : PaintingStyle.fill
        ..strokeWidth = 2
        ..color = accent,
    );
  }
}

void paintFallReachCue(
  Canvas canvas,
  MechanismView state,
  Rect visible, {
  Color ink = PaperPalette.danger,
}) {
  final b = state.bounds;
  final rect = Rect.fromLTRB(b.left, b.top, b.right, b.bottom);
  final top = math.max(rect.top + 12, visible.top + 12);
  if (top > rect.bottom || !rect.overlaps(visible)) return;
  final line = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 1.5
    ..color = ink.withValues(alpha: .6);
  // Short, separated downward marks expose the reach without filling the pit.
  for (
    var x =
        rect.left +
        16 +
        math.max(0, ((visible.left - rect.left) / 80).floor()) * 80;
    x < math.min(rect.right, visible.right);
    x += 80
  ) {
    canvas.drawPath(
      Path()
        ..moveTo(x - 5, top - 3)
        ..lineTo(x, top + 3)
        ..lineTo(x + 5, top - 3)
        ..moveTo(x - 5, top + 4)
        ..lineTo(x, top + 10)
        ..lineTo(x + 5, top + 4),
      line,
    );
  }
}

bool isDirectionalSpike(ComponentKind kind) => const {
  ComponentKind.spikeUp,
  ComponentKind.spikeDown,
  ComponentKind.spikeLeft,
  ComponentKind.spikeRight,
}.contains(kind);

double spikeRotation(ComponentKind kind) => switch (kind) {
  ComponentKind.spikeDown => math.pi,
  ComponentKind.spikeLeft => -math.pi / 2,
  ComponentKind.spikeRight => math.pi / 2,
  _ => 0,
};
