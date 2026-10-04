import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import '../paint_wind_particles.dart';
import '../glowworm/terrain_layout.dart';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_terrain.dart';
import '../world/level_simulation.dart';
import '../world/mechanism_simulation.dart';
import '../glowworm/gouache_shared_mechanisms.dart';
import '../flame/paper_mechanisms.dart';
import '../flame/paper_decorations.dart';
import '../glowworm/gouache_prism_bridge.dart';
import '../chapter_mechanism_cues.dart';
import 'alpine_mechanics.dart';
import 'alpine_landscape.dart';
import 'alpine_landscape_cache.dart';
import 'alpine_module_cache.dart';
import 'alpine_run.dart';

/// Ordinary snapshots share materials and mechanisms. The official run alone
/// adds the bespoke mountain mattes, camp and summit cinematics.
class AlpineScene extends CustomPainter {
  AlpineScene({
    required this.assets,
    required this.world,
    this.run,
    this.landscape,
    this.modules,
    this.reducedMotion = false,
    this.devicePixelRatio = 1,
    this.cameraTopForInspection,
    this.mechanismPreview,
    this.viewport,
    this.activeTargetId,
    Listenable? repaint,
  }) : super(repaint: Listenable.merge([repaint, assets, landscape, modules]));
  final GouacheAssets assets;
  final LevelSimulation world;
  final AlpineRun? run;
  final AlpineLandscapeCache? landscape;
  final AlpineModuleCache? modules;
  final bool reducedMotion;
  final double devicePixelRatio;
  final MechanismSimulation? mechanismPreview;
  final Rect? viewport;
  final String? activeTargetId;
  MechanismSimulation get mechanisms => mechanismPreview ?? world.mechanisms!;

