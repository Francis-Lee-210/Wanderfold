import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter/material.dart' show TextPainter, TextSpan, TextStyle;

import '../../levels/component_catalogue.dart';
import '../alpine/alpine_mechanics.dart';
import '../flame/paper_activation_area.dart';
import '../flame/paper_decorations.dart';
import '../flame/paper_transport_platforms.dart';
import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_prism_bridge.dart';
import '../glowworm/gouache_terrain.dart';
import '../glowworm/gouache_shared_mechanisms.dart';
import '../world/flame_mechanics.dart';
import '../world/level_simulation.dart';
import '../world/mechanism_simulation.dart';

const roundDoorMapAssetIds = {
  'basalt-crumble-v2',
  'flame-frames-v1',
  'hero-bare-v1',
  'meadow-village-day-v2',
  'mordor-distance-v1',
  'orchard-fittings-v1',
  'rescue-gate-v1',
  'terrain-props-v1',
  'village-props-v2',
  'volcanic-props-v2',
  'volcanic-spikes-v1',
};

/// Ordinary maps paint shared physics without constructing a story controller,
/// granting a cloak, staging companions or selecting an official region.
class RoundDoorMapScene {
  // Scene adapters may be short-lived; preprocess each immutable map once.
  static final _decorationCache = Expando<PaperDecorations>();
  const RoundDoorMapScene({
    required this.assets,
    required this.world,
    this.reducedMotion = false,
    this.mechanismPreview,
    this.viewport,
    this.activeTargetId,
  });
  final GouacheAssets assets;
  final LevelSimulation world;
  final bool reducedMotion;
  final MechanismSimulation? mechanismPreview;
  final Rect? viewport;
  final String? activeTargetId;
  MechanismSimulation get mechanisms => mechanismPreview ?? world.mechanisms!;
  bool get pastoral => world.mechanisms!.level.themeId != 'round-door-volcanic';

