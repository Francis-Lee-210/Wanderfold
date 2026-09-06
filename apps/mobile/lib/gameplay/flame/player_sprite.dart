import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flame/components.dart';

/// Fits replacement artwork to the 32px presentation box, aligning its feet.
/// Alpha is used only for presentation, never for collision geometry.
Future<Sprite> playerSprite(ui.Image image) async {
  final pixels = await image.toByteData(format: ui.ImageByteFormat.rawRgba);
  if (pixels == null) return Sprite(image);
  var left = image.width;
  var top = image.height;
  var right = 0;
  var bottom = 0;
  for (var y = 0; y < image.height; y++) {
    for (var x = 0; x < image.width; x++) {
      if (pixels.getUint8((y * image.width + x) * 4 + 3) <= 16) continue;
      left = math.min(left, x);
      top = math.min(top, y);
      right = math.max(right, x + 1);
      bottom = math.max(bottom, y + 1);
    }
  }
  if (right <= left || bottom <= top) return Sprite(image);
  // A square source keeps aspect ratio in the square logical sprite. Extra
  // vertical space sits above the feet, so the bottom-centre anchor stays true.
  final size = math.max(right - left, bottom - top).toDouble();
  return Sprite(
    image,
    srcPosition: Vector2((left + right - size) / 2, bottom - size),
    srcSize: Vector2.all(size),
  );
}
