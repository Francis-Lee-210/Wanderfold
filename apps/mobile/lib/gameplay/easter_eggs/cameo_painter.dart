import 'dart:ui';

import '../glowworm/gouache_assets.dart';
import 'cameo.dart';

enum CameoAction { idle, walk, greet, discuss, rest }

/// Named frames and measured anchors preserve the original generated pixels.
void paintCameo(
  Canvas canvas,
  GouacheAssets assets,
  Cameo character, {
  required double x,
  required double feet,
  double? height,
  CameoAction action = CameoAction.idle,
  double seconds = 0,
  double distance = 0,
  bool faceLeft = false,
  bool reducedMotion = false,
  String? pose,
}) {
  final prefix = 'cameo-${character.name}';
  var bodyHeight = height ?? character.height;
  final phase = reducedMotion ? 0 : (seconds * 2).floor() % 2;
  final String name;
  if (pose != null) {
    name = pose;
  } else if (action == CameoAction.walk) {
    final stride = character == Cameo.ursula
        ? 48
        : character == Cameo.pebble
        ? 36
        : 80;
    name = '$prefix-walk-${(distance / stride * 8).floor() % 8}';
  } else if (action == CameoAction.greet) {
    name = '$prefix-greet-$phase';
  } else if (character == Cameo.ursula && action == CameoAction.rest) {
    // The user-selected three-quarter loaf remains the resting appearance.
    name = '$prefix-rest';
    bodyHeight *= .70;
  } else if (character == Cameo.pebble && action == CameoAction.idle) {
    // Use mijia237's uploaded concept directly, without replacing its pixels.
    name = '$prefix-idle';
  } else {
    name = '$prefix-talk-${action == CameoAction.idle ? 0 : phase}';
  }
  final anchor = assets.manifest['anchors'][name] as Map?;
  if (anchor == null) return;
  final source = assets.source(name);
  final scale = bodyHeight / (anchor['height'] as num);
  canvas.save();
  canvas.translate(x, feet);
  if (faceLeft) canvas.scale(-1, 1);
  assets.draw(
    canvas,
    name,
    Rect.fromLTWH(
      -(anchor['pivot'] as num) * scale,
      -(anchor['feet'] as num) * scale,
      source.width * scale,
      source.height * scale,
    ),
    filterQuality: FilterQuality.high,
  );
  canvas.restore();
}

void paintCameoProp(
  Canvas canvas,
  GouacheAssets assets,
  String name, {
  required double x,
  required double feet,
  required double width,
}) {
  final source = assets.source(name);
  final height = width * source.height / source.width;
  assets.draw(
    canvas,
    name,
    Rect.fromLTWH(x - width / 2, feet - height, width, height),
    filterQuality: FilterQuality.high,
  );
}
