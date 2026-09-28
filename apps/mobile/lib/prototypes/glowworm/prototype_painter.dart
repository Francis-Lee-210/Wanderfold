import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'prototype_world.dart';
import 'prototype_light.dart';

class PrototypePainter extends CustomPainter {
  PrototypePainter(this.world);
  final PrototypeWorld world;
  final Paint ink = Paint();
  void rect(Canvas c, Rect r, Color color) => c.drawRect(r, ink..color = color);
  void dot(Canvas c, Offset p, double r, Color color) =>
      c.drawCircle(p, r, ink..color = color);
  void label(Canvas c, String text, double x, double y) {
    final p = TextPainter(
      text: TextSpan(
        text: text,
        style: const TextStyle(
          color: Colors.white70,
          fontSize: 13,
          fontFamily: 'Roboto',
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    p.paint(c, Offset(x, y));
  }

  Path light(double x, double y, double radius, double start, double sweep) {
    final path = Path()..moveTo(x, y);
    for (var i = 0; i <= 90; i++) {
      final a = start + sweep * i / 90;
      final d = PrototypeLight.ray(x, y, a, radius);
      path.lineTo(x + math.cos(a) * d, y + math.sin(a) * d);
    }
    return path..close();
  }

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.height / 420;
    final viewWidth = size.width / scale;
    final focus = world.scenic
        ? (world.ferry.index >= FerryPhase.landed.index
              ? world.player.x
              : world.boatX)
        : world.player.x;
    final camera = (focus - viewWidth * .35).clamp(
      0.0,
      math.max(0.0, 1700 - viewWidth),
    );
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    canvas.scale(scale);
    canvas.translate(-camera.toDouble(), 0);
    rect(
      canvas,
      const Rect.fromLTWH(0, 0, 1700, 420),
      world.room == PrototypeRoom.slopes
          ? const Color(0xff537b83)
          : const Color(0xff07131f),
    );
    if (world.scenic) {
      _scenic(canvas);
    } else {
      for (final s in PrototypeTerrain.ground) {
        final path = Path()
          ..moveTo(s.left, s.startY)
          ..lineTo(s.right, s.endY)
          ..lineTo(s.right, 600)
          ..lineTo(s.left, 600)
          ..close();
        canvas.drawPath(
          path,
          ink
            ..color = world.room == PrototypeRoom.slopes
                ? const Color(0xff69805a)
                : const Color(0xff374958),
        );
      }
      final a = PrototypeTerrain.arch;
      rect(
        canvas,
        Rect.fromLTRB(a.left, a.top, a.right, a.bottom),
        const Color(0xff25343d),
      );
      label(canvas, 'ASCENT', 210, 260);
      label(canvas, 'RIDGE / CP', 430, 180);
      label(canvas, 'TILT RIGHT + SLIDE', 625, 220);
      label(canvas, 'LOW ARCH', 815, 227);
      label(canvas, 'JUMP GAP', 972, 375);
      label(canvas, 'NEXT SECTION', 1480, 285);
      rect(
        canvas,
        const Rect.fromLTWH(990, 360, 80, 60),
        const Color(0xff245576),
      );
      _person(canvas, world.player.x, world.feet, world.crouched);
      if (world.room == PrototypeRoom.cave) _cave(canvas);
    }
    canvas.restore();
  }

  void _person(Canvas c, double x, double feet, bool low, {bool npc = false}) {
    rect(
      c,
      Rect.fromLTWH(x - 8, feet - (low ? 14 : 28), 16, low ? 14 : 28),
      npc ? const Color(0xffb17c50) : const Color(0xff83c2b3),
    );
    dot(c, Offset(x, feet - (low ? 12 : 25)), 6, const Color(0xffece1bd));
  }

  void _cave(Canvas c) {
    for (final t in PrototypeWorld.threads) {
      rect(
        c,
        Rect.fromLTRB(t.left, t.top, t.right, t.bottom),
        const Color(0xffb6dbd3),
      );
      dot(c, Offset(t.left, t.top), 3, Colors.cyanAccent);
    }
    // Ceiling larvae remain attached. Only the fictional swarm moves.
    for (var i = 0; i < 32; i++) {
      dot(
        c,
        Offset(610 + i * 25, 110 + math.sin(i * 2.3) * 35),
        1.8,
        const Color(0xff75d6ec),
      );
    }
    final fixed = light(95, 250, 170, 0, math.pi * 2);
    final checkpoint = light(560, 150, 105, 0, math.pi * 2);
    var visible = Path.combine(PathOperation.union, fixed, checkpoint);
    Path? head, swarm;
    final nearExpiry = world.lamp < 3 && world.ticks % 60 < 15;
    if (world.lamp > 0) {
      head = light(
        world.player.x,
        world.player.y - 8,
        nearExpiry ? 175 : PrototypeLight.lampRange,
        (world.facing < 0 ? math.pi : 0) - .5,
        1.0,
      );
      visible = Path.combine(PathOperation.union, visible, head);
    }
    if (world.swarm > 0) {
      swarm = light(
        world.swarmX,
        185,
        PrototypeLight.swarmRange,
        0,
        math.pi * 2,
      );
      visible = Path.combine(PathOperation.union, visible, swarm);
    }
    final dark = Path.combine(
      PathOperation.difference,
      Path()..addRect(const Rect.fromLTWH(0, 0, 1700, 600)),
      visible,
    );
    c.drawPath(dark, ink..color = const Color(0xfb03070d));
    if (head != null) c.drawPath(head, ink..color = const Color(0x38ffc16c));
    if (swarm != null) c.drawPath(swarm, ink..color = const Color(0x252eabdc));
    for (var i = 0; i < 9; i++) {
      dot(
        c,
        Offset(
          world.swarmX + math.sin(i * 3 + world.ticks / 100) * 18,
          185 + math.cos(i * 2) * 13,
        ),
        2,
        world.swarm > 0 ? Colors.cyanAccent : Colors.blueGrey,
      );
    }
    dot(c, const Offset(95, 250), 6, const Color(0xffffd59b));
    dot(c, const Offset(560, 150), 5, const Color(0xffffd59b));
    // A small avatar silhouette remains readable in darkness.
    _person(c, world.player.x, world.feet, world.crouched);
  }

  void _scenic(Canvas c) {
    final time = world.ticks / 120;
    for (var i = 0; i < 1600; i++) {
      final x = (i * 617 % 1699).toDouble();
      final y = 30 + (i * 67 % 180).toDouble() + math.sin(x / 170) * 20;
      final opacity = .25 + .55 * (1 + math.sin(time * .5 + i)) / 2;
      dot(
        c,
        Offset(x, y),
        i % 9 == 0 ? 2.0 : .9,
        Color.fromRGBO(93, 201, 238, opacity),
      );
      rect(
        c,
        Rect.fromLTWH(x + math.sin(time + i) * 3, 340 + (210 - y) * .3, 2, 2),
        Color.fromRGBO(68, 156, 190, opacity * .4),
      );
    }
    rect(c, const Rect.fromLTWH(0, 325, 1700, 95), const Color(0x8023485c));
    for (var i = 0; i < 40; i++) {
      rect(
        c,
        Rect.fromLTWH(950 + i * .7, 110 + ((time * 60 + i * 13) % 210), 2, 28),
        const Color(0x687ac1d5),
      );
    }
    rect(c, const Rect.fromLTWH(400, 307, 65, 25), const Color(0xff576065));
    rect(c, const Rect.fromLTWH(1320, 307, 380, 130), const Color(0xff536464));
    final bx = world.boatX;
    final boat = Path()
      ..moveTo(bx - 40, 319)
      ..lineTo(bx + 44, 319)
      ..lineTo(bx + 28, 337)
      ..lineTo(bx - 26, 337)
      ..close();
    c.drawPath(boat, ink..color = const Color(0xff996f43));
    if (world.ferry.index < FerryPhase.landed.index) {
      _person(c, bx - 13, 319, false);
    } else {
      _person(c, world.player.x, 307, false);
    }
    final boarding = world.ferry == FerryPhase.boarding;
    _person(
      c,
      world.passenger
          ? bx + 17
          : (boarding ? 430 + (bx + 17 - 430) * (world.phaseTime / 3) : 430),
      319,
      false,
      npc: true,
    );
    final act = world.boatX < 740
        ? 'I · Reveal'
        : world.boatX < 1050
        ? 'II · Waterfall'
        : 'III · Arrival';
    label(c, act, bx - 70, 35);
    label(c, 'FERRY STOP', 390, 285);
    label(c, 'WALK TO EXIT →', 1430, 285);
  }

  @override
  bool shouldRepaint(covariant PrototypePainter oldDelegate) => true;
}
