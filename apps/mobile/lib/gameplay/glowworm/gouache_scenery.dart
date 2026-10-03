import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'gouache_assets.dart';
import 'gouache_mooring.dart';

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

  Iterable<(int, String, Rect)> ceilingPieces(double roof) sync* {
    const stride = 94;
    const arrangement = [0, 3, 1, 2, 3, 0, 2];
    for (
      var i = (view.left / stride).floor() - 2;
      i * stride < view.right + 200;
      i++
    ) {
      final variant = arrangement[(i + seed) % arrangement.length];
      final name = 'ceiling-$variant', source = assets.source(name);
      final height = [78.0, 72.0, 86.0, 58.0][variant] + noise(i * 11) * 6;
      final width = height * source.width / source.height;
      yield (
        i,
        name,
        Rect.fromLTWH(
          i * stride + noise(i * 3) * 22 - 11,
          roof - 26 + noise(i * 7) * 5,
          width,
          height,
        ),
      );
    }
  }

  void _ceilingPiece(String name, Rect rect, {required bool mirrored}) {
    canvas.save();
    if (mirrored) {
      canvas.translate(rect.center.dx * 2, 0);
      canvas.scale(-1, 1);
    }
    sprite(name, rect);
    canvas.restore();
  }

  void ceiling({required double roof}) {
    // An opaque connected roof remains solid when jumping raises the camera.
    final band = Rect.fromLTRB(view.left - 1, 0, view.right + 1, roof + 16);
    canvas.save();
    canvas.clipRect(band);
    canvas.drawRect(band, Paint()..color = const Color(0xff172d3a));
    for (var y = (view.top / 128).floor() * 128.0; y < roof + 16; y += 128) {
      for (
        var x = (view.left / 240).floor() * 240.0;
        x < view.right;
        x += 240
      ) {
        sprite('cave-fill', Rect.fromLTWH(x, y, 241, 129));
      }
    }
    canvas.restore();
    for (final (i, name, rect) in ceilingPieces(roof)) {
      _ceilingPiece(name, rect, mirrored: i.isOdd);
    }
  }

  /// Self-emitting larvae remain pinpoints in otherwise unlit rock.
  void colonyPoints({required double roof}) {
    for (final (i, _, rect) in ceilingPieces(roof)) {
      if (i % 3 == 0) continue;
      for (var j = 0; j < 9; j++) {
        final at = Offset(
          rect.left + rect.width * (.46 + noise(i * 13 + j) * .20),
          roof + 12 + noise(i * 17 + j) * 24,
        );
        halo(at, 3, teal, .16);
        canvas.drawCircle(
          at,
          .7 + noise(i + j) * .35,
          Paint()..color = const Color(0xff88b7ae),
        );
      }
    }
  }

  /// The optional meeting reuses cavern silk, teal emissions and guiding motes.
  /// Seeded waypoints are interpolated, so repainting never rerolls a position.
  void meetingLights() {
    for (var i = 0; i < 38; i++) {
      final at = Offset(
        view.left + 18 + noise(i * 71) * (view.width - 36),
        22 + noise(i * 43) * 58,
      );
      final shimmer = .55 + .45 * math.sin(motion * (1.1 + noise(i)) + i);
      if (i % 4 == 0) {
        sprite(
          'thread',
          Rect.fromLTWH(at.dx - 2, at.dy, 4, 28 + noise(i * 13) * 36),
          opacity: .32 + shimmer * .23,
        );
      }
      halo(at, 7 + shimmer * 3, teal, .16 + shimmer * .18);
      canvas.drawCircle(
        at,
        1 + shimmer * .6,
        Paint()
          ..color = const Color(0xffd4f3db)
              .withValues(alpha: .4 + shimmer * .6),
      );
    }
    for (var i = 0; i < 9; i++) {
      final phase = motion / (4.5 + noise(i * 97) * 4) + noise(i * 31) * 10;
      final segment = phase.floor();
      final u = phase - segment, blend = u * u * (3 - 2 * u);
      Offset waypoint(int step) => Offset(
        view.left + 54 + noise(i * 173 + step * 313) * (view.width - 108),
        80 + noise(i * 227 + step * 557) * math.max(20, view.height - 195),
      );
      final at = Offset.lerp(waypoint(segment), waypoint(segment + 1), blend)!;
      final pulse = .7 + .3 * math.sin(motion * 1.6 + i * 2.1);
      halo(at, 15 + pulse * 5, teal, .21 + pulse * .12);
      halo(at, 5, const Color(0xffd4f3db), .5);
      canvas.drawCircle(
        at,
        1.8 + pulse * .5,
        Paint()..color = const Color(0xffe6ffe8),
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
        for (var j = 0; j < 5; j++) {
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
    sprite('boat', Rect.fromLTWH(boatX - 90, 758, 180, 34), opacity: .22);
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
    // The new near formations carry their own visible colonies. Distant
    // colonies keep correct occlusion instead of glowing through solid rock.
    for (final (variant, rect, mirrored) in riverCeilingPieces()) {
      _ceilingPiece('ceiling-$variant', rect, mirrored: mirrored);
      riverRockColonies(variant, rect, mirrored: mirrored, density: density);
    }
  }

  Iterable<(int, Rect, bool)> riverCeilingPieces() sync* {
    // Keep the confirmed boarding cove (1440–2040) completely clear. More
    // small/medium formations frame the remaining journey with open gaps.
    const formations = [
      (520.0, 0, 154.0),
      (820.0, 3, 130.0),
      (1120.0, 1, 155.0),
      (2140.0, 3, 110.0),
      (2340.0, 2, 188.0),
      (2585.0, 0, 151.0),
      (2800.0, 3, 120.0),
      (2980.0, 1, 163.0),
      (3210.0, 2, 170.0),
      (3480.0, 0, 162.0),
      (3710.0, 3, 115.0),
    ];
    for (var i = 0; i < formations.length; i++) {
      final (x, variant, height) = formations[i];
      final source = assets.source('ceiling-$variant');
      final rect = Rect.fromLTWH(
        x,
        426,
        height * source.width / source.height,
        height,
      );
      if (!rect.inflate(48).overlaps(view)) continue;
      yield (variant, rect, i.isOdd);
    }
  }

  // Authored inside the opaque stone, checked against each source alpha mask.
  static const riverColonyAnchors = [
    [
      Offset(.42, .24),
      Offset(.78, .33),
      Offset(.50, .46),
      Offset(.54, .63),
      Offset(.55, .75),
    ],
    [
      Offset(.22, .29),
      Offset(.42, .24),
      Offset(.78, .33),
      Offset(.50, .46),
      Offset(.54, .63),
      Offset(.50, .85),
    ],
    [
      Offset(.22, .29),
      Offset(.42, .24),
      Offset(.64, .29),
      Offset(.78, .33),
      Offset(.28, .54),
      Offset(.70, .65),
    ],
    [
      Offset(.22, .29),
      Offset(.42, .24),
      Offset(.64, .29),
      Offset(.78, .33),
      Offset(.50, .46),
      Offset(.40, .55),
    ],
  ];

  void riverRockColonies(
    int variant,
    Rect rect, {
    required bool mirrored,
    required double density,
  }) {
    final anchors = riverColonyAnchors[variant];
    for (var j = 0; j < anchors.length; j++) {
      final uv = anchors[j];
      final at = Offset(
        rect.left + (mirrored ? 1 - uv.dx : uv.dx) * rect.width,
        rect.top + uv.dy * rect.height,
      );
      final alpha = (.4 + .5 * density) * (.85 + noise(j + variant * 7) * .15);
      halo(at, 7, teal, alpha * .19);
      for (var dot = 0; dot < 4; dot++) {
        final point = at + Offset((dot % 2 - .5) * 3.5, (dot ~/ 2 - .5) * 3);
        canvas.drawCircle(
          point,
          .65 + noise(j * 13 + dot) * .35,
          Paint()..color = const Color(0xffd4f3db).withValues(alpha: alpha),
        );
      }
      if (j.isOdd) {
        final length = 15 + noise(j + variant * 19) * 28;
        canvas.drawLine(
          at,
          at + Offset(0, length),
          Paint()
            ..strokeWidth = .5
            ..color = teal.withValues(alpha: alpha * .3),
        );
        for (var bead = 1; bead <= 3; bead++) {
          canvas.drawCircle(
            at + Offset(0, length * bead / 3),
            .65,
            Paint()..color = teal.withValues(alpha: alpha * .6),
          );
        }
      }
    }
  }

  void mooring() {
    final bank = GouacheMooring.bank;
    if (!bank.overlaps(view)) return;
    canvas.save();
    canvas.clipPath(GouacheMooring.bankOutline);
    sprite('river-cove', bank);
    canvas.restore();
    canvas.save();
    final reflections = Path();
    for (var i = 0; i < 6; i++) {
      reflections.addRect(
        Rect.fromLTWH(
          bank.left + 26 + i * 4,
          GouacheMooring.waterY + 6 + i * 6,
          bank.width - 52 - i * 8,
          2,
        ),
      );
    }
    canvas.clipPath(reflections);
    canvas.translate(0, GouacheMooring.waterY * 2);
    canvas.scale(1, -1);
    canvas.clipPath(GouacheMooring.bankOutline);
    sprite('river-cove', bank, opacity: .13);
    canvas.restore();
    // Short broken water highlights cross the submerged roots. No rectangular
    // river patch or separate floating rock is drawn over the foreground lane.
    for (var i = 0; i < 18; i++) {
      final x = bank.left + 22 + i * 29.0;
      final y = GouacheMooring.waterY + 2 + i % 3 * 4.0;
      final drift = reducedMotion ? 0.0 : math.sin(time * .7 + i) * 2;
      canvas.drawLine(
        Offset(x + drift, y),
        Offset(x + drift + 8 + noise(i) * 12, y),
        Paint()
          ..strokeWidth = .8
          ..color = teal.withValues(alpha: .18),
      );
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
