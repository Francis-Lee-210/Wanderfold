import 'dart:math' as math;
import 'dart:ui';

import '../../presentation/paper_atlas.dart';
import '../../presentation/paper_palette.dart';
import '../world/compass_bridge.dart';
import '../world/mechanism_simulation.dart';
import 'paper_bridge_clamp.dart';

/// North-facing teaching bridges share one pose for the deck and its needle.
/// The needle points up in that pose, perpendicular to the deck. Other target
/// bearings retain their map's directional needle and relative deck alignment.
class PaperCompassPose {
  const PaperCompassPose({
    required this.deckRotation,
    required this.needleRotation,
    required this.showNeedle,
  });

  factory PaperCompassPose.fromView(MechanismView view) {
    final target = CompassBridge.target(view.entity);
    if (view.entity.definitionVersion >= 2) {
      return PaperCompassPose(
        deckRotation: view.bridgeAngle,
        needleRotation: view.bridgeAngle + target * math.pi / 500,
        showNeedle: true,
      );
    }
    final heading = view.inputValue;
    final inTarget =
        heading != null &&
        CompassBridge.errorDegrees(heading, view.entity).abs() <=
            view.entity.integer('toleranceDegrees');
    final north = target == 0;
    final deck = north && (view.locked || inTarget) ? 0.0 : view.bridgeAngle;
    return PaperCompassPose(
      deckRotation: deck,
      needleRotation: north
          ? deck
          : (view.locked ? target : heading ?? target) * math.pi / 500,
      showNeedle: north || heading != null || view.locked,
    );
  }

  final double deckRotation;
  final double needleRotation;
  final bool showNeedle;
}

/// Cardinal lettering stays in front of the moving parts. The small pressure
/// plates sit under the two shore edges, entirely outside the lettered rim.
/// This is presentation only; actual heading and lock tests remain unchanged.
void paintPaperCompassBridge(
  Canvas canvas,
  MechanismView view,
  PaperAtlas atlas,
) {
  final e = view.entity;
  final pose = PaperCompassPose.fromView(view);
  final bounds = Rect.fromLTWH(view.x, view.y, e.width * 32.0, e.height * 32.0);
  final deck = CompassBridge.deck(e);
  final center = Offset(
    (deck.left + deck.right) / 2,
    deck.top + CompassBridge.deckThickness / 2,
  );
  final target = CompassBridge.target(e) * math.pi / 500 - math.pi / 2;
  final tolerance = e.integer('toleranceDegrees') * math.pi / 180;
  final stroke = Paint()..style = PaintingStyle.stroke;
  // The fixed landing line is dotted until the deck has physically locked.
  if (!view.active) {
    for (var x = deck.left; x < deck.right; x += 14) {
      canvas.drawLine(
        Offset(x, deck.top),
        Offset(x + 6, deck.top),
        stroke
          ..color = PaperPalette.paper.withValues(alpha: .55)
          ..strokeWidth = 1,
      );
    }
  }
  canvas.save();
  canvas.translate(center.dx, center.dy);
  canvas.rotate(pose.deckRotation);
  atlas.draw(
    canvas,
    'compass-bridge-deck',
    Rect.fromLTWH(-bounds.width / 2, -6, bounds.width, 12),
  );
  canvas.restore();
  // The rim and its cardinal badges sit in front of the turning board.
  atlas.draw(canvas, 'compass-bridge-ring', bounds);
  canvas.drawArc(
    Rect.fromCircle(center: center, radius: 122),
    target - tolerance,
    tolerance * 2,
    false,
    stroke
      ..color = PaperPalette.light
      ..strokeWidth = 5,
  );
  if (view.progress > 0) {
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: 96),
      -math.pi / 2,
      view.progress * math.pi * 2,
      false,
      stroke
        ..color = PaperPalette.light
        ..strokeWidth = 4,
    );
  }
  if (pose.showNeedle) {
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.rotate(pose.needleRotation);
    atlas.draw(
      canvas,
      'compass-bridge-needle',
      const Rect.fromLTWH(-12, -86, 24, 128),
    );
    canvas.restore();
  }
  atlas.draw(
    canvas,
    'compass-bridge-hub',
    Rect.fromCenter(center: center, width: 32, height: 32),
  );
  for (final left in [true, false]) {
    final edge = left ? deck.left : deck.right;
    final shore = Offset(edge + (left ? -9 : 9), deck.top + 14);
    canvas.drawLine(
      Offset(edge, deck.top + 12),
      shore,
      stroke
        ..color = PaperPalette.moss
        ..strokeWidth = 3,
    );
    paintPaperBridgeClamp(
      canvas,
      shore: shore,
      extendsRight: !left,
      locked: view.locked && view.materialized,
      lockedAgeMs: view.lockedAgeMs,
      scale: .75,
    );
  }
  if (view.blocked) {
    canvas.drawLine(
      center + const Offset(-7, -7),
      center + const Offset(7, 7),
      stroke
        ..color = PaperPalette.danger
        ..strokeWidth = 3,
    );
    canvas.drawLine(
      center + const Offset(-7, 7),
      center + const Offset(7, -7),
      stroke,
    );
  }
}