  /// Renderer inspection only; ordinary play follows the simulated player.
  final double Function()? cameraTopForInspection;
  late final decorations = PaperDecorations(level);
  LevelDocumentV2 get level => world.mechanisms!.level;
  double get time => run?.elapsedSeconds ?? world.elapsedSeconds;
  bool get rainy => level.themeId == 'alpine-rain';
  double get heroFacing {
    if (run == null && (world.cavern?.sliding ?? false)) {
      return world.cavern!.facing.toDouble();
    }
    final storm = world.alpine?.storm;
    if (storm != null) return storm.flag('blowsLeft') ? 1.0 : -1.0;
    return run?.facing ??
        (world.cavern?.facing ?? (world.player.velocityX < -.1 ? -1 : 1))
            .toDouble();
  }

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
                  'loose-boulder',
                }.contains(id)
            ? 'rain-$id'
            : id,
        target,
        opacity: opacity,
        colorFilter:
            const {
              'bridge',
              'mirror',
              'receiver',
              'rock',
              'piton',
              'lantern',
              'rock-source',
              'loose-boulder',
            }.contains(id)
            ? AlpineLandscape.opaqueRock
            : null,
        filterQuality: FilterQuality.high,
      );
  Set<String> _nearbyStations = {};

  @override
  void paint(Canvas c, Size size) {
    _nearbyStations = world.nearbyStations.toSet();
    if (run?.section.scenic == true) {
      _scenic(c, size);
      return;
    }
    final width = viewport?.width ?? 720.0;
    final scale = size.width / width, height = size.height / scale;
    final p = world.player;
    final x =
        viewport?.left ??
        (p.x - width * .5)
            .clamp(0.0, math.max(0.0, world.geometry.width - width))
            .toDouble();
    // Upward look-ahead keeps the next few landings and hazard warnings visible.
    final y =
        viewport?.top ??
        (cameraTopForInspection?.call() ?? p.y - height * .72)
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
    if (modules case final cached?) {
      cached.paint(c, view);
    } else if (landscape case final cached?) {
      cached.paint(c, view, pixelsPerWorldUnit: scale * devicePixelRatio);
    } else {
      AlpineLandscape.paint(
        c,
        assets,
        level,
        view,
        officialZone: run?.section.zone,
      );
    }
    // Grips stay in front of both the preview and streamed mountain rows.
    // Baking them into the preview would let a decoded row cover them later.
    for (final e in level.entities.where(
      (e) => e.kind == ComponentKind.climbWall,
    )) {
      AlpineLandscape.cliff(c, assets, level, e, view, official: run != null);
    }
    // Falling bodies pass through one-way crumbling shelves. Draw them above
    // those shelves so the visible ball agrees with its active collision.
    for (final e in level.entities.where(
      (e) => e.kind == ComponentKind.crumblingLedge,
    )) {
      if (box(e).inflate(160).overlaps(view)) _entity(c, e);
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
    ).paint(
      c,
      view,
      surfacesOnly: run != null,
      surfaceDepth: 30,
      flatOnly: run?.section.zone == 'upper',
      edges: run?.section.zone == 'cliff'
          ? TerrainLayout.of(level).edges.map((edge) {
              // Short exit decks continue into the supporting mountain. The
              // canyon-facing end and all physical support remain unchanged.
              if (edge.gradient != 0 || edge.end.dx - edge.start.dx > 32) {
                return edge;
              }
              final leftPeak = edge.start.dx < 360;
              return TerrainEdge(
                edge.start - Offset(leftPeak ? 72 : 0, 0),
                edge.end + Offset(leftPeak ? 0 : 72, 0),
              );
            })
          : null,
    );
    if (run == null) AlpineLandscape.snowSlopes(c, assets, level, view);
    decorations.paint(c, 'front', view, assets.fallbackAtlas);
    paintPaperMechanisms(
      c,
      mechanisms,
      view,
      assets.fallbackAtlas,
      excludedKinds: {
        if (run == null) ...sharedThemeMechanismKinds,
        ...alpineKinds,
        ComponentKind.foldingBridge,
        ComponentKind.prismBridge,
        ComponentKind.crumblingLedge,
        ComponentKind.slope,
        ComponentKind.headlamp,
        ComponentKind.fixedLamp,
      },
    );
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
        paintLinks: false,
        world: world,
        reducedMotion: reducedMotion,
      );
    }
    for (final e in level.entities) {
      if (run == null && sharedThemeMechanismKinds.contains(e.kind)) continue;
      if (e.kind != ComponentKind.crumblingLedge &&
          box(e).inflate(160).overlaps(view)) {
        _entity(c, e);
      }
    }
    final anchor = world.alpine?.anchor;
    if (anchor != null) {
      final start = Offset((anchor.x + .5) * 32, (anchor.y + .5) * 32),
          end = Offset(p.x, p.y + 4);
      paintChapterSafetyRope(
        c,
        assets,
        start,
        end,
        taut: world.alpine!.ropeTaut,
      );
    }
    _hero(
      c,
      p.x,
      p.y +
          (run == null && (world.cavern?.sliding ?? false)
              ? 8
              : world.tuning.playerHalfHeight),
      face: heroFacing,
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
    final b = box(e), state = mechanisms.view(e.id);
    switch (e.kind) {
      case ComponentKind.checkpoint:
      case ComponentKind.goal:
      case ComponentKind.fixedLamp:
        sprite(c, 'lantern', Rect.fromLTWH(b.left - 4, b.bottom - 54, 40, 54));
      case ComponentKind.foldingBridge:
        final deck = state.bounds;
        c.save();
        c.translate(deck.left, deck.top);
        c.rotate(-(1 - state.foldProgress) * math.pi / 2);
        sprite(
          c,
          'bridge',
          Rect.fromLTWH(-4, -7, deck.right - deck.left + 8, 30),
        );
        c.restore();
      case ComponentKind.prismBridge:
        paintGouachePrismBridge(
          c,
          state,
          sprite: (id, rect) {
            if (id == 'bridge') {
              sprite(
                c,
                rainy ? 'rain-rock-flat' : 'snow-rock-flat',
                Rect.fromLTWH(rect.left, rect.top - 3, rect.width, 22),
              );
            } else {
              sprite(c, id, rect);
            }
          },
          label: (value, at) => _label(c, value, at),
        );
      case ComponentKind.crumblingLedge:
        final fraction = world.cavern?.crackFraction(e) ?? 0;
        if (fraction < 1) {
          final frame = (fraction * 6).floor().clamp(0, 5);
          sprite(
            c,
            '${rainy ? 'rain' : 'snow'}-crumble-$frame',
            Rect.fromLTWH(b.left - 8, b.top - 14, b.width + 16, 88),
          );
        }
      case ComponentKind.piton:
        final confirmed = world.alpine?.confirmed.contains(e.id) ?? false;
        sprite(c, 'piton', Rect.fromLTWH(b.left + 7, b.top + 5, 20, 27));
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
    paintChapterMechanismCue(
      c,
      state,
      assets: assets,
      material: e.kind == ComponentKind.prismBridge
          ? ChapterCueMaterial.light
          : rainy
          ? ChapterCueMaterial.timber
          : ChapterCueMaterial.snow,
      nearby: _nearbyStations.contains(e.id),
      ready: world.cavern?.stationReady(e.id) ?? state.inputValue != null,
      reducedMotion: reducedMotion,
    );
  }

  void _hazards(Canvas c, Rect view) {
    for (final h in world.alpine?.hazards ?? <AlpineHazardView>[]) {
      final b = box(h.entity);
      if (!b.overlaps(view)) continue;
      final snowball = h.entity.kind == ComponentKind.avalanche;
      if (snowball &&
          h.phase != AlpineHazardPhase.falling &&
          h.phase != AlpineHazardPhase.clear) {
        final shake = h.phase == AlpineHazardPhase.warning && !reducedMotion
            ? math.sin(time * 24) * 1.5
            : 0.0;
        sprite(
          c,
          'snowball',
          Rect.fromLTWH(b.center.dx - 36 + shake, b.top - 70, 72, 72),
        );
      }
      if (h.entity.kind == ComponentKind.rockfall) {
        // The official outlet is part of the cached regional mountain. The
        // old freestanding cutout only remains for imported legacy snapshots.
        if (run == null) {
          final rightRoot =
              (h.entity.x + h.entity.width / 2).floor() + 1 < level.width &&
              level
                      .terrain[h.entity.y * level.width +
                          (h.entity.x + h.entity.width / 2).floor() +
                          1]
                      .name ==
                  'solid';
          c.save();
          c.translate(b.center.dx, b.top - 14);
          c.scale(rightRoot ? -1 : 1, 1);
          sprite(c, 'rock-source', const Rect.fromLTWH(-166, -118, 210, 226));
          c.restore();
        }
        if (h.phase != AlpineHazardPhase.falling) {
          final shake = h.phase == AlpineHazardPhase.warning && !reducedMotion
              ? math.sin(time * 31) * 1.2
              : 0.0;
          sprite(
            c,
            'loose-boulder',
            Rect.fromLTWH(b.center.dx - 22 + shake, b.top - 36, 44, 44),
          );
        }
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
              : 'Falling snowball',
          center + const Offset(0, 62),
        );
      }
      final f = h.front;
      if (f == null) continue;
      if (h.entity.kind == ComponentKind.rockfall) {
        c.save();
        c.translate(b.center.dx, f.bottom - 14);
        c.rotate(reducedMotion ? 0 : (f.bottom - b.top) / 110);
        sprite(c, 'loose-boulder', const Rect.fromLTWH(-22, -22, 44, 44));
        c.restore();
        for (var i = 0; i < 5; i++) {
          final lag = 15 + i * 12.0;
          sprite(
            c,
            'loose-boulder',
            Rect.fromLTWH(
              b.center.dx + math.sin(i * 4.1) * 25,
              f.bottom - lag - 35,
              5 + i % 2 * 3,
              6 + i % 3 * 2,
            ),
            opacity: .6,
          );
        }
      } else {
        c.save();
        c.translate(b.center.dx, f.bottom - 36);
        c.rotate(reducedMotion ? 0 : (f.bottom - b.top) / 100);
        sprite(c, 'snowball', const Rect.fromLTWH(-36, -36, 72, 72));
        c.restore();
        // Small opaque flecks follow the compact ball, never a falling sheet.
        for (var i = 0; i < 5; i++) {
          c.drawCircle(
            Offset(b.center.dx + math.sin(i * 4.1) * 18, f.top - 6 - i * 9),
            1.5 + i % 2,
            Paint()..color = const Color(0xffecf1f5),
          );
        }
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
    final sliding = run == null && (world.cavern?.sliding ?? false);
    final torch =
        !rainy &&
        (world.cavern?.of(ComponentKind.headlamp).isNotEmpty ?? false);
    final walking = p.grounded && p.velocityX.abs() > 8;
    final distance = run?.walkDistance ?? time * 80;
    final frame =
        pose ??
        (sliding
            ? sharedGouacheSprite(level, 'slide-hero')
            : alpine?.storm != null
            ? alpine!.resisting
                  ? 'hero-storm-${((run?.walkDistance ?? time * 64) / 20).floor() % 2}'
                  : 'hero-storm-2'
            : alpine?.climbing == true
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
            ? 'hero-walk-${(distance / 18).floor() % 4}'
            : 'hero-idle');
    c.save();
    c.translate(x, feet);
    c.scale(face * scale, scale);
    final source = assets.source(frame);
    if (sliding && pose == null) {
      final anchor = assets.manifest['anchors']?[frame] as Map?;
      final unit = 25 / (anchor?['height'] as num? ?? source.height);
      final pivot = anchor?['pivot'] as num? ?? source.width / 2;
      final feet = anchor?['feet'] as num? ?? source.height;
      sprite(
        c,
        frame,
        Rect.fromLTWH(
          -pivot * unit,
          -feet * unit,
          source.width * unit,
          source.height * unit,
        ),
      );
      c.restore();
      return;
    }
    final feetY =
        (assets.manifest['sceneFeet']?[frame] as num?)?.toDouble() ??
        (frame.startsWith('hero-torch') ||
                frame.startsWith('hero-climb') ||
                frame == 'hero-hammer'
            ? 494.0
            : 484.0);
    final unit = 57.344 / source.width;
    final pivot =
        (assets.manifest['scenePivots']?[frame] as num?)?.toDouble() ??
        source.width / 2;
    sprite(
      c,
      frame,
      Rect.fromLTWH(
        -pivot * unit,
        -feetY * unit,
        source.width * unit,
        source.height * unit,
      ),
    );
    if (torch &&
        (world.cavern?.lampSeconds ?? 0) > 0 &&
        alpine?.climbing != true &&
        alpine?.storm == null &&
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
    final t = reducedMotion ? 0.0 : time;
    var strength = storm ? 1.0 : 0.0;
    var direction = -1.0;
    for (final e in level.entities.where(
      (e) => e.kind == ComponentKind.blizzard,
    )) {
      final b = box(e), p = world.player;
      final dx = math.max(b.left - p.x, math.max(0.0, p.x - b.right));
      final dy = math.max(b.top - p.y, math.max(0.0, p.y - b.bottom));
      final proximity = (1 - math.sqrt(dx * dx + dy * dy) / 128).clamp(
        0.0,
        1.0,
      );
      if (proximity >= strength) {
        strength = proximity;
        direction = e.flag('blowsLeft') ? -1 : 1;
      }
    }
    final count = reducedMotion
        ? 28
        : rainy
        ? 90
        : 65;
    final paint = Paint()
      ..color = Color.fromRGBO(238, 244, 242, rainy ? .30 : .65)
      ..strokeWidth = rainy ? 1 : 1.8
      ..strokeCap = StrokeCap.round;
    for (var i = 0; i < count; i++) {
      final x = view.left + (i * 137.37 + t * (rainy ? -65 : 18)) % view.width;
      final y = view.top + (i * 97.13 + t * (rainy ? 360 : 40)) % view.height;
      if (rainy) {
        c.drawLine(Offset(x, y), Offset(x - 5, y + 17), paint);
      } else {
        c.drawCircle(Offset(x, y), .8 + i % 3 * .45, paint);
      }
    }
    if (strength == 0) return;
    final gust = .78 + .22 * math.sin(t * 1.7);
    c.drawRect(
      view,
      Paint()..color = Color.fromRGBO(207, 224, 234, strength * .12),
    );
    // Broad translucent sheets carry finer snow at different depths/speeds.
    for (var i = 0; i < 4; i++) {
      final y = view.top + (i * 113 + t * 36) % view.height;
      final band = Path()
        ..moveTo(view.left - 60, y)
        ..quadraticBezierTo(view.center.dx, y - 45, view.right + 60, y + 80)
        ..lineTo(view.right + 60, y + 110)
        ..quadraticBezierTo(view.center.dx, y + 8, view.left - 60, y + 28)
        ..close();
      c.drawPath(
        band,
        Paint()..color = Color.fromRGBO(224, 237, 242, strength * gust * .045),
      );
    }
    paintWindParticles(
      c,
      view,
      time: time,
      reducedMotion: reducedMotion,
      strength: strength,
      direction: direction,
    );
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

  void _sceneSprite(
    Canvas c,
    String frame,
    double x,
    double feet, {
    double scale = 220 / 512,
  }) {
    final source = assets.source(frame);
    final feetY =
        (assets.manifest['sceneFeet']?[frame] as num?)?.toDouble() ??
        source.height;
    sprite(
      c,
      frame,
      Rect.fromLTWH(
        x,
        feet - feetY * scale,
        source.width * scale,
        source.height * scale,
      ),
    );
  }

  void _campActor(
    Canvas c,
    String id,
    double x,
    double feet, {
    double face = 1,
  }) {
    final source = assets.source(id);
    final height = id.startsWith('npc') || id.startsWith('camp-npc')
        ? 174.0
        : 118.0;
    final unit =
        height / (assets.manifest['sceneHeights'][id] as num).toDouble();
    final pivot = (assets.manifest['scenePivots'][id] as num).toDouble();
    final foot = (assets.manifest['sceneFeet'][id] as num).toDouble();
    c.save();
    c.translate(x, feet);
    c.scale(face, 1);
    sprite(
      c,
      id,
      Rect.fromLTWH(
        -pivot * unit,
        -foot * unit,
        source.width * unit,
        source.height * unit,
      ),
    );
    c.restore();
  }

  void _campWalk(
    Canvas c,
    double npcX,
    double heroX,
    double feet,
    double elapsed,
  ) {
    final cycle = elapsed / 1.28 * 4;
    for (final who in ['npc', 'hero']) {
      final phase = cycle + (who == 'hero' ? .28 : 0);
      final index = phase.floor() % 4;
      final x = who == 'npc' ? npcX : heroX;
      // A complete opaque pose. Cross-fading silhouettes exposes the tent
      // through both actors and makes every leg change flash.
      _campActor(c, 'camp-$who-stride-$index', x, feet);
    }
  }

  void _summitBirds(Canvas c, double top, double seconds) {
    if (seconds < 9 || seconds > 21.5) return;
    final progress = reducedMotion
        ? .5
        : ((seconds - 9) / 12.5).clamp(0.0, 1.0);
    for (var i = 0; i < 7; i++) {
      final x = -190 + progress * 1510 + i * 34;
      final y = top + 14 + (i - 3).abs() * 13 + math.sin(seconds * .65 + i) * 4;
      final wing = reducedMotion
          ? 1
          : [0, 1, 2, 1][(seconds * 7 + i * .7).floor() % 4];
      sprite(
        c,
        'bird-$wing',
        Rect.fromLTWH(x, y, 24 + i % 3 * 3, 21 + i % 3 * 2),
      );
    }
  }

  void _summitPlate(Canvas c, String id, double top, {double opacity = 1}) {
    final rect = Rect.fromLTWH(0, top, 1024, 683);
    c.saveLayer(rect, Paint()..color = Color.fromRGBO(255, 255, 255, opacity));
    sprite(c, id, rect);
    c.drawRect(
      rect,
      Paint()
        ..blendMode = BlendMode.dstIn
        ..shader = ui.Gradient.linear(Offset(0, top), Offset(0, top + 30), [
          Colors.transparent,
          Colors.white,
        ]),
    );
    c.restore();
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
    final top = camp ? math.min(0.0, height - 576) : height * .83 - 279;
    final plate = camp ? 'camp-plate' : 'summit-plate';
    if (camp) {
      sprite(c, plate, Rect.fromLTWH(0, top, 1024, 683));
    } else {
      sprite(c, 'summit-sky', Rect.fromLTWH(0, top - 300, 1024, 683));
      _summitPlate(c, plate, top);
    }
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
        ];
        final walk = ((t - 18) / 6).clamp(0.0, 1.0);
        if (phase < 4) {
          _sceneSprite(c, frames[phase], 268, feet, scale: .34);
          if (phase > 0) {
            for (var i = 0; i < 3; i++) {
              final age = (time * .4 + i * .33) % 1;
              c.drawCircle(
                Offset(374 + math.sin(age * 7) * 3, feet - 60 - age * 30),
                2 + age * 2,
                Paint()..color = Color.fromRGBO(246, 239, 215, (1 - age) * .28),
              );
            }
          }
        } else if (phase == 4) {
          _campWalk(c, 430 + walk * 400, 330 + walk * 400, feet, t - 18);
        } else {
          _campActor(c, 'npc-point', 830, feet);
          if (!r.sceneDone) _campActor(c, 'hero-idle', 730, feet);
        }
      } else {
        final greeting = (time % 3) < 2 ? 'npc-wave' : 'npc-rest';
        _campActor(
          c,
          greeting,
          426,
          feet,
          face: greeting == 'npc-rest' ? -1 : 1,
        );
      }
      if (!r.sceneStarted || r.sceneDone) {
        final walking = r.player.grounded && r.player.velocityX.abs() > 8;
        _campActor(
          c,
          walking
              ? 'hero-walk-${(r.walkDistance / 29).floor() % 4}'
              : 'hero-idle',
          r.player.x,
          feet,
          face: r.facing,
        );
      }
      _weather(c, Rect.fromLTWH(0, 0, 1024, height));
    } else {
      final dawn = ((r.sceneSeconds - .8) / 5.2).clamp(0.0, 1.0);
      final daylight = ((r.sceneSeconds - 6) / 2).clamp(0.0, 1.0);
      // The moving sun is separate from the painted vista and clipped at its horizon.
      c.save();
      c.clipRect(Rect.fromLTWH(740, top + 65, 250, 79));
      final sun = Offset(903, top + 154 - dawn * 49);
      c.drawCircle(
        sun,
        54,
        Paint()
          ..shader = ui.Gradient.radial(sun, 54, [
            Color.fromRGBO(255, 220, 142, dawn * .65),
            const Color(0x00ffdc8e),
          ]),
      );
      c.drawCircle(
        sun,
        17,
        Paint()..color = Color.fromRGBO(255, 244, 180, dawn),
      );
      c.restore();
      c.drawRect(
        Rect.fromLTWH(0, 0, 1024, height),
        Paint()..color = Color.fromRGBO(22, 42, 76, (1 - dawn) * .72),
      );
      _summitPlate(c, 'summit-daylight', top, opacity: daylight);
      final x = r.player.x * .75;
      final feet = top + 275 + x * .02;
      _hero(
        c,
        x,
        feet,
        scale: 1.6,
        face: r.sceneStarted ? 1 : r.facing,
        pose: r.sceneStarted
            ? r.sceneSeconds < 7
                  ? 'summit-stand'
                  : r.sceneSeconds < 8
                  ? 'summit-bend'
                  : r.sceneSeconds < 9
                  ? 'summit-crouch'
                  : r.sceneSeconds < 12
                  ? 'summit-sit'
                  : r.sceneSeconds < 18
                  ? 'summit-point'
                  : 'summit-rest'
            : null,
      );
      _summitBirds(c, top, r.sceneSeconds);
    }
    c.restore();
  }

  @override
  bool shouldRepaint(covariant AlpineScene old) => true;
}
