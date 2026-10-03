import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import 'world/mechanism_simulation.dart';

enum ChapterCueMaterial { timber, limestone, snow, obsidian, light }

enum ChapterCueSymbol { tilt, compass, rotate, water, friends, echo }

(Color, Color, Color) _pigments(ChapterCueMaterial material) =>
    switch (material) {
      ChapterCueMaterial.timber => (
        const Color(0xff674c35),
        const Color(0xffe4c78c),
        const Color(0xff304f3a),
      ),
      ChapterCueMaterial.limestone => (
        const Color(0xff3c5a61),
        const Color(0xffb4d4c3),
        const Color(0xff194c4d),
      ),
      ChapterCueMaterial.snow => (
        const Color(0xff66442e),
        const Color(0xffe5c195),
        const Color(0xff384e48),
      ),
      ChapterCueMaterial.obsidian => (
        const Color(0xff292b32),
        const Color(0xffa1a39a),
        const Color(0xfff9e2a2),
      ),
      ChapterCueMaterial.light => (
        const Color(0xff354f54),
        const Color(0xffa9d7ce),
        const Color(0xff193e45),
      ),
    };

/// A weathered physical sign, planted at the station rather than floating over
/// the route. Readiness comes from the simulation's existing input gate.
void paintChapterStationSign(
  Canvas c,
  Offset foot, {
  required ChapterCueMaterial material,
  required ChapterCueSymbol symbol,
  required bool ready,
  bool nearby = false,
  bool complete = false,
  void Function(Canvas, Rect)? paintTexture,
}) {
  final (edge, paper, ink) = _pigments(material);
  c.save();
  c.translate(foot.dx, foot.dy);
  final stone =
      material == ChapterCueMaterial.obsidian ||
      material == ChapterCueMaterial.limestone ||
      material == ChapterCueMaterial.light;
  final post = Path()
    ..moveTo(-4, 0)
    ..lineTo(-6, -41)
    ..lineTo(3, -44)
    ..lineTo(5, 0)
    ..close();
  c.drawPath(post, Paint()..color = edge);
  c.drawLine(
    const Offset(-1, -1),
    const Offset(-2, -35),
    Paint()
      ..color = paper.withValues(alpha: .35)
      ..strokeWidth = 2,
  );
  final board = Path()
    ..moveTo(-29, -66)
    ..lineTo(26, -68)
    ..lineTo(32, -59)
    ..lineTo(29, -34)
    ..lineTo(-26, -32)
    ..lineTo(-33, -42)
    ..close();
  c.drawPath(board.shift(const Offset(1, 2)), Paint()..color = edge);
  c.drawPath(board, Paint()..color = paper);
  if (paintTexture != null) {
    c.save();
    c.clipPath(board);
    paintTexture(c, const Rect.fromLTWH(-33, -68, 66, 36));
    c.drawPath(board, Paint()..color = paper.withValues(alpha: .64));
    c.restore();
  }
  c.drawPath(
    board,
    Paint()
      ..color = edge
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..strokeJoin = StrokeJoin.round,
  );
  // Dry-brush grain/chipped edges, deliberately irregular and entirely inside
  // the object. These are material marks, never activation-zone outlines.
  for (var i = 0; i < 5; i++) {
    final y = -63.0 + i * 6;
    c.drawLine(
      Offset(-25 + (i % 3) * 3, y),
      Offset(23 - (i % 2) * 7, y - 1),
      Paint()
        ..color = edge.withValues(alpha: stone ? .08 : .13)
        ..strokeWidth = stone ? 2 : .8,
    );
  }
  if (material == ChapterCueMaterial.snow) {
    c.drawPath(
      Path()
        ..moveTo(-30, -65)
        ..quadraticBezierTo(-7, -74, 7, -67)
        ..quadraticBezierTo(20, -72, 28, -66)
        ..lineTo(29, -62)
        ..lineTo(-30, -61)
        ..close(),
      Paint()..color = const Color(0xfff3f3e9),
    );
  } else if (material == ChapterCueMaterial.timber ||
      material == ChapterCueMaterial.limestone) {
    for (var i = 0; i < 3; i++) {
      c.drawOval(
        Rect.fromCenter(
          center: Offset(-27.0 + i * 3, -35.0 + i * 4),
          width: 8,
          height: 4,
        ),
        Paint()..color = const Color(0xff668767),
      );
    }
  }
  final brush = Paint()
    ..color = ink
    ..strokeWidth = 2.7
    ..strokeCap = StrokeCap.round
    ..strokeJoin = StrokeJoin.round
    ..style = PaintingStyle.stroke;
  // Left half is an engraved gesture pictogram, never a font-dependent glyph.
  switch (symbol) {
    case ChapterCueSymbol.tilt:
    case ChapterCueSymbol.water:
      c.save();
      c.translate(-14, -50);
      c.rotate(symbol == ChapterCueSymbol.water ? 0 : -.3);
      c.drawRRect(
        RRect.fromRectAndRadius(
          const Rect.fromLTWH(-6, -10, 12, 20),
          const Radius.circular(2),
        ),
        brush,
      );
      c.drawLine(const Offset(-2, 6), const Offset(2, 6), brush);
      c.restore();
    case ChapterCueSymbol.compass:
      c.drawCircle(const Offset(-14, -50), 10, brush);
      c.drawPath(
        Path()
          ..moveTo(-14, -59)
          ..lineTo(-18, -45)
          ..lineTo(-10, -48)
          ..close(),
        Paint()..color = ink,
      );
    case ChapterCueSymbol.rotate:
      c.drawArc(const Rect.fromLTWH(-24, -60, 20, 20), -.5, 4.8, false, brush);
      c.drawPath(
        Path()
          ..moveTo(-5, -59)
          ..lineTo(-4, -51)
          ..lineTo(-11, -54),
        brush,
      );
    case ChapterCueSymbol.friends:
      for (final x in [-20.0, -9.0]) {
        c.drawCircle(Offset(x, -55), 3, Paint()..color = ink);
        c.drawLine(Offset(x, -49), Offset(x, -41), brush);
      }
    case ChapterCueSymbol.echo:
      c.drawOval(const Rect.fromLTWH(-22, -60, 8, 20), brush);
      c.drawArc(const Rect.fromLTWH(-19, -61, 17, 22), -1.1, 2.2, false, brush);
  }
  final yes = complete || (nearby && ready);
  final mark = Paint()
    ..color = yes
        ? (material == ChapterCueMaterial.obsidian
              ? const Color(0xffd9efba)
              : const Color(0xff285c43))
        : const Color(0xff8b493c)
    ..strokeWidth = 3.6
    ..strokeCap = StrokeCap.round
    ..style = PaintingStyle.stroke;
  final path = Path();
  if (yes) {
    path
      ..moveTo(5, -49)
      ..lineTo(12, -43)
      ..lineTo(23, -58);
  } else {
    path
      ..moveTo(8, -57)
      ..lineTo(21, -44)
      ..moveTo(21, -57)
      ..lineTo(8, -44);
  }
  c.drawPath(path, mark);
  c.restore();
}

