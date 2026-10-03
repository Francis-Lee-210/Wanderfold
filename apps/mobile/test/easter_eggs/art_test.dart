import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/easter_eggs/cameo.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';

import '../campaign/campaign_test.dart' show CampaignFileBundle;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('cameo art loads alongside the existing scene with bounded rectangles and original Pebble', () async {
    final art = await GouacheAssets.load(
      bundle: CampaignFileBundle(),
      root: cameoArtRoot,
      maxDecodeWidth: 1024,
    );
    addTearDown(art.dispose);
    expect(art.images, hasLength(10));
    expect(art.manifest['sprites'], hasLength(68));
    for (final row in (art.manifest['sprites'] as Map).entries) {
      final rect = art.source(row.key as String);
      final file = art.manifest['files'][row.value['asset']];
      expect(rect.left, greaterThanOrEqualTo(0));
      expect(rect.top, greaterThanOrEqualTo(0));
      expect(rect.right, lessThanOrEqualTo(file['width']));
      expect(rect.bottom, lessThanOrEqualTo(file['height']));
    }
    expect(
      sha256
          .convert(
            File('$cameoArtRoot/pebble-idle-original.png').readAsBytesSync(),
          )
          .toString(),
      '3aa8ee9aed2517ef1d29b56dcef25cab57fb0330a7b36830a0d3b05cecfa3987',
    );
    final merged = await GouacheAssets.load(
      bundle: CampaignFileBundle(),
      root: 'assets/art/scenic',
      assetIds: {'view-orchard'},
      extraRoot: cameoArtRoot,
      extraAssetIds: cameoCharacterAssets,
      maxDecodeWidth: 1024,
    );
    addTearDown(merged.dispose);
    expect(merged.images.keys, containsAll(cameoCharacterAssets));
    expect(merged.images.containsKey('cameo-planning-board'), false);
    expect(merged.images.containsKey('view-orchard'), true);
    final deferred = await merged.decodeImage('cameo-planning-board');
    expect(deferred.width, greaterThan(1000));
    deferred.dispose();
  });
  test(
    'missing or colliding additional masters fail before rendering',
    () async {
      await expectLater(
        GouacheAssets.load(
          bundle: CampaignFileBundle(),
          extraRoot: cameoArtRoot,
          extraAssetIds: {'missing'},
        ),
        throwsStateError,
      );
      await expectLater(
        GouacheAssets.load(
          bundle: CampaignFileBundle(),
          root: cameoArtRoot,
          extraRoot: cameoArtRoot,
        ),
        throwsStateError,
      );
    },
  );
}
