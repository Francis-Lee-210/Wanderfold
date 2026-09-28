import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_terrain.dart';
import '../world/level_simulation.dart';
import '../flame/paper_mechanisms.dart';
import '../flame/paper_decorations.dart';
import 'alpine_mechanics.dart';
import 'alpine_run.dart';

/// The same themed terrain, sprites and hazard telegraphs used by V2 snapshots.
/// Only the optional official run supplies the camp and summit cinematics.
class AlpineScene extends CustomPainter {
  AlpineScene({
    required this.assets,
    required this.world,
    this.run,
    this.reducedMotion = false,
    super.repaint,
  });
  final GouacheAssets assets;
  final LevelSimulation world;
  final AlpineRun? run;
  final bool reducedMotion;
  late final decorations = PaperDecorations(level);
  LevelDocumentV2 get level => world.mechanisms!.level;
  double get time => run?.elapsedSeconds ?? world.elapsedSeconds;
  bool get rainy => level.themeId == 'alpine-rain';
  Rect box(LevelEntity e) =>
      Rect.fromLTWH(e.x * 32.0, e.y * 32.0, e.width * 32.0, e.height * 32.0);
  void sprite(Canvas c, String id, Rect target, {double opacity = 1}) =>
      assets.draw(
        c,
        rainy &&
                const {
                  'bridge',
                  'mirror',
                  'receiver',
                  'rock',
                  'piton',
                  'lantern',
                }.contains(id)
            ? 'rain-$id'
            : id,
        target,
        opacity: opacity,
        filterQuality: FilterQuality.high,
      );
  @override
  void paint(Canvas c, Size size) {
    if (run?.section.scenic == true) {
      _scenic(c, size);
      return;
    }
    const width = 720.0;
    final scale = size.width / width, height = size.height / scale;
    final p = world.player;
    final x = (p.x - width * .5)
        .clamp(0.0, math.max(0.0, world.geometry.width - width))
        .toDouble();
    // Upward look-ahead keeps the next few landings and hazard warnings visible.
    final y = (p.y - height * .72)
        .clamp(0.0, math.max(0.0, world.geometry.height - height))
        .toDouble();
    final view = Rect.fromLTWH(x, y, width, height);
    c.save();
    c.clipRect(Offset.zero & size);
    c.scale(scale);
    final backgroundHeight = math.max(height + 80, width * 2 / 3);
    sprite(
      c,
      rainy ? 'rain-background' : 'snow-background',
      Rect.fromLTWH(
        0,
        -32 - y / math.max(1, world.geometry.height) * 40,
        width,
        backgroundHeight,
      ),
    );
    if (level.themeId == 'alpine-storm') {
      c.drawRect(
        Rect.fromLTWH(0, 0, width, height),
        Paint()..color = const Color(0x33354357),
      );
    }
    c.drawRect(
      Rect.fromLTWH(0, 0, width, height),
      Paint()..color = const Color(0x257f97a8),
    );
    c.translate(-x, -y);
    _outcrops(c, view);
    // Subdued upright rock backing makes the climbable wall a connected cliff.
    for (final e in level.entities.where(
      (e) => e.kind == ComponentKind.climbWall,
    )) {
      final b = box(e),
          back = Rect.fromLTRB(
            b.left + 24,
            b.top - 60,
            b.right + 220,
            b.bottom + 80,
          );
      c.save();
      c.clipRect(back);
      for (double ry = back.top; ry < back.bottom; ry += 300) {
        sprite(c, 'rock-fill', Rect.fromLTWH(back.left, ry, 450, 300));
      }
      c.restore();
      for (var n = 0; n < e.height; n++) {
        final at = Offset(b.left + 22, b.bottom - n * 32 - 12);
        c.drawLine(
          at - const Offset(7, 0),
          at + const Offset(12, -3),
          Paint()
            ..color = const Color(0xffdbe1de)
            ..strokeWidth = 4
            ..strokeCap = StrokeCap.round,
        );
      }
    }
    _hazards(c, view);
    decorations.paint(c, 'back', view, assets.fallbackAtlas);
    GouacheTerrain(
      assets,
      level,
      rainy
          ? 'wet-rock'
          : level.themeId == 'alpine-cliff'
          ? 'ice-rock'
          : 'snow-rock',
    ).paint(c, view);
    decorations.paint(c, 'front', view, assets.fallbackAtlas);
    paintPaperMechanisms(
      c,
      world.mechanisms!,
      view,
      assets.fallbackAtlas,
      excludedKinds: {
        ...alpineKinds,
        ComponentKind.foldingBridge,
        ComponentKind.prismBridge,
        ComponentKind.crumblingLedge,
        ComponentKind.slope,
        ComponentKind.headlamp,
        ComponentKind.fixedLamp,
      },
    );
    for (final e in level.entities) {
      if (box(e).inflate(160).overlaps(view)) _entity(c, e);
    }
    final anchor = world.alpine?.anchor;
    if (anchor != null) {
      final start = Offset((anchor.x + .5) * 32, (anchor.y + .5) * 32),
          end = Offset(p.x, p.y + 4);
      final rope = Path()
        ..moveTo(start.dx, start.dy)
        ..quadraticBezierTo(
          (start.dx + end.dx) / 2 - 8,
          (start.dy + end.dy) / 2 + (world.alpine!.ropeTaut ? 0 : 12),
          end.dx,
          end.dy,
        );
      c.drawPath(
        rope,
        Paint()
          ..color = const Color(0xff493929)
          ..strokeWidth = 3.8
          ..style = PaintingStyle.stroke,
      );
      c.drawPath(
        rope,
        Paint()
          ..color = const Color(0xffd6a859)
          ..strokeWidth = 2
          ..style = PaintingStyle.stroke,
      );
    }
    _hero(
      c,
      p.x,
      p.y + world.tuning.playerHalfHeight,
      face: run?.facing ?? (p.velocityX < -.1 ? -1 : 1),
    );
    _weather(c, view, storm: world.alpine?.storm != null);
    if (!rainy && world.cavern != null) {
      // Outdoor snow remains legible when the torch expires; the flame brings
      // local warmth and route contrast instead of turning daylight into a cave.
      final radius = world.cavern!.lampSeconds > 0
          ? world.cavern!.lampRadius
          : 55.0;
      final at = Offset(p.x + 16, p.y - 24);
      c.drawRect(
        view,
        Paint()
          ..shader = ui.Gradient.radial(
            at,
            radius,
            [
              Colors.transparent,
              Color.fromRGBO(
                31,
                48,
                67,
                world.cavern!.lampSeconds > 0 ? .10 : .30,
              ),
            ],
            const [.22, 1],
          ),
      );
    }
    if (world.phase == LevelPhase.respawning) {
      c.drawRect(view, Paint()..color = const Color(0x66e9edf0));
    }
    c.restore();
  }

