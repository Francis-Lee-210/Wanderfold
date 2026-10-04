import 'dart:math' as math;

import '../easter_eggs/meeting_scene.dart';

import '../alpine/alpine_fallback.dart';

import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v1.dart';
import '../../levels/level_document_v2.dart';
import '../world/level_simulation.dart';
import '../world/mechanism_simulation.dart';
import '../flame/paper_decorations.dart';
import 'gouache_prism_bridge.dart';
import '../chapter_mechanism_cues.dart';
import 'cavern_mechanics.dart';
import 'gouache_assets.dart';
import 'gouache_dissolve.dart';
import 'gouache_mooring.dart';
import 'gouache_paddle.dart';
import 'gouache_scenery.dart';
import 'gouache_geometry.dart';
import 'gouache_terrain.dart';
import 'gouache_shared_mechanisms.dart';
import 'sectioned_run.dart';
import 'scenic_ferry.dart';

/// Full light footprints deliberately pass through terrain and low arches.
Path glowwormLightFootprint(Offset origin, double radius, {double? direction}) {
  final bounds = Rect.fromCircle(center: origin, radius: radius);
  if (direction == null) return Path()..addOval(bounds);
  return Path()
    ..moveTo(origin.dx, origin.dy)
    ..arcTo(bounds, direction - .42, .84, false)
    ..close();
}

bool ordinaryCaveOutdoors(LevelDocumentV2 level) => switch (level.themeId) {
  'glowworm-outdoor' => true,
  'glowworm-cave' => false,
  _ => !level.entities.any((entity) => entity.kind == ComponentKind.headlamp),
};

class GouacheScene extends CustomPainter {
  static final _decorationCache = Expando<PaperDecorations>();
  GouacheScene({
    required this.assets,
    required this.world,
    this.run,
    this.reducedMotion = false,
    double time = 0,
    this.outdoor = false,
    this.inspectionLighting = false,
    this.mechanismPreview,
    this.viewport,
    this.activeTargetId,
    Listenable? repaint,
    // Keep the existing public time argument while reading live run time per paint.
    // ignore: prefer_initializing_formals
  }) : _time = time,
       super(repaint: Listenable.merge([repaint, assets]));
  final GouacheAssets assets;
  final LevelSimulation world;
  final SectionedRun? run;
  final bool reducedMotion, outdoor;
  final bool inspectionLighting;
  final MechanismSimulation? mechanismPreview;
  final Rect? viewport;
  final String? activeTargetId;
  MechanismSimulation get mechanisms => mechanismPreview ?? world.mechanisms!;
  final double _time;
  double get time => run?.elapsedSeconds ?? _time;
  final paintFill = Paint();
  late Canvas canvas;
  late Rect view;
  final _nearPaddles = <GouachePaddle>[];
  double _restingPaddleOpacity = 0;
  bool get pasture => run?.section.zone == 'pasture' || outdoor;
  bool get ferry => run?.section.ferry ?? false;
  double get _caveRoof => GouacheGeometry.of(world.mechanisms!.level).roof;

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

  Set<String> _nearbyStations = {};

