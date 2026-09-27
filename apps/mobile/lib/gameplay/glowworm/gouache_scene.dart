import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v1.dart';
import '../../levels/level_document_v2.dart';
import '../world/level_simulation.dart';
import '../world/mechanism_simulation.dart';
import 'gouache_assets.dart';
import 'sectioned_run.dart';

class GouacheScene extends CustomPainter {
  GouacheScene({
    required this.assets,
    required this.world,
    this.run,
    this.reducedMotion = false,
    this.time = 0,
    this.outdoor = false,
  });
  final GouacheAssets assets;
  final LevelSimulation world;
  final SectionedRun? run;
  final bool reducedMotion, outdoor;
  final double time;
  final paintFill = Paint();
  late Canvas canvas;
  late Rect view;
  bool get pasture => run?.section.zone == 'pasture' || outdoor;
  bool get ferry => run?.section.ferry ?? false;
  Color get teal => const Color(0xff68cec6);
  Rect box(LevelEntity e) =>
      Rect.fromLTWH(e.x * 32.0, e.y * 32.0, e.width * 32.0, e.height * 32.0);
  void sprite(String name, Rect rect, {double opacity = 1}) =>
      assets.draw(canvas, name, rect, opacity: opacity);
  void text(
    String label,
    Offset at, {
    double size = 12,
    Color color = const Color(0xffeee7d7),
  }) {
    final p = TextPainter(
      text: TextSpan(
        text: label,
        style: TextStyle(
          fontSize: size,
          color: color,
          fontWeight: FontWeight.w600,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    p.paint(canvas, at - Offset(p.width / 2, p.height / 2));
  }

  @override
  void paint(Canvas c, Size size) {
    canvas = c;
    final player = run?.player ?? world.player;
    final scale = size.width / 800;
    final height = size.height / scale;
    final cameraX = (player.x - 280)
        .clamp(0, math.max(0, world.geometry.width - 800))
        .toDouble();
    final cameraY = (player.y - height * .63)
        .clamp(0, math.max(0, world.geometry.height - height))
        .toDouble();
    view = Rect.fromLTWH(cameraX, cameraY, 800, height);
    c.save();
    c.clipRect(Offset.zero & size);
    c.scale(scale);
    final hall = ferry && (run?.cruiseSeconds ?? 0) >= 34;
    sprite(
      pasture
          ? 'pasture-background'
          : hall
          ? 'hall-background'
          : ferry
          ? 'corridor-background'
          : 'cave-background',
      Rect.fromLTWH(
        -24 - (reducedMotion ? 0 : cameraX * .012 % 24),
        -12,
        848,
        height + 24,
      ),
    );
    if (hall) {
      final fade = (((run?.cruiseSeconds ?? 0) - 34) / 12).clamp(0.0, 1.0);
      if (fade < 1) {
        sprite(
          'corridor-background',
          Rect.fromLTWH(0, 0, 800, height),
          opacity: 1 - fade,
        );
      }
    }
    if (ferry && (run?.cruiseSeconds ?? 0) >= 92) {
      sprite(
        'exit-background',
        Rect.fromLTWH(0, 0, 800, height),
        opacity: (((run?.cruiseSeconds ?? 0) - 92) / 12).clamp(0, 1),
      );
    }
    c.translate(-cameraX, -cameraY);
    _terrain();
    if (!pasture) _ceiling();
    for (final v in world.mechanisms?.views ?? <MechanismView>[]) {
      if (box(v.entity).inflate(220).overlaps(view)) _entity(v);
    }
    if (ferry) {
      _scenicAtmosphere();
      _ferry();
    }
    if ((run?.deathSeconds ?? 0) > 0) {
      final death = run!.deathPose!, progress = 1 - run!.deathSeconds / .45;
      for (var i = 0; i < 18; i++) {
        final angle = i * 2.399;
        final offset =
            Offset(math.cos(angle), math.sin(angle)) *
            (8 + progress * (20 + i));
        canvas.drawOval(
          Rect.fromCenter(
            center: Offset(death.x, death.y) + offset,
            width: 2 + i % 3,
            height: 3 + i % 4,
          ),
          Paint()
            ..color =
                (i.isEven ? const Color(0xffeee7d7) : const Color(0xffe4c58c))
                    .withValues(alpha: 1 - progress),
        );
      }
    } else if (!(run?.onBoat ?? false)) {
      _hero();
    }
    if (!pasture && !ferry) _darkness();
    if (!pasture) _waterGlints();
    if (run?.completed ?? false) {
      text('GLOWWORM CAVERN', Offset(player.x, player.y - 90), size: 22);
    }
    c.restore();
  }

  void _terrain() {
    final level = world.mechanisms!.level;
    // Paint contiguous top runs; continuous fill covers tile seams beneath them.
    final x0 = (view.left / 32).floor().clamp(0, level.width - 1),
        x1 = (view.right / 32).ceil().clamp(0, level.width);
    for (var x = x0; x < x1; x++) {
      for (var y = 0; y < level.height; y++) {
        final cell = level.terrain[y * level.width + x];
        if (cell == TerrainKind.empty) continue;
        final top =
            y == 0 ||
            level.terrain[(y - 1) * level.width + x] == TerrainKind.empty;
        if (!top) continue;
        if (cell == TerrainKind.oneWay) {
          sprite(
            pasture ? 'grass-top' : 'cave-top',
            Rect.fromLTWH(x * 32.0, y * 32.0, 33, 12),
          );
          continue;
        }
        var end = x + 1;
        while (end < x1 &&
            level.terrain[y * level.width + end] == cell &&
            (y == 0 ||
                level.terrain[(y - 1) * level.width + end] ==
                    TerrainKind.empty)) {
          end++;
        }
        final width = (end - x) * 32.0;
        canvas.drawRect(
          Rect.fromLTWH(
            x * 32.0,
            y * 32.0,
            width,
            world.geometry.height - y * 32,
          ),
          paintFill..color = Color(pasture ? 0xff465f54 : 0xff142b37),
        );
        for (var tx = x * 32.0; tx < end * 32; tx += 192) {
          final w = math.min(192.0, end * 32 - tx);
          canvas.save();
          canvas.clipRect(
            Rect.fromLTWH(tx, y * 32.0, w, world.geometry.height - y * 32),
          );
          final fillName = pasture ? 'grass-fill' : 'cave-fill';
          final source = assets.source(fillName);
          final tileHeight = 192 * source.height / source.width;
          for (
            var ty = y * 32.0 + 48;
            ty < math.min(world.geometry.height, view.bottom + tileHeight);
            ty += tileHeight
          ) {
            sprite(fillName, Rect.fromLTWH(tx, ty, 193, tileHeight + 1));
          }
          sprite(
            pasture ? 'grass-top' : 'cave-top',
            Rect.fromLTWH(tx, y * 32.0, 192, 85),
          );
          canvas.restore();
        }
        x = end - 1;
        break;
      }
    }
    for (final e in world.cavern?.of(ComponentKind.slope) ?? <LevelEntity>[]) {
      final b = box(e);
      final rise = e.flag('risesRight');
      final path = Path()
        ..moveTo(b.left, rise ? b.bottom : b.top)
        ..lineTo(b.right, rise ? b.top : b.bottom)
        ..lineTo(b.right, b.bottom + 24)
        ..lineTo(b.left, b.bottom + 24)
        ..close();
      canvas.save();
      canvas.clipPath(path);
      sprite(pasture ? 'grass-fill' : 'cave-fill', b.inflate(2));
      canvas.restore();
      canvas.save();
      canvas.translate(b.left, rise ? b.bottom : b.top);
      canvas.rotate(math.atan2(rise ? -b.height : b.height, b.width));
      sprite(
        pasture ? 'grass-top' : 'cave-top',
        Rect.fromLTWH(
          0,
          0,
          math.sqrt(b.width * b.width + b.height * b.height),
          48,
        ),
      );
      canvas.restore();
    }
  }

  void _entity(MechanismView v) {
    final e = v.entity, b = box(e), cavern = world.cavern;
    switch (e.kind) {
      case ComponentKind.checkpoint:
      case ComponentKind.fixedLamp:
        sprite('lamp', Rect.fromLTWH(b.left - 8, b.bottom - 62, 34, 62));
        _halo(
          Offset(b.left + 20, b.bottom - 35),
          55,
          const Color(0xfff1d9ab),
          .18,
        );
      case ComponentKind.goal:
        if (ferry) {
          sprite('lamp', Rect.fromLTWH(b.left - 12, b.bottom - 76, 44, 76));
          _halo(b.center, 75, const Color(0xfff1d9ab), .25);
        }
      case ComponentKind.foldingBridge:
        final length = e.width * 32.0;
        canvas.save();
        canvas.translate(b.left, b.top);
        canvas.rotate(-(1 - v.foldProgress) * math.pi / 2);
        sprite('bridge', Rect.fromLTWH(0, -4, length, 24));
        canvas.restore();
        sprite('catch', Rect.fromLTWH(b.right - 8, b.top - 4, 24, 24));
        _shore(e);
      case ComponentKind.compassBridge:
        sprite('ring', b);
        for (final item in [
          ('N', Offset(b.center.dx, b.top + 12)),
          ('E', Offset(b.right - 12, b.center.dy)),
          ('S', Offset(b.center.dx, b.bottom - 12)),
          ('W', Offset(b.left + 12, b.center.dy)),
        ]) {
          text(item.$1, item.$2, size: 13);
        }
        canvas.save();
        canvas.translate(b.center.dx, b.center.dy);
        canvas.rotate(v.bridgeAngle);
        sprite('bridge', Rect.fromLTWH(-b.width / 2, -6, b.width, 20));
        sprite(
          'pointer',
          Rect.fromLTWH(-8, -b.height * .37, 16, b.height * .37),
        );
        canvas.restore();
        sprite('catch', Rect.fromLTWH(b.center.dx - 14, b.bottom - 6, 28, 25));
        _shore(e);
      case ComponentKind.prismBridge:
        sprite('mirror', Rect.fromLTWH(b.left, b.top, 32, 64));
        sprite('receiver', Rect.fromLTWH(b.right - 24, b.top, 24, 64));
        canvas.drawLine(
          Offset(b.left + 22, b.top + 23),
          Offset(
            b.right - 12,
            b.top + 23 + (v.active ? 0 : (v.inputValue ?? 0) / 1000 * 65),
          ),
          Paint()
            ..color = const Color(0xfff1d9ab)
            ..strokeWidth = 2,
        );
        if (v.active) {
          sprite('bridge', Rect.fromLTWH(b.left, b.bottom - 32, b.width, 15));
        }
        _shore(e);
      case ComponentKind.glowThread:
        final length = b.height - e.integer('clearance');
        sprite('thread', Rect.fromLTWH(b.center.dx - 3, b.top, 6, length));
        _halo(Offset(b.center.dx, b.top), 15, teal, .2);
      case ComponentKind.sideCurrent:
        final strength = cavern?.currentStrength(e) ?? .12;
        sprite('rock-mouth', Rect.fromLTWH(b.left - 34, b.top - 34, 50, 70));
        sprite(
          'current',
          Rect.fromLTWH(
            b.left,
            b.bottom - 12 - 16 * strength,
            b.width,
            18 + 16 * strength,
          ),
          opacity: .35 + .65 * strength,
        );
      case ComponentKind.crumblingLedge:
        final fraction = cavern?.crackFraction(e) ?? 0;
        if (fraction < 1) {
          sprite('cracked', Rect.fromLTWH(b.left, b.top, b.width, 28));
          if (fraction > 0) {
            canvas.drawLine(
              b.topLeft,
              b.topRight,
              Paint()
                ..strokeWidth = 2
                ..color = Color.lerp(
                  const Color(0xffeee7d7),
                  const Color(0xffe4c58c),
                  fraction,
                )!,
            );
          }
        }
      case ComponentKind.lowArch:
        // Painted rock ceiling ends at the exact 20 px logical clearance.
        sprite(
          'cave-fill',
          Rect.fromLTWH(b.left, b.top, b.width, b.height - 20),
        );
      case ComponentKind.lightSwarm:
        final swarm = cavern?.swarms
            .where((s) => s.entity.id == e.id)
            .firstOrNull;
        if (swarm != null) {
          for (var i = 0; i < 9; i++) {
            final t = reducedMotion ? 0 : time;
            final at = Offset(
              swarm.x + math.sin(i * 2.1 + t) * 14,
              swarm.y + math.cos(i * 1.7 + t * .6) * 12,
            );
            _halo(at, 7, teal, .35);
            canvas.drawCircle(
              at,
              1.8,
              paintFill..color = const Color(0xffd4f3db),
            );
          }
        }
      default:
        break;
    }
  }

  void _shore(LevelEntity e) {
    final a = e.activation;
    if (a == null) return;
    final rect = Rect.fromLTWH(
      a.x * 32.0,
      (a.y + a.height) * 32.0 - 3,
      a.width * 32.0,
      3,
    );
    canvas.drawRect(rect, paintFill..color = const Color(0xffe4c58c));
  }

  void _hero() {
    final p = run?.player ?? world.player;
    final slide = world.cavern?.sliding ?? false;
    final facing = world.cavern?.facing ?? (p.velocityX < 0 ? -1 : 1);
    final frame = run?.completed ?? false
        ? 15
        : run?.onBoat ?? false
        ? 13
        : slide
        ? 9
        : !p.grounded
        ? (p.velocityY < 0 ? 5 : 6)
        : p.velocityX.abs() > 5
        ? 1 + (time * 9).floor() % 4
        : 0;
    final src = assets.source('hero-$frame'), idle = assets.source('hero-0');
    final h = 42 * src.height / idle.height, w = h * src.width / src.height;
    final foot = p.y + (slide ? 8 : 14);
    canvas.save();
    canvas.translate(p.x, foot);
    canvas.scale(facing.toDouble(), 1);
    sprite('hero-$frame', Rect.fromLTWH(-w * .5, -h, w, h));
    canvas.restore();
  }

  void _ferry() {
    final r = run!;
    final x = r.boatX, y = 768.0;
    sprite('boat', Rect.fromLTWH(x - 90, y - 10, 180, 42));
    sprite('dock', const Rect.fromLTWH(2100, 764, 150, 36));
    final boarding = r.ferryPhase == FerryPhase.boarding;
    final aboard = r.npcAboard;
    final nx = aboard
        ? x + 32
        : boarding
        ? 2250 - (boardingProgress(r) * (2250 - x - 32))
        : 2250;
    final frame = aboard
        ? (reducedMotion
              ? 4
              : r.cruiseSeconds >= 44 && r.cruiseSeconds < 52
              ? 6
              : 4 + (time * .6).floor() % 2)
        : boarding
        ? 2
        : 1;
    final source = assets.source('npc-$frame');
    final h = aboard ? 44.0 : 56.0;
    sprite(
      'npc-$frame',
      Rect.fromLTWH(
        nx - h * source.width / source.height / 2,
        y - h - 3,
        h * source.width / source.height,
        h,
      ),
    );
    if (aboard) {
      canvas.save();
      canvas.translate(x + 34, y - 7);
      canvas.rotate(reducedMotion ? -.12 : math.sin(time * .8) * .12 - .12);
      sprite('oar', const Rect.fromLTWH(-20, -3, 120, 9));
      canvas.restore();
    }
    // Hull is painted after the passengers in the final pass below.
    if (r.onBoat) {
      _hero();
      sprite('hull', Rect.fromLTWH(x - 90, y + 3, 180, 28));
    }
  }

  double boardingProgress(SectionedRun r) =>
      (r.boardingSeconds / 3).clamp(0, 1);
  void _ceiling() {
    if (pasture) return;
    final colony = (run?.sectionIndex ?? 10) >= 10 || ferry;
    for (var x = (view.left / 230).floor() * 230.0; x < view.right; x += 230) {
      sprite(
        'stalactite',
        Rect.fromLTWH(x, view.top - 55, 180, 105),
        opacity: .65,
      );
      if (colony) {
        sprite(
          'larvae',
          Rect.fromLTWH(x + 50, view.top + 12, 45, 35),
          opacity: .8,
        );
      }
    }
  }

  void _halo(Offset at, double radius, Color color, double alpha) {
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

  Path _light(Offset origin, double radius, {double? direction}) {
    final result = Path();
    final circle = direction == null;
    final start = circle ? 0 : direction - .42;
    final extent = circle ? math.pi * 2 : .84;
    final count = circle ? 64 : 32;
    if (!circle) result.moveTo(origin.dx, origin.dy);
    final level = world.mechanisms!.level;
    for (var i = 0; i <= count; i++) {
      final angle = start + extent * i / count;
      final dx = math.cos(angle), dy = math.sin(angle);
      var distance = 12.0;
      for (; distance < radius; distance += 12) {
        final x = origin.dx + dx * distance, y = origin.dy + dy * distance;
        final gx = (x / 32).floor(), gy = (y / 32).floor();
        if (gx < 0 || gy < 0 || gx >= level.width || gy >= level.height) break;
        if (level.terrain[gy * level.width + gx] == TerrainKind.solid) break;
        if (world.cavern!
            .of(ComponentKind.lowArch)
            .any(
              (e) => Rect.fromLTWH(
                e.x * 32.0,
                e.y * 32.0,
                e.width * 32.0,
                e.height * 32.0 - 20,
              ).contains(Offset(x, y)),
            )) {
          break;
        }
      }
      final point = origin + Offset(dx, dy) * math.min(distance, radius);
      if (i == 0 && circle) {
        result.moveTo(point.dx, point.dy);
      } else {
        result.lineTo(point.dx, point.dy);
      }
    }
    return result..close();
  }

  void _darkness() {
    final cavern = world.cavern;
    if (cavern == null) return;
    final p = world.player;
    canvas.saveLayer(view, Paint());
    canvas.drawRect(view, paintFill..color = const Color(0xf5101b2d));
    void reveal(
      Offset at,
      double radius, {
      double? direction,
      double opacity = 1,
    }) {
      canvas.save();
      canvas.clipPath(_light(at, radius, direction: direction));
      canvas.drawCircle(
        at,
        radius,
        Paint()
          ..blendMode = BlendMode.dstOut
          ..shader = ui.Gradient.radial(
            at,
            radius,
            [
              Colors.white.withValues(alpha: opacity),
              Colors.white.withValues(alpha: opacity * .8),
              Colors.transparent,
            ],
            [0, .6, 1],
          ),
      );
      canvas.restore();
    }

    reveal(Offset(p.x, p.y), 42, opacity: .35);
    if (cavern.lampSeconds > 0) {
      reveal(
        Offset(p.x, p.y - 18),
        cavern.lampRadius,
        direction: cavern.facing == 1 ? 0 : math.pi,
        opacity: (cavern.lampSeconds / 2).clamp(0, 1),
      );
    }
    for (final s in cavern.swarms) {
      if (s.remaining > 0) {
        reveal(
          Offset(s.x, s.y),
          s.radius,
          opacity: (s.remaining / 3).clamp(0, 1),
        );
      } else {
        reveal(Offset(s.x, s.y), 60, opacity: .5);
      }
    }
    for (final e in world.mechanisms!.level.entities.where(
      (e) =>
          e.kind == ComponentKind.fixedLamp ||
          e.kind == ComponentKind.checkpoint,
    )) {
      if (box(e).inflate(300).overlaps(view)) {
        reveal(
          Offset((e.x + .5) * 32, e.y * 32.0 - 12),
          e.kind == ComponentKind.fixedLamp
              ? e.integer('radius').toDouble()
              : 200,
        );
      }
    }
    canvas.restore();
    // Warm narrow cone and cool broad colony stay perceptually distinct.
    if (cavern.lampSeconds > 0) {
      canvas.save();
      canvas.clipPath(
        _light(
          Offset(p.x, p.y - 18),
          cavern.lampRadius,
          direction: cavern.facing == 1 ? 0 : math.pi,
        ),
      );
      _halo(
        Offset(p.x, p.y - 18),
        cavern.lampRadius,
        const Color(0xfff1d9ab),
        .18,
      );
      canvas.restore();
    }
  }

  void _scenicAtmosphere() {
    final r = run!, motion = reducedMotion ? 0.0 : time;
    final hall = (r.cruiseSeconds / 42).clamp(0.0, 1.0);
    // Slow layers share the same small palette; no strobing or camera shake.
    for (var i = 0; i < 90; i++) {
      final x = view.left + (i * 137.31) % 800;
      final y = view.top + 12 + (i * 39.71) % (view.height * .43);
      final alpha =
          (.13 + hall * .3) * (.85 + .15 * math.sin(motion * .35 + i));
      if (i % 4 == 0) _halo(Offset(x, y), 12 + hall * 5, teal, alpha * .25);
      canvas.drawOval(
        Rect.fromCenter(center: Offset(x, y), width: 1.8, height: 2.4),
        Paint()..color = const Color(0xffd4f3db).withValues(alpha: alpha),
      );
      if (i % 3 == 0) {
        canvas.drawLine(
          Offset(x, 789 + i % 27),
          Offset(x + 7, 789 + i % 27),
          Paint()
            ..strokeWidth = 1.4
            ..color = teal.withValues(alpha: alpha * .2),
        );
      }
    }
    // Rippling reflection is clipped into soft horizontal bands below the hull.
    canvas.save();
    final bands = Path();
    for (var i = 0; i < 8; i++) {
      bands.addRect(
        Rect.fromLTWH(
          r.boatX - 110 + math.sin(motion + i) * 3,
          795 + i * 5,
          220,
          3,
        ),
      );
    }
    canvas.clipPath(bands);
    canvas.translate(0, 1588);
    canvas.scale(1, -1);
    sprite('boat', Rect.fromLTWH(r.boatX - 90, 758, 180, 42), opacity: .2);
    canvas.restore();
    if (hall > .6) {
      final fallX = view.left + 665;
      final fallTop = view.top + 95;
      for (var strand = 0; strand < 7; strand++) {
        final x = fallX + strand * 2.2;
        final bend = reducedMotion ? 0.0 : math.sin(motion * .8 + strand) * 1.4;
        final fall = Path()
          ..moveTo(x, fallTop)
          ..cubicTo(x + bend, fallTop + 70, x - bend, 735, x + bend, 785);
        canvas.drawPath(
          fall,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = strand.isEven ? 1.8 : 1
            ..shader = ui.Gradient.linear(
              Offset(x, fallTop),
              Offset(x, 785),
              [
                teal.withValues(alpha: .02),
                const Color(0xffd4f3db).withValues(alpha: .17),
                teal.withValues(alpha: .025),
              ],
              [0, .55, 1],
            ),
        );
      }
      _halo(Offset(fallX + 7, 787), 27, teal, .055);
      for (var i = 0; i < 3; i++) {
        final x =
            view.left +
            110 +
            i * 250 +
            (reducedMotion ? 0 : math.sin(motion * .08 + i) * 16);
        canvas.drawOval(
          Rect.fromCenter(center: Offset(x, 792), width: 270, height: 34),
          Paint()
            ..shader = ui.Gradient.radial(Offset(x, 792), 135, [
              teal.withValues(alpha: .055),
              Colors.transparent,
            ]),
        );
      }
    }
    if (!reducedMotion) {
      for (var i = 0; i < 4; i++) {
        final phase = (time * .35 + i * .29) % 1;
        final x = view.left + 140 + i * 175.0;
        if (phase < .6) {
          final y = view.top + (790 - view.top) * math.pow(phase / .6, 2);
          canvas.drawLine(
            Offset(x, y),
            Offset(x, y + 5),
            Paint()
              ..color = teal.withValues(alpha: .17)
              ..strokeWidth = 1,
          );
        } else {
          final spread = (phase - .6) / .4;
          canvas.drawOval(
            Rect.fromCenter(
              center: Offset(x, 790),
              width: 8 + spread * 36,
              height: 2 + spread * 8,
            ),
            Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = .8
              ..color = teal.withValues(alpha: .16 * (1 - spread)),
          );
        }
      }
    }
  }

  void _waterGlints() {
    if (!ferry) return;
    final motion = reducedMotion ? 0.0 : time;
    for (var i = 0; i < 35; i++) {
      final x = view.left + (i * 79.3 + math.sin(motion + i) * 4) % 800;
      final y = 800.0 + (i * 17) % 160;
      canvas.drawLine(
        Offset(x, y),
        Offset(x + 12 + i % 11, y),
        Paint()
          ..strokeWidth = 1
          ..color = teal.withValues(alpha: .08 + (i % 4) * .035),
      );
    }
  }

  @override
  bool shouldRepaint(covariant GouacheScene oldDelegate) => true;
}
