import 'dart:math' as math;
import 'dart:ui';

import '../../levels/component_catalogue.dart';
import '../../presentation/paper_palette.dart';
import '../../presentation/paper_atlas.dart';
import '../world/mechanism_simulation.dart';
import '../world/prism_bridge.dart';
import 'paper_activation_area.dart';
import 'paper_mechanism_shapes.dart';
import 'paper_compass_bridge.dart';
import 'paper_folding_bridge.dart';
import 'paper_prism_bridge.dart';
import 'paper_transport_platforms.dart';
import 'paper_traversal_cues.dart';

/// Presentation only. Runtime positions and materialization are authoritative;
/// visual bounds must never become a second collision model.
void paintPaperMechanisms(
  Canvas canvas,
  MechanismSimulation simulation,
  Rect visible,
  PaperAtlas atlas, {
  Rect? beamVisibleBounds,
  String? activeTargetId,
  Set<String> nearbyTargetIds = const {},
  Set<ComponentKind> excludedKinds = const {},
  void Function(Canvas, MechanismView, Rect)? deviceBasePainter,
  String? slideOwnerId,
  int slideDriveDirection = 0,
  bool sliding = false,
}) {
  final fill = Paint();
  final stroke = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 2;
  _paintSignalThreads(canvas, simulation, visible);
  for (final state in simulation.views) {
    final entity = state.entity;
    final kind = entity.kind;
    if (excludedKinds.contains(kind)) continue;
    if (const {
      ComponentKind.playerSpawn,
      ComponentKind.goal,
      ComponentKind.checkpoint,
      ComponentKind.spikeUp,
      ComponentKind.spikeDown,
      ComponentKind.spikeLeft,
      ComponentKind.spikeRight,
      ComponentKind.flameVent,
    }.contains(kind)) {
      continue;
    }
    if (isPaperTransport(state)) {
      paintPaperTransportTrack(canvas, state, visible);
    } else if (entity.track.isNotEmpty) {
      final path = Path();
      for (var index = 0; index < entity.track.length; index++) {
        final point = entity.track[index];
        final x = point.x * 32.0 + entity.width * 16;
        final y = point.y * 32.0 + 6;
        if (index == 0) {
          path.moveTo(x, y);
        } else {
          path.lineTo(x, y);
        }
      }
      canvas.drawPath(
        path,
        stroke..color = PaperPalette.ink.withValues(alpha: .25),
      );
    }
    final area = state.activationBounds;
    // Flow traces own slide reach feedback; a second gold standing badge
    // would obscure its direction and highlight an inactive field.
    if (area != null && kind != ComponentKind.slideZone) {
      final bounds = Rect.fromLTRB(
        area.left,
        area.top,
        area.right,
        area.bottom,
      );
      if (visible.overlaps(bounds)) {
        canvas.save();
        canvas.clipRect(
          Rect.fromLTWH(
            0,
            0,
            simulation.level.width * 32.0,
            simulation.level.height * 32.0,
          ),
        );
        paintPaperActivationArea(
          canvas,
          state,
          nearby: nearbyTargetIds.contains(entity.id),
          selected: activeTargetId == entity.id,
        );
        canvas.restore();
      }
    }
    final rect = Rect.fromLTWH(
      state.x,
      state.y,
      entity.width * 32.0,
      entity.height * 32.0,
    );
    final visualBounds = kind.name == 'foldingBridge'
        ? Rect.fromLTRB(
            rect.left - rect.width,
            rect.top - rect.width,
            rect.right + rect.width,
            rect.bottom + 16,
          )
        : rect.inflate(40);
    // A full-circle prism may project into this viewport from offscreen.
    final projectsBeam =
        kind == ComponentKind.prismBridge && PrismBridge.fullCircle(entity);
    if (!projectsBeam && !visible.overlaps(visualBounds)) continue;
    if (kind == ComponentKind.slideZone) {
      paintSlideReachCue(
        canvas,
        state,
        visible,
        ownerId: slideOwnerId,
        driveDirection: slideDriveDirection,
        crouched: sliding,
      );
    } else if (kind == ComponentKind.fallZone) {
      paintFallReachCue(canvas, state, visible);
    } else if (kind == ComponentKind.windField) {
      canvas.drawRect(
        rect,
        fill..color = PaperPalette.paper.withValues(alpha: .13),
      );
      canvas.drawRect(
        rect,
        stroke..color = PaperPalette.ink.withValues(alpha: .2),
      );
      if (state.windStrength != 0) {
        final sprite = entity.choice('axis') == 'vertical'
            ? 'wind-up'
            : 'wind-right';
        for (var y = rect.top; y < rect.bottom; y += 32) {
          for (var x = rect.left; x < rect.right; x += 32) {
            canvas.save();
            canvas.translate(x + 16, y + 16);
            if (state.windStrength < 0) canvas.rotate(math.pi);
            if (entity.fieldWindControl) {
              // The response varies with applied force, including small input.
              // A centred, stopped or disabled field has no direction ribbons.
              canvas.scale(.35 + .65 * state.windStrength.abs().clamp(0, 1));
            }
            atlas.draw(canvas, sprite, const Rect.fromLTWH(-16, -16, 32, 32));
            canvas.restore();
          }
        }
      }
    } else if (kind == ComponentKind.compassBridge) {
      paintPaperCompassBridge(canvas, state, atlas);
    } else if (kind.name == 'foldingBridge') {
      paintPaperFoldingBridge(canvas, state, rect, atlas);
    } else if (kind.name == 'ferryPlatform') {
      paintPaperFerry(canvas, state, atlas);
    } else if (kind.name == 'tiltElevator') {
      paintPaperTiltElevator(canvas, state, atlas);
    } else if (kind.name == 'prismBridge') {
      paintPaperPrismBridge(
        canvas,
        state,
        atlas,
        visibleBounds: beamVisibleBounds ?? visible,
      );
    } else if (kind == ComponentKind.railPlatform ||
        kind == ComponentKind.pressureLift ||
        kind == ComponentKind.stabilityBridge) {
      final body = Rect.fromLTWH(rect.left, rect.top, rect.width, 12);
      final materialized =
          kind != ComponentKind.stabilityBridge || state.materialized;
      if (materialized) {
        atlas.platform(canvas, body);
      } else {
        // Loose hanging folds have no continuous top edge, so an unformed
        // bridge cannot be mistaken for a surface that supports a jump.
        for (var x = body.left; x < body.right; x += 16) {
          final fall = 9 + (1 - state.progress.clamp(0, 1)) * 16;
          canvas.drawPath(
            Path()
              ..moveTo(x + 2, body.top + 6)
              ..lineTo(x + 8, body.top + fall)
              ..lineTo(math.min(x + 14, body.right), body.top + 6),
            stroke..color = PaperPalette.moss.withValues(alpha: .55),
          );
        }
      }
      if (kind == ComponentKind.stabilityBridge) {
        _paintBridgeTime(canvas, state, body);
      } else {
        final direction = state.inputValue == null
            ? 0
            : state.inputValue! -
                  (kind == ComponentKind.pressureLift
                      ? entity.integer('ballast')
                      : 0);
        final center = Offset(body.center.dx, body.top + 24);
        canvas.drawLine(
          center + const Offset(-11, 0),
          center + const Offset(11, 0),
          stroke..color = PaperPalette.ink,
        );
        if (direction != 0 && !state.blocked) {
          canvas.save();
          canvas.translate(center.dx, center.dy);
          if (kind == ComponentKind.pressureLift) canvas.rotate(-math.pi / 2);
          if (direction < 0) canvas.rotate(math.pi);
          canvas.drawPath(
            Path()
              ..moveTo(-7, -5)
              ..lineTo(0, 0)
              ..lineTo(-7, 5)
              ..moveTo(2, -5)
              ..lineTo(9, 0)
              ..lineTo(2, 5),
            stroke
              ..color = PaperPalette.moss
              ..strokeWidth = 2.5,
          );
          canvas.restore();
          stroke.strokeWidth = 2;
        } else {
          canvas.drawCircle(
            center,
            4,
            fill
              ..color = state.blocked ? PaperPalette.danger : PaperPalette.moss,
          );
        }
      }
      if (kind == ComponentKind.pressureLift) {
        atlas.draw(
          canvas,
          'sign-${kind.name}',
          Rect.fromCenter(
            center: Offset(rect.left + 12, rect.top + 23),
            width: 18,
            height: 18,
          ),
        );
      }
      if (state.blocked) {
        canvas.drawLine(
          body.topLeft,
          body.bottomRight,
          stroke..color = PaperPalette.danger,
        );
      }
    } else if (kind == ComponentKind.gate) {
      canvas.drawRect(
        rect.deflate(2),
        stroke
          ..color = PaperPalette.ink.withValues(alpha: state.active ? .18 : 1),
      );
      if (state.active) {
        // The gate has really retracted: only its rolled paper header and
        // side cords remain, leaving the collision-free passage legible.
        for (var fold = 0; fold < 3; fold++) {
          final header = Rect.fromLTWH(
            rect.left + 2,
            rect.top + fold * 3,
            rect.width - 4,
            5,
          );
          canvas.drawRRect(
            RRect.fromRectAndRadius(header, const Radius.circular(2)),
            fill..color = fold.isEven ? PaperPalette.light : PaperPalette.paper,
          );
          canvas.drawRRect(
            RRect.fromRectAndRadius(header, const Radius.circular(2)),
            stroke
              ..color = PaperPalette.ink
              ..strokeWidth = 1,
          );
        }
        canvas.drawLine(
          Offset(rect.left + 3, rect.top + 11),
          Offset(rect.left + 3, rect.bottom - 3),
          stroke..color = PaperPalette.moss.withValues(alpha: .6),
        );
        canvas.drawLine(
          Offset(rect.right - 3, rect.top + 11),
          Offset(rect.right - 3, rect.bottom - 3),
          stroke,
        );
        stroke.strokeWidth = 2;
      } else {
        for (var row = 0; row < entity.height; row++) {
          for (var column = 0; column < entity.width; column++) {
            atlas.draw(
              canvas,
              'gate',
              Rect.fromLTWH(
                rect.left + column * 32,
                rect.top + row * 32,
                32,
                32,
              ),
            );
          }
        }
      }
    } else {
      deviceBasePainter?.call(canvas, state, rect);
      paintPaperMechanismDevice(canvas, state, rect);
    }
  }
}