  @override
  void paint(Canvas c, Size size) {
    _nearbyStations = world.nearbyStations.toSet();
    canvas = c;
    _nearPaddles.clear();
    _restingPaddleOpacity = 0;
    if (run?.meeting case final room?) {
      paintMeetingScene(
        c,
        size,
        assets,
        room,
        paintTraveller: _hero,
        reducedMotion: reducedMotion,
      );
      return;
    }
    final player = run?.player ?? world.player;
    final seconds = run?.scenicStorySeconds ?? 0;
    double smooth(double v) {
      final t = v.clamp(0.0, 1.0);
      return t * t * (3 - 2 * t);
    }

    final reveal = ferry && !reducedMotion
        ? smooth((seconds - 24) / 16) * (1 - smooth((seconds - 94) / 22))
        : 0.0;
    final viewportWidth = viewport?.width ?? 800 * (1 + reveal * .23);
    final scale = size.width / viewportWidth;
    final height = size.height / scale;
    final cameraX =
        viewport?.left ??
        (player.x - viewportWidth * .35)
            .clamp(0, math.max(0, world.geometry.width - viewportWidth))
            .toDouble();
    final cameraY =
        viewport?.top ??
        (player.y - height * .63)
            .clamp(0, math.max(0, world.geometry.height - height))
            .toDouble();
    view = Rect.fromLTWH(cameraX, cameraY, viewportWidth, height);
    c.save();
    c.clipRect(Offset.zero & size);
    c.scale(scale);
    void backdrop(String name, double opacity) {
      if (opacity <= 0) return;
      final source = assets.source(name);
      final aspect = source.width / source.height;
      final wide = math.max(viewportWidth * 1.2, (height + 60) * aspect);
      final drawnHeight = wide / aspect;
      final offset = cameraX * .22;
      for (
        var i = (offset / wide).floor();
        i * wide < offset + viewportWidth;
        i++
      ) {
        c.save();
        final x = i * wide - offset;
        if (i.isOdd) {
          c.translate(x * 2 + wide, 0);
          c.scale(-1, 1);
        }
        sprite(
          name,
          Rect.fromLTWH(
            x,
            ferry
                ? 790 - cameraY - drawnHeight * .72
                : (height - drawnHeight) / 2,
            wide + 1,
            drawnHeight,
          ),
          opacity: opacity,
        );
        c.restore();
      }
    }

    backdrop(
      pasture
          ? 'pasture-background'
          : ferry
          ? 'corridor-background'
          : 'cave-background',
      1,
    );
    if (ferry) {
      backdrop('hall-background', smooth((seconds - 28) / 16));
      backdrop('exit-background', smooth((seconds - 98) / 18));
    }
    c.translate(-cameraX, -cameraY);
    final scenery = GouacheScenery(
      c,
      assets,
      view,
      time: time,
      seed: run?.sectionIndex ?? 0,
      reducedMotion: reducedMotion,
    );
    final level = world.mechanisms!.level;
    final decorations = run == null
        ? _decorationCache[level] ??= PaperDecorations(level)
        : null;
    decorations?.paint(c, 'back', view, assets.fallbackAtlas);
    _terrain();
    paintAlpineFallback(c, world);
    if (!pasture && !ferry) {
      scenery.ceiling(roof: _caveRoof);
    }
    if (run == null) {
      paintSharedGouacheMechanisms(
        c,
        mechanisms,
        assets,
        view,
        activeTargetId: activeTargetId,
        nearbyTargetIds: {
          ...world.nearbyStations,
          ...world.eligibleMovingIds,
          if (world.riddenTransport case final transport?) transport.entity.id,
        },
        paintFeedback: false,
        world: world,
        reducedMotion: reducedMotion,
      );
    }
    for (final v in mechanisms.views) {
      if (run == null && sharedThemeMechanismKinds.contains(v.entity.kind)) {
        continue;
      }
      if (box(v.entity).inflate(220).overlaps(view)) _entity(v);
    }
    if (ferry) {
      scenery.voyage(seconds, run!.boatX);
      scenery.mooring();
      _ferry();
    }
    decorations?.paint(c, 'front', view, assets.fallbackAtlas);
    if (!(run?.onBoat ?? false)) {
      _hero();
    }
    if (ferry) _ferryForeground();
    if (!pasture && !ferry) {
      _darkness();
      if (world.cavern?.swarms.any((s) => s.entity.x * 32 < view.right) ??
          false) {
        scenery.colonyPoints(roof: _caveRoof);
      }
    }
    if (!pasture) _waterGlints();
    if (run == null) {
      // Device bodies stay inside the cave's authored lighting. Input, timer,
      // linked-result and Marked shore cues remain legible beyond the lamp.
      paintSharedGouacheMechanisms(
        c,
        mechanisms,
        assets,
        view,
        activeTargetId: activeTargetId,
        nearbyTargetIds: {
          ...world.nearbyStations,
          ...world.eligibleMovingIds,
          if (world.riddenTransport case final transport?) transport.entity.id,
        },
        paintBodies: false,
        world: world,
        reducedMotion: reducedMotion,
      );
    }
    if (run?.completed ?? false) {
      text('GLOWWORM CAVERN', Offset(player.x, player.y - 90), size: 22);
    }
    c.restore();
  }