  void _entity(Canvas c, LevelEntity e) {
    final b = box(e), state = world.mechanisms!.view(e.id);
    switch (e.kind) {
      case ComponentKind.checkpoint:
      case ComponentKind.goal:
      case ComponentKind.fixedLamp:
        sprite(c, 'lantern', Rect.fromLTWH(b.left - 4, b.bottom - 54, 40, 54));
      case ComponentKind.foldingBridge:
      case ComponentKind.prismBridge:
        final deck = state.bounds;
        final progress = e.kind == ComponentKind.foldingBridge
            ? state.foldProgress
            : state.materialized
            ? 1.0
            : state.progress;
        c.save();
        c.translate(deck.left, deck.top);
        c.rotate(-(1 - progress) * math.pi / 2);
        sprite(
          c,
          'bridge',
          Rect.fromLTWH(-4, -7, deck.right - deck.left + 8, 30),
        );
        c.restore();
        if (e.kind == ComponentKind.prismBridge) {
          sprite(c, 'mirror', Rect.fromLTWH(b.left - 25, b.top - 3, 32, 65));
          sprite(c, 'receiver', Rect.fromLTWH(b.right - 5, b.top + 11, 29, 50));
          final mirror = Offset(b.left - 8, b.top + 17),
              receiver = Offset(b.right + 9, b.top + 29);
          final angle =
              ((state.inputValue ?? 0) - e.integer('target')) / 1000 * .55;
          final end = state.active
              ? receiver
              : Offset(receiver.dx, receiver.dy + math.sin(angle) * 95);
          c.drawLine(
            mirror,
            end,
            Paint()
              ..color = const Color(0x55ffde91)
              ..strokeWidth = 5,
          );
          c.drawLine(
            mirror,
            end,
            Paint()
              ..color = const Color(0xffffedbd)
              ..strokeWidth = 1,
          );
        }
      case ComponentKind.crumblingLedge:
        final fraction = world.cavern?.crackFraction(e) ?? 0;
        if (fraction < 1) {
          sprite(c, 'rock-fill', Rect.fromLTWH(b.left, b.top, b.width, 24));
          c.drawLine(
            b.topLeft,
            b.topRight,
            Paint()
              ..color = rainy
                  ? const Color(0xffa4a49c)
                  : const Color(0xffe8e7df)
              ..strokeWidth = 4,
          );
          if (fraction > 0) {
            for (var i = 1; i < 5; i++) {
              c.drawLine(
                Offset(b.left + b.width * i / 5, b.top),
                Offset(b.left + b.width * i / 5 - 8, b.top + 22 * fraction),
                Paint()
                  ..color = const Color(0xff192d38)
                  ..strokeWidth = 2,
              );
            }
          }
        }
      case ComponentKind.piton:
        final confirmed = world.alpine?.confirmed.contains(e.id) ?? false;
        sprite(
          c,
          'piton',
          Rect.fromLTWH(b.left + 7, b.top + 5, 20, 27),
          opacity: confirmed ? 1 : .58,
        );
        if (!confirmed) {
          c.drawCircle(
            b.center,
            17,
            Paint()
              ..color = const Color(0x66e9d6a6)
              ..style = PaintingStyle.stroke
              ..strokeWidth = 1,
          );
        }
      case ComponentKind.spikeUp:
      case ComponentKind.spikeDown:
      case ComponentKind.spikeLeft:
      case ComponentKind.spikeRight:
        final hazardIndex = level.entities
            .where((item) => item.kind.name.startsWith('spike'))
            .toList()
            .indexOf(e);
        final hazard = world.geometry.hazards[hazardIndex];
        final sideways =
            e.kind == ComponentKind.spikeLeft ||
            e.kind == ComponentKind.spikeRight;
        c.save();
        c.translate(
          (hazard.left + hazard.right) / 2,
          (hazard.top + hazard.bottom) / 2,
        );
        c.rotate(switch (e.kind) {
          ComponentKind.spikeDown => math.pi,
          ComponentKind.spikeLeft => -math.pi / 2,
          ComponentKind.spikeRight => math.pi / 2,
          _ => 0,
        });
        assets.fallbackAtlas.draw(
          c,
          'spike',
          Rect.fromCenter(
            center: Offset.zero,
            width: sideways
                ? hazard.bottom - hazard.top
                : hazard.right - hazard.left,
            height: sideways
                ? hazard.right - hazard.left
                : hazard.bottom - hazard.top,
          ),
        );
        c.restore();
      default:
        break;
    }
  }

