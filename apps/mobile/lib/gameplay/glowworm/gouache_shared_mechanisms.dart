import 'dart:math' as math;

import 'package:flutter/painting.dart';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../flame/paper_activation_area.dart';
import '../world/level_geometry.dart';
import '../world/level_simulation.dart';
import '../world/mechanism_simulation.dart';
import 'gouache_assets.dart';
import 'gouache_traversal_mechanisms.dart';

const sharedThemeMechanismKinds = {
  ComponentKind.gate,
  ComponentKind.railPlatform,
  ComponentKind.windField,
  ComponentKind.stabilityBridge,
  ComponentKind.resonanceSwitch,
  ComponentKind.rhythmLock,
  ...universalTraversalKinds,
};

String sharedGouacheSprite(LevelDocumentV2 level, String role) {
  if (level.assetPackId == 'round-door-gouache-v1' &&
      (role == 'gate-frame' || role == 'gate-leaf')) {
    return role;
  }
  final prefix = level.themeId == 'alpine-rain'
      ? 'rain-'
      : level.themeId == 'round-door-volcanic'
      ? 'volcanic-'
      : '';
  return '${prefix}shared-$role';
}

/// Only maps containing a painted device request its deferred atlas. Wind is a
/// procedural field, so it does not require another decoded texture.
Set<String> sharedGouacheSpriteIds(LevelDocumentV2 level) => {
  for (final entity in level.entities)
    for (final role in switch (entity.kind) {
      ComponentKind.gate => ['gate-frame', 'gate-leaf'],
      ComponentKind.railPlatform => ['deck', 'rail-fitting'],
      ComponentKind.stabilityBridge => ['deck'],
      ComponentKind.resonanceSwitch => ['resonance'],
      ComponentKind.rhythmLock => ['rhythm'],
      ComponentKind.flameVent => [
        'vent',
        for (var i = 0; i < 6; i++) 'flame-$i',
      ],
      ComponentKind.compassBridge => ['compass-ring', 'deck'],
      ComponentKind.tiltElevator => ['deck', 'rail-fitting'],
      ComponentKind.ferryPlatform => [
        'ferry-left',
        'ferry-middle',
        'ferry-right',
        'ferry-dock',
      ],
      ComponentKind.slideZone => ['slide-hero'],
      ComponentKind.spikeUp ||
      ComponentKind.spikeDown ||
      ComponentKind.spikeLeft ||
      ComponentKind.spikeRight => ['spike'],
      _ => <String>[],
    })
      sharedGouacheSprite(level, role),
};

