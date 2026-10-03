import 'dart:math' as math;

import '../easter_eggs/cameo.dart';
import '../easter_eggs/cameo_painter.dart';
import '../easter_eggs/banquet_motion.dart';

import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import '../paint_wind_particles.dart';
import '../glowworm/terrain_layout.dart';

import '../../levels/component_catalogue.dart';
import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_terrain.dart';
import '../glowworm/gouache_prism_bridge.dart';
import '../world/flame_mechanics.dart';
import '../alpine/alpine_mechanics.dart';
import '../world/level_simulation.dart';
import 'round_door_run.dart';

/// Painting consumes the same geometry/hazard views used by simulation.
/// Source PNGs stay intact; logical frames share measured feet and pivots.
class RoundDoorScene extends CustomPainter {
  RoundDoorScene({
    required this.assets,
    required this.run,
    this.reducedMotion = false,
    super.repaint,
  });
  final GouacheAssets assets;
  final RoundDoorRun run;
  final bool reducedMotion;
  LevelSimulation get world => run.world;
  bool get pastoral =>
      ['village', 'threshold', 'feast'].contains(run.section.zone);
  double get time => run.elapsedSeconds;
  void sprite(Canvas c, String name, Rect target, {double opacity = 1}) =>
      assets.draw(
        c,
        name,
        target,
        opacity: opacity,
        filterQuality: FilterQuality.high,
      );
  void actor(
    Canvas c,
    String name,
    double x,
    double feet,
    double height, {
    bool flip = false,
    double opacity = 1,
  }) {
    final a = assets.manifest['anchors'][name] as Map?,
        src = assets.source(name);
    final scale = height / (a?['height'] as num? ?? src.height);
    final pivot = (a?['pivot'] as num? ?? src.width / 2).toDouble();
    final baseline = (a?['feet'] as num? ?? src.height).toDouble();
    c.save();
    c.translate(x, feet);
    if (flip) c.scale(-1, 1);
    sprite(
      c,
      name,
      Rect.fromLTWH(
        -pivot * scale,
        -baseline * scale,
        src.width * scale,
        src.height * scale,
      ),
      opacity: opacity,
    );
    c.restore();
  }

  static String caption(RoundDoorRun r) {
    final t = r.sceneSeconds;
    return switch (r.section.zone) {
      'threshold' =>
        t < 4
            ? 'Orren: A traveller! There is still time.'
            : t < 8
            ? 'Brin and Tavi need a safe passage. Will you help?'
            : t < 11
            ? 'A little shelter for a difficult road.'
            : t < 15
            ? 'A cloak for courage, and a friend at the far door.'
            : 'Beyond this round door lies the Cinder Reach. Go carefully.',
      'companions' =>
        t < 3
            ? 'Tavi: The bridge is shut. We are safe.'
            : t < 8
            ? 'Brin: You waited for both of us. Thank you.'
            : 'Brin: Thank you. May your road lead safely home.',
      _ =>
        t < 5
            ? 'Home again, beneath the lanterns.'
            : t < 11
            ? 'A place at the table, and something warm to eat.'
            : t < 17
            ? 'To kindness on unfamiliar roads.'
            : t < 22
            ? 'Orren: There is one more thing.'
            : t < 26
            ? 'A brush to carry a little of this wonder with you.'
            : 'A magic gouache paintbrush — for the next journey.',
    };
  }