  void _hazards(Canvas c, Rect view) {
    for (final h in world.alpine?.hazards ?? <AlpineHazardView>[]) {
      final b = box(h.entity);
      if (!b.overlaps(view)) continue;
      if (h.entity.kind == ComponentKind.rockfall) {
        sprite(c, 'rock', Rect.fromLTWH(b.center.dx - 20, b.top - 26, 40, 36));
      }
      if (h.phase == AlpineHazardPhase.warning) {
        final center = Offset(b.center.dx, math.max(b.top, view.top + 38));
        for (var n = 0; n < 8; n++) {
          final age = (time * 2 + n * .17) % 1;
          c.drawCircle(
            center + Offset(math.sin(n * 7) * b.width * .33, age * 54),
            h.entity.kind == ComponentKind.rockfall ? 2 : 3,
            Paint()
              ..color = h.entity.kind == ComponentKind.rockfall
                  ? const Color(0xffd8c39e)
                  : const Color(0xffeff3f1),
          );
        }
        _label(
          c,
          h.entity.kind == ComponentKind.rockfall
              ? 'Loose rock'
              : 'Snow gathering',
          center + const Offset(0, 62),
        );
      }
      final f = h.front;
      if (f == null) continue;
      if (h.entity.kind == ComponentKind.rockfall) {
        sprite(c, 'rock', Rect.fromLTRB(f.left, f.top, f.right, f.bottom));
      } else {
        c.save();
        c.clipRect(b);
        for (var n = 0; n < 28; n++) {
          final x = f.left + (n * 41 % 100) / 100 * (f.right - f.left),
              y = f.bottom - (n * 23 % 80);
          c.drawCircle(
            Offset(x, y),
            12 + (n % 4) * 3,
            Paint()
              ..color = Color.lerp(
                const Color(0xffeef1ec),
                const Color(0xff94aabc),
                n % 5 / 5,
              )!,
          );
        }
        c.restore();
      }
    }
  }

