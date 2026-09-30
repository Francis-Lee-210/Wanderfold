import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../levels/component_catalogue.dart';
import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_terrain.dart';
import '../glowworm/gouache_prism_bridge.dart';
import '../world/flame_mechanics.dart';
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
  bool get pastoral => run.sectionIndex == 0 || run.sectionIndex == 6;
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
      'hobbiton' =>
        t < 4
            ? 'Gandalf: A traveller! There is still time.'
            : t < 8
            ? 'Frodo and Sam need a safe passage. Will you help?'
            : t < 11
            ? 'A little shelter for a difficult road.'
            : t < 15
            ? 'A cloak for courage, and a friend at the far door.'
            : 'Beyond this round door lies Mordor. Go carefully.',
      'companions' =>
        t < 3
            ? 'Sam: The crossing is open! Come on, Mr Frodo.'
            : t < 8
            ? 'The companions cross into the sheltered passage.'
            : 'Frodo: Thank you. May your road lead safely home.',
      _ =>
        t < 5
            ? 'Home again, beneath the lanterns.'
            : t < 11
            ? 'A place at the table, and something warm to eat.'
            : t < 17
            ? 'To kindness on unfamiliar roads.'
            : t < 22
            ? 'Gandalf: There is one more thing.'
            : t < 26
            ? 'A brush to carry a little of this wonder with you.'
            : 'A magic gouache paintbrush — for the next journey.',
    };
  }

  @override
  void paint(Canvas c, Size size) {
    final scale = math.max(size.width / 960, size.height / 576);
    final width = size.width / scale, height = size.height / scale;
    final sceneFocus = run.section.zone == 'companions'
        ? 640.0
        : run.section.zone == 'feast'
        ? 420 + (run.sceneSeconds / 5).clamp(0.0, 1.0) * 140
        : 420.0;
    final x =
        (run.cinematic ? sceneFocus - width * .5 : world.player.x - width * .42)
            .clamp(0.0, math.max(0.0, world.geometry.width - width))
            .toDouble();
    final y = (480 - height * .73)
        .clamp(0.0, math.max(0.0, 576 - height))
        .toDouble();
    final view = Rect.fromLTWH(x, y, width, height);
    c.save();
    c.clipRect(Offset.zero & size);
    c.scale(scale);
    if (pastoral) {
      sprite(
        c,
        run.sectionIndex == 0 ? 'hobbiton-day' : 'hobbiton-night',
        Rect.fromLTWH(-x, -y - 25, 1024, 535),
      );
    } else {
      sprite(
        c,
        'mordor-distance',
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
    GouacheTerrain(
      assets,
      run.section.document,
      pastoral ? 'grass-earth' : 'ash-basalt',
    ).paint(c, view);
    _mechanisms(c, view);
    if (run.section.zone == 'ash') {
      sprite(c, 'door-open', const Rect.fromLTWH(36, 354, 125, 126));
    }
    if (run.section.zone == 'return') {
      sprite(c, 'door-open', const Rect.fromLTWH(1360, 340, 140, 140));
    }
    if (run.section.zone == 'hobbiton') {
      if (run.sceneDone || run.sceneSeconds >= 15) {
        sprite(
          c,
          'door-open',
          const Rect.fromLTWH(712, 258, 145, 158),
          opacity: run.sceneDone
              ? 1
              : ((run.sceneSeconds - 15) / 2).clamp(0.0, 1.0),
        );
      }
      _gandalf(c);
    }
    if (run.section.zone == 'companions') _companions(c);
    if (run.section.zone == 'feast') _feast(c);
    if (run.section.zone == 'causeway') actor(c, 'gollum-watch', 2880, 430, 42);
    if (run.section.zone == 'pursuit') {
      final g = run.pursuit;
      final pose = !g.active || g.seconds < 1.4
          ? 'watch'
          : g.waiting
          ? 'stop'
          : g.leaping
          ? 'leap'
          : 'run-${(g.x / 22).floor() % 2}';
      actor(c, 'gollum-$pose', g.x, g.feet, 42);
    }
    if (!run.cinematic) {
      _hero(c, world.player.x, world.player.y + 14);
    } else if (run.section.zone == 'hobbiton') {
      _cloakScene(c);
    } else if (run.section.zone == 'companions') {
      _hero(
        c,
        530 + (run.sceneSeconds - 8).clamp(0.0, 2.0) * 160,
        480,
        pose: run.sceneSeconds < 8
            ? 'idle'
            : 'walk-${(run.sceneSeconds * 6).floor() % 4}',
      );
    }
    _flames(c, view);
    c.restore();
    // A deliberate portrait cut-in gives the front cloak its own readable hold.
    if (run.cinematic &&
        ((run.section.zone == 'hobbiton' &&
                run.sceneSeconds >= 11 &&
                run.sceneSeconds < 15) ||
            (run.section.zone == 'feast' && run.sceneSeconds >= 26))) {
      _reveal(c, size);
    }
  }

  void _hero(
    Canvas c,
    double x,
    double feet, {
    bool idle = false,
    String? pose,
  }) {
    final p = world.player;
    final gait =
        pose ??
        (idle
            ? 'idle'
            : !p.grounded
            ? (p.velocityY < 0 ? 'jump' : 'fall')
            : p.velocityX.abs() > 8
            ? 'walk-${(run.walkDistance / 14).floor() % 4}'
            : 'idle');
    actor(
      c,
      'hero-${run.hasCloak ? 'cloak' : 'bare'}-$gait',
      x,
      feet,
      52,
      flip: run.facing < 0,
    );
  }

  void _label(Canvas c, String text, Offset at) {
    final p = TextPainter(
      text: TextSpan(
        text: text,
        style: const TextStyle(
          fontSize: 11,
          color: Color(0xffffe3a5),
          shadows: [Shadow(color: Color(0xff24232b), blurRadius: 4)],
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout(maxWidth: 230);
    p.paint(c, at);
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
            sprite(
              c,
              'crumble',
              Rect.fromLTWH(b.left, b.top - 4, b.width, 43),
              opacity: 1 - crack * .3,
            );
            if (crack > 0) {
              for (var i = 0; i < 4; i++) {
                c.drawLine(
                  Offset(b.left + 12 + i * 25, b.top + 3),
                  Offset(b.left + 8 + i * 25, b.top + 8 + crack * 22),
                  Paint()
                    ..color = const Color(0xff292432)
                    ..strokeWidth = 1 + crack * 2,
                );
              }
            }
          }
        case ComponentKind.checkpoint:
          sprite(
            c,
            'lanterns',
            Rect.fromLTWH(b.left + 2, b.bottom - 48, 26, 48),
          );
        case ComponentKind.goal:
          if (!['hobbiton', 'return', 'feast'].contains(run.section.zone)) {
            c.drawLine(
              Offset(b.center.dx, 480),
              Offset(b.center.dx, 426),
              Paint()
                ..color = const Color(0xffd4b674)
                ..strokeWidth = 3,
            );
            _label(c, '→', Offset(b.center.dx, 427));
          }
        default:
          break;
      }
      if (e.activation case final mark?) {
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

  void _flames(Canvas c, Rect view) {
    for (final f in world.flames?.views ?? <FlameView>[]) {
      final b = f.bounds;
      if (b.right < view.left || b.left > view.right) continue;
      final x = (b.left + b.right) / 2, feet = b.bottom;
      sprite(c, 'vent', Rect.fromLTWH(x - 25, feet - 12, 50, 23));
      if (f.phase == FlamePhase.active) {
        final frame = 1 + (world.flames!.ticks ~/ 7) % 4;
        // Painted flame body is confined to the actual damaging rectangle.
        c.save();
        c.clipRect(Rect.fromLTRB(b.left, b.top, b.right, b.bottom));
        actor(c, 'flame-$frame', x, feet, b.bottom - b.top);
        c.restore();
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

  void _gandalf(Canvas c) {
    final t = run.sceneSeconds;
    if (!run.cinematic) {
      actor(c, 'gandalf-request', 590, 480, 96, flip: true);
      return;
    }
    if (t < 3) {
      actor(
        c,
        'gandalf-walk-${(t * 5).floor() % 2}',
        590 - t * 34,
        480,
        96,
        flip: true,
      );
    } else if (t >= 8 && t < 11) {
      actor(c, 'gandalf-cast', 488, 480, 96);
    } else {
      actor(
        c,
        t < 8 ? 'gandalf-request' : 'gandalf-offer',
        488,
        480,
        96,
        flip: true,
      );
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
      _hero(c, 350 + (t - 15) * 100, 480, pose: 'walk-${(t * 6).floor() % 4}');
    }
  }

  void _companions(Canvas c) {
    final t = run.sceneSeconds;
    for (final pair in [('sam', 0.0), ('frodo', 1.1)]) {
      final u = ((t - 1 - pair.$2) / 5).clamp(0.0, 1.0), x = 490 + u * 360;
      final pose = !run.sceneStarted
          ? 'idle'
          : u == 1
          ? 'wave'
          : 'walk-${(t * 6).floor() % 2}';
      actor(c, '${pair.$1}-$pose', x - (pair.$1 == 'frodo' ? 55 : 0), 480, 50);
    }
  }

  void _feast(Canvas c) {
    final t = run.sceneSeconds;
    sprite(c, 'lanterns', const Rect.fromLTWH(500, 285, 90, 120));
    sprite(c, 'chair', const Rect.fromLTWH(440, 432, 45, 48));
    sprite(c, 'chair', const Rect.fromLTWH(665, 432, 45, 48));
    actor(
      c,
      t >= 22
          ? 'gandalf-cast'
          : t >= 11 && t < 17
          ? 'gandalf-toast'
          : 'gandalf-rest',
      694,
      480,
      t >= 22 ? 96 : 78,
      flip: t < 22,
    );
    sprite(
      c,
      'host-toast',
      Rect.fromLTWH(590, 409 + math.sin(t * 1.4) * .8, 40, 71),
    );
    sprite(
      c,
      'host-serve',
      Rect.fromLTWH(
        525 + (t > 5 && t < 10 ? math.sin((t - 5) / 5 * math.pi) * 12 : 0),
        409,
        40,
        71,
      ),
    );
    if (run.cinematic) {
      if (t < 5) {
        _hero(c, 350 + 110 * (t / 5), 480, pose: 'walk-${(t * 5).floor() % 4}');
      } else if (t < 11) {
        actor(c, 'plate', 463, 477, 47);
      } else if (t < 17) {
        actor(c, 'toast', 463, 477, 47);
      } else if (t < 22) {
        _hero(c, 463 + (t - 17) * 13, 480, pose: 'walk-${(t * 5).floor() % 4}');
      } else if (t < 26) {
        actor(c, 'front-cloak', 530, 480, 52);
        actor(c, 'brush', 650 - (t - 22) * 30, 420, 29);
        _magic(c, const Offset(690, 425), const Offset(540, 444), (t - 22) / 4);
      } else {
        actor(c, 'front-brush', 530, 480, 52);
      }
    }
    sprite(c, 'table', const Rect.fromLTWH(482, 420, 194, 60));
  }

  void _reveal(Canvas c, Size size) {
    final brush = run.section.zone == 'feast',
        h = math.min(size.height * .68, 330.0),
        w = h * .9;
    final x = size.width * .73, y = size.height * .88;
    c.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(x - w * .65, y - h - 12, w * 1.3, h + 24),
        const Radius.circular(18),
      ),
      Paint()..color = const Color(0xeef2e7cc),
    );
    actor(c, brush ? 'front-brush' : 'front-cloak', x, y, h);
  }

  @override
  bool shouldRepaint(covariant RoundDoorScene old) => true;
}
