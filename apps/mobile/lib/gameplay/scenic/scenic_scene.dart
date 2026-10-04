import 'dart:math' as math;

import '../easter_eggs/cameo.dart';
import '../easter_eggs/cameo_painter.dart';

import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_terrain.dart';
import 'scenic_controller.dart';
import 'scenic_fireworks.dart';
import 'scenic_run.dart';
import 'scenic_transition.dart';

/// Layered gouache composition. Landmark plates are never tiled; foreground
/// modules, actors, water, weather and the loading curtain move independently.
class ScenicScene extends CustomPainter {
  ScenicScene({
    required this.controller,
    this.reducedMotion = false,
    Listenable? repaint,
  }) : super(repaint: Listenable.merge([repaint, controller.assets]));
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
    final target = Offset.zero & page;
    final blend = reducedMotion || frame == 3 ? 0.0 : phase - frame;
    sprite(c, '$name-$frame', target);
    if (frame < 3 && !reducedMotion) {
      sprite(c, '$name-${frame + 1}', target, opacity: blend);
    }
    if (skyBottom != null) {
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
      // Switch to the traveller's first-person view on the same frame that
      // the exterior begins to appear, not after the crossfade has finished.
      return;
    }
    if (r.sequence == ScenicSequence.meteor && !r.approachingMoment) {
      _paintedSequence(c, 'sky-meteor', 5, skyBottom: h * .27);
    }
    if (r.sequence == ScenicSequence.aurora && !r.approachingMoment) {
      _paintedSequence(c, 'sky-aurora', 8, skyBottom: h * .27);
    }
    if (r.sequence == ScenicSequence.fireworks) {
      final frame = ScenicFireworks.frame(r.momentSeconds);
      sprite(c, frame.from, Offset.zero & page);
      sprite(c, frame.to, Offset.zero & page, opacity: frame.mix);
    }
    if (r.sequence == ScenicSequence.countdown && !r.approachingMoment) {
      sprite(
        c,
        ScenicFireworks.countdown[r.momentSeconds.floor().clamp(0, 2)],
        Offset.zero & page,
      );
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
      // Keep the source's 3:2 proportions. Mirror adjacent small tiles to join
      // matching edges rather than squeezing the whole image into a wide strip.
      const tileWidth = 144.0, tileHeight = 96.0;
      for (var i = 0; i * tileWidth < w; i++) {
        c.save();
        c.translate(i * tileWidth, base - 3);
        if (i.isOdd) {
          c.translate(tileWidth, 0);
          c.scale(-1, 1);
        }
        sprite(
          c,
          'shingle-ground',
          const Rect.fromLTWH(0, 0, tileWidth, tileHeight),
        );
        c.restore();
      }
      // Sink the measured alpha-bound feet/foundation slightly into the gravel.
      prop(c, 'telescope', sx(r.momentX(0)) + 28, base + 5, 65);
      prop(c, 'church', w * .5, base + 6, 180);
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
      for (final actor in r.cameos.walkers) {
        if (actor.exited) continue;
        paintCameo(
          c,
          art,
          actor.character,
          x: actor.x,
          feet: base,
          action: actor.greeting
              ? CameoAction.greet
              : r.cameos.waiting(actor)
              ? CameoAction.idle
              : CameoAction.walk,
          seconds: actor.greetingSeconds,
          distance: actor.distance,
          faceLeft: actor.greeting ? actor.x >= r.pageX : true,
          reducedMotion: reducedMotion,
        );
      }
      if (r.cameos.greeting case final host?) {
        final at = Offset(host.x, base - host.character.height - 25);
        final bubble = RRect.fromRectAndRadius(
          Rect.fromCenter(center: at, width: 43, height: 26),
          const Radius.circular(10),
        );
        c.drawRRect(bubble, Paint()..color = const Color(0xfff4e8cc));
        c.drawPath(
          Path()
            ..moveTo(at.dx - 5, at.dy + 11)
            ..lineTo(at.dx - 9, at.dy + 19)
            ..lineTo(at.dx + 4, at.dy + 12),
          Paint()..color = const Color(0xfff4e8cc),
        );
        final greeting = TextPainter(
          text: const TextSpan(
            text: 'Hi!',
            style: TextStyle(
              color: Color(0xff324b43),
              fontFamily: 'Roboto',
              fontSize: 16,
              fontWeight: FontWeight.w600,
            ),
          ),
          textDirection: TextDirection.ltr,
        )..layout();
        greeting.paint(c, at - Offset(greeting.width / 2, greeting.height / 2));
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
      final dockEdge = sx(r.leftLanding) + 8;
      final deckFeet = base - 7;
      sprite(c, 'paths-1', Rect.fromLTWH(-25, base - 18, dockEdge + 25, 33));
      prop(c, 'bench', 91, deckFeet, 58);
      // One shared mooring position avoids the old jump on boarding. The stern
      // overlaps the pier edge slightly, while the hull sits below deck level.
      final mooredX = dockEdge + 38;
      final rowing = r.ride == ScenicRide.riding;
      final boatX =
          mooredX +
          (rowing
              ? (r.x - r.leftLanding) /
                    (r.width - 180 - r.leftLanding) *
                    (1120 - mooredX)
              : 0);
      final waterline = base + 7 + (reducedMotion ? 0 : r.ridingBob * .35);
      c.drawOval(
        Rect.fromCenter(
          center: Offset(boatX, waterline - 1),
          width: 83,
          height: 5,
        ),
        Paint()..color = const Color(0x5534575d),
      );
      actor(
        c,
        'ride-row-${rowing ? 1 + (r.walkDistance / 75).floor() % 3 : 0}',
        boatX,
        waterline,
        50,
      );
      // The existing painted water occludes the very bottom of the hull.
      c.save();
      c.clipRect(Rect.fromLTWH(boatX - 44, waterline - 1, 88, 9));
      sprite(c, plate, Offset.zero & page);
      c.restore();
      if (rowing) return;
      feet = deckFeet;
    }
    if (zone == 'dunes' && r.ride != ScenicRide.riding) {
      final boardX = r.momentBits > 0 ? r.rightLanding : r.leftLanding;
      actor(c, 'ride-sand-0', sx(boardX), feet, 55, angle: .055);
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
          ? 'walk-$outfit-${(r.walkDistance / 24).floor() % 6}'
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
        final fernX = i * 280.0 - 75;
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

  Color get markerColor => switch (zone) {
    'dunes' => const Color(0xff174d63),
    'beach' || 'napier' => const Color(0xff25466d),
    'geothermal' => const Color(0xff6a3068),
    'forest' || 'street' => const Color(0xffbdf5df),
    'tekapo' => const Color(0xffc9f3ff),
    _ => const Color(0xffffedc0),
  };

  void _markers(Canvas c, double feet) {
    for (final anchor in r.interactionAnchors) {
      final anchorFeet = zone == 'dunes' && r.ride == ScenicRide.riding
          ? page.height * .9
          : feet;
      final centre = Offset(sx(anchor), anchorFeet - 92);
      // Paired dark/light edges keep the scene-specific dot legible where a
      // painted background contains both bright highlights and deep shadows.
      c.drawCircle(centre, 7, Paint()..color = const Color(0xff172d38));
      c.drawCircle(centre, 5.8, Paint()..color = const Color(0xfff6f0df));
      c.drawCircle(centre, 4.5, Paint()..color = markerColor);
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
    final p = controller.coverProgress;
    final opening = state == ScenicCover.opening;
    final phase = switch (state) {
      ScenicCover.closing => 0.0,
      ScenicCover.holding => ScenicTransition.displayPhase(
        controller.coverSeconds,
      ),
      ScenicCover.opening => 3.0,
      ScenicCover.none => 0.0,
    };
    c.save();
    if (state != ScenicCover.holding && p < 1) {
      final edge = size.width * (opening ? 1 - p : p);
      final bend = reducedMotion ? 0.0 : 36 * math.sin(math.pi * p);
      // Only the clipping boundary is geometric; all visible pigment, birds,
      // foam and motion keyframes belong to the independent painted images.
      final clip = Path()
        ..moveTo(opening ? size.width : 0, 0)
        ..lineTo(edge, 0)
        ..cubicTo(
          edge + bend,
          size.height * .3,
          edge - bend,
          size.height * .7,
          edge,
          size.height,
        )
        ..lineTo(opening ? size.width : 0, size.height)
        ..close();
      c.clipPath(clip);
    }
    final frame = phase.floor().clamp(0, 3);
    final name = 'transition-${controller.transitionKind}';
    _curtainFrame(c, '$name-$frame', size);
    if (frame < 3) {
      _curtainFrame(c, '$name-${frame + 1}', size, opacity: phase - frame);
    }
    c.restore();
  }

  void _curtainFrame(Canvas c, String name, Size size, {double opacity = 1}) {
    if (opacity <= 0) return;
    final source = art.source(name).size;
    final fit = applyBoxFit(BoxFit.contain, source, size);
    final target = Alignment.center.inscribe(
      fit.destination,
      Offset.zero & size,
    );
    c.saveLayer(
      Offset.zero & size,
      Paint()..color = Colors.white.withValues(alpha: opacity),
    );
    // Phone frames nearly fill the viewport. Other ratios retain the complete
    // undistorted painting, with a soft painted surround instead of black bars.
    final surround = applyBoxFit(BoxFit.cover, source, size);
    final scale = surround.destination.width / surround.source.width;
    final backdrop = Alignment.center.inscribe(
      source * scale,
      Offset.zero & size,
    );
    sprite(c, name, backdrop);
    if ((size.aspectRatio - source.aspectRatio).abs() > .03) {
      c.saveLayer(
        Offset.zero & size,
        Paint()..imageFilter = ui.ImageFilter.blur(sigmaX: 18, sigmaY: 18),
      );
      sprite(
        c,
        name,
        Alignment.center.inscribe(source * (scale * 1.1), Offset.zero & size),
      );
      c.restore();
    }
    sprite(c, name, target);
    c.restore();
  }

  @override
  bool shouldRepaint(covariant ScenicScene old) =>
      old.controller != controller || old.reducedMotion != reducedMotion;
}