  // Recessed rock roots join the small collision shelves into a mountain face.
  // Their muted value distinguishes the back wall from the bright walkable lip.
  void _outcrops(Canvas c, Rect view) {
    final columns = level.width;
    for (
      var row = math.max(0, ((view.top - 420) / 32).floor());
      row < math.min(level.height, (view.bottom / 32).ceil());
      row++
    ) {
      var col = 0;
      while (col < columns) {
        if (level.terrain[row * columns + col].name != 'solid' ||
            row > 0 &&
                level.terrain[(row - 1) * columns + col].name == 'solid') {
          col++;
          continue;
        }
        final start = col;
        while (col < columns &&
            level.terrain[row * columns + col].name == 'solid') {
          col++;
        }
        final left = start * 32.0,
            right = col * 32.0,
            top = row * 32.0 + 20,
            depth = 350.0 + row % 3 * 24;
        final bounds = Rect.fromLTRB(
          left - 16,
          top,
          right + 28,
          top + depth + 40,
        );
        final path = Path()
          ..addPolygon([
            Offset(left + 3, top),
            Offset(right - 2, top),
            Offset(right + 10, top + 57),
            Offset(right - 7, top + 127),
            Offset(right + 28, top + depth),
            Offset(left + 15, top + depth + 40),
            Offset(left - 13, top + 119),
            Offset(left + 4, top + 61),
          ], true);
        c.save();
        c.clipPath(path);
        c.saveLayer(bounds, Paint());
        c.drawRect(bounds, Paint()..color = const Color(0xff52636b));
        for (var r = (top / 342).floor(); r * 342 < bounds.bottom; r++) {
          for (
            var x = (bounds.left / 512).floor();
            x * 512 < bounds.right;
            x++
          ) {
            sprite(
              c,
              'rock-fill',
              Rect.fromLTWH(x * 512.0, r * 342.0, 512, 342),
              opacity: .72,
            );
          }
        }
        c.drawRect(
          bounds,
          Paint()
            ..blendMode = BlendMode.dstIn
            ..shader = ui.Gradient.linear(
              bounds.topCenter,
              bounds.bottomCenter,
              const [Colors.white, Colors.white, Colors.transparent],
              const [0, .45, 1],
            ),
        );
        c.restore();
        c.restore();
      }
    }
  }