  void _terrain() {
    final level = world.mechanisms!.level;
    if (!ferry) {
      GouacheTerrain(
        assets,
        level,
        pasture ? 'pasture' : 'limestone',
      ).paint(canvas, view);
      return;
    }
    for (final surface in GouacheGeometry.of(level).surfaces) {
      final runRect = surface.$1;
      if (ferry && surface.$2) continue; // Docked ferry deck.
      if (!runRect.overlaps(view)) continue;
      canvas.save();
      canvas.clipRect(runRect);
      canvas.drawRect(
        runRect,
        paintFill..color = Color(pasture ? 0xff77715a : 0xff142b37),
      );
      for (
        var row = 0;
        runRect.top + 48 + row * 128 <
            math.min(runRect.bottom, view.bottom + 128);
        row++
      ) {
        final ty = runRect.top + 48 + row * 128;
        final anchor = runRect.left - (row.isOdd ? 120 : 0);
        final firstTile = ((math.max(runRect.left, view.left) - anchor) / 240)
            .floor();
        for (
          var tile = firstTile;
          anchor + tile * 240 < math.min(runRect.right, view.right);
          tile++
        ) {
          final tx = anchor + tile * 240;
          canvas.save();
          if ((tile + row).isOdd) {
            canvas.translate(tx * 2 + 241, 0);
            canvas.scale(-1, 1);
          }
          sprite(
            pasture ? 'grass-fill' : 'cave-fill',
            Rect.fromLTWH(tx, ty, 241, 129),
          );
          canvas.restore();
        }
      }
      final firstCap =
          ((math.max(runRect.left, view.left) - runRect.left) / 288).floor();
      for (
        var tile = firstCap;
        runRect.left + tile * 288 < math.min(runRect.right, view.right);
        tile++
      ) {
        final tx = runRect.left + tile * 288;
        canvas.save();
        if (tile.isOdd) {
          canvas.translate(tx * 2 + 289, 0);
          canvas.scale(-1, 1);
        }
        sprite(
          pasture ? 'grass-top' : 'cave-top',
          Rect.fromLTWH(tx, runRect.top - (pasture ? 10 : 3), 289, 85),
        );
        canvas.restore();
      }
      canvas.drawRect(
        runRect,
        Paint()
          ..shader = ui.Gradient.linear(
            runRect.topLeft,
            runRect.topLeft + const Offset(0, 300),
            [Colors.transparent, Color(pasture ? 0x66463f35 : 0x88101b2d)],
          ),
      );
      canvas.restore();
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
      canvas.drawPath(
        path,
        paintFill..color = Color(pasture ? 0xff77715a : 0xff142b37),
      );
      sprite(
        pasture ? 'grass-fill' : 'cave-fill',
        Rect.fromLTRB(b.left, b.top, b.right, b.bottom + 24),
      );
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
        if (run == null || ferry) {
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

      case ComponentKind.prismBridge:
        paintGouachePrismBridge(
          canvas,
          v,
          sprite: (id, rect) => sprite(id, rect),
          label: (value, at) => text(value, at, size: 11),
        );

      case ComponentKind.spikeUp:
        // A pointed limestone fang: silhouette and lethal bounds share the tile.
        canvas.save();
        canvas.translate(b.center.dx, b.bottom);
        canvas.scale(1, -1);
        sprite('stalactite', Rect.fromLTWH(-b.width / 2, 0, b.width, b.height));
        canvas.restore();
      case ComponentKind.slideZone:
        final level = world.mechanisms!.level;
        final gx = e.x;
        var gy = e.y;
        while (gy < level.height &&
            level.terrain[gy * level.width + gx] == TerrainKind.empty) {
          gy++;
        }
        if (gy < level.height) {
          final x = gx * 32.0;
          var y = gy * 32.0;
          for (final slope in cavern!.of(ComponentKind.slope)) {
            if (x >= slope.x * 32 && x <= (slope.x + slope.width) * 32) {
              y = cavern.slopeY(slope, x);
            }
          }
          paintChapterSlideSign(
            canvas,
            Offset(x - 18, y),
            assets: assets,
            cave: !pasture,
          );
        }
      case ComponentKind.glowThread:
        final attachedToArch = cavern!
            .of(ComponentKind.lowArch)
            .any(
              (arch) =>
                  box(arch).left <= b.center.dx &&
                  box(arch).right >= b.center.dx,
            );
        if (!attachedToArch) {
          final roof = _caveRoof;
          sprite(
            'ceiling-pendant',
            Rect.fromLTRB(
              b.center.dx - 30,
              roof - 24,
              b.center.dx + 30,
              b.top + 5,
            ),
          );
        }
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
        // The hanging mass joins the roof; its lowest tip leaves slide clearance.
        sprite(
          'ceiling-pendant',
          Rect.fromLTRB(b.left, hangingRockRoot(e), b.right, b.bottom - 20),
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
    paintChapterMechanismCue(
      canvas,
      v,
      assets: assets,
      material: e.kind == ComponentKind.prismBridge
          ? ChapterCueMaterial.light
          : pasture
          ? ChapterCueMaterial.timber
          : ChapterCueMaterial.limestone,
      nearby: _nearbyStations.contains(e.id),
      ready: world.cavern?.stationReady(e.id) ?? v.inputValue != null,
      reducedMotion: reducedMotion,
    );
  }

  String get heroPose {
    final p = run?.player ?? world.player;
    if (run == null && (world.cavern?.sliding ?? false)) {
      return sharedGouacheSprite(world.mechanisms!.level, 'slide-hero');
    }
    final frame = run?.completed ?? false
        ? 15
        : run?.onBoat ?? false
        ? ((run!.scenicStorySeconds > 30 && run!.scenicStorySeconds < 100)
              ? 14
              : 13)
        : !p.grounded
        ? (p.velocityY < 0 ? 5 : 6)
        : !(run?.inMeeting ?? false) && (run?.landingSeconds ?? 0) > 0
        ? 7
        : !(run?.inMeeting ?? false) && (world.cavern?.sliding ?? false)
        ? 9
        : p.velocityX.abs() > 5
        ? -1
        : 0;
    final distance = run?.presentationWalkDistance ?? time * p.velocityX.abs();
    return frame == -1
        ? 'stride-${(distance / 112 * 8).floor() % 8}'
        : 'hero-$frame';
  }

  void _hero() {
    if (run?.onBoat ?? false) {
      _boatHero();
      return;
    }
    final p = run?.player ?? world.player;
    final slide =
        !(run?.inMeeting ?? false) && (world.cavern?.sliding ?? false);
    final facing =
        run?.meeting?.facing ??
        world.cavern?.facing ??
        (p.velocityX < 0 ? -1 : 1);
    final name = heroPose;
    final walking = name.startsWith('stride-');
    final src = assets.source(name), idle = assets.source('hero-0');
    final h = walking ? 42 * 400 / 381 : 42 * src.height / idle.height,
        w = h * src.width / src.height;
    final onDeck = ferry && run!.ferryPhase == FerryPhase.shore;
    final dockInset = onDeck
        ? 18 * (1 - (p.x - run!.boatX - 45) / 45).clamp(0.0, 1.0)
        : 0.0;
    final foot = (run?.onBoat ?? false)
        ? 786.0
        : p.y + (slide ? 8 : 14) + dockInset;
    canvas.save();
    canvas.translate(p.x, foot);
    canvas.scale(facing.toDouble(), 1);
    final target = Rect.fromLTWH(
      -w * (walking ? 185 / 350 : .5),
      -h * (walking ? 396 / 400 : 1),
      w,
      h,
    );
    void drawBody() {
      if (walking && !reducedMotion) {
        final distance =
            run?.presentationWalkDistance ?? time * p.velocityX.abs();
        final phase = distance / 112 * 8;
        // A short smooth blend bridges neighbouring low-step silhouettes without
        // stretching the body or changing the contact anchor.
        final t = ((phase - phase.floor() - .5) * 2).clamp(0.0, 1.0);
        final blend = t * t * (3 - 2 * t);
        if (blend == 0) {
          sprite(name, target);
        } else {
          canvas.saveLayer(target.inflate(1), Paint());
          sprite(name, target, opacity: 1 - blend);
          assets.draw(
            canvas,
            'stride-${(phase.floor() + 1) % 8}',
            target,
            opacity: blend,
            blendMode: BlendMode.plus,
          );
          canvas.restore();
        }
      } else {
        sprite(name, target);
      }
    }

    if ((run?.deathSeconds ?? 0) > 0) {
      GouacheDissolve.paint(
        canvas,
        bounds: target,
        progress: 1 - run!.deathSeconds / .45,
        reducedMotion: reducedMotion,
        drawBody: drawBody,
      );
    } else {
      drawBody();
    }
    canvas.restore();
  }

  void _boatHero() {
    // Reuse the old atlas pixels. Only the head changes; cloak, body and feet
    // remain fixed, so looking back never flips the whole passenger.
    const scale = 42 / 291;
    final x = run!.player.x;
    const neckY = 786 - 171 * scale;
    sprite(
      'hero-boat-body',
      Rect.fromLTWH(x - 84 * scale, neckY, 168 * scale, 171 * scale),
    );
    final story = run!.scenicStorySeconds;
    int look(double at) => reducedMotion
        ? (at >= 55.5 && at < 61.4 ? 2 : 0)
        : ScenicFerry.heroLook(at);
    final now = look(story), before = look(story - .38);
    // The change time is found on the deterministic story clock, never the
    // wall clock. Pausing freezes both the gaze and its short transition.
    var blend = 1.0;
    if (now != before && !reducedMotion) {
      var start = story - .38;
      while (look(start) == before && start < story) {
        start += .01;
      }
      final t = ((story - start) / .38).clamp(0.0, 1.0);
      blend = t * t * (3 - 2 * t);
    }
    void head(int pose, double opacity, {bool additive = false}) {
      final up = pose == 2;
      final source = assets.source(up ? 'hero-head-up' : 'hero-head-right');
      canvas.save();
      canvas.translate(x + 15 * scale, neckY);
      if (pose == 1) canvas.scale(-1, 1);
      assets.draw(
        canvas,
        up ? 'hero-head-up' : 'hero-head-right',
        Rect.fromLTWH(
          -(up ? 75 : 81) * scale,
          -source.height * scale,
          source.width * scale,
          source.height * scale,
        ),
        opacity: opacity,
        blendMode: additive ? BlendMode.plus : BlendMode.srcOver,
      );
      canvas.restore();
    }

    if (blend < 1) {
      canvas.saveLayer(Rect.fromLTWH(x - 16, neckY - 18, 34, 20), Paint());
      head(before, 1 - blend);
      head(now, blend, additive: true);
      canvas.restore();
    } else {
      head(now, 1);
    }
  }

  void _ferry() {
    final r = run!;
    final x = r.boatX, y = 768.0;
    sprite('boat', Rect.fromLTWH(x - 90, y - 10, 180, 34));
    final boarding = r.ferryPhase == FerryPhase.boarding;
    final progress = boardingProgress(r);
    final settling = boarding ? GouacheMooring.settleProgress(progress) : 0.0;
    final aboard = r.npcAboard || (boarding && progress >= .82);
    final position = r.npcAboard
        ? Offset(x + 32, y + 25)
        : boarding
        ? GouacheMooring.guideFoot(x, progress)
        : GouacheMooring.waiting;
    final story = r.scenicStorySeconds;
    final cruising = r.ferryPhase == FerryPhase.cruise;
    final rowing = cruising && ScenicFerry.rowing(story);
    final pose = aboard
        ? rowing
              ? 'npc-row-${reducedMotion ? 0 : (time * 1.4).floor() % 2}'
              : cruising
              ? ScenicFerry.guidePose(story)
              : 'npc-row-0'
        : boarding && GouacheMooring.walkProgress(progress) > 0
        ? 'npc-walk-${(time * 8).floor() % 4}'
        : 'npc-1';
    if (boarding) {
      final from = GouacheMooring.bankEnd;
      final delta =
          (GouacheMooring.boatEnd(x) - from) *
          GouacheMooring.gangwayExtension(progress);
      canvas.save();
      canvas.translate(from.dx, from.dy);
      canvas.rotate(math.atan2(delta.dy, delta.dx));
      sprite('bridge', Rect.fromLTWH(0, -3, delta.distance, 9));
      canvas.restore();
    }
    final previous = cruising ? ScenicFerry.guidePose(story - .28) : pose;
    var blend = 1.0;
    if (cruising &&
        previous != ScenicFerry.guidePose(story) &&
        !reducedMotion) {
      var start = story - .28;
      while (ScenicFerry.guidePose(start) == previous && start < story) {
        start += .01;
      }
      blend = ((story - start) / .28).clamp(0.0, 1.0);
    }
    void guide(String frame, double opacity, {bool additive = false}) {
      final source = assets.source(frame);
      final h = frame == 'npc-5' || frame == 'npc-6'
          ? 62.0
          : r.npcAboard
          ? 68.0
          : 56.0 + 12 * settling;
      final w = h * source.width / source.height;
      canvas.save();
      canvas.translate(position.dx, position.dy);
      if (!aboard) canvas.scale(-1, 1);
      assets.draw(
        canvas,
        frame,
        Rect.fromLTWH(-w * (aboard ? .32 : .5), -h, w, h),
        opacity: opacity,
        blendMode: additive ? BlendMode.plus : BlendMode.srcOver,
      );
      canvas.restore();
      if (aboard && frame.startsWith('npc-row-')) {
        _nearPaddles.add(
          GouachePaddle(
            frame,
            Rect.fromLTWH(position.dx - w * .32, position.dy - h, w, h),
            opacity,
          ),
        );
      }
    }

    if (cruising) {
      _restingPaddleOpacity =
          ((story - 55.5) / .28).clamp(0.0, 1.0) *
          ((60.78 - story) / .28).clamp(0.0, 1.0);
    }
    if (blend < 1) {
      canvas.saveLayer(
        Rect.fromLTWH(position.dx - 48, position.dy - 74, 140, 78),
        Paint(),
      );
      guide(previous, 1 - blend);
      guide(pose, blend, additive: true);
      canvas.restore();
    } else {
      guide(pose, 1);
    }
    if (r.onBoat) _hero();
  }

  void _ferryForeground() {
    final boat = assets.source('boat'), hull = assets.source('hull');
    final top = 758 + (hull.top - boat.top) / boat.height * 34;
    // Same source pixels and transform as the boat, including after docking.
    sprite(
      'hull',
      Rect.fromLTWH(run!.boatX - 90, top, 180, hull.height / boat.height * 34),
    );
    for (final paddle in _nearPaddles) {
      paddle.paint(canvas, assets);
    }
    if (_restingPaddleOpacity > 0) {
      final oar = assets.source('oar');
      sprite(
        'oar',
        Rect.fromLTWH(run!.boatX - 12, 773, 92, 92 * oar.height / oar.width),
        opacity: _restingPaddleOpacity,
      );
    }
  }

  double boardingProgress(SectionedRun r) =>
      (r.boardingSeconds / 3).clamp(0, 1);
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

  void _darkness() {
    final cavern = world.cavern;
    if (cavern == null) return;
    // Authoring an explicit indoor scene does not create a headlamp requirement.
    // Keep maps without a lamp legible, even when another cavern mechanism exists.
    if (run == null &&
        !world.mechanisms!.level.entities.any(
          (entity) => entity.kind == ComponentKind.headlamp,
        )) {
      return;
    }
    final p = world.player;
    final lowPose =
        p.grounded && (cavern.sliding || (run?.landingSeconds ?? 0) > 0);
    final origin = Offset(
      p.x +
          cavern.facing *
              (lowPose
                  ? 3
                  : p.velocityX.abs() > 5
                  ? 12
                  : 9),
      p.y - (lowPose ? 7 : 19),
    );
    final speed = (p.velocityX.abs() / 200).clamp(0.0, 1.0);
    final travel = run?.walkDistance ?? time * p.velocityX.abs();
    final sway = reducedMotion || !p.grounded
        ? 0.0
        : math.sin(travel / 112 * math.pi * 4) * .055 * speed;
    final direction =
        (cavern.facing == 1 ? 0.0 : math.pi) + cavern.facing * sway;
    if (!inspectionLighting) {
      canvas.saveLayer(view, Paint());
      canvas.drawRect(view, paintFill..color = const Color(0xff010309));
      void reveal(
        Offset at,
        double radius, {
        double? direction,
        double opacity = 1,
      }) {
        canvas.drawPath(
          glowwormLightFootprint(at, radius, direction: direction),
          Paint()
            ..blendMode = BlendMode.dstOut
            ..maskFilter = direction == null
                ? null
                : const MaskFilter.blur(BlurStyle.normal, 2.5)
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
      }

      reveal(Offset(p.x, p.y), 34, opacity: .18);
      if (cavern.lampSeconds > 0) {
        reveal(
          origin,
          cavern.lampRadius,
          direction: direction,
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
    }
    // The warm fringe rotates around the exact same lamp pivot as its reveal.
    if (cavern.lampSeconds > 0) {
      canvas.drawPath(
        glowwormLightFootprint(origin, cavern.lampRadius, direction: direction),
        Paint()
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 2.5)
          ..shader = ui.Gradient.radial(origin, cavern.lampRadius, [
            const Color(0xfff1d9ab)
                .withValues(alpha: .10 * (cavern.lampSeconds / 2).clamp(0, 1)),
            const Color(0xfff1d9ab).withValues(alpha: 0),
          ]),
      );
    }
  }

  void _waterGlints() {
    if (!ferry) return;
    final motion = reducedMotion ? 0.0 : time;
    for (var i = 0; i < 35; i++) {
      final x =
          ((view.left / 80).floor() + i) * 80.0 + math.sin(motion + i) * 4;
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
