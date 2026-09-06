import 'dart:ui' as ui;

import 'package:flame/cache.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/player_sprite.dart';
import 'package:journalocracy_mobile/gameplay/gameplay_assets.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'transparent margins do not shrink or float the player artwork',
    () async {
      final images = Images(prefix: '');
      final image = await images.load(GameplayAssets.player);
      final sprite = await playerSprite(image);

      expect(sprite.srcSize.y, lessThan(image.height));
      expect(sprite.srcSize.x, sprite.srcSize.y);
      final pixels = (await image.toByteData(
        format: ui.ImageByteFormat.rawRgba,
      ))!;
      final bottomRow = (sprite.srcPosition.y + sprite.srcSize.y).toInt() - 1;
      final containsFoot = List.generate(
        image.width,
        (x) => x,
      ).any((x) => pixels.getUint8((bottomRow * image.width + x) * 4 + 3) > 16);
      expect(containsFoot, isTrue);
      images.clearCache();
    },
  );
}