  void _hero(
    Canvas c,
    double x,
    double feet, {
    double face = 1,
    double scale = 1,
    String? pose,
  }) {
    final p = world.player, alpine = world.alpine;
    final torch =
        !rainy &&
        (world.cavern?.of(ComponentKind.headlamp).isNotEmpty ?? false);
    final walking = p.grounded && p.velocityX.abs() > 8;
    final distance = run?.walkDistance ?? time * 80;
    final frame =
        pose ??
        (alpine?.climbing == true
            ? alpine!.hammerSeconds > 0
                  ? 'hero-hammer'
                  : 'hero-climb-${((run?.climbDistance ?? time * 64) / 22).floor() % 2}'
            : !p.grounded
            ? (p.velocityY < 0 ? 'hero-jump' : 'hero-fall')
            : torch
            ? (walking
                  ? 'hero-torch-${(distance / 20).floor() % 2}'
                  : 'hero-torch-idle')
            : walking
            ? 'hero-walk-${[0, 1, 2, 1][(distance / 18).floor() % 4]}'
            : 'hero-idle');
    c.save();
    c.translate(x, feet);
    c.scale(face * scale, scale);
    sprite(
      c,
      frame,
      Rect.fromLTWH(
        -28.672,
        -(frame.startsWith('hero-torch') ||
                    frame.startsWith('hero-climb') ||
                    frame == 'hero-hammer'
                ? 494
                : 484) *
            .112,
        57.344,
        57.344,
      ),
    );
    if (torch &&
        (world.cavern?.lampSeconds ?? 0) > 0 &&
        alpine?.climbing != true &&
        p.grounded) {
      final at = const Offset(16, -40),
          flicker = reducedMotion ? 1.0 : 1 + .12 * math.sin(time * 19);
      c.drawCircle(
        at,
        27,
        Paint()
          ..shader = ui.Gradient.radial(at, 27, const [
            Color(0x66f6af53),
            Colors.transparent,
          ]),
      );
      final flame = Path()
        ..moveTo(at.dx - 3, at.dy + 3)
        ..quadraticBezierTo(
          at.dx - 7,
          at.dy - 4,
          at.dx + 1,
          at.dy - 14 * flicker,
        )
        ..quadraticBezierTo(at.dx + 7, at.dy - 2, at.dx + 2, at.dy + 3)
        ..close();
      c.drawPath(flame, Paint()..color = const Color(0xffffd087));
      c.drawCircle(at, 2.3, Paint()..color = const Color(0xfffff4c8));
    }
    c.restore();
  }

  void _weather(Canvas c, Rect view, {bool storm = false}) {
    final count = reducedMotion
        ? 28
        : storm
        ? 130
        : rainy
        ? 90
        : 65;
    final t = reducedMotion ? 0.0 : time;
    final paint = Paint()
      ..color = Color.fromRGBO(
        238,
        244,
        242,
        storm
            ? .68
            : rainy
            ? .30
            : .72,
      )
      ..strokeWidth = rainy ? 1 : 1.8
      ..strokeCap = StrokeCap.round;
    for (var i = 0; i < count; i++) {
      final x =
          view.left +
          (i * 137.37 +
                  t *
                      (storm
                          ? 180
                          : rainy
                          ? -65
                          : 18)) %
              view.width;
      final y =
          view.top +
          (i * 97.13 +
                  t *
                      (rainy
                          ? 360
                          : storm
                          ? 100
                          : 40)) %
              view.height;
      if (rainy || storm) {
        c.drawLine(
          Offset(x, y),
          Offset(x + (storm ? 18 : -5), y + (rainy ? 17 : 5)),
          paint,
        );
      } else {
        c.drawCircle(Offset(x, y), .8 + i % 3 * .45, paint);
      }
    }
  }