/// A forged collar and moving bolt grip the physical deck. The bolt settles
/// only after the bridge is fully usable, then remains as its locked frame.
void _latch(Canvas c, Offset at, ChapterCueMaterial material, double settle) {
  final (edge, fill, _) = _pigments(material);
  c.save();
  c.translate(at.dx, at.dy);
  final housing = Path()
    ..moveTo(-11, 15)
    ..lineTo(-10, -10)
    ..lineTo(-5, -16)
    ..lineTo(8, -14)
    ..lineTo(12, 15)
    ..close();
  c.drawPath(housing, Paint()..color = edge);
  c.drawPath(
    Path()
      ..moveTo(-8, 13)
      ..lineTo(-7, -8)
      ..lineTo(-3, -11)
      ..lineTo(5, -10)
      ..lineTo(8, 13)
      ..close(),
    Paint()..color = fill,
  );
  c.drawRect(const Rect.fromLTWH(-5, -3, 10, 6), Paint()..color = edge);
  final lift = (1 - Curves.easeOutBack.transform(settle)) * 15;
  c.drawRRect(
    RRect.fromRectAndRadius(
      Rect.fromLTWH(-3, -11 - lift, 6, 21),
      const Radius.circular(1.5),
    ),
    Paint()..color = const Color(0xffcfaa69),
  );
  c.drawLine(
    Offset(-1, -9 - lift),
    Offset(-1, 8 - lift),
    Paint()
      ..color = const Color(0xfff0d9a6)
      ..strokeWidth = 1.3,
  );
  for (final x in [-7.0, 7.0]) {
    c.drawCircle(Offset(x, 10), 1.6, Paint()..color = edge);
  }
  c.restore();
}

void paintChapterMechanismCue(
  Canvas canvas,
  MechanismView state, {
  required ChapterCueMaterial material,
  required bool nearby,
  bool ready = false,
  void Function(Canvas, Rect)? paintTexture,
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
  final b = Rect.fromLTWH(
    e.x * 32.0,
    e.y * 32.0,
    e.width * 32.0,
    e.height * 32.0,
  );
  final locked =
      state.locked && state.materialized && state.foldProgress >= .999;
  if (e.activation case final mark?) {
    paintChapterStationSign(
      canvas,
      Offset((mark.x + mark.width / 2) * 32, (mark.y + mark.height) * 32.0),
      material: material,
      symbol: switch (e.kind) {
        ComponentKind.compassBridge => ChapterCueSymbol.compass,
        ComponentKind.prismBridge => ChapterCueSymbol.rotate,
        _ => ChapterCueSymbol.tilt,
      },
      ready: ready,
      nearby: nearby,
      complete: locked,
      paintTexture: paintTexture,
    );
  }
  if (!locked) return;
  final settle = reducedMotion
      ? 1.0
      : (state.lockedAgeMs / 460).clamp(0.0, 1.0);
  final y = e.kind == ComponentKind.prismBridge
      ? b.bottom - 32
      : e.kind == ComponentKind.compassBridge
      ? b.center.dy
      : b.top;
  for (final x in [b.left + 6, b.right - 6]) {
    _latch(canvas, Offset(x, y), material, settle);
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
}
