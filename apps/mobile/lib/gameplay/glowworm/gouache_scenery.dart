import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'gouache_assets.dart';

/// Deterministic scenery in world/parallax space. Decorative silk never enters
/// collision, and no feature is randomly relocated on a camera tile boundary.
class GouacheScenery {
  GouacheScenery(
    this.canvas,
    this.assets,
    this.view, {
    required this.time,
    required this.seed,
    required this.reducedMotion,
  });
  final Canvas canvas;
  final GouacheAssets assets;
  final Rect view;
  final double time;
  final int seed;
  final bool reducedMotion;
  static const teal = Color(0xff68cec6);
  double noise(int i) => ((i * 16807 + seed * 7919) % 65521) / 65521;
  double get motion => reducedMotion ? 0 : time;
  void sprite(String name, Rect target, {double opacity = 1}) =>
      assets.draw(canvas, name, target, opacity: opacity);
  void halo(Offset at, double radius, Color color, double alpha) {
    canvas.drawCircle(
      at,
      radius,
      Paint()
        ..shader = ui.Gradient.radial(at, radius, [
          color.withValues(alpha: alpha),
          color.withValues(alpha: 0),
        ]),
    );
  }

  void ceiling({required bool colony, required bool scenic}) {
    final stride = scenic ? 185 : 155;
    for (
      var i = (view.left / stride).floor() - 2;
      i * stride < view.right + 200;
      i++
    ) {
      final x = i * stride + noise(i) * 65;
      final width = 80 + noise(i + 5) * 160;
      final height = 65 + noise(i + 13) * (scenic ? 210 : 100);
      final bottom = (scenic ? 570 : 603) + noise(i + 29) * 38;
      // A varied rock canopy anchored to the cave, never to the screen top.
      canvas.save();
      if (i.isOdd) {
        canvas.translate(2 * x + width, 0);
        canvas.scale(-1, 1);
      }
      sprite(
        'stalactite',
        Rect.fromLTWH(x, bottom - height, width, height),
        opacity: scenic ? .55 : .7,
      );
      canvas.restore();
      if (colony && i % 3 != 0) {
        final patch = Offset(x + width * .45, bottom - 10);
        final size = 16 + noise(i + 47) * 25;
        sprite(
          'larvae',
          Rect.fromCenter(center: patch, width: size, height: size * .7),
          opacity: .55,
        );
        halo(patch, 40 + size, teal, scenic ? .13 : .035);
      }
    }
  }

  void landmarks() {
    for (
      var i = (view.left / 235).floor() - 1;
      i * 235 < view.right + 200;
      i++
    ) {
      final x = i * 235 + noise(i) * 100;
      final h = 65 + noise(i + 7) * 115;
      final bottom = 753 - noise(i + 19) * 30;
      canvas.save();
      if (i.isOdd) {
        canvas.translate(x * 2 + 150, 0);
        canvas.scale(-1, 1);
      }
      sprite(
        i % 4 == 0 ? 'arch' : 'rock-mouth',
        Rect.fromLTWH(x, bottom - h, 95 + h * .35, h),
        opacity: .2 + noise(i + 3) * .12,
      );
      canvas.restore();
      // Faint mineral seams and scattered specks pass the player even when
      // the lamp is dark; they do not reveal the whole hazard layout.
      final seam = Path()
        ..moveTo(x + 30, bottom - h)
        ..lineTo(x + 44, bottom - h * .5)
        ..lineTo(x + 36, bottom);
      canvas.drawPath(
        seam,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.2
          ..color = teal.withValues(alpha: .09),
      );
    }
  }

