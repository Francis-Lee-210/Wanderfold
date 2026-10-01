import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../glowworm/gouache_assets.dart';
import 'scenic_controller.dart';
import 'scenic_run.dart';

/// Layered gouache composition. Landmark plates are never tiled; foreground
/// modules, actors, water, weather and the loading curtain move independently.
class ScenicScene extends CustomPainter {
  ScenicScene({
    required this.controller,
    this.reducedMotion = false,
    super.repaint,
  });
  final ScenicController controller;
  final bool reducedMotion;
  ScenicRun get r => controller.run;
  GouacheAssets get art => controller.assets!;
  double get time => reducedMotion ? 0 : controller.ambientSeconds;
  void sprite(Canvas c, String name, Rect rect, {double opacity = 1}) => art
      .draw(c, name, rect, opacity: opacity, filterQuality: FilterQuality.high);
  void actor(
    Canvas c,
    String name,
    double x,
    double feet,
    double height, {
    bool flip = false,
    double angle = 0,
  }) {
    final row = art.manifest['anchors'][name] as Map;
    final src = art.source(name), scale = height / (row['height'] as num);
    c.save();
    c.translate(x, feet);
    c.rotate(angle);
    if (flip) c.scale(-1, 1);
    sprite(
      c,
      name,
      Rect.fromLTWH(
        -(row['pivot'] as num) * scale,
        -(row['feet'] as num) * scale,
        src.width * scale,
        src.height * scale,
      ),
    );
    c.restore();
  }

  void prop(Canvas c, String name, double x, double bottom, double width) {
    final src = art.source(name);
    sprite(
      c,
      name,
      Rect.fromLTWH(
        x - width / 2,
        bottom - width * src.height / src.width,
        width,
        width * src.height / src.width,
      ),
    );
  }