  @override
  void paint(Canvas c, Size size) {
    final t = run.sceneSeconds;
    final sceneWeight = !run.cinematic
        ? 0.0
        : reducedMotion
        ? 1.0
        : math.min(
            (t / 1.2).clamp(0.0, 1.0),
            ((run.sceneDuration - t) / 1.2).clamp(0.0, 1.0),
          );
    final giftCloseup = run.section.zone == 'feast' && t >= 22;
    final zoom =
        1 +
        sceneWeight *
            (giftCloseup
                ? 1.5
                : run.section.zone == 'feast'
                ? .28
                : 1.3);
    final scale = math.max(size.width / 960, size.height / 576) * zoom;
    final width = size.width / scale, height = size.height / scale;
    final sceneFocus = run.section.zone == 'companions'
        ? run.sceneAnchor + 98
        : run.section.zone == 'feast'
        ? (giftCloseup ? 645.0 : 465.0)
        : 420.0;
    final x =
        (run.cinematic ? sceneFocus - width * .5 : world.player.x - width * .42)
            .clamp(0.0, math.max(0.0, world.geometry.width - width))
            .toDouble();
    final y = (480 - height * (run.cinematic ? .83 : .73))
        .clamp(0.0, math.max(0.0, 576 - height))
        .toDouble();
    final view = Rect.fromLTWH(x, y, width, height);
    c.save();
    c.clipRect(Offset.zero & size);
    c.scale(scale);
    if (pastoral) {
      sprite(
        c,
        run.section.zone == 'feast' ? 'village-night' : 'village-day',
        Rect.fromLTWH(
          -x / world.geometry.width * 180,
          -y - 25,
          math.max(1024, width + 180),
          535,
        ),
      );
    } else {
      sprite(
        c,
        'cinder-distance',
        Rect.fromLTWH(
          -x / world.geometry.width * 180,
          -12,
          width + 180,
          math.max(height, 570),
        ),
      );
      if (!reducedMotion) {
        for (var i = 0; i < 24; i++) {
          final px = (i * 83.7 + time * 7) % width,
              py = (i * 43.2 + time * 12) % height;
          c.drawCircle(
            Offset(px, py),
            i % 3 == 0 ? 1.3 : .7,
            Paint()..color = const Color(0x448b8191),
          );
        }
      }
    }
    c.translate(-x, -y);
    _orchardWater(c, view);
    _orchardBanks(c, view);
    GouacheTerrain(
      assets,
      run.section.document,
      pastoral ? 'grass-earth' : 'ash-basalt',
    ).paint(c, view);
    if (run.section.zone == 'feast') {
      // One world-space facade: its porch feet meet the terrain at y=480.
      // Recessed doorway and lantern ropes share this same transform.
      sprite(c, 'feast-cottage', const Rect.fromLTWH(140, -2, 860.16, 573.44));
    }
    _village(c);
    _volcanicCourse(c);
    _mechanisms(c, view);
    _rescueMachinery(c);
    if (run.section.zone == 'ash') {
      sprite(c, 'door-open', const Rect.fromLTWH(36, 354, 125, 126));
    }
    if (run.section.zone == 'return') {
      final goal = world.geometry.goal;
      final source = assets.source('obsidian-portal');
      const width = 200.0;
      final height = width * source.height / source.width;
      sprite(
        c,
        'obsidian-portal',
        Rect.fromLTWH(
          (goal.left + goal.right - width) / 2,
          goal.bottom - height,
          width,
          height,
        ),
      );
    }
    if (run.section.zone == 'threshold') {
      c.save();
      c.clipRect(const Rect.fromLTWH(736, 0, 800, 416));
      final mound = assets.source('threshold-mound');
      const moundWidth = 720.0;
      final moundHeight = moundWidth * mound.height / mound.width;
      sprite(
        c,
        'threshold-mound',
        Rect.fromLTWH(576, 416 - moundHeight, moundWidth, moundHeight),
      );
      c.restore();
      sprite(c, 'door-closed', const Rect.fromLTWH(864, 258, 145, 158));
      if (run.sceneDone || run.sceneSeconds >= 15) {
        sprite(
          c,
          'door-open',
          const Rect.fromLTWH(864, 258, 145, 158),
          opacity: run.sceneDone
              ? 1
              : ((run.sceneSeconds - 15) / 2).clamp(0.0, 1.0),
        );
      }
      _wizard(c);
    }
    if (run.section.zone == 'companions') _companions(c);
    if (run.section.zone == 'feast') _feast(c);
    // The pursuer is introduced in the friends' encounter, never here.
    if (run.section.zone == 'companions') {
      final g = run.pursuit;
      final pose = !g.active || g.seconds < 1.4
          ? 'watch'
          : g.waiting
          ? 'stop'
          : g.leaping
          ? 'leap'
          : 'run-${(g.x / 22).floor() % 2}';
      actor(
        c,
        'beast-$pose',
        g.x,
        g.feet,
        42,
        flip: pose == 'stop' ? g.facing > 0 : g.facing < 0,
      );
    }
    if (!run.cinematic) {
      _hero(
        c,
        world.player.x,
        world.player.y + 14 + (run.section.zone == 'feast' ? 10 : 0),
      );
    } else if (run.section.zone == 'threshold') {
      _cloakScene(c);
    } else if (run.section.zone == 'companions') {
      final u = (run.sceneSeconds / 1.8).clamp(0.0, 1.0);
      _hero(
        c,
        run.player.x + (run.sceneAnchor + 35 - run.player.x) * u,
        480,
        idle: u == 1,
        pose: u < 1 ? 'walk-${(run.sceneSeconds * 6).floor() % 4}' : null,
        facing: u < 1 ? (run.sceneAnchor + 35 - run.player.x).sign : 1,
      );
    }
    _flames(c, view);
    _rockfalls(c);
    c.restore();
  }

  void _hero(
    Canvas c,
    double x,
    double feet, {
    bool idle = false,
    String? pose,
    double? facing,
  }) {
    final p = world.player;
    final gait =
        pose ??
        (run.glide.active
            ? (run.glide.flightTicks < 16
                  ? 'unfold'
                  : run.glide.inThermal
                  ? 'thermal'
                  : 'glide')
            : idle
            ? 'idle'
            : !p.grounded
            ? (p.velocityY < 0 ? 'jump' : 'fall')
            : p.velocityX.abs() > 8
            ? 'walk-${(run.walkDistance / 14).floor() % 4}'
            : 'idle');
    final direction = facing ?? run.facing;
    final carryingBrush = run.hasBrush && run.section.zone == 'feast';
    actor(
      c,
      carryingBrush
          ? (gait == 'idle' ? 'brush-raise-3' : 'hero-brush-$gait')
          : 'hero-${run.hasCloak ? 'cloak' : 'bare'}-$gait',
      x,
      feet,
      52,
      flip: direction < 0,
    );
  }