  void voyage(double seconds, double boatX) {
    final opening = ((seconds - 18) / 26).clamp(0.0, 1.0);
    final farewell = ((seconds - 98) / 22).clamp(0.0, 1.0);
    final density = .3 + .7 * opening * (1 - farewell * .6);
    // Three depths of stationary colonies; only the small guiding motes fly.
    for (var layer = 0; layer < 3; layer++) {
      final depth = [.28, .52, .82][layer];
      final stride = [86, 61, 47][layer];
      final offset = view.left * depth;
      for (
        var i = (offset / stride).floor() - 1;
        i * stride < offset + view.width + 100;
        i++
      ) {
        final x = view.left + i * stride - offset + noise(i + layer * 79) * 30;
        final ceilingY = 470 + 38 * math.sin(i * .54 + layer) + layer * 34;
        for (var j = 0; j < 4; j++) {
          final point = Offset(
            x + j * (6 + noise(i + j) * 6),
            ceilingY + noise(i * 7 + j) * 50,
          );
          final alpha = density * (.35 + noise(i + j * 11) * .45);
          if (j == 0) halo(point, 22, teal, alpha * .22);
          canvas.drawCircle(
            point,
            1 + layer * .3,
            Paint()..color = const Color(0xffd4f3db).withValues(alpha: alpha),
          );
          if (layer == 2 && (i + j) % 3 == 0) {
            final length = 28 + noise(i * 11 + j) * 74;
            final end = point + Offset(0, length);
            canvas.drawLine(
              point,
              end,
              Paint()
                ..strokeWidth = .6
                ..shader = ui.Gradient.linear(point, end, [
                  teal.withValues(alpha: alpha * .52),
                  teal.withValues(alpha: .02),
                ]),
            );
            for (var bead = 1; bead <= 4; bead++) {
              canvas.drawCircle(
                point + Offset(0, length * bead / 4),
                .9,
                Paint()..color = teal.withValues(alpha: alpha * .4),
              );
            }
          }
          final reflection = Offset(
            point.dx + math.sin(motion * .5 + i) * 2,
            792 + noise(i + j * 31) * 95,
          );
          canvas.drawLine(
            reflection,
            reflection + Offset(3 + layer * 3, 0),
            Paint()
              ..strokeWidth = 1 + layer * .3
              ..color = teal.withValues(alpha: alpha * .24),
          );
        }
      }
    }

    // Distant shore islands give scale without translucent, floating arches.
    for (final x in [2380.0, 3260.0]) {
      sprite('rock-mouth', Rect.fromLTWH(x, 713, 110, 78), opacity: .72);
    }
    for (final fall in [(2640.0, 21.0), (3140.0, 43.0)]) {
      waterfall(fall.$1, fall.$2, density);
    }
    // Guiding lights drift to the great chamber, then settle toward the exit.
    if (seconds > 12 && seconds < 98) {
      final centre = Offset(
        boatX + 160 + math.sin(motion * .12) * 35,
        660 - opening * 90,
      );
      for (var i = 0; i < 7; i++) {
        final at =
            centre +
            Offset(
              math.sin(motion * .6 + i * 2.2) * 29,
              math.cos(motion * .45 + i) * 18,
            );
        halo(at, 9, teal, .24);
        canvas.drawCircle(at, 1.5, Paint()..color = const Color(0xffd4f3db));
      }
    }
    // Reflection of the boat breaks into water bands instead of a solid clone.
    canvas.save();
    final bands = Path();
    for (var i = 0; i < 8; i++) {
      bands.addRect(
        Rect.fromLTWH(
          boatX - 108 + math.sin(motion + i) * 3,
          797 + i * 5,
          216,
          3,
        ),
      );
    }
    canvas.clipPath(bands);
    canvas.translate(0, 1590);
    canvas.scale(1, -1);
    sprite('boat', Rect.fromLTWH(boatX - 90, 758, 180, 42), opacity: .22);
    canvas.restore();
    for (var i = 0; i < 14; i++) {
      final x = boatX - 90 - i * 6.0;
      canvas.drawLine(
        Offset(x, 791 + i % 4 * 2),
        Offset(x + 6, 791 + i % 4 * 2),
        Paint()
          ..strokeWidth = .8
          ..color = teal.withValues(alpha: .25 * (1 - i / 14)),
      );
    }
    // Near pillars briefly frame reveals, with large gaps around the boat.
    for (final x in [2340.0, 2890.0, 3360.0]) {
      sprite('stalactite', Rect.fromLTWH(x, 410, 70, 250), opacity: .85);
    }
  }

  void waterfall(double x, double width, double strength) {
    if (x + width < view.left || x > view.right) return;
    const top = 520.0, bottom = 790.0;
    for (var i = 0; i < 11; i++) {
      final xx = x + i * width / 11;
      final bend = math.sin(motion * 1.2 + i) * 2;
      final path = Path()
        ..moveTo(xx, top)
        ..cubicTo(xx + bend, 620, xx - bend, 730, xx, bottom);
      canvas.drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = i.isEven ? 2 : 1
          ..shader = ui.Gradient.linear(
            Offset(x, top),
            Offset(x, bottom),
            [
              teal.withValues(alpha: .025),
              const Color(0xffd4f3db).withValues(alpha: .23 * strength),
              teal.withValues(alpha: .07),
            ],
            [0, .55, 1],
          ),
      );
    }
    halo(Offset(x + width / 2, bottom), width * 1.8, teal, .1 * strength);
    for (var i = 0; i < 5; i++) {
      final phase = reducedMotion ? i / 5 : (time * .25 + i / 5) % 1;
      canvas.drawOval(
        Rect.fromCenter(
          center: Offset(x + width / 2, bottom + 3 + phase * 10),
          width: width + phase * 60,
          height: 5 + phase * 13,
        ),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = .9
          ..color = teal.withValues(alpha: .22 * (1 - phase)),
      );
    }
  }
}
