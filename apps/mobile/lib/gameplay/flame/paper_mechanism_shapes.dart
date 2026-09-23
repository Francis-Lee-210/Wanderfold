import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter/painting.dart' show HSVColor;

import '../../presentation/paper_palette.dart';
import '../world/mechanism_simulation.dart';
import 'region_constellation.dart';

/// Small paper instruments driven only by the runtime's public read-only view.
/// No animation invents a successful reading or changes a collision surface.
void paintPaperMechanismDevice(Canvas canvas, MechanismView view, Rect bounds) {
  final p = view.progress.clamp(0.0, 1.0);
  final ink = view.enabled
      ? PaperPalette.ink
      : PaperPalette.ink.withValues(alpha: .35);
  final accent = view.blocked
      ? PaperPalette.danger
      : view.active
      ? PaperPalette.light
      : PaperPalette.moss;
  final fill = Paint()..color = PaperPalette.paper;
  final line = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 1.7
    ..strokeCap = StrokeCap.round
    ..color = ink;
  canvas.save();
  canvas.translate(bounds.center.dx, bounds.bottom - 16);
  // A narrow shadow places the instrument on the paper without resembling a
  // platform or obscuring the traveller's feet.
  canvas.drawOval(
    const Rect.fromLTWH(-15, 13, 30, 4),
    Paint()..color = PaperPalette.ink.withValues(alpha: .10),
  );
  void polygon(List<Offset> points, Color colour) {
    final path = Path()..addPolygon(points, true);
    canvas.drawPath(path, fill..color = colour);
    canvas.drawPath(path, line..color = ink);
  }

  void ring(double value, {double radius = 18}) {
    canvas.drawArc(
      Rect.fromCircle(center: Offset.zero, radius: radius),
      -math.pi / 2,
      math.pi * 2 * value,
      false,
      Paint()
        ..color = accent
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3
        ..strokeCap = StrokeCap.round,
    );
  }

  void targetArc(double angle, double tolerance) {
    canvas.drawArc(
      const Rect.fromLTWH(-18, -18, 36, 36),
      angle - tolerance,
      tolerance * 2,
      false,
      Paint()
        ..color = PaperPalette.light
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4,
    );
    canvas.drawCircle(
      Offset(math.cos(angle) * 18, math.sin(angle) * 18),
      2,
      fill..color = ink,
    );
  }

  final kind = view.entity.kind.name;
  switch (kind) {
    case 'prismWheel':
      final angle =
          (view.inputValue ??
                  (view.active ? view.entity.integer('target') : 0)) /
              1000 *
              math.pi -
          math.pi / 2;
      final target =
          view.entity.integer('target') / 1000 * math.pi - math.pi / 2;
      targetArc(target, view.entity.integer('tolerance') / 1000 * math.pi);
      canvas.drawCircle(Offset.zero, 14, fill..color = PaperPalette.paper);
      canvas.drawCircle(Offset.zero, 14, line..color = ink);
      canvas.save();
      canvas.rotate(angle);
      for (var tooth = 0; tooth < 8; tooth++) {
        canvas.rotate(math.pi / 4);
        canvas.drawLine(const Offset(11, 0), const Offset(16, 0), line);
      }
      polygon([
        const Offset(13, 0),
        const Offset(0, -9),
        const Offset(-9, 0),
        const Offset(0, 9),
      ], Color.lerp(PaperPalette.paper, accent, .25 + p * .65)!);
      canvas.drawLine(const Offset(-8, 0), const Offset(12, 0), line);
      canvas.restore();
      canvas.drawCircle(Offset.zero, 3, fill..color = ink);
      ring(p, radius: 21);
    case 'compassBeacon':
      canvas.drawCircle(Offset.zero, 15, fill..color = PaperPalette.paper);
      canvas.drawCircle(Offset.zero, 15, line..color = ink);
      for (var i = 0; i < 8; i++) {
        final angle = i * math.pi / 4;
        canvas.drawLine(
          Offset(math.cos(angle) * 11, math.sin(angle) * 11),
          Offset(math.cos(angle) * 14, math.sin(angle) * 14),
          line,
        );
      }
      targetArc(
        view.entity.integer('target') / 1000 * math.pi * 2 - math.pi / 2,
        view.entity.integer('tolerance') / 1000 * math.pi * 2,
      );
      canvas.save();
      canvas.rotate(
        (view.inputValue ?? (view.active ? view.entity.integer('target') : 0)) /
            1000 *
            math.pi *
            2,
      );
      polygon([
        const Offset(0, -13),
        const Offset(5, 3),
        const Offset(0, 0),
        const Offset(-5, 3),
      ], accent);
      polygon([
        const Offset(0, 12),
        const Offset(4, 1),
        const Offset(-4, 1),
      ], PaperPalette.mist);
      canvas.restore();
      canvas.drawCircle(Offset.zero, 2, fill..color = ink);
      ring(p, radius: 21);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          const Rect.fromLTWH(-9, -34, 18, 11),
          const Radius.circular(2),
        ),
        fill..color = PaperPalette.light,
      );
      // Tiny vector lettering stays crisp without depending on a UI font atlas.
      final letter = switch (view.entity.integer('target') % 1000) {
        0 =>
          Path()
            ..moveTo(-3, -25)
            ..lineTo(-3, -32)
            ..lineTo(3, -25)
            ..lineTo(3, -32),
        250 =>
          Path()
            ..moveTo(3, -32)
            ..lineTo(-3, -32)
            ..lineTo(-3, -25)
            ..lineTo(3, -25)
            ..moveTo(-3, -28.5)
            ..lineTo(2, -28.5),
        500 =>
          Path()
            ..moveTo(3, -32)
            ..lineTo(-3, -32)
            ..lineTo(-3, -28.5)
            ..lineTo(3, -28.5)
            ..lineTo(3, -25)
            ..lineTo(-3, -25),
        750 =>
          Path()
            ..moveTo(-4, -32)
            ..lineTo(-2, -25)
            ..lineTo(0, -29)
            ..lineTo(2, -25)
            ..lineTo(4, -32),
        _ =>
          Path()
            ..moveTo(0, -32)
            ..lineTo(3, -28.5)
            ..lineTo(0, -25)
            ..lineTo(-3, -28.5)
            ..close(),
      };
      canvas.drawPath(
        letter,
        line
          ..color = ink
          ..strokeWidth = 1.2,
      );
    case 'echoBellows':
      final inflation = math.max(
        p,
        (view.inputValue ?? 0).clamp(0, 1000) / 1000 * .8,
      );
      final top = 6 - inflation * 23;
      final path = Path()..moveTo(-12, 12);
      for (var i = 0; i <= 6; i++) {
        path.lineTo(i.isEven ? -15 : -10, 12 + (top - 12) * i / 6);
      }
      path.lineTo(12, top);
      for (var i = 6; i >= 0; i--) {
        path.lineTo(i.isEven ? 15 : 10, 12 + (top - 12) * i / 6);
      }
      path.close();
      canvas.drawPath(
        path,
        fill..color = Color.lerp(PaperPalette.mist, accent, p)!,
      );
      canvas.drawPath(path, line..color = ink);
      for (var i = 1; i < 6; i++) {
        final y = 12 + (top - 12) * i / 6;
        canvas.drawLine(Offset(-11, y), Offset(11, y), line..strokeWidth = .9);
      }
      line.strokeWidth = 1.7;
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(-9, top - 5, 18, 6),
          const Radius.circular(2),
        ),
        fill..color = ink,
      );
      if (view.active) {
        for (final dx in [-7.0, 0.0, 7.0]) {
          canvas.drawLine(
            Offset(dx, top - 9),
            Offset(dx * 1.4, top - 15),
            line..color = accent,
          );
        }
      }
    case 'rhythmLock':
      final needed = view.entity.integer('beats');
      final count = view.active ? needed : view.beats;
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          const Rect.fromLTWH(-17, -10, 34, 23),
          const Radius.circular(4),
        ),
        fill..color = PaperPalette.paper,
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          const Rect.fromLTWH(-17, -10, 34, 23),
          const Radius.circular(4),
        ),
        line..color = ink,
      );
      for (var i = 0; i < needed; i++) {
        final x = -14 + 28 * (i + .5) / needed;
        canvas.drawRect(
          Rect.fromCenter(
            center: Offset(x, -8),
            width: math.min(7, 24 / needed),
            height: i < count ? 19 : 7,
          ),
          fill..color = i < count ? accent : PaperPalette.mist,
        );
        canvas.drawCircle(
          Offset(x, 8),
          1.8,
          fill..color = i < count ? ink : PaperPalette.mist,
        );
      }
      canvas.drawArc(
        const Rect.fromLTWH(-8, -24, 16, 22),
        math.pi,
        math.pi,
        false,
        line
          ..color = ink
          ..strokeWidth = 3,
      );
      final interval = view.entity.integer('intervalMs');
      final tolerance = view.entity.integer('toleranceMs') / interval;
      final phase = view.active
          ? 1.0
          : view.beats > 0
          ? view.beatAgeMs / interval
          : 0.0;
      final targetX = -17 + 34 / 1.3;
      canvas.drawLine(
        const Offset(-17, -29),
        const Offset(17, -29),
        line
          ..strokeWidth = 1
          ..color = ink.withValues(alpha: .45),
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset(targetX, -29),
            width: (68 * tolerance / 1.3).clamp(3.0, 22.0),
            height: 7,
          ),
          const Radius.circular(2),
        ),
        fill..color = PaperPalette.light.withValues(alpha: .6),
      );
      canvas.drawCircle(
        Offset(-17 + phase.clamp(0, 1.3) / 1.3 * 34, -29),
        3,
        fill..color = view.active ? PaperPalette.light : ink,
      );
    case 'resonanceSwitch':
      canvas.drawCircle(Offset.zero, 12, fill..color = PaperPalette.paper);
      canvas.drawCircle(Offset.zero, 12, line..color = ink);
      final response = view.active
          ? 1.0
          : view.inputValue != null || p > 0
          ? 1 - p
          : 0.0;
      canvas.drawCircle(
        Offset.zero,
        5 + response * 4,
        fill..color = Color.lerp(PaperPalette.mist, accent, response)!,
      );
      if (response > .01) {
        for (final radius in [16.0, 21.0]) {
          canvas.drawArc(
            Rect.fromCircle(center: Offset.zero, radius: radius),
            -.8,
            1.6,
            false,
            line..color = accent.withValues(alpha: response),
          );
          canvas.drawArc(
            Rect.fromCircle(center: Offset.zero, radius: radius),
            math.pi - .8,
            1.6,
            false,
            line,
          );
        }
      }
    case 'pitchBloom':
    case 'ambientBloom':
      canvas.drawLine(
        const Offset(0, 14),
        const Offset(0, -3),
        line
          ..color = PaperPalette.moss
          ..strokeWidth = 2.5,
      );
      polygon([
        const Offset(0, 7),
        const Offset(-11, 1),
        const Offset(-7, 10),
      ], PaperPalette.moss);
      final petals = kind == 'pitchBloom' ? 5 : 8;
      canvas.save();
      canvas.translate(0, -6);
      for (var i = 0; i < petals; i++) {
        canvas.save();
        canvas.rotate(i * math.pi * 2 / petals);
        final petal = Path()
          ..moveTo(0, 0)
          ..quadraticBezierTo(-6 - p * 4, -7, 0, -8 - p * 12)
          ..quadraticBezierTo(6 + p * 4, -7, 0, 0)
          ..close();
        canvas.drawPath(
          petal,
          fill..color = Color.lerp(PaperPalette.mist, accent, .2 + .8 * p)!,
        );
        canvas.drawPath(
          petal,
          line
            ..strokeWidth = 1
            ..color = ink,
        );
        canvas.restore();
      }
      canvas.drawCircle(
        Offset.zero,
        4,
        fill..color = view.active ? PaperPalette.light : PaperPalette.paper,
      );
      canvas.restore();
    case 'colourLens':
    case 'shadowGate':
      final colour = kind == 'colourLens'
          ? HSVColor.fromAHSV(
              1,
              view.entity.integer('target') * .36,
              .5,
              .85,
            ).toColor()
          : PaperPalette.ink;
      final sampledColour = kind == 'colourLens' && view.inputValue != null
          ? HSVColor.fromAHSV(
              1,
              view.inputValue!.clamp(0, 1000) * .36,
              .5,
              .85,
            ).toColor()
          : colour;
      canvas.drawCircle(Offset.zero, 17, fill..color = PaperPalette.paper);
      canvas.drawCircle(Offset.zero, 17, line..color = ink);
      for (var i = 0; i < 6; i++) {
        canvas.save();
        canvas.rotate(i * math.pi / 3 + p * .5);
        polygon([
          const Offset(0, -15),
          const Offset(13, -8),
          Offset(3 + (1 - p) * 5, 1),
          Offset(0, -3 - p * 6),
        ], colour.withValues(alpha: kind == 'shadowGate' ? .65 : .8));
        canvas.restore();
      }
      canvas.drawCircle(
        Offset.zero,
        kind == 'shadowGate'
            ? view.inputValue == null
                  ? 8 - p * 6
                  : 2 + view.inputValue!.clamp(0, 1000) / 1000 * 8
            : 3 + p * 5,
        fill..color = kind == 'shadowGate' ? PaperPalette.paper : sampledColour,
      );
      ring(p, radius: 21);
    case 'quietCrystal':
      final top = 7 - 27 * p;
      polygon([
        const Offset(-13, 12),
        Offset(-10, top + 11),
        Offset(-4, top + 5),
        const Offset(1, 12),
      ], PaperPalette.mist);
      polygon([
        const Offset(-6, 13),
        Offset(-5, top + 4),
        Offset(1, top - 4),
        Offset(9, top + 4),
        const Offset(12, 13),
      ], Color.lerp(PaperPalette.mist, accent, p)!);
      canvas.drawLine(
        Offset(1, top - 3),
        const Offset(3, 12),
        line..color = PaperPalette.paper,
      );
      if (view.active) ring(1, radius: 22);
    case 'proximityWard':
      final shield = Path()
        ..moveTo(0, -18)
        ..lineTo(15, -11)
        ..lineTo(12, 7)
        ..quadraticBezierTo(8, 13, 0, 18)
        ..quadraticBezierTo(-8, 13, -12, 7)
        ..lineTo(-15, -11)
        ..close();
      canvas.drawPath(
        shield,
        fill
          ..color = Color.lerp(
            PaperPalette.paper,
            PaperPalette.moss,
            view.active ? .7 : .1,
          )!,
      );
      canvas.drawPath(shield, line..color = ink);
      canvas.drawLine(
        const Offset(-7, -1),
        const Offset(-1, 6),
        line
          ..color = view.active ? PaperPalette.paper : PaperPalette.mist
          ..strokeWidth = 3,
      );
      canvas.drawLine(const Offset(-1, 6), const Offset(9, -7), line);
      ring(p, radius: 23);
    case 'regionStar':
      final field = Rect.fromCenter(
        center: const Offset(0, -2),
        width: 39,
        height: 39,
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(field, const Radius.circular(4)),
        fill..color = view.active ? PaperPalette.ink : PaperPalette.mist,
      );
      final stars = [
        for (final point in regionConstellation(view.seed))
          Offset(
            field.left + point.x * field.width,
            field.top + point.y * field.height,
          ),
      ];
      final path = Path()..addPolygon(stars, false);
      canvas.drawPath(
        path,
        line
          ..color = view.active
              ? PaperPalette.paper.withValues(alpha: .6)
              : PaperPalette.ink.withValues(alpha: .5)
          ..strokeWidth = 1,
      );
      for (final star in stars) {
        canvas.drawCircle(
          star,
          view.active ? 2.2 : 1.7,
          fill..color = view.active ? PaperPalette.light : ink,
        );
        if (view.active) {
          canvas.drawLine(
            star + const Offset(-3, 0),
            star + const Offset(3, 0),
            line..color = PaperPalette.light,
          );
          canvas.drawLine(
            star + const Offset(0, -3),
            star + const Offset(0, 3),
            line,
          );
        }
      }
    default:
      canvas.drawCircle(Offset.zero, 12, line..color = ink);
      ring(p);
  }
  if (!view.enabled) {
    canvas.drawLine(
      const Offset(-13, 14),
      const Offset(13, -14),
      Paint()
        ..color = PaperPalette.ink.withValues(alpha: .45)
        ..strokeWidth = 2,
    );
  }
  canvas.restore();
}