  @override
  void paint(Canvas c, Size size) {
    c.save();
    c.clipRect(Offset.zero & size);
    final zoom = r.cinematic && !reducedMotion && !r.approachingMoment
        ? 1 + .12 * math.sin(math.pi * (r.momentSeconds / 9).clamp(0, 1))
        : 1.0;
    final scale = math.max(size.width / 1000, size.height / 600) * zoom,
        vw = size.width / scale,
        vh = size.height / scale;
    c.scale(scale);
    final composed = r.section.zone == 'street' || r.section.zone == 'tower';
    final camera = composed
        ? 0.0
        : (r.x - vw * .4).clamp(0.0, math.max(0, r.width - vw)).toDouble();
    // These plates depict one complete terrace/room, not a scrolling corridor.
    // Following the actor while keeping a viewport-wide plate stationary made
    // real travel render as walking in place. Project the supported route into
    // the composition, including its interaction props and final exit.
    double screenX(double worldX) =>
        composed ? 90 + (vw - 180) * worldX / r.width : worldX - camera;
    final projection = r.profile(r.x);
    final baseline = r.section.zone == 'street'
        ? .94
        : r.section.zone == 'tower'
        ? .77
        : r.section.zone == 'milford'
        ? .82
        : .72;
    double floor(double x) => vh * baseline + r.profile(x) - projection;
    final plate = 'view-${r.section.zone}';
    final source = art.source(plate),
        plateHeight = math.max(
          vh,
          (vw + (composed ? 0 : 40)) * source.height / source.width,
        ),
        plateWidth = plateHeight * source.width / source.height;
    sprite(
      c,
      plate,
      Rect.fromLTWH(
        -(plateWidth - vw) * (camera / (r.width - vw)).clamp(0.0, 1.0),
        0,
        plateWidth,
        plateHeight,
      ),
    );
    // Tower finishes with a painted hillside, still in the same safe corridor.
    final hills = r.section.zone == 'tower'
        ? ((r.x / r.width - .77) / .12).clamp(0.0, 1.0)
        : 0.0;
    if (hills > 0) {
      sprite(c, 'view-hills', Rect.fromLTWH(0, 0, vw, vh), opacity: hills);
    }
    final ground = Path()..moveTo(0, vh + 100);
    for (var sx = 0.0; sx <= vw + 20; sx += 20) {
      ground.lineTo(sx, floor(camera + sx));
    }
    ground
      ..lineTo(vw + 20, vh + 100)
      ..close();
    final water = r.transport && r.section.travel != 'sand';
    // Painted ground materials are clipped to route geometry. Forest walkways
    // and water preserve the full landscape below, rather than covering it.
    final material = switch (r.section.zone) {
      'queenstown' => 'stone-ground',
      'napier' => 'paving-ground',
      'tekapo' => 'shingle-ground',
      _ => null,
    };
    if (r.section.zone == 'dunes') {
      // The close sand ridge hides the ocean until the final descent. Its
      // silhouette lowers continuously; no scene swap or camera cut is used.
      final reveal = ((r.x / r.width - .62) / .16).clamp(0.0, 1.0);
      final crest = vh * (.23 + .26 * reveal);
      final ridge = Path()
        ..moveTo(-20, vh + 10)
        ..lineTo(-20, crest + 40)
        ..cubicTo(
          vw * .28,
          crest - 35,
          vw * .6,
          crest + 105,
          vw + 20,
          crest + 25,
        )
        ..lineTo(vw + 20, vh + 10)
        ..close();
      c.save();
      c.clipPath(ridge);
      sprite(c, 'sand-ground', Rect.fromLTWH(-10, crest - 60, vw + 20, vh));
      c.restore();
    }
    if (material != null) {
      c.save();
      c.clipPath(ground);
      for (
        var tile = (camera / 400).floor();
        tile * 400 < camera + vw + 400;
        tile++
      ) {
        c.save();
        c.translate(tile * 400 - camera, vh * baseline - 30);
        // Mirrored neighbours share exactly the same painted edge. All tiles
        // use one vertical origin, even when the route rises and falls.
        if (tile.isOdd) {
          c.translate(400, 0);
          c.scale(-1, 1);
        }
        sprite(c, material, const Rect.fromLTWH(0, 0, 400.5, 267));
        c.restore();
      }
      c.restore();
    }
    if (water) {
      // The board/boat follows the same broad water surface shown beneath it.
      for (var i = 0; i < 15; i++) {
        final xx = (i * 103.0 - camera * .6 - time * 9) % (vw + 160) - 80;
        final yy = floor(camera + xx) + 18 + i % 5 * 29;
        c.drawOval(
          Rect.fromCenter(center: Offset(xx, yy), width: 55, height: 3),
          Paint()..color = const Color(0xffd6e8db).withValues(alpha: .2),
        );
      }
      if (r.section.travel == 'surf') {
        final foam = Rect.fromLTWH(
          r.x - camera - 110,
          floor(r.x) + r.ridingBob - 35,
          250,
          100,
        );
        c.saveLayer(foam, Paint());
        sprite(c, 'foam', foam);
        c.drawRect(
          foam,
          Paint()
            ..blendMode = BlendMode.dstIn
            ..shader = const RadialGradient(
              colors: [Colors.white, Colors.white, Colors.transparent],
              stops: [0, .5, 1],
            ).createShader(foam),
        );
        c.restore();
      }
    }
    final boardwalk = ['forest', 'geothermal'].contains(r.section.zone);
    if (boardwalk) {
      for (
        var wx = (camera / 200).floor() * 200.0;
        wx < camera + vw + 200;
        wx += 200
      ) {
        sprite(c, 'plank', Rect.fromLTWH(wx - camera, floor(wx) - 2, 202, 55));
      }
    }
    // Region-specific landmarks and scenic activities remain in world space.
    for (var i = 0; i < 2; i++) {
      final wx = r.momentX(i), px = screenX(wx);
      if (px < -500 || px > vw + 500) continue;
      final y = floor(wx);
      final name = switch (r.section.zone) {
        'forest' => 'seed',
        'napier' => 'band',
        'tekapo' => i == 0 ? 'church' : 'telescope',
        'street' => 'lamp',
        'tower' => i == 0 ? 'telescope' : 'bench',
        _ => 'bench',
      };
      final w = name == 'church'
          ? 290.0
          : name == 'band'
          ? 125.0
          : name == 'lamp'
          ? 35.0
          : name == 'seed'
          ? 65.0
          : 120.0;
      final offset = r.section.zone == 'milford'
          ? (i == 0 ? -120.0 : 120.0)
          : 65.0;
      prop(c, name, px + offset, y - 2, w);
      if ((r.momentBits & (1 << i)) == 0) {
        c.drawCircle(
          Offset(px, y - 92),
          5,
          Paint()..color = const Color(0xfff5db93),
        );
      }
      if (r.section.zone == 'forest' &&
          (r.momentBits & (1 << i) != 0 || r.activeMoment == i)) {
        final growth = r.activeMoment == i
            ? (r.momentSeconds / 5).clamp(.1, 1.0)
            : 1.0;
        prop(c, 'seed', px + 65, y, 60 + growth * 50);
      }
    }
    if (r.section.zone == 'napier') {
      for (
        var wx = (camera / 800).floor() * 800.0 + 400;
        wx < camera + vw + 800;
        wx += 800
      ) {
        prop(c, 'lamp', wx - camera, floor(wx), 65);
      }
    }
    if (r.section.zone == 'geothermal') _steam(c, vw, vh, camera, floor);
    if (r.section.zone == 'tekapo' || r.section.zone == 'street') {
      _sky(c, vw, vh);
    }
    if (r.transport) {
      if (water) {
        for (
          var wx = (camera / 195).floor() * 195.0;
          wx < camera + vw + 195;
          wx += 195
        ) {
          if (wx < r.leftLanding || wx > r.rightLanding - 195) {
            sprite(
              c,
              'plank',
              Rect.fromLTWH(wx - camera, floor(wx) - 2, 197, 52),
            );
          }
        }
      }
      for (final wx in [r.leftLanding, r.rightLanding]) {
        if (r.ride == ScenicRide.ashore && (r.x - wx).abs() < 500) {
          actor(
            c,
            'ride-${r.section.travel}-0',
            wx - camera + 20,
            floor(wx) + 7,
            65,
          );
        }
      }
    }
    final px = screenX(r.x),
        feet =
            floor(r.x) +
            (r.world.player.y + r.world.tuning.playerHalfHeight - 480);
    if (r.ride == ScenicRide.riding) {
      final moving = r.world.player.velocityX.abs() > 8 && r.drive != 0;
      final frame = moving
          ? 1 +
                ((r.walkDistance / (r.section.travel == 'row' ? 130 : 65))
                        .floor() %
                    3)
          : 1;
      final h = r.section.travel == 'sand'
          ? 52.0
          : r.section.travel == 'row'
          ? 92.0
          : 90.0;
      actor(
        c,
        'ride-${r.section.travel}-$frame',
        px,
        feet + (reducedMotion ? 0 : r.ridingBob) + 8,
        h,
        flip: r.facing < 0,
        angle: r.section.travel == 'sand' ? math.atan(r.slope(r.x)) : 0,
      );
    } else {
      var frame = r.world.player.velocityX.abs() > 8
          ? 1 + (r.walkDistance / 18).floor() % 4
          : 0;
      if ((r.ride == ScenicRide.boarding || r.ride == ScenicRide.landing) &&
          !r.approachingRide) {
        frame = 5;
      }
      if (r.cinematic && !r.approachingMoment) {
        frame = ['queenstown', 'milford'].contains(r.section.zone)
            ? 6
            : r.momentSeconds > 6
            ? 7
            : 0;
      }
      actor(
        c,
        'hero-${r.section.zone}-$frame',
        px,
        feet - (frame == 6 ? 14 : 0),
        78,
        flip: r.facing < 0,
      );
    }
    // Foreground foliage moves faster than distant painting; kiwi WALK through
    // the lower forest, their feet alternate instead of flying across the sky.
    if (r.section.zone == 'forest') {
      for (var i = 0; i < 6; i++) {
        final wx = (camera / 390).floor() * 390 + i * 390.0;
        prop(c, 'fern', wx - camera - 30, floor(wx) + 112, 180);
      }
      for (var i = 0; i < 3; i++) {
        final wx =
            (camera / 1500).floor() * 1500 + 350 + i * 165 + time * 15 % 600;
        prop(
          c,
          'kiwi-${(time * 4 + i).floor() % 2}',
          wx - camera,
          floor(wx) + 76,
          54,
        );
      }
    } else if (['dunes', 'queenstown', 'tekapo'].contains(r.section.zone)) {
      for (
        var wx = (camera / 570).floor() * 570.0;
        wx < camera + vw + 570;
        wx += 570
      ) {
        prop(c, 'grass', wx - camera, floor(wx) + 105, 115);
      }
    }
    if (r.section.zone == 'tower' && r.x > r.width * .86) {
      prop(
        c,
        'round-hill',
        screenX(r.width - 160),
        floor(r.width - 160) + 8,
        330,
      );
    }
    _curtain(c, Size(vw, vh));
    c.restore();
  }

