import 'dart:math' as math;
import 'dart:ui';

import '../../presentation/paper_atlas.dart';
import '../../presentation/paper_palette.dart';
import '../world/mechanism_simulation.dart';
import '../world/prism_bridge.dart';

/// The displayed mirror and reflected ray share one geometric model. Accepted
/// input snaps to the receiver, while the simulation alone owns the dwell test.
class PaperPrismBeam {
  const PaperPrismBeam({
    required this.source,
    required this.mirror,
    required this.receiver,
    required this.end,
    required this.mirrorRotation,
    required this.aimed,
  });

  factory PaperPrismBeam.fromView(MechanismView view, {Rect? visibleBounds}) {
    final entity = view.entity;
    final target = entity.integer('target');
    final input = view.inputValue;
    final aimed =
        view.locked ||
        view.active ||
        (input != null && PrismBridge.aligned(entity, input));
    final deflection = aimed
        ? 0.0
        : PrismBridge.deflection(entity, input ?? (target - 450));
    final mirror = Offset(view.x + 28, view.y + 34);
    final receiver = Offset(view.x + entity.width * 32 - 13, view.y + 34);
    final unit = Offset(math.cos(deflection), math.sin(deflection));
    final clip = Rect.fromLTRB(
      view.x + 5,
      view.y + 1,
      view.x + entity.width * 32 - 7,
      view.bounds.top - 3,
    );
    final rayBounds = PrismBridge.fullCircle(entity)
        ? visibleBounds ?? clip
        : clip;
    return PaperPrismBeam(
      source: Offset(mirror.dx, view.y + 12),
      mirror: mirror,
      receiver: receiver,
      end: aimed ? receiver : _rayExit(mirror, unit, rayBounds),
      mirrorRotation: math.pi / 4 + deflection / 2,
      aimed: aimed,
    );
  }

  final Offset source;
  final Offset mirror;
  final Offset receiver;
  final Offset end;
  final double mirrorRotation;
  final bool aimed;
}

/// Last forward intersection, including rays entering from an offscreen source.
/// A ray pointing away from the viewport has no visible outgoing segment.
Offset _rayExit(Offset origin, Offset direction, Rect bounds) {
  if (bounds.isEmpty) return origin;
  var near = 0.0;
  var far = double.infinity;
  for (final (position, delta, low, high) in [
    (origin.dx, direction.dx, bounds.left, bounds.right),
    (origin.dy, direction.dy, bounds.top, bounds.bottom),
  ]) {
    if (delta.abs() < 1e-10) {
      if (position < low || position > high) return origin;
      continue;
    }
    final first = (low - position) / delta;
    final last = (high - position) / delta;
    near = math.max(near, math.min(first, last));
    far = math.min(far, math.max(first, last));
    if (far < near) return origin;
  }
  return origin + direction * far;
}

