import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_module_cache.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

LevelDocumentV2 level(int height, [String theme = 'alpine-rain']) {
  final rows = jsonDecode(
    File('../../packages/contracts/fixtures/v2/theme-authoring.json')
        .readAsStringSync(),
  ) as List;
  final document =
      rows.firstWhere((row) => row['document']['themeId'] == theme)['document']
          as Map;
  document['dimensions']['height'] = height;
  document['terrain'] = List.filled(32 * height, 'empty');
  document['decorations'] = {
    'back': List.filled(32 * height, 'none'),
    'front': List.filled(32 * height, 'none'),
  };
  for (final entity in document['entities'] as List) {
    entity['y'] = height - 2;
  }
  return LevelDocumentV2.parse(document);
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('deferred modules decode only visible roles and reuse images for all map heights under 24 MiB', () async {
    final assets = await GouacheAssets.load(
      root: 'assets/art/alpine-mountain-modules',
    );
    addTearDown(assets.dispose);
    expect(assets.images, isEmpty);
    for (final theme in [
      'alpine-rain',
      'alpine-snow',
      'alpine-storm',
      'alpine-cliff',
    ]) {
      for (final height in [12, 17, 31, 64, 65, 512]) {
        final counts = <String, int>{};
        final cache = AlpineModuleCache(
          assets,
          level(height, theme),
          decode: (id) {
            counts.update(id, (count) => count + 1, ifAbsent: () => 1);
            return assets.decodeImage(id);
          },
        );
        addTearDown(cache.dispose);
        expect(cache.imageCount, 0);
        for (final y in [0.0, height * 16.0, height * 32.0 - 200, 0.0]) {
          await cache.prepare(ui.Rect.fromLTWH(0, y, 1024, 160));
          expect(
            cache.allocatedBytes,
            lessThanOrEqualTo(AlpineModuleCache.byteLimit),
          );
          expect(
            cache.peakBytes,
            lessThanOrEqualTo(AlpineModuleCache.byteLimit),
          );
        }
        expect(counts.values.every((count) => count == 1), true);
        expect(cache.imageCount, lessThanOrEqualTo(5));
        final recorder = ui.PictureRecorder();
        cache.paint(
          ui.Canvas(recorder),
          const ui.Rect.fromLTWH(0, 0, 1024, 160),
        );
        recorder.endRecording().dispose();
        cache.dispose();
        expect(cache.debugDisposed, true);
        expect(cache.rgbaBytes, 0);
      }
    }
  });

  test('an in-flight decode is reserved and late completion after disposal cannot retain pixels', () async {
    final assets = await GouacheAssets.load(
      root: 'assets/art/alpine-mountain-modules',
    );
    addTearDown(assets.dispose);
    final deferred = Completer<ui.Image>();
    final cache = AlpineModuleCache(
      assets,
      level(512),
      decode: (_) => deferred.future,
    );
    final preparing = cache.prepare(const ui.Rect.fromLTWH(0, 8000, 1024, 160));
    expect(cache.allocatedBytes, greaterThan(0));
    expect(
      cache.allocatedBytes,
      lessThanOrEqualTo(AlpineModuleCache.byteLimit),
    );
    expect(cache.imageCount, 0);
    cache.dispose();
    expect(cache.allocatedBytes, greaterThan(0));
    final recorder = ui.PictureRecorder();
    ui.Canvas(recorder);
    final picture = recorder.endRecording();
    deferred.complete(await picture.toImage(1, 1));
    picture.dispose();
    await preparing;
    expect(cache.allocatedBytes, 0);
    expect(cache.imageCount, 0);
  });

  test('a viewport change does not abandon a decoder reservation or retain its stale image', () async {
    final assets = await GouacheAssets.load(
      root: 'assets/art/alpine-mountain-modules',
    );
    addTearDown(assets.dispose);
    final deferred = Completer<ui.Image>();
    final cache = AlpineModuleCache(
      assets,
      level(512),
      decode: (_) => deferred.future,
    );
    addTearDown(cache.dispose);
    final preparing = cache.prepare(const ui.Rect.fromLTWH(0, 0, 1024, 100));
    final reservation = cache.allocatedBytes;
    final changed = cache.prepare(const ui.Rect.fromLTWH(0, -1000, 1024, 100));
    expect(cache.allocatedBytes, reservation);
    final recorder = ui.PictureRecorder();
    ui.Canvas(recorder);
    final picture = recorder.endRecording();
    deferred.complete(await picture.toImage(1, 1));
    picture.dispose();
    await Future.wait([preparing, changed]);
    expect(cache.allocatedBytes, 0);
    expect(cache.imageCount, 0);
  });
}