  void _steam(
    Canvas c,
    double w,
    double h,
    double camera,
    double Function(double) floor,
  ) {
    final clearing = r.cinematic
        ? r.momentSeconds / 9
        : (r.momentBits > 0 ? 1.0 : 0.0);
    for (var i = 0; i < 18; i++) {
      final xx = ((i * 211 - camera * .25 + time * 12) % (w + 300)) - 150;
      final yy = h * .45 + 70 * math.sin(i * 2.1 + time * .35);
      c.drawOval(
        Rect.fromCenter(center: Offset(xx, yy), width: 210, height: 70),
        Paint()
          ..color = const Color(0xfff2ead4)
              .withValues(alpha: .13 * (1 - clearing.clamp(0.0, .9))),
      );
    }
    for (var i = 0; i < 7; i++) {
      final xx = (i * 217 - camera * .45) % (w + 120);
      final bob = math.sin(time * 2 + i);
      c.drawOval(
        Rect.fromCenter(
          center: Offset(xx, h * .67),
          width: 11 + bob * 4,
          height: 4 + bob,
        ),
        Paint()..color = const Color(0xfff5e3a9).withValues(alpha: .6),
      );
    }
  }

  void _sky(Canvas c, double w, double h) {
    if (r.section.zone == 'tekapo') {
      for (var i = 0; i < 65; i++) {
        final x = (i * 107.1) % w, y = 30 + (i * 37.1) % (h * .45);
        c.drawCircle(
          Offset(x, y),
          i % 7 == 0 ? 1.8 : 1,
          Paint()
            ..color = const Color(0xfff6ecc6)
                .withValues(alpha: .45 + .35 * math.sin(time * .4 + i).abs()),
        );
      }
      return;
    }
    final active = r.cinematic || r.momentBits > 0;
    if (!active) return;
    for (var j = 0; j < 4; j++) {
      final t = (time * .32 + j * .27) % 1,
          centre = Offset(w * (.3 + j * .16), h * (.18 + (j % 2) * .1));
      for (var i = 0; i < 18; i++) {
        final angle = i * math.pi * 2 / 18;
        final radius = 15 + t * 100;
        final p =
            centre +
            Offset(
              math.cos(angle) * radius,
              math.sin(angle) * radius + t * t * 35,
            );
        c.drawLine(
          p,
          p + Offset(math.cos(angle) * 8, math.sin(angle) * 8),
          Paint()
            ..color =
                (j.isEven ? const Color(0xfff6d08b) : const Color(0xffe9b4c8))
                    .withValues(alpha: (1 - t) * .8)
            ..strokeWidth = 2,
        );
      }
    }
  }

