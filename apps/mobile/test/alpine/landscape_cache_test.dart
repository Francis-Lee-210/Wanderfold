import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_art.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_landscape_cache.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';

import 'authored_route_test.dart' show loadStage;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late GouacheAssets assets;
  late AlpineLandscapeCache cache;
  setUp(() async {
    final section = (await loadStage()).sections.first;
    assets = await GouacheAssets.load(
      root: 'assets/art/alpine',
      assetIds: AlpineArt.assetsFor(section.zone),
    );
    cache = (await AlpineLandscapeCache.build(
      assets,
      section.document,
      section.zone,
    ))!;
  });
  tearDown(() {
    cache.dispose();
    assets.dispose();
  });

  test(
    'whole-painting source rows stay bounded while scrolling and resizing',
    () async {
      expect(cache.rgbaBytes, 0);
      for (final y in [1500.0, 900.0, 300.0, 0.0, 1600.0]) {
        await cache.prepare(ui.Rect.fromLTWH(0, y, 720, 332), 2622 / 720);
        expect(cache.streamsWholePainting, true);
        expect(cache.density, 3);
        expect(cache.stripCount, inInclusiveRange(3, 6));
        expect(
          cache.rgbaBytes,
          lessThanOrEqualTo(AlpineLandscapeCache.byteLimit),
        );
      }
      await cache.prepare(const ui.Rect.fromLTWH(128, 800, 720, 432), 2);
      expect(cache.density, 3);
      expect(cache.rgbaBytes, lessThan(34 * 1048576));
    },
  );

  test('cached boundaries match direct full-resolution mountain rendering', () async {
    // Integer density isolates strip seams from arbitrary device interpolation.
    const view = ui.Rect.fromLTWH(0, 1016, 720, 32);
    final whole = await cache.snapshot(scale: 2);
    addTearDown(whole.dispose);
    await cache.prepare(view, 2);
    final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
    canvas.scale(2);
    canvas.translate(0, -view.top);
    cache.paint(canvas, view, pixelsPerWorldUnit: 2);
    final picture = recorder.endRecording(),
        image = await picture.toImage(1440, 64);
    final actual = (await image.toByteData())!.buffer.asUint8List();
    final reference = (await whole.toByteData())!.buffer.asUint8List();
    var differences = 0;
    for (var y = 0; y < 64; y++) {
      for (var x = 0; x < 1440; x++) {
        for (var ch = 0; ch < 4; ch++) {
          final a = actual[(y * 1440 + x) * 4 + ch];
          final b = reference[((y + 2032) * whole.width + x) * 4 + ch];
          if ((a - b).abs() > 3) differences++;
        }
      }
    }
    image.dispose();
    picture.dispose();
    expect(
      differences,
      lessThan(200),
      reason: 'A cache row boundary must not introduce a visible line',
    );
  });

  test(
    'closing during rasterization releases pending strips without notification',
    () async {
      var notifications = 0;
      cache.addListener(() => notifications++);
      final pending = cache.prepare(
        const ui.Rect.fromLTWH(0, 1400, 720, 332),
        3.75,
      );
      cache.dispose();
      await pending;
      expect(notifications, 0);
      expect(cache.debugDisposed, true);
      expect(cache.rgbaBytes, 0);
    },
  );
}
