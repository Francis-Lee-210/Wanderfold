import '../world/slide_cue.dart';

import 'dart:math' as math;

import 'package:flutter/painting.dart';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v1.dart';
import '../../levels/level_document_v2.dart';
import '../chapter_mechanism_cues.dart';
import '../flame/paper_compass_bridge.dart';
import '../flame/paper_traversal_cues.dart';
import '../world/compass_bridge.dart';
import '../world/flame_mechanics.dart';
import '../world/level_geometry.dart';
import '../world/level_simulation.dart';
import '../world/mechanism_simulation.dart';
import 'gouache_assets.dart';

const universalTraversalKinds = {
  ComponentKind.flameVent,
  ComponentKind.slideZone,
  ComponentKind.compassBridge,
  ComponentKind.fallZone,
  ComponentKind.tiltElevator,
  ComponentKind.ferryPlatform,
  ComponentKind.spikeUp,
  ComponentKind.spikeDown,
  ComponentKind.spikeLeft,
  ComponentKind.spikeRight,
};

typedef TraversalSprite = void Function(
  String role,
  Rect rect, {
  double opacity,
});

Rect gouacheSpikeBounds(
  LevelDocumentV2 level,
  LevelGeometry geometry,
  String id,
) {
  final spikes = level.entities
      .where((e) => isDirectionalSpike(e.kind))
      .toList();
  final box = geometry.hazards[spikes.indexWhere((e) => e.id == id)];
  return Rect.fromLTRB(box.left, box.top, box.right, box.bottom);
}

/// Each universal component reads the same physics view in live play and a
/// transactional mechanism preview. Static art never advances the world.
void paintGouacheTraversalMechanism(
  Canvas canvas,
  MechanismView state,
  GouacheAssets assets,
  LevelDocumentV2 level,
  Rect visible, {
  required TraversalSprite sprite,
  required Color ink,
  required Color gold,
  required Color danger,
  required LevelGeometry geometry,
  LevelSimulation? world,
  bool paintBodies = true,
  bool paintFeedback = true,
  bool reducedMotion = false,
}) {
  final entity = state.entity, box = state.bounds;
  final rect = Rect.fromLTRB(box.left, box.top, box.right, box.bottom);
  if (entity.kind == ComponentKind.flameVent) return;
  if (isDirectionalSpike(entity.kind)) {
    if (!paintBodies) return;
    final hazard = gouacheSpikeBounds(level, geometry, entity.id);
    if (!hazard.inflate(2).overlaps(visible)) return;
    final sideways =
        entity.kind == ComponentKind.spikeLeft ||
        entity.kind == ComponentKind.spikeRight;
    canvas.save();
    canvas.translate(hazard.center.dx, hazard.center.dy);
    canvas.rotate(spikeRotation(entity.kind));
    sprite(
      'spike',
      Rect.fromCenter(
        center: Offset.zero,
        width: sideways ? hazard.height : hazard.width,
        height: sideways ? hazard.width : hazard.height,
      ),
    );
    canvas.restore();
    return;
  }
  if (entity.kind == ComponentKind.ferryPlatform) {
    // Mooring posts belong to the authored endpoints, independently of the
    // current boat. Only its live deck can determine moving-body visibility.
    _ferryDocks(
      canvas,
      state,
      visible,
      sprite,
      ink,
      gold,
      danger,
      paintBodies: paintBodies,
      paintFeedback: paintFeedback,
    );
    if (!rect.inflate(36).overlaps(visible)) return;
    if (paintBodies) {
      final opacity = state.enabled ? 1.0 : .45;
      sprite(
        'ferry-left',
        Rect.fromLTWH(rect.left, rect.top, 24, 28),
        opacity: opacity,
      );
      sprite(
        'ferry-middle',
        Rect.fromLTWH(rect.left + 24, rect.top, rect.width - 48, 28),
        opacity: opacity,
      );
      sprite(
        'ferry-right',
        Rect.fromLTWH(rect.right - 24, rect.top, 24, 28),
        opacity: opacity,
      );
    }
    if (paintFeedback) {
      _ferryFeedback(canvas, state, rect, ink, gold, danger);
    }
    return;
  }
  if (entity.kind == ComponentKind.tiltElevator) {
    if (paintBodies) _elevatorTrack(canvas, state, visible, sprite, ink, gold);
    if (!rect.inflate(56).overlaps(visible)) return;
    if (paintBodies) {
      sprite(
        'deck',
        Rect.fromLTWH(rect.left, rect.top - 4, rect.width, 28),
        opacity: state.enabled ? 1 : .45,
      );
      final line = Paint()
        ..color = ink
        ..strokeWidth = 2;
      for (final x in [rect.left + 5, rect.right - 5]) {
        canvas.drawLine(
          Offset(x, rect.top - 25),
          Offset(x, rect.top + 8),
          line,
        );
        sprite('rail-fitting', Rect.fromLTWH(x - 10, rect.top + 1, 20, 16));
      }
      canvas.drawLine(
        Offset(rect.left + 5, rect.top - 25),
        Offset(rect.right - 5, rect.top - 25),
        line,
      );
    }
    if (paintFeedback) {
      final input = state.inputValue ?? 0;
      _transportFeedback(canvas, state, rect, input, ink, gold, danger);
    }
    return;
  }
  final paintedBounds = entity.kind == ComponentKind.compassBridge
      ? Rect.fromLTWH(
          state.x,
          state.y,
          entity.width * 32.0,
          entity.height * 32.0,
        )
      : rect;
  if (!paintedBounds.inflate(48).overlaps(visible)) return;
  if (entity.kind == ComponentKind.slideZone) {
    if (paintBodies) {
      paintChapterSlideSign(
        canvas,
        _slideSignFoot(level, entity, world),
        assets: assets,
        cave:
            level.assetPackId == 'glowworm-gouache-v1' &&
            level.themeId != 'glowworm-outdoor',
      );
    }
    if (paintFeedback) {
      paintSlideReachCue(
        canvas,
        state,
        visible,
        ownerId: world == null ? null : activeSlideCueId(world),
        driveDirection: world?.cavern?.sliding == true ? 1 : 0,
        crouched: world?.cavern?.sliding ?? false,
        ink: ink,
        accent: gold,
      );
    }
  } else if (entity.kind == ComponentKind.fallZone) {
    if (paintFeedback) paintFallReachCue(canvas, state, visible, ink: danger);
  } else if (entity.kind == ComponentKind.compassBridge) {
    _compass(
      canvas,
      state,
      assets,
      level,
      sprite,
      ink,
      gold,
      danger,
      paintBodies: paintBodies,
      paintFeedback: paintFeedback,
      reducedMotion: reducedMotion,
      world: world,
    );
  }
}