  void _curtain(Canvas c, Size size) {
    final state = controller.cover;
    if (state == ScenicCover.none) return;
    final progress = controller.coverProgress,
        w = size.width,
        h = size.height,
        opening = state == ScenicCover.opening;
    final kind = controller.transitionKind;
    var base = switch (kind) {
      'kiwi' || 'leaves' => const Color(0xff53684c),
      'sand' => const Color(0xffd5ad68),
      'wave' => const Color(0xff3c969b),
      'stars' => const Color(0xff303d68),
      'waterfall' => const Color(0xff8aafb4),
      'confetti' || 'light' => const Color(0xffcfa787),
      _ => const Color(0xffdedbc4),
    };
    if (kind == 'wave' && (state == ScenicCover.holding || opening)) {
      base = Color.lerp(
        base,
        const Color(0xffe6e2cd),
        opening ? 1 : (controller.coverSeconds / .6).clamp(0.0, 1.0),
      )!;
    }
    final edge = opening ? w * (1 - progress) : w * progress;
    // Full-coverage states draw an unconditional opaque rectangle. Decorative
    // sprites and brush edges can never expose the loading world underneath.
    c.save();
    c.clipRect(
      state == ScenicCover.holding
          ? Offset.zero & size
          : Rect.fromLTRB(opening ? edge : 0, 0, opening ? w : edge, h),
    );
    c.drawRect(Offset.zero & size, Paint()..color = base);
    for (var i = 0; i < 90; i++) {
      final xx = (i * 87.13 + time * 18) % (w + 140) - 70, yy = (i * 53.23) % h;
      c.drawLine(
        Offset(xx, yy),
        Offset(xx + 45 + i % 60, yy - 12),
        Paint()..color = Color.lerp(base, const Color(0xfff0dfb6), .18)!,
      );
    }
    if (kind == 'waterfall' || kind == 'mist' || kind == 'steam') {
      for (var i = 0; i < (reducedMotion ? 12 : 30); i++) {
        final x = (i * 89.0 + math.sin(time * .2 + i) * 18) % w;
        final y =
            (i * 43 + time * (kind == 'waterfall' ? 85 : -18)) % (h + 200) -
            100;
        c.drawLine(
          Offset(x, y),
          Offset(x + 8, y + 170),
          Paint()
            ..strokeWidth = kind == 'waterfall' ? 7 : 38
            ..strokeCap = StrokeCap.round
            ..color = const Color(0xfff0eddd).withValues(alpha: .24),
        );
      }
    }
    if (kind == 'stars') {
      for (var i = 0; i < (reducedMotion ? 35 : 100); i++) {
        c.drawCircle(
          Offset((i * 83.7) % w, (i * 61.3) % h),
          1 + i % 3.toDouble(),
          Paint()
            ..color = const Color(0xfff7e2af)
                .withValues(alpha: .45 + .3 * math.sin(time + i).abs()),
        );
      }
    }
    if (kind == 'confetti') {
      const colours = [Color(0xffe3aaa2), Color(0xffbdd2c0), Color(0xfff4dc8c)];
      for (var i = 0; i < (reducedMotion ? 25 : 70); i++) {
        c.drawRect(
          Rect.fromLTWH(
            (i * 97.0 + time * 22) % w,
            (i * 53.0 + time * 35) % h,
            5,
            13,
          ),
          Paint()..color = colours[i % 3],
        );
      }
    }
    if (kind == 'light') {
      for (var i = 1; i < 6; i++) {
        c.drawRect(
          Rect.fromLTWH(i * w / 6, 0, 6, h),
          Paint()..color = const Color(0xffefe0bd).withValues(alpha: .4),
        );
      }
    }
    if (kind == 'kiwi' || kind == 'leaves') {
      for (var i = 0; i < 12; i++) {
        prop(c, 'fern', i * w / 9 - 50, h + 30, 270);
      }
      for (var i = 0; i < 8; i++) {
        prop(
          c,
          'kiwi-${(time * 5 + i).floor() % 2}',
          (i * 170 + time * 90) % (w + 180) - 90,
          h - 45,
          90,
        );
      }
    }
    if (kind == 'wave') {
      for (var i = 0; i < 6; i++) {
        prop(
          c,
          'foam',
          i * w / 4 - 60 + math.sin(time + i) * 25,
          h * (.25 + (i % 3) * .3),
          w * .6,
        );
      }
    }
    if (kind == 'sand') {
      for (var i = 0; i < 150; i++) {
        final xx = (i * 91 + time * 180) % (w + 40),
            yy = (i * 43 + math.sin(time + i) * 12) % h;
        c.drawCircle(
          Offset(xx, yy),
          1 + i % 3.toDouble(),
          Paint()..color = const Color(0xfff0cf91),
        );
      }
    }
    c.restore();
    if (state != ScenicCover.holding) {
      for (var y = 0.0; y < h; y += 26) {
        c.drawOval(
          Rect.fromCenter(
            center: Offset(edge, y),
            width: reducedMotion ? 8 : 38 + 10 * math.sin(time + y),
            height: 40,
          ),
          Paint()..color = base,
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant ScenicScene old) =>
      old.controller != controller || old.reducedMotion != reducedMotion;
}