  void _label(Canvas c, String text, Offset at) {
    final p = TextPainter(
      text: TextSpan(
        text: text,
        style: const TextStyle(
          fontSize: 11,
          color: Color(0xfff3eddc),
          shadows: [Shadow(color: Color(0xff263b47), blurRadius: 3)],
          fontWeight: FontWeight.w600,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    p.paint(c, at - Offset(p.width / 2, 0));
  }

  void _scenic(Canvas c, Size size) {
    final r = run!, camp = r.section.zone == 'camp';
    final scale = size.width / 1024, height = size.height / scale;
    c.save();
    c.clipRect(Offset.zero & size);
    c.scale(scale);
    sprite(
      c,
      'snow-background',
      Rect.fromLTWH(0, 0, 1024, math.max(height, 683)),
    );
    // Fixed scenic framing preserves the approved full mountain vista.
    final top = math.min(0.0, height - 576);
    final plate = camp ? 'camp-plate' : 'summit-plate';
    // Extend only sky above the fixed composition; no second mountain horizon.
    if (top > 0) {
      final source = assets.source(plate);
      final image = assets.images[assets.manifest['sprites'][plate]['asset']]!;
      c.drawImageRect(
        image,
        Rect.fromLTWH(0, 0, source.width, top * 1.5 + 1),
        Rect.fromLTWH(0, 0, 1024, top + 1),
        Paint()..filterQuality = FilterQuality.high,
      );
    }
    sprite(c, plate, Rect.fromLTWH(0, top, 1024, 683));
    if (camp) {
      final feet = top + 420;
      if (r.sceneStarted) {
        final t = r.sceneSeconds;
        final phase = t < 4
            ? 0
            : t < 9
            ? 1
            : t < 13
            ? 2
            : t < 18
            ? 3
            : t < 24
            ? 4
            : 5;
        const frames = [
          'camp-handshake',
          'camp-pour',
          'camp-handoff',
          'camp-sip',
          'camp-walk',
          'camp-point',
        ];
        final walk = ((t - 18) / 6).clamp(0.0, 1.0);
        final x = phase >= 4 ? 300 + walk * 260 : 300.0;
        final bob = phase == 4 && !reducedMotion ? math.sin(t * 10) * 1.2 : 0.0;
        if (r.sceneDone) {
          sprite(c, 'npc-point', Rect.fromLTWH(x - 35, feet - 205, 220, 220));
        } else {
          final frame = phase == 4
              ? 'camp-step-${[0, 1, 2, 1][(t * 5).floor() % 4]}'
              : frames[phase];
          if (phase == 0) {
            c.save();
            c.translate(820, 0);
            c.scale(-1, 1);
          }
          sprite(c, frame, Rect.fromLTWH(x, feet - 205 + bob, 220, 220));
          if (phase == 0) c.restore();
        }
        if (phase >= 1 && phase <= 3) {
          for (var i = 0; i < 3; i++) {
            final age = (time * .4 + i * .33) % 1;
            c.drawCircle(
              Offset(x + 126 + math.sin(age * 7) * 3, feet - 77 - age * 30),
              3 + age * 3,
              Paint()..color = Color.fromRGBO(246, 239, 215, (1 - age) * .28),
            );
          }
        }
        if (r.sceneDone) {
          _hero(c, r.player.x, feet, scale: 2.8, face: r.facing);
        }
      } else {
        // The greeter remains at the tent while the player approaches.
        c.save();
        c.translate(900, 0);
        c.scale(-1, 1);
        sprite(c, 'npc-welcome', Rect.fromLTWH(340, feet - 205, 220, 220));
        c.restore();
        _hero(c, r.player.x, feet, scale: 2.8, face: r.facing);
      }
      _weather(c, Rect.fromLTWH(0, 0, 1024, height));
    } else {
      final dawn = ((r.sceneSeconds - 5) / 28).clamp(0.0, 1.0);
      // The moving sun is separate from the painted vista and clipped at its horizon.
      c.save();
      c.clipRect(Rect.fromLTWH(740, top + 65, 250, 79));
      final sun = Offset(868, top + 160 - dawn * 40);
      c.drawCircle(
        sun,
        54,
        Paint()
          ..shader = ui.Gradient.radial(sun, 54, [
            Color.fromRGBO(255, 220, 142, dawn * .65),
            Colors.transparent,
          ]),
      );
      c.drawCircle(
        sun,
        14,
        Paint()..color = Color.fromRGBO(255, 244, 180, dawn),
      );
      c.restore();
      c.drawRect(
        Rect.fromLTWH(0, 0, 1024, height),
        Paint()..color = Color.fromRGBO(22, 42, 76, (1 - dawn) * .72),
      );
      final x = r.player.x;
      final feet = top + 285 + math.max(0, 255 - x) * .015;
      _hero(
        c,
        x,
        feet,
        scale: 1.6,
        face: r.sceneSeconds > 39 ? -1 : r.facing,
        pose: r.cinematic ? 'hero-idle' : null,
      );
    }
    c.restore();
  }

  @override
  bool shouldRepaint(covariant AlpineScene old) => true;
}