Offset _slideSignFoot(
  LevelDocumentV2 level,
  LevelEntity entity,
  LevelSimulation? world,
) {
  var row = entity.y;
  while (row < level.height &&
      level.terrain[row * level.width + entity.x] == TerrainKind.empty) {
    row++;
  }
  var y = math.min(row, level.height) * 32.0;
  final x = entity.x * 32.0;
  for (final slope
      in world?.cavern?.of(ComponentKind.slope) ?? <LevelEntity>[]) {
    if (x >= slope.x * 32 && x <= (slope.x + slope.width) * 32) {
      final surface = world!.cavern!.slopeY(slope, x);
      if (surface >= entity.y * 32 && surface < y) y = surface;
    }
  }
  return Offset(x - 18, y);
}

void _compass(
  Canvas canvas,
  MechanismView state,
  GouacheAssets assets,
  LevelDocumentV2 level,
  TraversalSprite sprite,
  Color ink,
  Color gold,
  Color danger, {
  required bool paintBodies,
  required bool paintFeedback,
  required bool reducedMotion,
  LevelSimulation? world,
}) {
  final e = state.entity;
  final dial = Rect.fromLTWH(state.x, state.y, e.width * 32.0, e.height * 32.0);
  final deck = state.bounds;
  final center = Offset(
    (deck.left + deck.right) / 2,
    deck.top + CompassBridge.deckThickness / 2,
  );
  final pose = PaperCompassPose.fromView(state);
  final radius = math.min(dial.width, dial.height) * .44;
  final line = Paint()..style = PaintingStyle.stroke;
  if (paintBodies) {
    if (!state.materialized) {
      for (var x = deck.left; x < deck.right; x += 16) {
        canvas.drawLine(
          Offset(x, deck.top),
          Offset(x + 6, deck.top),
          line
            ..color = ink.withValues(alpha: .35)
            ..strokeWidth = 1,
        );
      }
    }
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.rotate(pose.deckRotation);
    sprite(
      'deck',
      Rect.fromLTWH(
        -dial.width / 2,
        -6,
        dial.width,
        CompassBridge.deckThickness,
      ),
      opacity: state.enabled ? 1 : .45,
    );
    canvas.restore();
    // The ring stays ahead of the moving deck, including exact W/E lettering.
    sprite('compass-ring', dial, opacity: state.enabled ? 1 : .45);
    for (final left in [true, false]) {
      final at = Offset(left ? deck.left - 9 : deck.right + 9, deck.top + 14);
      final material = level.themeId == 'round-door-volcanic'
          ? 'obsidian'
          : level.assetPackId == 'alpine-gouache-v1'
          ? level.themeId == 'alpine-rain'
                ? 'timber'
                : 'snow'
          : level.assetPackId == 'glowworm-gouache-v1'
          ? 'limestone'
          : 'timber';
      assets.draw(
        canvas,
        'cue-$material-housing',
        Rect.fromLTWH(at.dx - 12, at.dy - 19, 24, 34),
      );
      final settled = state.locked && state.materialized;
      final lift = settled
          ? (reducedMotion
                ? 0.0
                : 12 * (1 - (state.lockedAgeMs / 460).clamp(0, 1)))
          : 12.0;
      assets.draw(
        canvas,
        'cue-$material-pin',
        Rect.fromLTWH(at.dx - 5, at.dy - 14 - lift, 10, 24),
      );
    }
  }
  if (!paintFeedback) return;
  // The selected bearing is input feedback, so it remains legible after the
  // cave's authored darkness just like charge and linked-result marks.
  if (pose.showNeedle) {
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.rotate(pose.needleRotation);
    canvas.drawPath(
      Path()
        ..moveTo(0, -radius * .70)
        ..lineTo(-7, 13)
        ..lineTo(0, 7)
        ..lineTo(7, 13)
        ..close(),
      Paint()..color = gold,
    );
    canvas.restore();
  }
  canvas.drawCircle(center, 7, Paint()..color = ink);
  if (e.activation case final mark?) {
    paintChapterStationSign(
      canvas,
      Offset((mark.x + mark.width / 2) * 32, (mark.y + mark.height) * 32.0),
      assets: assets,
      material: level.themeId == 'round-door-volcanic'
          ? ChapterCueMaterial.obsidian
          : level.assetPackId == 'glowworm-gouache-v1'
          ? ChapterCueMaterial.limestone
          : level.assetPackId == 'alpine-gouache-v1' &&
                level.themeId != 'alpine-rain'
          ? ChapterCueMaterial.snow
          : ChapterCueMaterial.timber,
      symbol: ChapterCueSymbol.compass,
      ready: world?.cavern?.stationReady(e.id) ?? state.inputValue != null,
      nearby: world?.nearbyStations.contains(e.id) ?? false,
      complete: state.locked && state.materialized,
    );
  }
  final target = CompassBridge.target(e) * math.pi / 500 - math.pi / 2;
  final tolerance = e.integer('toleranceDegrees') * math.pi / 180;
  canvas.drawArc(
    Rect.fromCircle(center: center, radius: radius),
    target - tolerance,
    tolerance * 2,
    false,
    line
      ..color = state.enabled ? gold : ink.withValues(alpha: .3)
      ..strokeWidth = 4,
  );
  if (state.progress > 0) {
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius * .80),
      -math.pi / 2,
      state.progress * math.pi * 2,
      false,
      line
        ..color = state.blocked ? danger : gold
        ..strokeWidth = 3,
    );
  }
  for (final item in [
    ('N', Offset(center.dx, dial.top + 13)),
    ('E', Offset(dial.right - 13, center.dy)),
    ('S', Offset(center.dx, dial.bottom - 13)),
    ('W', Offset(dial.left + 13, center.dy)),
  ]) {
    _label(canvas, item.$1, item.$2, ink, size: 12);
  }
  if (state.blocked) {
    canvas.drawLine(
      center + const Offset(-7, -7),
      center + const Offset(7, 7),
      line
        ..color = danger
        ..strokeWidth = 3,
    );
    canvas.drawLine(
      center + const Offset(-7, 7),
      center + const Offset(7, -7),
      line,
    );
  }
}