  void _label(Canvas c, String text, Offset at) {
    final p = TextPainter(
      text: TextSpan(
        text: text,
        style: const TextStyle(
          fontSize: 11,
          fontFamily: 'Roboto',
          color: Color(0xffffe3a5),
          shadows: [Shadow(color: Color(0xff24232b), blurRadius: 4)],
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout(maxWidth: 230);
    p.paint(c, at);
  }

  void _orchardBanks(Canvas c, Rect view) {
    if (run.section.zone != 'village') return;
    final terrain = GouacheTerrain(assets, run.section.document, 'grass-earth');
    final terraces = TerrainLayout.of(run.section.document).edges
        .where((e) => e.ledge && e.start.dy == 416);
    // Raised rear terraces meet the ground; deliveries use the foreground lane.
    // Reuse the exact world-aligned soil, rock and grass of the main terrain.
    for (final e in terraces) {
      final face = Rect.fromLTRB(e.start.dx, e.start.dy, e.end.dx, 480);
      if (!face.overlaps(view)) continue;
      c.save();
      c.clipRect(face);
      terrain.paintFill(c, face);
      c.restore();
    }
    terrain.paint(
      c,
      view,
      surfacesOnly: true,
      surfaceDepth: 64,
      edges: terraces,
    );
  }

  void _orchardWater(Canvas c, Rect view) {
    final id = run.section.course.watermill;
    if (id == null) return;
    final mill = world.mechanisms!.view(id).bounds;
    // Terrain masks the stream into the authored ditches. The controlled mill
    // basin is excluded so its water can still rise and fall with the float.
    for (final span in [(0.0, mill.left), (mill.right, world.geometry.width)]) {
      final left = math.max(span.$1, view.left),
          right = math.min(span.$2, view.right);
      if (right > left) {
        _water(c, Rect.fromLTRB(left, 502, right, world.geometry.height));
      }
    }
  }

  void _water(Canvas c, Rect bounds) {
    final motion = reducedMotion ? 0.0 : time;
    // Crests stay below the nominal level, including the mill's bank-height
    // ceiling. World-space phases keep the stream stable while the camera pans.
    double surface(double x) =>
        bounds.top +
        3 +
        2 * math.sin(x * .072 - motion * 2.2) +
        math.sin(x * .163 - motion * 3.5);
    final edge = Path()..moveTo(bounds.left, surface(bounds.left));
    for (var x = bounds.left + 3; x < bounds.right; x += 3) {
      edge.lineTo(x, surface(x));
    }
    edge.lineTo(bounds.right, surface(bounds.right));
    final fill = Path.from(edge)
      ..lineTo(bounds.right, bounds.bottom)
      ..lineTo(bounds.left, bounds.bottom)
      ..close();
    c.save();
    c.clipPath(fill);
    // Adjacent mirrored copies meet on the same painted edge; a two-tile
    // period loops the current without a visible reset or a texture seam.
    const width = 600.0;
    final drift = (motion * 18) % (width * 2);
    for (
      var col = ((bounds.left - drift) / width).floor();
      col * width + drift < bounds.right;
      col++
    ) {
      final x = col * width + drift;
      c.save();
      c.translate(x + (col.isOdd ? width : 0), bounds.top - 8);
      c.scale(col.isOdd ? -1 : 1, 1);
      sprite(c, 'water-face', const Rect.fromLTWH(0, 0, width, width / 3));
      c.restore();
    }
    for (
      var i = ((bounds.left - motion * 25) / 64).floor();
      i * 64 + motion * 25 < bounds.right;
      i++
    ) {
      final x = i * 64 + motion * 25, y = bounds.top + 12 + (i % 3) * 10;
      c.drawPath(
        Path()
          ..moveTo(x, y)
          ..quadraticBezierTo(x + 9, y - 1.5, x + 22, y + .5),
        Paint()
          ..color = const Color(0x66d1e7d1)
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..strokeWidth = 1.1,
      );
    }
    c.restore();
    c.drawPath(
      edge,
      Paint()
        ..color = const Color(0x99c6dfd2)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.3,
    );
  }

  void _village(Canvas c) {
    final id = run.section.course.watermill;
    if (id == null) return;
    final state = world.mechanisms!.view(id), b = state.bounds;
    final water = b.top;
    _water(c, Rect.fromLTRB(b.left, water, b.right, 576));
    sprite(c, 'waterwheel', const Rect.fromLTWH(230, 366, 82, 114));
    sprite(c, 'sluice', const Rect.fromLTWH(309, 417, 56, 63));
    c.drawLine(
      const Offset(347, 454),
      Offset(b.left + 10, water),
      Paint()
        ..color = const Color(0xffbc9461)
        ..strokeWidth = 2,
    );
    sprite(
      c,
      'float-deck',
      Rect.fromLTWH(b.left, b.top - 14, b.right - b.left, 27),
    );
    // The moving sluice leaf follows the same normalized water height.
    final rise = (512 - b.top) / 32;
    c.drawRect(
      const Rect.fromLTWH(323, 446, 23, 24),
      Paint()..color = const Color(0xff273c32),
    );
    c.save();
    c.clipRect(const Rect.fromLTWH(322, 435, 25, 35));
    sprite(c, 'float-deck', Rect.fromLTWH(322, 445 - rise * 15, 25, 24));
    c.restore();
    _label(c, 'WATER LEVEL', const Offset(286, 399));
    // Storage-cellar mouths explain where the repeated deliveries enter/leave.
    for (final route in run.section.course.deliveries) {
      for (final x in [route.left, route.right]) {
        sprite(
          c,
          'orchard-cellar',
          Rect.fromLTWH(x - 60, route.feet - 78, 120, 78),
        );
      }
      _label(
        c,
        route.kind == 'barrel' ? 'APPLE CELLAR' : 'DELIVERY LANE',
        Offset(route.right - 50, route.feet - 84),
      );
    }
    for (final d in run.encounters.deliveries) {
      final b = d.bounds;
      if (d.route.kind == 'barrel') {
        c.save();
        c.translate((b.left + b.right) / 2, (b.top + b.bottom) / 2);
        c.rotate(d.rolling);
        sprite(c, 'apple-barrel', Rect.fromLTWH(-14, -14, 28, 28));
        c.restore();
      } else {
        sprite(
          c,
          'apple-cart',
          Rect.fromLTRB(b.left, b.top, b.right, b.bottom),
        );
      }
    }
  }

  void _volcanicCourse(Canvas c) {
    for (final thermal in run.section.course.thermals) {
      final area = Rect.fromLTRB(thermal.left, thermal.top, thermal.right, 480);
      c.save();
      c.clipRect(area);
      paintWindParticles(
        c,
        area,
        time: time,
        reducedMotion: reducedMotion,
        upward: true,
      );
      c.restore();
      _label(c, 'HOLD JUMP · RISING WIND', Offset(thermal.left - 10, 410));
    }
    final pressure = run.section.course.pressure;
    if (pressure != null) {
      final center = (pressure.plate.left + pressure.plate.right) / 2;
      final sealed = world.flames!.isSealed(pressure.sealed);
      final vents = world.flames!.entities
          .where((e) => e.id == pressure.sealed || e.id == pressure.redirected)
          .toList();
      final pipe = Path()
        ..moveTo(center, 476)
        ..lineTo(center, 489);
      for (final vent in vents) {
        final x = (vent.x + vent.width / 2) * 32;
        pipe.lineTo(x, 489);
        pipe.lineTo(x, 478);
        pipe.moveTo(x, 489);
      }
      c.drawPath(
        pipe,
        Paint()
          ..color = const Color(0xff594743)
          ..strokeWidth = 8
          ..style = PaintingStyle.stroke,
      );
      c.drawPath(
        pipe,
        Paint()
          ..color = sealed ? const Color(0xffe4a364) : const Color(0xffa28365)
          ..strokeWidth = 3
          ..style = PaintingStyle.stroke,
      );
      _pressurePlate(
        c,
        center,
        width: pressure.plate.right - pressure.plate.left,
        pressed: sealed,
      );
      _label(
        c,
        sealed ? 'SEALED → WATCH THE NEXT VENT' : 'PRESSURE PLATE',
        Offset(center - 55, 431),
      );
    }
    final lava = run.encounters.tideBounds;
    if (lava != null) {
      final rect = Rect.fromLTRB(lava.left, lava.top, lava.right, lava.bottom);
      final edge = Path()..moveTo(lava.left, lava.bottom);
      for (final surface in run.encounters.tideSurface) {
        edge.lineTo(surface.left, surface.top);
        edge.lineTo(surface.right, surface.top);
      }
      edge
        ..lineTo(lava.right, lava.bottom)
        ..close();
      c.save();
      c.clipPath(edge);
      _fluid(c, 'lava-face', rect);
      c.restore();
      _label(
        c,
        run.encounters.tideWarning
            ? 'LAVA RISING · KEEP MOVING'
            : run.encounters.tideHigh
            ? 'FLOODED · WAIT ON THE BANK'
            : 'LOW TIDE · CROSS ALL THREE',
        Offset(lava.left - 100, 371),
      );
    }
  }

  void _fluid(Canvas c, String name, Rect bounds) {
    // Painted source pixels are unchanged; only the surface transform moves.
    final width = math.max(600.0, bounds.width + 96);
    final drift = reducedMotion ? 24.0 : 24 + 18 * math.sin(time * .6);
    c.save();
    c.clipRect(bounds);
    sprite(
      c,
      name,
      Rect.fromLTWH(bounds.left - drift, bounds.top, width, width / 3),
    );
    c.restore();
  }

  void _rockfalls(Canvas c) {
    for (final h in world.alpine?.hazards ?? <AlpineHazardView>[]) {
      final e = h.entity,
          x = (e.x + e.width / 2) * 32,
          feet = (e.y + e.height) * 32.0;
      if (h.phase == AlpineHazardPhase.warning ||
          h.phase == AlpineHazardPhase.falling) {
        c.drawOval(
          Rect.fromCenter(center: Offset(x, feet - 2), width: 42, height: 7),
          Paint()..color = const Color(0x88edb77e),
        );
      }
      if (h.phase == AlpineHazardPhase.warning) {
        c.drawOval(
          Rect.fromCenter(center: Offset(x, feet - 2), width: 42, height: 7),
          Paint()..color = const Color(0x88edb77e),
        );
        _label(c, 'FALLING ROCK', Offset(x - 42, feet - 41));
        for (var i = 0; i < 7; i++) {
          final u = reducedMotion ? i / 7 : (time + i / 7) % 1;
          c.drawCircle(
            Offset(x + math.sin(i * 3) * 13, e.y * 32 + u * 64),
            1.8,
            Paint()..color = const Color(0xffc5b7a4),
          );
        }
      }
      if (h.front case final b?) {
        sprite(
          c,
          'basalt-rock',
          Rect.fromLTRB(b.left, b.top, b.right, b.bottom),
        );
      }
    }
  }

  void _mechanisms(Canvas c, Rect view) {
    for (final e in run.section.document.entities) {
      final b = Rect.fromLTWH(
        e.x * 32.0,
        e.y * 32.0,
        e.width * 32.0,
        e.height * 32.0,
      );
      if (!b.inflate(220).overlaps(view)) continue;
      final state = world.mechanisms!.view(e.id);
      switch (e.kind) {
        case ComponentKind.spikeUp:
          final source = assets.source('volcanic-spikes');
          final width = b.height * source.width / source.height;
          sprite(
            c,
            'volcanic-spikes',
            Rect.fromLTWH(b.center.dx - width / 2, b.top, width, b.height),
          );
        case ComponentKind.gate:
          sprite(
            c,
            'gate-frame',
            Rect.fromLTWH(b.center.dx - 48, b.bottom - 150, 96, 150),
          );
          if (!state.active) {
            sprite(
              c,
              'gate-leaf',
              Rect.fromLTWH(b.left - 3, b.top - 4, b.width + 6, b.height + 4),
            );
          }
        case ComponentKind.foldingBridge:
          c.save();
          c.translate(b.left, b.top);
          c.rotate(-(1 - state.foldProgress) * math.pi / 2);
          sprite(c, 'bridge', Rect.fromLTWH(0, -3, b.width, 34));
          c.restore();
        case ComponentKind.prismBridge:
          paintGouachePrismBridge(
            c,
            state,
            sprite: (id, r) => sprite(c, id, r),
            label: (text, at) => _label(c, text, at),
          );
        case ComponentKind.crumblingLedge:
          final crack = world.cavern?.crackFraction(e) ?? 0;
          if (crack < 1) {
            final frame = (crack * 6).floor().clamp(0, 5);
            final factor = b.width / 512;
            sprite(
              c,
              'crumble-$frame',
              Rect.fromLTWH(b.left, b.top - 30 * factor, b.width, 370 * factor),
            );
          }
        case ComponentKind.checkpoint:
          // The feast handoff is an internal story save. A lamp here would
          // sit directly behind the raised brush and obscure the gift.
          if (run.section.zone == 'feast' &&
              e.x * 32 + 16 == run.afterSceneAnchor) {
            break;
          }
          final checkpoints = run.section.document.entities
              .where((entity) => entity.kind == ComponentKind.checkpoint)
              .toList();
          final lit = world.isCheckpointVisited(checkpoints.indexOf(e));
          c.drawOval(
            Rect.fromCenter(
              center: Offset(b.center.dx, b.bottom),
              width: 30,
              height: 7,
            ),
            Paint()
              ..color = lit ? const Color(0xaaeed89c) : const Color(0x6659544a),
          );
          sprite(
            c,
            'checkpoint-lamp',
            Rect.fromLTWH(b.left, b.bottom - 50, 31, 50),
            opacity: lit ? 1 : .5,
          );
        case ComponentKind.goal:
          if (!['threshold', 'return', 'feast'].contains(run.section.zone)) {
            sprite(
              c,
              pastoral ? 'orchard-exit' : 'trail-exit',
              Rect.fromLTWH(b.center.dx - 44, b.bottom - 87, 96, 87),
            );
          }
        default:
          break;
      }
      if (e.activation case final mark?) {
        if (e.kind == ComponentKind.foldingBridge) {
          final station = Offset(
            (mark.x + .5) * 32,
            (mark.y + mark.height) * 32.0,
          );
          c.drawLine(
            station.translate(12, -7),
            Offset(b.left, b.top + 5),
            Paint()
              ..color = const Color(0xffb69166)
              ..strokeWidth = 2,
          );
          sprite(
            c,
            'bridge-control',
            Rect.fromLTWH(station.dx - 17, station.dy - 45, 38, 45),
          );
          c.drawCircle(
            Offset(b.left + 3, b.top + 7),
            7,
            Paint()..color = const Color(0xff9f805c),
          );
        }
        c.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromLTWH(
              mark.x * 32.0,
              (mark.y + mark.height) * 32.0 - 4,
              mark.width * 32.0,
              4,
            ),
            const Radius.circular(2),
          ),
          Paint()
            ..color = state.active
                ? const Color(0xffb9d5ad)
                : const Color(0xfff6c76e),
        );
      }
    }
  }

  // Both pressure transfer and companion counterweights use the same device.
  // Its small tread lip sits above the walk surface; its base is recessed into
  // the ground face. Keep the source aspect ratio and the full pressed state.
  void _pressurePlate(
    Canvas c,
    double center, {
    required double width,
    required bool pressed,
  }) {
    final name = 'pressure-plate-${pressed ? 'pressed' : 'idle'}';
    final source = assets.source(name);
    final height = width * source.height / source.width;
    final base = 480 + 26 * width / 124;
    sprite(
      c,
      name,
      Rect.fromLTWH(center - width / 2, base - height, width, height),
    );
  }

  void _rescueMachinery(Canvas c) {
    final rescue = run.rescue;
    if (rescue == null) return;
    final course = rescue.course, m = world.mechanisms!;
    for (var i = 0; i < 2; i++) {
      final x = course.plates[i],
          occupied = (rescue.friends[i].x - x).abs() < 1;
      _pressurePlate(c, x, width: 42, pressed: occupied);
      final wire = Path()
        ..moveTo(x, 480)
        ..lineTo(x, 491)
        ..lineTo(535, 491)
        ..lineTo(535, 468);
      c.drawPath(
        wire,
        Paint()
          ..color = occupied ? const Color(0xffe2b576) : const Color(0xff716059)
          ..strokeWidth = 2
          ..style = PaintingStyle.stroke,
      );
    }
    if (!run.cinematic) {
      _label(
        c,
        m.view(course.coopBridge).active
            ? 'COUNTERWEIGHTS LOCKED'
            : 'TWO FRIENDS · ONE CRANK',
        const Offset(396, 397),
      );
    }
    final far = course.farCheckpoint, bridge = m.view(course.rescueBridge);
    sprite(c, 'bridge-control', Rect.fromLTWH(far - 19, 435, 38, 45));
    c.drawLine(
      Offset(bridge.bounds.right, 486),
      Offset(far, 473),
      Paint()
        ..color = const Color(0xffbb9567)
        ..strokeWidth = 2,
    );
    if (!run.cinematic) {
      _label(
        c,
        rescue.closed
            ? 'CROSSING SECURED'
            : rescue.reverseReady
            ? 'TILT LEFT · RAISE BRIDGE'
            : 'HOLD LEVEL · READY THE CRANK',
        Offset(far - 52, 414),
      );
    }
    if (rescue.atFarControl(world) && !rescue.closed && !run.cinematic) {
      final progress = rescue.reverseReady
          ? rescue.reverseTicks / 30
          : rescue.neutralTicks / 22;
      final bar = Rect.fromLTWH(far - 48, 430, 96, 3);
      c.drawRect(bar, Paint()..color = const Color(0xff534d4a));
      c.drawRect(
        Rect.fromLTWH(
          bar.left,
          bar.top,
          bar.width * progress.clamp(0.0, 1.0),
          bar.height,
        ),
        Paint()..color = const Color(0xffeac077),
      );
    }
    if (rescue.fireStarted && !rescue.closed) {
      final phase = world.flames!.views
          .firstWhere((v) => v.entity.id == course.protectionVent)
          .phase;
      final holding = phase == FlamePhase.warning || phase == FlamePhase.active;
      _label(
        c,
        !holding
            ? 'FIRE FADES · KEEP MOVING'
            : bridge.active
            ? 'GROUND FIRE · CROSS TOGETHER'
            : 'FIRE HOLDS · LOWER BRIDGE',
        Offset(run.rescue!.course.fireShelf.left - 20, 314),
      );
    }
    for (var i = 0; i < course.echoes.length; i++) {
      final x = course.echoes[i];
      if (rescue.nearbyEcho(world) == i) {
        final glow = reducedMotion ? .38 : .32 + .10 * math.sin(time * 5);
        c.drawCircle(
          Offset(x, 453),
          31,
          Paint()
            ..shader = ui.Gradient.radial(Offset(x, 453), 31, [
              Color.fromRGBO(193, 230, 209, glow),
              const Color(0x00c1e6d1),
            ]),
        );
      }
      sprite(
        c,
        'echo-stone',
        Rect.fromLTWH(x - 22, 436, 44, 44),
        opacity: rescue.usedEchoes.contains(i) ? .55 : 1,
      );
      final source = course.echoTargets[i];
      sprite(c, 'echo-stone', Rect.fromLTWH(source - 20, 436, 40, 44));
      _label(
        c,
        rescue.usedEchoes.contains(i) ? 'ECHO SPENT' : 'CLAP TO ECHO',
        Offset(x - 36, 419),
      );
      if (rescue.lastEcho == i && rescue.echoSeconds > 0) {
        for (var j = 0; j < 3; j++) {
          final u = ((2.8 - rescue.echoSeconds) * 1.1 + j / 3) % 1;
          c.drawCircle(
            Offset(source, 447),
            8 + u * 40,
            Paint()
              ..color = Color.fromRGBO(175, 225, 221, 1 - u)
              ..style = PaintingStyle.stroke
              ..strokeWidth = 2,
          );
        }
      }
    }
  }

  void _flames(Canvas c, Rect view) {
    for (final f in world.flames?.views ?? <FlameView>[]) {
      final b = f.bounds;
      if (b.right < view.left || b.left > view.right) continue;
      final x = (b.left + b.right) / 2, feet = b.bottom;
      sprite(c, 'vent', Rect.fromLTWH(x - 29, feet - 10, 58, 23));
      if (world.flames!.isSealed(f.entity.id)) {
        final p = world.flames!.sealProgress(f.entity.id);
        sprite(
          c,
          'basalt-rock',
          Rect.fromLTWH(x - 23, feet - 36 + 28 * p, 46, 18),
        );
      } else if (f.phase == FlamePhase.active) {
        final frame = 1 + (world.flames!.ticks ~/ 7) % 4;
        // Fit the measured opaque ink into the SAME bounds used for damage.
        // This preserves the full flame tip/root instead of clipping a wide atlas cell.
        final name = 'flame-$frame';
        final src = assets.source(name),
            anchor = assets.manifest['anchors'][name] as Map;
        final ink = assets.manifest['inkBounds'][name] as List;
        final sx = (b.right - b.left) / ((ink[2] as num) - (ink[0] as num));
        final sy = (b.bottom - b.top) / (anchor['height'] as num);
        sprite(
          c,
          name,
          Rect.fromLTWH(
            b.left - (ink[0] as num) * sx,
            b.top - (ink[1] as num) * sy,
            src.width * sx,
            src.height * sy,
          ),
        );
      } else if (f.phase == FlamePhase.warning) {
        final beat = reducedMotion ? 1.0 : .6 + .4 * math.sin(time * 10).abs();
        c.drawOval(
          Rect.fromCenter(center: Offset(x, feet - 3), width: 25, height: 5),
          Paint()..color = Color.fromRGBO(255, 170, 51, beat),
        );
        for (var i = 0; i < 4; i++) {
          final u = (time * 1.2 + i * .25) % 1;
          c.drawCircle(
            Offset(x + math.sin(i * 2.3) * 10, feet - u * 18),
            1.5,
            Paint()..color = const Color(0xffffcd67),
          );
        }
        _label(c, '!', Offset(x - 3, feet - 30));
      } else if (f.phase == FlamePhase.cooling) {
        for (var i = 0; i < 3; i++) {
          c.drawCircle(
            Offset(x + (i - 1) * 6, feet - 8 - f.progress * 18),
            3 + f.progress * 4,
            Paint()
              ..color = Color.fromRGBO(166, 157, 159, .3 * (1 - f.progress)),
          );
        }
      }
    }
  }

  void _wizard(Canvas c) {
    final t = run.sceneSeconds;
    if (!run.cinematic) {
      actor(c, 'wizard-request', 590, 480, 96, flip: true);
      return;
    }
    if (t < 3) {
      actor(
        c,
        'wizard-walk-${(t * 5).floor() % 2}',
        590 - t * 34,
        480,
        96,
        flip: true,
      );
    } else if (t >= 8 && t < 11) {
      actor(c, 'wizard-cast', 488, 480, 96, flip: true);
    } else {
      actor(c, 'wizard-request', 488, 480, 96, flip: true);
    }
  }

  void _magic(Canvas c, Offset from, Offset to, double progress) {
    final p = progress.clamp(0.0, 1.0);
    for (var i = 0; i < 32; i++) {
      final u = (p + i / 32) % 1, center = Offset.lerp(from, to, u)!;
      final angle = i * 2.4 + time * 3, r = (1 - u) * 20 + 6;
      c.drawCircle(
        center + Offset(math.cos(angle), math.sin(angle)) * r,
        i % 4 == 0 ? 2.3 : 1.1,
        Paint()
          ..color = Color.fromRGBO(
            248,
            225,
            147,
            .35 + .6 * math.sin(u * math.pi),
          ),
      );
    }
  }

  void _cloakScene(Canvas c) {
    final t = run.sceneSeconds;
    if (t < 8) {
      _hero(c, 350, 480, idle: true);
    } else if (t < 11) {
      actor(c, 'front-bare', 350, 480, 52);
      final u = (t - 8) / 3;
      actor(
        c,
        'floating-cloak',
        440 - 90 * u,
        426 + 46 * u,
        36 + 10 * u,
        opacity: u.clamp(.1, 1),
      );
      _magic(c, const Offset(465, 405), const Offset(350, 452), u);
    } else if (t < 15) {
      actor(c, 'front-cloak', 350, 480, 52);
    } else {
      _hero(
        c,
        350 + (t - 15) * 100,
        480,
        pose: 'walk-${(t * 6).floor() % 4}',
        facing: 1,
      );
    }
  }

  void _companions(Canvas c) {
    final rescue = run.rescue!;
    for (var i = 0; i < rescue.friends.length; i++) {
      final friend = rescue.friends[i];
      final u = run.cinematic ? (run.sceneSeconds / 1.8).clamp(0.0, 1.0) : 0.0;
      final x = friend.x + (rescue.thanksX(i) - friend.x) * u;
      final pose = run.cinematic && u == 1
          ? 'wave'
          : friend.walking || run.cinematic
          ? 'walk-${(x / 16).floor() % 2}'
          : 'idle';
      actor(c, '${friend.name}-$pose', x, friend.feet, 50);
    }
  }

  void _feast(Canvas c) {
    final t = run.sceneSeconds;
    _cameoTable(c);
    sprite(
      c,
      run.hasBrush ? 'door-open' : 'door-closed',
      const Rect.fromLTWH(770, 320, 140, 160),
    );
    for (final tie in [(516.0, 285.0), (544.0, 295.0), (572.0, 289.0)]) {
      c.drawLine(
        Offset(tie.$1, 258),
        Offset(tie.$1, tie.$2 + 6),
        Paint()
          ..color = const Color(0xff55402a)
          ..strokeWidth = 1.4,
      );
    }
    sprite(c, 'lanterns', const Rect.fromLTWH(500, 285, 90, 120));
    // The shorter chair seat meets the seated hip; all feast props share
    // the visible grass contact line at y=490. Physics remains at y=480.
    sprite(c, 'chair', const Rect.fromLTWH(441, 460, 30, 30));
    actor(
      c,
      t >= 26
          ? 'wizard-idle'
          : t >= 22
          ? 'wizard-cast'
          : t >= 11 && t < 17
          ? 'wizard-toast'
          : 'wizard-rest',
      700,
      490,
      t >= 22 ? 96 : 78,
      flip: true,
    );
    sprite(c, 'host-toast', const Rect.fromLTWH(590, 419, 40, 71));
    sprite(c, 'host-serve', const Rect.fromLTWH(525, 419, 40, 71));
    if (run.cinematic && t >= 5 && t < 17) {
      actor(c, t < 11 ? 'plate' : 'toast', 461, 490, 46);
    }
    final table = assets.source('table');
    const tableWidth = 210.0, tableFeet = 490.0;
    final tableHeight = tableWidth * table.height / table.width;
    sprite(
      c,
      'table',
      Rect.fromLTWH(474, tableFeet - tableHeight, tableWidth, tableHeight),
    );
    // Walking/receiving figures stand on the near side of the table.
    if (!run.cinematic) return;
    if (t < 5) {
      _hero(
        c,
        350 + 110 * t / 5,
        490,
        pose: 'walk-${(t * 5).floor() % 4}',
        facing: 1,
      );
    } else if (t >= 17 && t < 22) {
      _hero(
        c,
        461 + (t - 17) / 5 * 179,
        490,
        pose: 'walk-${(t * 5).floor() % 4}',
        facing: 1,
      );
    } else if (t >= 22 && t < 26) {
      actor(c, 'receive', 640, 490, 52);
      final u = ((t - 22) / 4).clamp(0.0, 1.0);
      actor(c, 'brush', 684 - 20 * u, 438 + 17 * u, 24);
      _magic(c, const Offset(684, 421), const Offset(664, 452), u);
    } else if (t >= 26 && t < 30) {
      final frame = t < 27
          ? 0
          : t < 27.6
          ? 1
          : t < 29
          ? 2
          : t < 29.5
          ? 1
          : 3;
      actor(c, 'brush-raise-$frame', 640, 490, 52);
    } else if (t >= 30) {
      final x =
          640 + (run.afterSceneAnchor - 640) * ((t - 30) / 2).clamp(0.0, 1.0);
      _hero(c, x, 490, pose: 'walk-${(t * 5).floor() % 4}', facing: 1);
    }
  }

  void _cameoTable(Canvas c) {
    const feet = 490.0;
    final table = assets.source('table');
    const width = 180.0;
    final height = width * table.height / table.width;
    paintCameo(
      c,
      assets,
      Cameo.bear,
      x: 205,
      feet: feet,
      action: CameoAction.discuss,
      seconds: time,
      reducedMotion: reducedMotion,
    );
    paintCameo(
      c,
      assets,
      Cameo.francis,
      x: 424,
      feet: feet,
      faceLeft: true,
      action: CameoAction.discuss,
      seconds: time + .8,
      reducedMotion: reducedMotion,
    );
    sprite(c, 'table', Rect.fromLTWH(228, feet - height, width, height));
    paintCameo(
      c,
      assets,
      Cameo.ursula,
      x: 310,
      feet: feet - height * .63,
      height: Cameo.ursula.height * .85,
      pose:
          'cameo-ursula-paw-${banquetPawFrame(time, reducedMotion: reducedMotion)}',
      seconds: time,
      reducedMotion: reducedMotion,
    );
    final flight = banquetFlight(time, reducedMotion: reducedMotion);
    paintCameo(
      c,
      assets,
      Cameo.pebble,
      x: 367 + flight.dx,
      feet: feet + 1 - flight.rise,
      faceLeft: flight.faceLeft,
      pose: flight.frame == null ? null : 'cameo-pebble-flight-${flight.frame}',
      action: CameoAction.idle,
      seconds: time,
      reducedMotion: reducedMotion,
    );
  }

  @override
  bool shouldRepaint(covariant RoundDoorScene old) => true;
}