/// Presentation reads authoritative simulation views, including a station's
/// transaction fork. Nothing here changes collision, ownership or timers.
void paintSharedGouacheMechanisms(
  Canvas canvas,
  MechanismSimulation simulation,
  GouacheAssets assets,
  Rect visible, {
  String? activeTargetId,
  Set<String> nearbyTargetIds = const {},
  bool paintLinks = true,
  bool paintBodies = true,
  bool paintFeedback = true,
  LevelSimulation? world,
  bool reducedMotion = false,
}) {
  final level = simulation.level;
  final ink = level.themeId == 'round-door-volcanic'
      ? const Color(0xffd9b9a0)
      : level.assetPackId == 'alpine-gouache-v1'
      ? const Color(0xff596b77)
      : const Color(0xff89bfb7);
  const gold = Color(0xffe4c58c), danger = Color(0xffdf8a74);
  if (paintFeedback && paintLinks) {
    _links(canvas, simulation, visible, ink, gold);
  }
  void sprite(String role, Rect rect, {double opacity = 1}) {
    if (!paintBodies) return;
    final name = sharedGouacheSprite(level, role);
    if (!assets.manifest['sprites'].containsKey(name)) {
      throw StateError('Missing theme mechanism sprite: $name');
    }
    assets.draw(canvas, name, rect, opacity: opacity);
  }

  final geometry = world?.geometry ?? LevelGeometry.fromV2(level);
  if (world != null && (paintBodies || paintFeedback)) {
    paintGouacheFlames(
      canvas,
      world,
      assets,
      visible,
      sprite: sprite,
      spriteId: (role) => sharedGouacheSprite(level, role),
      reducedMotion: reducedMotion,
      paintBodies: paintBodies,
      paintFeedback: paintFeedback,
    );
  }

  for (final state in simulation.views) {
    final entity = state.entity;
    if (!sharedThemeMechanismKinds.contains(entity.kind)) continue;
    final bounds = state.bounds;
    final rect = Rect.fromLTRB(
      bounds.left,
      bounds.top,
      bounds.right,
      bounds.bottom,
    );
    if (paintBodies && entity.kind == ComponentKind.railPlatform) {
      final path = Path();
      for (var i = 0; i < entity.track.length; i++) {
        final p = entity.track[i];
        final x = p.x * 32.0 + rect.width / 2, y = p.y * 32.0 + 24;
        if (i == 0) {
          path.moveTo(x, y);
        } else {
          path.lineTo(x, y);
        }
        final fitting = Rect.fromCenter(
          center: Offset(x, y),
          width: 30,
          height: 24,
        );
        if (fitting.overlaps(visible)) sprite('rail-fitting', fitting);
      }
      canvas.drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..color = ink.withValues(alpha: .5),
      );
    }
    // Slides expose their full region through Flow traces, with gold reserved
    // for the runtime's actual drive. Their logical activation is unchanged.
    if (paintFeedback &&
        state.activationBounds != null &&
        entity.kind != ComponentKind.slideZone) {
      canvas.save();
      canvas.clipRect(
        Rect.fromLTWH(0, 0, level.width * 32.0, level.height * 32.0),
      );
      paintPaperActivationArea(
        canvas,
        state,
        nearby: nearbyTargetIds.contains(entity.id),
        selected: activeTargetId == entity.id,
      );
      canvas.restore();
    }
    if (universalTraversalKinds.contains(entity.kind)) {
      paintGouacheTraversalMechanism(
        canvas,
        state,
        assets,
        level,
        visible,
        sprite: sprite,
        ink: ink,
        gold: gold,
        danger: danger,
        geometry: geometry,
        world: world,
        paintBodies: paintBodies,
        paintFeedback: paintFeedback,
        reducedMotion: reducedMotion,
      );
      continue;
    }
    // A rail can move far from its authored start. Culling follows its current
    // view, while the fixed track and moving activation mark remain visible.
    final gateFrame = entity.kind == ComponentKind.gate
        ? _gateFrame(assets, level, rect)
        : null;
    final paintedBounds = gateFrame == null
        ? rect
        : rect.expandToInclude(gateFrame);
    if (!paintedBounds.inflate(80).overlaps(visible)) continue;
    final opacity = state.enabled ? 1.0 : .45;
    final line = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2
      ..color = ink;
    final fill = Paint();
    switch (entity.kind) {
      case ComponentKind.gate:
        final originalOrder = level.assetPackId == 'round-door-gouache-v1';
        if (originalOrder) sprite('gate-frame', gateFrame!, opacity: opacity);
        if (!state.active) sprite('gate-leaf', rect, opacity: opacity);
        if (!originalOrder) sprite('gate-frame', gateFrame!, opacity: opacity);
        if (paintFeedback && state.blocked) {
          canvas.drawCircle(
            Offset(rect.center.dx, rect.top - 12),
            5,
            fill..color = danger,
          );
        }
      case ComponentKind.railPlatform:
        sprite(
          'deck',
          Rect.fromLTWH(rect.left, rect.top - 4, rect.width, 28),
          opacity: opacity,
        );
        if (!paintFeedback) continue;
        final direction = state.inputValue ?? 0;
        _direction(
          canvas,
          Offset(rect.center.dx, rect.top + 31),
          direction.sign.toDouble(),
          state.blocked,
          ink,
          danger,
        );
      case ComponentKind.stabilityBridge:
        final amount = state.materialized
            ? (state.remainingMs / entity.integer('holdMs')).clamp(0.0, 1.0)
            : state.progress.clamp(0.0, 1.0);
        if (state.materialized) {
          sprite(
            'deck',
            Rect.fromLTWH(rect.left, rect.top - 4, rect.width, 28),
            opacity: opacity,
          );
        } else if (paintBodies) {
          // Separate hanging pieces have no continuous top edge. The absent
          // bridge never looks like a surface that can support the traveller.
          for (var x = rect.left; x < rect.right; x += 32) {
            canvas.save();
            canvas.translate(x + 12, rect.top + 16 + (1 - amount) * 14);
            canvas.rotate(.35);
            sprite(
              'deck',
              const Rect.fromLTWH(-12, 0, 24, 12),
              opacity: opacity * .45,
            );
            canvas.restore();
          }
        }
        if (!paintFeedback) continue;
        final count = math.max(3, (rect.width / 24).round());
        for (var i = 0; i < count; i++) {
          final lit = (i + .5) / count <= amount;
          canvas.drawCircle(
            Offset(rect.left + (i + .5) * rect.width / count, rect.top + 34),
            lit ? 3.5 : 2,
            fill
              ..color = lit
                  ? state.materialized && amount < .25
                        ? danger
                        : gold
                  : ink.withValues(alpha: .3),
          );
        }
      case ComponentKind.resonanceSwitch:
        sprite('resonance', rect.inflate(8), opacity: opacity);
        if (!paintFeedback) continue;
        final response = state.active
            ? 1.0
            : state.inputValue != null || state.progress > 0
            ? (1 - state.progress).clamp(0.0, 1.0)
            : 0.0;
        if (response > 0) {
          for (final radius in [22.0, 28.0]) {
            canvas.drawCircle(
              rect.center,
              radius,
              line..color = gold.withValues(alpha: response * opacity),
            );
          }
        }
      case ComponentKind.rhythmLock:
        sprite('rhythm', rect.inflate(8), opacity: opacity);
        if (!paintFeedback) continue;
        final beats = entity.integer('beats');
        for (var i = 0; i < beats; i++) {
          final lit = state.active || i < state.beats;
          canvas.drawCircle(
            Offset(rect.left + (i + .5) * rect.width / beats, rect.top - 12),
            3,
            fill..color = lit ? gold : ink.withValues(alpha: .4),
          );
        }
        final age = state.beatAgeMs / entity.integer('intervalMs');
        final tolerance =
            entity.integer('toleranceMs') / entity.integer('intervalMs');
        final meter = Rect.fromLTWH(rect.left - 8, rect.bottom + 12, 48, 3);
        canvas.drawRect(meter, fill..color = ink.withValues(alpha: .35));
        canvas.drawRect(
          Rect.fromLTRB(
            meter.left + (1 - tolerance).clamp(0.0, 1.3) / 1.3 * meter.width,
            meter.top - 2,
            meter.left + (1 + tolerance).clamp(0.0, 1.3) / 1.3 * meter.width,
            meter.bottom + 2,
          ),
          fill..color = gold.withValues(alpha: .55),
        );
        if (state.beats > 0 || state.active) {
          canvas.drawCircle(
            Offset(
              meter.left + (state.active ? 1 : age).clamp(0.0, 1.3) / 1.3 * 48,
              meter.center.dy,
            ),
            3,
            fill..color = state.active ? gold : ink,
          );
        }
        if (state.rhythmFeedback != RhythmFeedback.none) {
          final text = TextPainter(
            text: TextSpan(
              text: state.rhythmFeedback == RhythmFeedback.tooFast
                  ? 'Too soon'
                  : 'Beat missed',
              style: const TextStyle(color: danger, fontSize: 11),
            ),
            textDirection: TextDirection.ltr,
          )..layout();
          text.paint(
            canvas,
            Offset(rect.center.dx - text.width / 2, rect.bottom + 22),
          );
          text.dispose();
        }
      case ComponentKind.windField:
        if (paintBodies) {
          canvas.drawRect(
            rect,
            fill..color = ink.withValues(alpha: .055 * opacity),
          );
          canvas.drawRect(
            rect.deflate(1),
            line..color = ink.withValues(alpha: .3 * opacity),
          );
        }
        if (!paintFeedback) continue;
        final strength = state.windStrength;
        if (strength != 0) {
          canvas.save();
          canvas.clipRect(rect);
          final points = rect.intersect(visible);
          for (
            var y = (points.top / 40).floor() * 40.0;
            y < points.bottom;
            y += 40
          ) {
            for (
              var x = (points.left / 40).floor() * 40.0;
              x < points.right;
              x += 40
            ) {
              canvas.save();
              canvas.translate(x + 20, y + 20);
              if (entity.choice('axis') == 'vertical') {
                canvas.rotate(-math.pi / 2);
              }
              if (strength < 0) canvas.rotate(math.pi);
              canvas.scale(.35 + .65 * strength.abs().clamp(0.0, 1.0));
              canvas.drawPath(
                Path()
                  ..moveTo(-13, 3)
                  ..quadraticBezierTo(-4, -5, 10, 0)
                  ..moveTo(5, -5)
                  ..lineTo(11, 0)
                  ..lineTo(5, 5),
                line..color = ink.withValues(alpha: .8 * opacity),
              );
              canvas.restore();
            }
          }
          canvas.restore();
        }
        final capture = Offset(rect.left + 10, rect.top + 10);
        canvas.drawCircle(
          capture,
          3.5,
          fill
            ..style = state.enabled && state.inputValue != null
                ? PaintingStyle.fill
                : PaintingStyle.stroke
            ..strokeWidth = 1.5
            ..color = state.enabled && state.inputValue != null
                ? gold
                : ink.withValues(alpha: .55 * opacity),
        );
        if (!state.enabled) {
          canvas.drawLine(
            capture + const Offset(-5, -5),
            capture + const Offset(5, 5),
            line..color = ink.withValues(alpha: .45),
          );
        }
      default:
        break;
    }
  }
}