/// The emitter, mirror and receiver are inside one three-row prefab. Its lower
/// row only gains an opaque, continuous 12-pixel deck when [view.active] does.
void paintPaperPrismBridge(
  Canvas canvas,
  MechanismView view,
  PaperAtlas atlas, {
  Rect? visibleBounds,
}) {
  final beam = PaperPrismBeam.fromView(view, visibleBounds: visibleBounds);
  final fill = Paint();
  final line = Paint()
    ..color = PaperPalette.ink
    ..style = PaintingStyle.stroke
    ..strokeWidth = 1.5;
  final bounds = view.bounds;
  final body = Rect.fromLTRB(
    bounds.left,
    bounds.top,
    bounds.right,
    bounds.bottom,
  );
  // A suspended paper lamp sends its beam down onto the diagonal mirror.
  final emitter = Path()
    ..moveTo(beam.source.dx - 9, view.y + 2)
    ..lineTo(beam.source.dx + 9, view.y + 2)
    ..lineTo(beam.source.dx + 6, beam.source.dy)
    ..lineTo(beam.source.dx - 6, beam.source.dy)
    ..close();
  canvas.drawPath(emitter, fill..color = PaperPalette.paper);
  canvas.drawPath(emitter, line);
  canvas.drawLine(
    beam.source + const Offset(-4, 0),
    beam.source + const Offset(4, 0),
    line
      ..color = PaperPalette.light
      ..strokeWidth = 3,
  );
  void lightRay(Offset from, Offset to) {
    canvas.drawLine(
      from,
      to,
      Paint()
        ..color = PaperPalette.light.withValues(alpha: .18)
        ..strokeWidth = 7,
    );
    canvas.drawLine(
      from,
      to,
      Paint()
        ..color = PaperPalette.light
        ..strokeWidth = 2.5,
    );
    canvas.drawLine(
      from,
      to,
      Paint()
        ..color = PaperPalette.paper
        ..strokeWidth = .8,
    );
  }

  canvas.drawCircle(beam.mirror, 13, fill..color = PaperPalette.mist);
  canvas.drawCircle(
    beam.mirror,
    13,
    line
      ..color = PaperPalette.ink
      ..strokeWidth = 1.5,
  );
  lightRay(beam.source, beam.mirror);
  lightRay(beam.mirror, beam.end);
  // The short mechanical connection makes the receiver's effect on the bridge
  // visible, rather than opening an unrelated door elsewhere in the room.
  canvas.drawPath(
    Path()
      ..moveTo(beam.receiver.dx, beam.receiver.dy + 10)
      ..lineTo(beam.receiver.dx, body.top + 6)
      ..lineTo(body.right - 2, body.top + 6),
    line
      ..color = beam.aimed ? PaperPalette.light : PaperPalette.moss
      ..strokeWidth = 2,
  );
  canvas.save();
  canvas.translate(beam.mirror.dx, beam.mirror.dy);
  canvas.rotate(beam.mirrorRotation);
  canvas.drawRRect(
    RRect.fromRectAndRadius(
      const Rect.fromLTWH(-12, -3, 24, 6),
      const Radius.circular(1),
    ),
    fill..color = PaperPalette.ink,
  );
  canvas.drawLine(
    const Offset(-10, -2),
    const Offset(10, -2),
    line
      ..color = PaperPalette.paper
      ..strokeWidth = 2.5,
  );
  canvas.drawLine(
    const Offset(-7, 2),
    const Offset(7, 2),
    line
      ..color = PaperPalette.moss
      ..strokeWidth = 1,
  );
  canvas.restore();
  canvas.drawCircle(beam.mirror, 2, fill..color = PaperPalette.light);
  canvas.drawRRect(
    RRect.fromRectAndRadius(
      Rect.fromCenter(center: beam.receiver, width: 17, height: 24),
      const Radius.circular(3),
    ),
    fill..color = PaperPalette.ink,
  );
  canvas.drawRect(
    Rect.fromLTWH(beam.receiver.dx - 9, beam.receiver.dy - 6, 5, 12),
    fill..color = beam.aimed ? PaperPalette.light : PaperPalette.paper,
  );
  canvas.drawCircle(
    beam.receiver + const Offset(1, 0),
    4,
    fill..color = view.active ? PaperPalette.light : PaperPalette.moss,
  );
  if (view.progress > 0) {
    canvas.drawArc(
      Rect.fromCircle(center: beam.receiver + const Offset(1, 0), radius: 8),
      -math.pi / 2,
      view.progress.clamp(0, 1) * math.pi * 2,
      false,
      line
        ..color = PaperPalette.light
        ..strokeWidth = 2,
    );
  }
  if (view.active) {
    atlas.platform(canvas, body);
    for (final x in [body.left + 5, body.right - 5]) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(x - 3, body.top + 2, 6, 8),
          const Radius.circular(1),
        ),
        fill..color = PaperPalette.light,
      );
    }
  } else {
    for (var i = 0; i < view.entity.width; i++) {
      final x = body.left + i * 32;
      final unfolded = (view.foldProgress * view.entity.width - i).clamp(
        0.0,
        1.0,
      );
      canvas.save();
      canvas.translate(x + 1, body.top + 2);
      canvas.rotate((1 - unfolded) * math.pi / 2);
      if (!atlas.mechanismPart(
        canvas,
        'bridge-fold',
        const Rect.fromLTWH(0, 2, 29, 8),
      )) {
        final fold = Path()
          ..moveTo(0, 2)
          ..lineTo(29, 2)
          ..lineTo(24, 10)
          ..lineTo(6, 8)
          ..close();
        canvas.drawPath(
          fold,
          fill..color = PaperPalette.paper.withValues(alpha: .6),
        );
        canvas.drawPath(
          fold,
          line
            ..color = view.blocked ? PaperPalette.danger : PaperPalette.moss
            ..strokeWidth = 1.3,
        );
        canvas.drawLine(
          const Offset(2, 3),
          const Offset(24, 9),
          line..color = PaperPalette.paper,
        );
      }
      canvas.restore();
      // Separate short marks are intentionally unlike a solid walking edge.
      canvas.drawLine(
        Offset(x + 10, body.top + 1),
        Offset(x + 18, body.top + 1),
        line
          ..color = PaperPalette.moss.withValues(alpha: .4)
          ..strokeWidth = 1,
      );
    }
  }
}
