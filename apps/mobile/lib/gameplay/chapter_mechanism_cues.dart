import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import 'world/mechanism_simulation.dart';

enum ChapterCueMaterial { timber, limestone, snow, obsidian, light }

/// Cues belong to the painted object: an engraved activation stone and two
/// closing clasps. No route lines, collider edits or new interaction targets.
void paintChapterMechanismCue(
  Canvas canvas,
  MechanismView state, {
  required ChapterCueMaterial material,
  required bool nearby,
  required double time,
  required bool reducedMotion,
}) {
  final e = state.entity;
  if (!const {
    ComponentKind.foldingBridge,
    ComponentKind.compassBridge,
    ComponentKind.prismBridge,
  }.contains(e.kind)) {
    return;
  }
  final color = switch (material) {
    ChapterCueMaterial.timber => const Color(0xffdbb978),
    ChapterCueMaterial.limestone => const Color(0xffb5ddd1),
    ChapterCueMaterial.snow => const Color(0xffbf732f),
    ChapterCueMaterial.obsidian => const Color(0xffffc58a),
    ChapterCueMaterial.light => const Color(0xff94ffe9),
  };
  final b = Rect.fromLTWH(
    e.x * 32.0,
    e.y * 32.0,
    e.width * 32.0,
    e.height * 32.0,
  );
  final locked =
      state.locked && state.materialized && state.foldProgress >= .999;
  if (e.activation case final mark?) {
    final point = Offset(
      (mark.x + mark.width / 2) * 32,
      (mark.y + mark.height) * 32.0 - 10,
    );
    if (nearby && !locked) {
      final pulse = reducedMotion ? .45 : .45 + .18 * math.sin(time * 3);
      canvas.drawCircle(
        point,
        18,
        Paint()
          ..color = color.withValues(alpha: pulse)
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 7),
      );
    }
    canvas.drawOval(
      Rect.fromCenter(center: point, width: 27, height: 18),
      Paint()..color = const Color(0xff344342),
    );
    canvas.drawOval(
      Rect.fromCenter(center: point, width: 23, height: 14),
      Paint()..color = color.withValues(alpha: locked ? .9 : .65),
    );
    final glyph = e.kind == ComponentKind.foldingBridge
        ? '↘'
        : e.kind == ComponentKind.compassBridge
        ? 'N'
        : '↻';
    final label = TextPainter(
      text: TextSpan(
        text: glyph,
        style: const TextStyle(
          fontFamily: 'Roboto',
          fontSize: 14,
          fontWeight: FontWeight.bold,
          color: Color(0xff172d30),
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    label.paint(canvas, point - Offset(label.width / 2, label.height / 2));
  }
  if (!locked) return;
  final t = reducedMotion ? 1.0 : (state.lockedAgeMs / 460).clamp(0.0, 1.0);
  final lift = (1 - Curves.easeOutBack.transform(t)) * 9;
  final y = e.kind == ComponentKind.prismBridge
      ? b.bottom - 32
      : e.kind == ComponentKind.compassBridge
      ? b.center.dy
      : b.top;
  for (final x in [b.left + 5, b.right - 5]) {
    final at = Offset(x, y);
    if (t < 1) {
      canvas.drawCircle(
        at,
        8 + t * 22,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..color = color.withValues(alpha: (1 - t) * .8),
      );
    }
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromCenter(center: at.translate(0, -lift), width: 12, height: 14),
        const Radius.circular(3),
      ),
      Paint()..color = const Color(0xff263c3e),
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromCenter(center: at.translate(0, -lift), width: 8, height: 11),
        const Radius.circular(2),
      ),
      Paint()..color = color,
    );
    canvas.drawLine(
      at.translate(-2, 0),
      at.translate(0, 3),
      Paint()
        ..color = const Color(0xff244439)
        ..strokeWidth = 1.5,
    );
    canvas.drawLine(
      at.translate(0, 3),
      at.translate(3, -2),
      Paint()
        ..color = const Color(0xff244439)
        ..strokeWidth = 1.5,
    );
  }
}

void paintChapterSlideSign(Canvas canvas, Offset foot, {required bool cave}) {
  final edge = cave ? const Color(0xff284850) : const Color(0xff594736);
  final fill = cave ? const Color(0xffa9cec2) : const Color(0xffe0cb99);
  canvas.drawLine(
    foot,
    foot.translate(0, -43),
    Paint()
      ..color = edge
      ..strokeWidth = 5,
  );
  final board = Path()
    ..moveTo(foot.dx - 27, foot.dy - 52)
    ..lineTo(foot.dx + 24, foot.dy - 54)
    ..lineTo(foot.dx + 33, foot.dy - 38)
    ..lineTo(foot.dx + 23, foot.dy - 23)
    ..lineTo(foot.dx - 28, foot.dy - 25)
    ..close();
  canvas.drawPath(board, Paint()..color = fill);
  canvas.drawPath(
    board,
    Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..color = edge,
  );
  final text = TextPainter(
    text: TextSpan(
      text: 'Slide!',
      style: TextStyle(
        fontFamily: 'Roboto',
        fontSize: 15,
        color: edge,
        fontWeight: FontWeight.w800,
      ),
    ),
    textDirection: TextDirection.ltr,
  )..layout();
  text.paint(canvas, foot.translate(-text.width / 2, -47));
  for (final x in [-21.0, 22.0]) {
    canvas.drawCircle(foot.translate(x, -38), 1.7, Paint()..color = edge);
  }
}