void _ferryDocks(
  Canvas canvas,
  MechanismView state,
  Rect visible,
  TraversalSprite sprite,
  Color ink,
  Color gold,
  Color danger, {
  required bool paintBodies,
  required bool paintFeedback,
}) {
  final points = state.entity.track;
  if (points.isEmpty) return;
  final width = state.entity.width * 32.0;
  for (final point in [points.first, points.last]) {
    final x = point.x * 32.0, y = point.y * 32.0;
    final occupied =
        state.docked && (state.x - x).abs() < 2 && (state.y - y).abs() < 2;
    for (final right in [false, true]) {
      final post = Rect.fromLTWH(x + (right ? width : 0) - 10, y - 4, 20, 32);
      if (!post.inflate(4).overlaps(visible)) continue;
      if (paintBodies) sprite('ferry-dock', post);
      if (paintFeedback && occupied) {
        canvas.drawCircle(
          Offset(post.center.dx, y + 5),
          3,
          Paint()
            ..color = state.blocked
                ? danger
                : state.departureReady
                ? gold
                : ink,
        );
      }
    }
  }
}

void _ferryFeedback(
  Canvas canvas,
  MechanismView state,
  Rect rect,
  Color ink,
  Color gold,
  Color danger,
) {
  final at = Offset(rect.center.dx, rect.top + 18);
  final line = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 1.5
    ..strokeCap = StrokeCap.round
    ..color = state.blocked
        ? danger
        : state.departureReady
        ? gold
        : ink;
  if (state.blocked) {
    canvas.drawLine(at + const Offset(-5, -4), at + const Offset(5, 4), line);
    canvas.drawLine(at + const Offset(-5, 4), at + const Offset(5, -4), line);
  } else if (state.reboardRequired) {
    // Two separated footprints show that docking needs a step ashore/reboard.
    for (final offset in [const Offset(-4, -1), const Offset(4, 1)]) {
      canvas.drawOval(
        Rect.fromCenter(center: at + offset, width: 3, height: 6),
        line,
      );
    }
  } else if (state.docked) {
    canvas.drawCircle(at, 5, line);
    if (state.departureReady) {
      canvas.drawPath(
        Path()
          ..moveTo(at.dx - 3, at.dy)
          ..lineTo(at.dx - 1, at.dy + 2)
          ..lineTo(at.dx + 3, at.dy - 2),
        line,
      );
    } else {
      canvas.drawLine(at + const Offset(0, -2), at + const Offset(0, 2), line);
    }
  } else {
    final input = state.inputValue ?? 0;
    final sign = input.sign.toDouble();
    canvas.drawPath(
      Path()
        ..moveTo(at.dx - sign * 7, at.dy + 1)
        ..quadraticBezierTo(at.dx, at.dy - 3, at.dx + sign * 7, at.dy),
      line,
    );
  }
}