void _paintSignalThreads(
  Canvas canvas,
  MechanismSimulation simulation,
  Rect visible,
) {
  final views = {for (final view in simulation.views) view.entity.id: view};
  for (final link in simulation.level.links) {
    final source = views[link.from]!;
    final target = views[link.to]!;
    if (target.entity.kind != ComponentKind.gate && link.input != 'enabled') {
      continue;
    }
    final from = Offset(source.x + source.entity.width * 16, source.y + 10);
    final to = Offset(target.x + target.entity.width * 16, target.y + 5);
    final bendY = math.min(from.dy, to.dy) - 16;
    final path = Path()
      ..moveTo(from.dx, from.dy)
      ..lineTo(from.dx, bendY)
      ..lineTo(to.dx, bendY)
      ..lineTo(to.dx, to.dy);
    if (!visible.overlaps(path.getBounds().inflate(3))) {
      continue;
    }
    final signalled =
        source.entity.kind == ComponentKind.stabilityBridge ||
            source.entity.kind.name == 'foldingBridge'
        ? source.materialized
        : source.active;
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = signalled ? 2 : 1
      ..color = signalled
          ? PaperPalette.moss.withValues(alpha: .8)
          : PaperPalette.ink.withValues(alpha: .18);
    canvas.drawPath(path, paint);
    canvas.drawPath(
      Path()
        ..moveTo(to.dx - 4, to.dy - 5)
        ..lineTo(to.dx, to.dy)
        ..lineTo(to.dx + 4, to.dy - 5),
      paint,
    );
    if (signalled) {
      canvas.drawCircle(
        Offset(to.dx, bendY),
        3,
        Paint()..color = PaperPalette.light,
      );
    }
  }
}

void _paintBridgeTime(Canvas canvas, MechanismView state, Rect body) {
  final p = state.materialized
      ? (state.remainingMs / state.entity.integer('holdMs')).clamp(0.0, 1.0)
      : state.progress.clamp(0.0, 1.0);
  final count = math.max(3, (body.width / 16).round());
  for (var i = 0; i < count; i++) {
    final x = body.left + (i + .5) * body.width / count;
    final filled = (i + .5) / count <= p;
    final path = Path()
      ..moveTo(x - 4, body.top + 16)
      ..lineTo(x + 4, body.top + 16)
      ..lineTo(x, body.top + 24)
      ..close();
    canvas.drawPath(
      path,
      Paint()
        ..style = filled ? PaintingStyle.fill : PaintingStyle.stroke
        ..color = filled
            ? (state.materialized ? PaperPalette.light : PaperPalette.moss)
            : PaperPalette.ink.withValues(alpha: .2),
    );
  }
}