  void _sprite(Canvas canvas, String name, Rect rect, {double opacity = 1}) =>
      assets.draw(canvas, name, rect, opacity: opacity);
  void _label(Canvas canvas, String text, Offset at) {
    final painter = TextPainter(
      text: TextSpan(
        text: text,
        style: const TextStyle(color: Color(0xffe7d49c), fontSize: 11),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    painter.paint(canvas, at - Offset(painter.width / 2, painter.height / 2));
    painter.dispose();
  }

  void _flames(Canvas canvas, Rect view) {
    for (final flame in world.flames?.views ?? <FlameView>[]) {
      final bounds = flame.bounds;
      if (!Rect.fromLTRB(
        bounds.left,
        bounds.top,
        bounds.right,
        bounds.bottom,
      ).overlaps(view)) {
        continue;
      }
      final x = (bounds.left + bounds.right) / 2;
      _sprite(
        canvas,
        'vent',
        Rect.fromLTWH(x - 29, bounds.bottom - 10, 58, 23),
      );
      if (flame.phase == FlamePhase.active) {
        final name =
            'flame-${reducedMotion ? 1 : 1 + (world.flames!.ticks ~/ 7) % 4}';
        final source = assets.source(name);
        final anchor = assets.manifest['anchors'][name] as Map;
        final ink = assets.manifest['inkBounds'][name] as List;
        final sx =
            (bounds.right - bounds.left) / ((ink[2] as num) - (ink[0] as num));
        final sy = (bounds.bottom - bounds.top) / (anchor['height'] as num);
        _sprite(
          canvas,
          name,
          Rect.fromLTWH(
            bounds.left - (ink[0] as num) * sx,
            bounds.top - (ink[1] as num) * sy,
            source.width * sx,
            source.height * sy,
          ),
        );
      } else if (flame.phase == FlamePhase.warning) {
        canvas.drawOval(
          Rect.fromCenter(
            center: Offset(x, bounds.bottom - 3),
            width: 25,
            height: 5,
          ),
          Paint()..color = const Color(0xffffaa33),
        );
        _label(canvas, '!', Offset(x, bounds.bottom - 30));
      } else if (flame.phase == FlamePhase.cooling) {
        canvas.drawCircle(
          Offset(x, bounds.bottom - 8 - flame.progress * 18),
          3 + flame.progress * 4,
          Paint()..color = const Color(0x55877c85),
        );
      }
    }
  }

  void paint(Canvas canvas, Size size) {
    final level = world.mechanisms!.level;
    final scale = viewport == null
        ? math.min(size.width / 768, size.height / 432)
        : size.width / viewport!.width;
    final width = size.width / scale, height = size.height / scale;
    final x =
        viewport?.left ??
        (world.player.x - width * .45)
            .clamp(0.0, math.max(0, world.geometry.width - width))
            .toDouble();
    final y =
        viewport?.top ??
        (world.player.y - height * .6)
            .clamp(0.0, math.max(0, world.geometry.height - height))
            .toDouble();
    final view = Rect.fromLTWH(x, y, width, height);
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    canvas.scale(scale);
    _sprite(
      canvas,
      pastoral ? 'village-day' : 'cinder-distance',
      Rect.fromLTWH(0, 0, width, height),
    );
    canvas.translate(-x, -y);
    final decorations = _decorationCache[level] ??= PaperDecorations(level);
    decorations.paint(canvas, 'back', view, assets.fallbackAtlas);
    GouacheTerrain(
      assets,
      level,
      pastoral ? 'grass-earth' : 'ash-basalt',
    ).paint(canvas, view);
    _flames(canvas, view);
    for (final hazard in world.alpine?.hazards ?? <AlpineHazardView>[]) {
      final entity = hazard.entity;
      if (hazard.phase == AlpineHazardPhase.warning) {
        _label(canvas, '!', Offset((entity.x + .5) * 32, entity.y * 32.0 + 12));
      }
      if (hazard.front case final body?) {
        _sprite(
          canvas,
          'basalt-rock',
          Rect.fromLTRB(body.left, body.top, body.right, body.bottom),
        );
      }
    }
    paintSharedGouacheMechanisms(
      canvas,
      mechanisms,
      assets,
      view,
      activeTargetId: activeTargetId,
      nearbyTargetIds: world.nearbyStations.toSet(),
    );
    for (final entity in level.entities) {
      if (sharedThemeMechanismKinds.contains(entity.kind)) continue;
      final state = mechanisms.view(entity.id);
      final bounds = Rect.fromLTWH(
        entity.x * 32.0,
        entity.y * 32.0,
        entity.width * 32.0,
        entity.height * 32.0,
      );
      if (entity.kind == ComponentKind.tiltElevator) {
        paintPaperTransportTrack(canvas, state, view);
      }
      if (!bounds.inflate(200).overlaps(view) &&
          !Rect.fromLTWH(
            state.x,
            state.y,
            bounds.width,
            bounds.height,
          ).overlaps(view)) {
        continue;
      }
      if (entity.activation != null &&
          !const {
            ComponentKind.playerSpawn,
            ComponentKind.goal,
            ComponentKind.checkpoint,
          }.contains(entity.kind)) {
        paintPaperActivationArea(
          canvas,
          state,
          nearby: world.nearbyStations.contains(entity.id),
        );
      }
      switch (entity.kind) {
        case ComponentKind.spikeUp:
          _sprite(canvas, 'volcanic-spikes', bounds);
        case ComponentKind.foldingBridge:
          canvas.save();
          canvas.translate(bounds.left, bounds.top);
          final right = entity.choice('foldDirection') == 'right';
          if (!right) canvas.translate(bounds.width, 0);
          canvas.rotate(
            (right ? -1 : 1) * (1 - state.foldProgress) * math.pi / 2,
          );
          _sprite(
            canvas,
            'bridge',
            Rect.fromLTWH(right ? 0 : -bounds.width, -3, bounds.width, 24),
          );
          canvas.restore();
        case ComponentKind.prismBridge:
          paintGouachePrismBridge(
            canvas,
            state,
            sprite: (name, rect) => _sprite(canvas, name, rect),
            label: (text, at) => _label(canvas, text, at),
          );
        case ComponentKind.tiltElevator:
          _sprite(
            canvas,
            'float-deck',
            Rect.fromLTWH(state.x, state.y - 8, bounds.width, 40),
          );
        case ComponentKind.crumblingLedge:
          final crack = world.cavern?.crackFraction(entity) ?? 0;
          if (crack < 1) {
            _sprite(
              canvas,
              'crumble-${(crack * 6).floor().clamp(0, 5)}',
              bounds,
            );
          }
        case ComponentKind.checkpoint:
          final checkpoints = level.entities
              .where((item) => item.kind == ComponentKind.checkpoint)
              .toList();
          _sprite(
            canvas,
            'checkpoint-lamp',
            Rect.fromLTWH(bounds.left, bounds.bottom - 50, 31, 50),
            opacity: world.isCheckpointVisited(checkpoints.indexOf(entity))
                ? 1
                : .5,
          );
        case ComponentKind.goal:
          _sprite(
            canvas,
            'trail-exit',
            Rect.fromLTWH(bounds.center.dx - 28, bounds.bottom - 62, 56, 62),
          );
        default:
          break;
      }
    }
    decorations.paint(canvas, 'front', view, assets.fallbackAtlas);
    final player = world.player;
    final gait = !player.grounded
        ? player.velocityY < 0
              ? 'jump'
              : 'fall'
        : player.velocityX.abs() > 8
        ? 'walk-${(world.elapsedSeconds * 10).floor() % 4}'
        : 'idle';
    final sprite = 'hero-bare-$gait';
    final anchor = assets.manifest['anchors'][sprite] as Map?;
    final source = assets.source(sprite);
    final heroScale = 52 / (anchor?['height'] as num? ?? source.height);
    final pivot = (anchor?['pivot'] as num? ?? source.width / 2).toDouble();
    final feet = (anchor?['feet'] as num? ?? source.height).toDouble();
    canvas.save();
    canvas.translate(player.x, player.y + world.tuning.playerHalfHeight);
    if (player.velocityX < 0) canvas.scale(-1, 1);
    _sprite(
      canvas,
      sprite,
      Rect.fromLTWH(
        -pivot * heroScale,
        -feet * heroScale,
        source.width * heroScale,
        source.height * heroScale,
      ),
    );
    canvas.restore();
    canvas.restore();
  }
}
