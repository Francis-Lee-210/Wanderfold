import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_terrain.dart';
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

  // The complete painted composition fits the viewport. Actor and prop scale
  // use uniform logical units; support points follow the plate's vertical frame.
  Size page = const Size(1000, 562.5);
  String get zone => r.section.zone;
  double get progress => ((r.x - 112) / (r.width - 240)).clamp(0, 1);
  double sx(double x) => 55 + (x - 112) / (r.width - 240) * 890;
  double get base => switch (zone) {
    'forest' => page.height - 22,
    'geothermal' => page.height - 38,
    'napier' => page.height * .652,
    'queenstown' => page.height * .933,
    'milford' => page.height * .82,
    'street' => page.height * .95,
    'tower' => page.height * .84,
    'tekapo' => page.height - 24,
    'orchard' => page.height - 42,
    _ => page.height * .86,
  };
  String get plate => zone == 'street'
      ? 'view-street-calm'
      : zone == 'beach' && r.sequence == ScenicSequence.surf
      ? 'view-open-sea'
      : 'view-$zone';
  double get shotWeight {
    if (r.approachingMoment || !r.cinematic) return 0;
    final duration = r.momentDuration;
    return math.min(
      (r.momentSeconds / .8).clamp(0, 1),
      ((duration - r.momentSeconds) / .8).clamp(0, 1),
    );
  }

  @override
  void paint(Canvas c, Size size) {
    c.save();
    c.clipRect(Offset.zero & size);
    page = Size(1000, size.height * 1000 / size.width);
    c.scale(size.width / 1000);
    c.save();
    c.clipRect(Offset.zero & page);
    final zoom = reducedMotion
        ? 1.0
        : zone == 'milford'
        ? 1 +
              1.2 *
                  (1 -
                      (r.ride == ScenicRide.riding ? r.rideSeconds / 3 : 0)
                          .clamp(0.0, 1.0))
        : zone == 'geothermal' && r.cinematic && !r.approachingMoment
        ? 1 +
              .12 *
                  math.sin(
                    math.pi *
                        (r.momentSeconds / r.momentDuration).clamp(0.0, 1.0),
                  )
        : zone == 'napier'
        ? 1 + shotWeight * 1.6
        : r.sequence == ScenicSequence.aurora
        ? 1 + .16 * math.sin(math.pi * (r.momentSeconds / 3).clamp(0.0, 1.0))
        : 1.0;
    final focus = zone == 'milford'
        ? Offset(0, page.height)
        : Offset(
            r.sequence == ScenicSequence.aurora
                ? page.width * .5
                : sx(r.momentX(0)) + 58,
            base - 28,
          );
    c.translate(focus.dx * (1 - zoom), focus.dy * (1 - zoom));
    c.scale(zoom);
    _composition(c);
    c.restore();
    _curtain(c, page);
    c.restore();
  }

  void _paintedSequence(
    Canvas c,
    String name,
    double duration, {
    double? skyBottom,
  }) {
    final phase = (r.momentSeconds / duration * 3).clamp(0.0, 3.0);
    final frame = phase.floor();
    c.saveLayer(Offset.zero & page, Paint());
    final target = name == 'sky-fireworks'
        ? Rect.fromLTWH(
            page.width * .25,
            -page.height * .03,
            page.width * .74,
            page.height * .62,
          )
        : Offset.zero & page;
    final transparent = name == 'sky-fireworks';
    final blend = reducedMotion || frame == 3 ? 0.0 : phase - frame;
    sprite(c, '$name-$frame', target, opacity: transparent ? 1 - blend : 1);
    if (frame < 3 && !reducedMotion) {
      sprite(c, '$name-${frame + 1}', target, opacity: blend);
    }
    if (skyBottom != null && !transparent) {
      c.drawRect(
        Offset.zero & page,
        Paint()
          ..blendMode = BlendMode.dstIn
          ..shader = LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: const [
              Colors.white,
              Colors.white,
              Colors.transparent,
              Colors.transparent,
            ],
            stops: [
              0,
              skyBottom / page.height * .6,
              skyBottom / page.height,
              1,
            ],
          ).createShader(Offset.zero & page),
      );
    }
    c.restore();
  }

  void _composition(Canvas c) {
    final w = page.width, h = page.height;
    sprite(c, plate, Offset.zero & page);
    if (zone == 'forest') {
      // Preserve the complete plate while giving travel a visible distant drift.
      final inset = 16.0;
      sprite(c, plate, Rect.fromLTWH(inset * (1 - progress), 0, w - inset, h));
    }
    if (r.sequence == ScenicSequence.panorama && !r.approachingMoment) {
      final t = r.momentSeconds;
      final reveal = (t / 1.2).clamp(0.0, 1.0);
      final wide = ((t - 7) / 3).clamp(0.0, 1.0);
      final zoom = reducedMotion ? 1.0 : 1.65 - .65 * wide;
      final pan = reducedMotion ? .5 : ((t - 1.2) / 5.8).clamp(0.0, 1.0);
      sprite(
        c,
        'view-tower-outside',
        Rect.fromLTWH(
          -(w * zoom - w) * pan,
          -(h * zoom - h) * .38,
          w * zoom,
          h * zoom,
        ),
        opacity: reveal,
      );
      if (reveal >= 1) return;
    }
    if (r.sequence == ScenicSequence.meteor && !r.approachingMoment) {
      _paintedSequence(c, 'sky-meteor', 5, skyBottom: h * .27);
    }
    if (r.sequence == ScenicSequence.aurora && !r.approachingMoment) {
      _paintedSequence(c, 'sky-aurora', 8, skyBottom: h * .27);
    }
    if (r.sequence == ScenicSequence.fireworks) {
      _paintedSequence(c, 'sky-fireworks', 8, skyBottom: h * .63);
    }
    if (r.sequence == ScenicSequence.countdown && !r.approachingMoment) {
      final digit = (10 - r.momentSeconds.floor()).clamp(1, 10);
      // The countdown is fixed directly to the painted lower tower shaft.
      final panel = Rect.fromLTWH(w * .614, h * .593, w * .023, h * .074);
      c.drawRect(panel, Paint()..color = const Color(0xbb28306b));
      final text = TextPainter(
        text: TextSpan(
          text: '$digit',
          style: const TextStyle(
            color: Color(0xffffedd0),
            fontSize: 12,
            fontWeight: FontWeight.w700,
            shadows: [Shadow(color: Color(0xffef93f1), blurRadius: 5)],
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      text.paint(c, panel.center - Offset(text.width / 2, text.height / 2));
    }
    var feet = base;
    final px = sx(r.x);
    if (zone == 'forest' || zone == 'geothermal') {
      // One continuous strip spans the screen: no mismatched repeated joins.
      final path = zone == 'forest' ? 'paths-2' : 'paths-3';
      sprite(c, path, Rect.fromLTWH(-15, base - 4, w + 30, h - base + 5));
    }
    if (zone == 'dunes') {
      final descent =
          ((r.x - r.leftLanding) / (r.rightLanding - r.leftLanding - 25)).clamp(
            0.0,
            1.0,
          );
      final crest = h * (.36 + .70 * descent);
      final ridge = Path()
        ..moveTo(-20, h + 100)
        ..lineTo(-20, crest)
        ..cubicTo(w * .3, crest - 22, w * .65, crest + 22, w + 20, crest + 12)
        ..lineTo(w + 20, h + 100)
        ..close();
      c.save();
      c.clipPath(ridge);
      sprite(c, 'sand-ground', Rect.fromLTWH(-20, crest - 30, w + 40, h));
      c.restore();
      feet = math.min(crest + 7, h * .9);
    }
    if (zone == 'tekapo') {
      sprite(c, 'shingle-ground', Rect.fromLTWH(0, base - 2, w, 90));
      prop(c, 'telescope', sx(r.momentX(0)) + 28, base, 65);
      prop(c, 'church', w * .5, base + 1, 180);
    }
    if (zone == 'orchard') {
      c.save();
      c.translate(0, base - 480);
      c.clipRect(Rect.fromLTWH(0, 476, w, 110));
      c.scale(w / r.width, 1);
      GouacheTerrain(
        art,
        r.section.document,
        'orchard',
      ).paint(c, Rect.fromLTWH(0, 476, r.width, 110), flatOnly: true);
      c.restore();
      for (var i = 0; i < 4; i++) {
        final opacity = (1 - (r.touristProgress - i * .15) / .38).clamp(
          0.0,
          1.0,
        );
        if (opacity <= 0) continue;
        c.saveLayer(
          Offset.zero & page,
          Paint()..color = Colors.white.withValues(alpha: opacity),
        );
        prop(c, 'orchard-visitors-$i', 230 + i * 158, base, 32);
        c.restore();
      }
    }
    if (zone == 'geothermal') {
      prop(c, 'bench', sx(r.momentX(0)) + 65, base, 82);
      _steam(c, w, h, progress * 300, (_) => base);
    }
    if (zone == 'forest') {
      final growth = r.activeMoment != null && !r.approachingMoment
          ? (r.momentSeconds / 5).clamp(.1, 1.0)
          : r.momentBits > 0
          ? 1.0
          : .1;
      prop(c, 'seed', sx(r.momentX(0)) + 65, base, 60 + growth * 50);
    }
    if (zone == 'napier') {
      final f = r.sequence == ScenicSequence.moment && !r.approachingMoment
          ? (r.momentSeconds * 4).floor() % 4
          : 0;
      actor(c, 'napier-performance-${f * 3}', sx(r.momentX(0)) + 63, base, 48);
      actor(
        c,
        'napier-performance-${f * 3 + 1}',
        sx(r.momentX(0)) + 109,
        base,
        48,
      );
    }
    if (zone == 'queenstown') {
      final frame = (r.momentSeconds / 1.5).floor().clamp(0, 3);
      actor(c, 'lookout-queenstown-$frame', w * .545, h * .947, 82);
      return;
    }
    if (zone == 'beach') {
      if (r.sequence == ScenicSequence.surf) {
        final f = (r.momentSeconds * 5).floor() % 4;
        final bob = reducedMotion ? 0.0 : r.ridingBob;
        prop(c, 'surf-waves-$f', w * .43, h * .88 + bob, 430);
        actor(
          c,
          'ride-surf-${1 + (r.momentSeconds * 3).floor() % 3}',
          w * .56 + math.sin(r.momentSeconds * .8) * 35,
          h * .78 + bob,
          100,
        );
        return;
      }
      sprite(
        c,
        'paths-0',
        Rect.fromLTWH(-30, base - 4, sx(r.leftLanding) + 60, 42),
      );
      prop(c, 'bench', sx(r.rightLanding + 48) + 50, base, 90);
      if ([
        ScenicSequence.carry,
        ScenicSequence.boardReady,
        ScenicSequence.putDown,
      ].contains(r.sequence)) {
        final frame = r.sequence == ScenicSequence.carry
            ? (r.walkDistance / 20).floor() % 2
            : r.sequence == ScenicSequence.putDown
            ? 3
            : 2;
        actor(c, 'carry-surf-$frame', px, base, 76);
        _markers(c, base);
        return;
      }
      actor(
        c,
        'ride-surf-0',
        sx(r.momentBits > 0 ? r.rightLanding + 48 : r.leftLanding) + 35,
        base + 4,
        70,
      );
    }
    if (zone == 'milford') {
      sprite(
        c,
        'paths-1',
        Rect.fromLTWH(-25, base - 18, sx(r.leftLanding) + 30, 33),
      );
      prop(c, 'bench', 91, base - 14, 58);
      final boatX = r.ride == ScenicRide.riding
          ? 190 + (r.x - r.leftLanding) / (r.width - 180 - r.leftLanding) * 930
          : sx(r.leftLanding) + 39;
      final rowing = r.ride == ScenicRide.riding;
      actor(
        c,
        'ride-row-${rowing ? 1 + (r.walkDistance / 75).floor() % 3 : 0}',
        boatX,
        base + (reducedMotion ? 0 : r.ridingBob),
        50,
      );
      if (rowing) return;
      feet = base - 14;
    }
    if (zone == 'dunes' && r.ride != ScenicRide.riding) {
      final boardX = r.momentBits > 0 ? r.rightLanding : r.leftLanding;
      actor(c, 'ride-sand-0', sx(boardX), feet, 90);
    }
    if (zone == 'dunes' && r.ride == ScenicRide.riding) {
      actor(
        c,
        'ride-sand-${1 + (r.walkDistance / 45).floor() % 3}',
        px,
        feet,
        55,
        angle: .055,
      );
    } else {
      final outfit = zone == 'orchard' ? 'forest' : zone;
      final moving = r.world.player.velocityX.abs() > 8 && !r.cinematic;
      final walkingToMoment = r.approachingMoment || r.approachingRide;
      var name = (moving || walkingToMoment)
          ? 'walk-$outfit-${(r.walkDistance / 14).floor() % 6}'
          : 'hero-$outfit-0';
      if (zone == 'napier' &&
          r.sequence == ScenicSequence.moment &&
          !r.approachingMoment) {
        name =
            'napier-performance-${(r.momentSeconds * 4).floor() % 4 * 3 + 2}';
      }
      if (zone == 'geothermal' &&
          r.cinematic &&
          !r.approachingMoment &&
          r.momentSeconds > 6) {
        name = 'hero-geothermal-7';
      }
      actor(
        c,
        name,
        px,
        feet,
        zone == 'napier'
            ? 49
            : zone == 'milford'
            ? 48
            : zone == 'street'
            ? 92
            : 76,
        flip: (moving || walkingToMoment) && r.facing < 0,
      );
    }
    if (zone == 'forest') {
      for (var i = 0; i < 5; i++) {
        final fernX = i * 280 - 75 - progress * 85;
        // Preserve an unobstructed view of the original growing seedling.
        if ((fernX - (sx(r.momentX(0)) + 65)).abs() < 115) continue;
        prop(c, 'fern', fernX, h + 1, 85);
      }
      for (var i = 0; i < 2; i++) {
        prop(
          c,
          'kiwi-${(time * 5 + i).floor() % 2}',
          (220 + i * 145 + time * 22) % (w + 100) - 50,
          base + 4,
          36,
        );
      }
    }
    _markers(c, feet);
  }

  void _markers(Canvas c, double feet) {
    for (final anchor in r.interactionAnchors) {
      final anchorFeet = zone == 'dunes' && r.ride == ScenicRide.riding
          ? page.height * .9
          : feet;
      c.drawCircle(
        Offset(sx(anchor), anchorFeet - 92),
        5,
        Paint()..color = const Color(0xfff5db93),
      );
    }
  }

  void _steam(
    Canvas c,
    double w,
    double h,
    double camera,
    double Function(double) floor,
  ) {
    final clearing = r.cinematic
        ? r.momentSeconds / r.momentDuration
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