void _elevatorTrack(
  Canvas canvas,
  MechanismView state,
  Rect visible,
  TraversalSprite sprite,
  Color ink,
  Color gold,
) {
  final points = state.entity.track;
  if (points.isEmpty) return;
  final top = points.map((p) => p.y * 32.0).reduce(math.min) - 28;
  final bottom = points.map((p) => p.y * 32.0).reduce(math.max) + 20;
  final x = points.first.x * 32.0, width = state.entity.width * 32.0;
  final line = Paint()
    ..color = ink.withValues(alpha: .65)
    ..strokeWidth = 2;
  for (final rail in [x - 8, x + width + 8]) {
    canvas.drawLine(Offset(rail, top), Offset(rail, bottom), line);
  }
  for (final point in points) {
    final y = point.y * 32.0;
    if (!Rect.fromLTWH(x - 24, y - 16, width + 48, 48).overlaps(visible)) {
      continue;
    }
    for (final rail in [x - 8, x + width + 8]) {
      sprite('rail-fitting', Rect.fromLTWH(rail - 12, y, 24, 20));
    }
    if (state.docked && (state.y - y).abs() < 2) {
      canvas.drawCircle(Offset(x - 8, y + 8), 3, Paint()..color = gold);
    }
  }
}

void _transportFeedback(
  Canvas canvas,
  MechanismView state,
  Rect rect,
  int input,
  Color ink,
  Color gold,
  Color danger,
) {
  final at = Offset(rect.center.dx, rect.top + 31);
  final color = state.blocked
      ? danger
      : state.docked && !state.departureReady
      ? gold
      : ink;
  final line = Paint()
    ..color = color
    ..strokeWidth = 2
    ..style = PaintingStyle.stroke;
  if (!state.docked && input != 0 && !state.blocked) {
    final sign = input > 0 ? -1.0 : 1.0;
    canvas.drawPath(
      Path()
        ..moveTo(at.dx - 5, at.dy - sign * 3)
        ..lineTo(at.dx, at.dy + sign * 3)
        ..lineTo(at.dx + 5, at.dy - sign * 3),
      line,
    );
  } else {
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromCenter(center: at, width: 14, height: 8),
        const Radius.circular(2),
      ),
      Paint()..color = color,
    );
    if (state.departureReady && !state.blocked) {
      canvas.drawPath(
        Path()
          ..moveTo(at.dx - 4, at.dy)
          ..lineTo(at.dx - 1, at.dy + 2)
          ..lineTo(at.dx + 4, at.dy - 2),
        line..color = gold,
      );
    }
  }
  if (state.blocked) {
    canvas.drawLine(at + const Offset(-6, -6), at + const Offset(6, 6), line);
  }
}

