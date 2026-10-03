import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../preferences/player_preferences.dart';

/// Both the editor and gameplay use the same safe-area geometry. Coordinates
/// are relative to the usable canvas, never to a device's physical pixels.
class ControlLayout {
  ControlLayout(this.size, this.preferences);
  final Size size;
  final PlayerPreferences preferences;
  double get half => size.width / 2;
  double get actionDiameter =>
      math.min(preferences.actionDiameter, math.min(half, size.height));
  double get stickDiameter =>
      math.min(preferences.joystickDiameter, math.min(half, size.height));
  Rect get movementRegion => Rect.fromLTWH(
    preferences.mirrorControls ? half : 0,
    0,
    half,
    size.height,
  );
  Rect get actionRegion => Rect.fromLTWH(
    preferences.mirrorControls ? 0 : half,
    0,
    half,
    size.height,
  );
  Offset clamp(Offset point, Rect region, double radius) => Offset(
    point.dx.clamp(region.left + radius, region.right - radius),
    point.dy.clamp(region.top + radius, region.bottom - radius),
  );
  Offset get actionCenter => clamp(
    Offset(
      actionRegion.left +
          (preferences.mirrorControls
                  ? 1 - preferences.actionX
                  : preferences.actionX) *
              half,
      preferences.actionY * size.height,
    ),
    actionRegion,
    actionDiameter / 2,
  );
  Rect get actionRect =>
      Rect.fromCircle(center: actionCenter, radius: actionDiameter / 2);
  Offset get restingStick => clamp(
    Offset(
      movementRegion.left + (preferences.mirrorControls ? .8 : .2) * half,
      size.height * .86,
    ),
    movementRegion,
    stickDiameter / 2,
  );
  PlayerPreferences placedAt(Offset position) {
    final point = clamp(position, actionRegion, actionDiameter / 2);
    final x = (point.dx - actionRegion.left) / half;
    return preferences.copyWith(
      actionX: preferences.mirrorControls ? 1 - x : x,
      actionY: point.dy / size.height,
    );
  }
}