Rect _gateFrame(GouacheAssets assets, LevelDocumentV2 level, Rect rect) {
  if (level.assetPackId == 'round-door-gouache-v1') {
    return Rect.fromLTWH(rect.center.dx - 48, rect.bottom - 150, 96, 150);
  }
  final fallback = level.assetPackId == 'alpine-gouache-v1'
      ? const [.32, .20, .36, .77]
      : const [.30, .18, .40, .79];
  final opening =
      assets.manifest['sharedGateOpenings']?[sharedGouacheSprite(
            level,
            'gate-frame',
          )]
          as List? ??
      fallback;
  final width = rect.width / (opening[2] as num);
  final height = rect.height / (opening[3] as num);
  return Rect.fromLTWH(
    rect.left - (opening[0] as num) * width,
    rect.top - (opening[1] as num) * height,
    width,
    height,
  );
}

void _direction(
  Canvas canvas,
  Offset center,
  double direction,
  bool blocked,
  Color ink,
  Color danger,
) {
  final paint = Paint()..color = blocked ? danger : ink;
  if (direction == 0 || blocked) {
    canvas.drawCircle(center, 4, paint);
    if (blocked) {
      paint
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2;
      canvas.drawLine(
        center + const Offset(-7, -7),
        center + const Offset(7, 7),
        paint,
      );
    }
    return;
  }
  canvas.save();
  canvas.translate(center.dx, center.dy);
  if (direction < 0) canvas.rotate(math.pi);
  canvas.drawPath(
    Path()
      ..moveTo(-9, 0)
      ..lineTo(9, 0)
      ..moveTo(3, -5)
      ..lineTo(9, 0)
      ..lineTo(3, 5),
    paint
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2,
  );
  canvas.restore();
}

void _links(
  Canvas canvas,
  MechanismSimulation simulation,
  Rect visible,
  Color ink,
  Color gold,
) {
  for (final link in simulation.level.links) {
    final from = simulation.view(link.from), to = simulation.view(link.to);
    if (!sharedThemeMechanismKinds.contains(from.entity.kind) &&
        !sharedThemeMechanismKinds.contains(to.entity.kind)) {
      continue;
    }
    final start = Offset(from.x + from.entity.width * 16, from.y + 10);
    final end = Offset(to.x + to.entity.width * 16, to.y + 5);
    final high = math.min(start.dy, end.dy) - 16;
    final path = Path()
      ..moveTo(start.dx, start.dy)
      ..lineTo(start.dx, high)
      ..lineTo(end.dx, high)
      ..lineTo(end.dx, end.dy);
    if (!path.getBounds().inflate(4).overlaps(visible)) continue;
    final signalled = simulation.output(link.from, link.output);
    canvas.drawPath(
      path,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = signalled ? 2 : 1
        ..color = signalled
            ? gold.withValues(alpha: .85)
            : ink.withValues(alpha: .3),
    );
  }
}
