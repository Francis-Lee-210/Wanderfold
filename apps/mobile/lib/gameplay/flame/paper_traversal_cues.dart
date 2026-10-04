import 'dart:math' as math;
import 'dart:ui';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../../presentation/paper_palette.dart';
import '../world/mechanism_simulation.dart';

String slideDirection(LevelEntity entity) => entity.definitionVersion == 1
    ? 'right'
    : entity.parameters['direction'] as String? ?? 'both';

/// Flow traces expose the complete authored reach without suggesting a solid
/// surface. Patterns stay anchored to the entity as the camera moves; only
/// visible cells are visited. Gold follows the runtime's actual owner/drive.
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
  final clip = rect.intersect(visible);
  if (clip.isEmpty) return;
  final owner = ownerId == state.entity.id;
  final direction = slideDirection(state.entity);
  final signs = direction == 'both' ? [-1, 1] : [direction == 'left' ? -1 : 1];
  canvas.save();
  canvas.clipRect(clip);
  _reachBoundary(canvas, rect, ink);
  // A short trace also fits the minimum 64 x 32 slide footprint. Two lanes
  // distinguish Both without arrowheads or a filled directional badge.
  for (
    var row = math.max(0, ((clip.top - rect.top - 32) / 56).floor());
    rect.top + row * 56 < clip.bottom;
    row++
  ) {
    final y = rect.top + 16 + row * 56;
    for (
      var column = math.max(0, ((clip.left - rect.left - 56) / 88).floor());
      rect.left + column * 88 < clip.right;
      column++
    ) {
      final x = rect.left + 32 + column * 88;
      for (final sign in signs) {
        final responding = owner && driveDirection == sign;
        final center = Offset(x, y + (signs.length == 2 ? sign * 5.0 : 0));
        final line = Paint()
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..color = responding
              ? accent.withValues(alpha: .82)
              : ink.withValues(alpha: .28);
        // Separate quadratic pieces progressively taper towards the allowed
        // direction; the final thin wisp remains an open curve.
        for (var segment = 0; segment < 3; segment++) {
          final a = -17 + segment * 11.0;
          final z = a + 11;
          final bow = sign * (segment == 1 ? -2.0 : 1.0);
          canvas.drawPath(
            Path()
              ..moveTo(center.dx + sign * a, center.dy)
              ..quadraticBezierTo(
                center.dx + sign * (a + 5.5),
                center.dy + bow,
                center.dx + sign * z,
                center.dy,
              ),
            line..strokeWidth = (responding ? 2.0 : 1.25) - segment * .4,
          );
        }
      }
    }
  }
  if (owner && driveDirection == 0) {
    canvas.drawCircle(
      Offset(rect.left + 12, rect.top + 16),
      crouched ? 3 : 2,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1
        ..color = ink.withValues(alpha: .45),
    );
  }
  canvas.restore();
}

void paintFallReachCue(
  Canvas canvas,
  MechanismView state,
  Rect visible, {
  Color ink = PaperPalette.danger,
}) {
  final b = state.bounds;
  final rect = Rect.fromLTRB(b.left, b.top, b.right, b.bottom);
  final clip = rect.intersect(visible);
  if (clip.isEmpty) return;
  canvas.save();
  canvas.clipRect(clip);
  _reachBoundary(canvas, rect, ink);
  // Fine downward strokes and one dust speck fit even a 32 px wide reach.
  final line = Paint()
    ..style = PaintingStyle.stroke
    ..strokeCap = StrokeCap.round
    ..color = ink.withValues(alpha: .3);
  for (
    var row = math.max(0, ((clip.top - rect.top - 32) / 64).floor());
    rect.top + row * 64 < clip.bottom;
    row++
  ) {
    final y = rect.top + 10 + row * 64;
    for (
      var column = math.max(0, ((clip.left - rect.left - 24) / 72).floor());
      rect.left + column * 72 < clip.right;
      column++
    ) {
      final x = rect.left + 16 + column * 72;
      canvas.drawPath(
        Path()
          ..moveTo(x - 1, y)
          ..quadraticBezierTo(x + 1, y + 4, x, y + 8),
        line..strokeWidth = 1.2,
      );
      canvas.drawLine(
        Offset(x, y + 8),
        Offset(x, y + 14),
        line..strokeWidth = .65,
      );
      canvas.drawCircle(
        Offset(x + 2, y + 18),
        .8,
        Paint()..color = ink.withValues(alpha: .22),
      );
    }
  }
  canvas.restore();
}

void _reachBoundary(Canvas canvas, Rect rect, Color ink) {
  final line = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 1
    ..color = ink.withValues(alpha: .24);
  final edge = rect.deflate(.5);
  canvas.drawRect(edge, line);
  line
    ..strokeWidth = 1.25
    ..color = ink.withValues(alpha: .38);
  for (final x in [edge.left, edge.right]) {
    for (final y in [edge.top, edge.bottom]) {
      final dx = x == edge.left ? 6.0 : -6.0;
      final dy = y == edge.top ? 6.0 : -6.0;
      canvas.drawPath(
        Path()
          ..moveTo(x + dx, y)
          ..lineTo(x, y)
          ..lineTo(x, y + dy),
        line,
      );
    }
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
