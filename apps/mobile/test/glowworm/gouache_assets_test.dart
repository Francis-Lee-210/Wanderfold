import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('all selected production images decode and named rectangles stay inside their atlas', () async {
    final assets = await GouacheAssets.load();
    addTearDown(assets.dispose);
    final files = assets.manifest['files'] as Map;
    expect(
      assets.images.keys,
      unorderedEquals([
        for (final entry in files.entries)
          if (entry.value['deferred'] != true) entry.key,
      ]),
    );
    expect(assets.images, isNot(contains('shared-mechanisms-v1')));
    final sprites = assets.manifest['sprites'] as Map;
    expect(sprites.keys, containsAll(['lamp', 'bridge', 'shared-deck']));
    for (final name in sprites.keys.cast<String>()) {
      final r = assets.source(name);
      final file = files[sprites[name]['asset']];
      expect(r.left, greaterThanOrEqualTo(0), reason: name);
      expect(r.top, greaterThanOrEqualTo(0), reason: name);
      expect(r.right, lessThanOrEqualTo(file['width']), reason: name);
      expect(r.bottom, lessThanOrEqualTo(file['height']), reason: name);
      expect(r.width * r.height, greaterThan(0), reason: name);
    }
  });
}