void paintGouacheFlames(
  Canvas canvas,
  LevelSimulation world,
  GouacheAssets assets,
  Rect visible, {
  required TraversalSprite sprite,
  required String Function(String) spriteId,
  bool reducedMotion = false,
  bool paintBodies = true,
  bool paintFeedback = true,
}) {
  for (final flame in world.flames?.views ?? <FlameView>[]) {
    final b = flame.bounds;
    final rect = Rect.fromLTRB(b.left, b.top, b.right, b.bottom);
    if (!rect.inflate(28).overlaps(visible)) continue;
    final x = rect.center.dx;
    if (paintBodies) {
      sprite(
        'vent',
        Rect.fromLTWH(
          x - rect.width / 2 - 8,
          rect.bottom - 10,
          rect.width + 16,
          23,
        ),
      );
    }
    if (!paintFeedback) continue;
    if (flame.phase == FlamePhase.active) {
      final name = spriteId(
        'flame-${reducedMotion ? 0 : (world.flames!.ticks ~/ 7) % 6}',
      );
      final row = assets.manifest['sprites'][name];
      if (row != null && assets.images.containsKey(row['asset'])) {
        final source = assets.source(name);
        final anchor = assets.manifest['anchors']?[name] as Map?;
        final ink = assets.manifest['inkBounds']?[name] as List?;
        final sx =
            rect.width /
            (ink == null ? source.width : (ink[2] as num) - (ink[0] as num));
        final sy = rect.height / (anchor?['height'] as num? ?? source.height);
        assets.draw(
          canvas,
          name,
          Rect.fromLTWH(
            rect.left - (ink?[0] as num? ?? 0) * sx,
            rect.top - (ink?[1] as num? ?? 0) * sy,
            source.width * sx,
            source.height * sy,
          ),
        );
      } else {
        canvas.drawPath(
          Path()
            ..moveTo(rect.left, rect.bottom)
            ..quadraticBezierTo(rect.left + 4, rect.top + 20, x, rect.top)
            ..quadraticBezierTo(
              rect.right - 4,
              rect.top + 22,
              rect.right,
              rect.bottom,
            )
            ..close(),
          Paint()..color = const Color(0xffff843c),
        );
        canvas.drawPath(
          Path()
            ..moveTo(x - 5, rect.bottom)
            ..lineTo(x, rect.top + 18)
            ..lineTo(x + 5, rect.bottom)
            ..close(),
          Paint()..color = const Color(0xffffdb80),
        );
      }
    } else if (flame.phase == FlamePhase.warning) {
      canvas.drawOval(
        Rect.fromCenter(
          center: Offset(x, rect.bottom - 3),
          width: 24,
          height: 5,
        ),
        Paint()..color = const Color(0xffffbf60),
      );
      _label(canvas, '!', Offset(x, rect.bottom - 28), const Color(0xffffbf60));
    } else if (flame.phase == FlamePhase.cooling) {
      canvas.drawCircle(
        Offset(x, rect.bottom - 8 - flame.progress * 18),
        3 + flame.progress * 4,
        Paint()..color = const Color(0x77877c85),
      );
    }
  }
}

void _label(
  Canvas canvas,
  String value,
  Offset at,
  Color ink, {
  double size = 14,
}) {
  final painter = TextPainter(
    text: TextSpan(
      text: value,
      style: TextStyle(
        color: ink,
        fontSize: size,
        fontFamily: 'Roboto',
        fontWeight: FontWeight.w600,
      ),
    ),
    textDirection: TextDirection.ltr,
  )..layout();
  painter.paint(canvas, at - Offset(painter.width / 2, painter.height / 2));
  painter.dispose();
}
