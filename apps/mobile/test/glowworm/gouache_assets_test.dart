import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('all selected production images decode and named rectangles stay inside their atlas', () async {
    final assets = await GouacheAssets.load();
    addTearDown(assets.dispose);
    expect(assets.images.length, 17);
    final sprites = assets.manifest['sprites'] as Map;
    expect(sprites.length, 70);
    for (final name in sprites.keys.cast<String>()) {
      final r = assets.source(name),
          image = assets.images[sprites[name]['asset']]!;
      expect(r.left, greaterThanOrEqualTo(0), reason: name);
      expect(r.top, greaterThanOrEqualTo(0), reason: name);
      expect(r.right, lessThanOrEqualTo(image.width), reason: name);
      expect(r.bottom, lessThanOrEqualTo(image.height), reason: name);
      expect(r.width * r.height, greaterThan(0), reason: name);
    }
  });
}
