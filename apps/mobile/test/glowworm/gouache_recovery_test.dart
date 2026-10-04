import 'dart:async';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';

class GatedArtworkBundle extends CachingAssetBundle {
  final gate = Completer<void>();
  var requests = 0;
  var fail = false;

  @override
  Future<ByteData> load(String key) async {
    if (key.endsWith('basalt-crumble-v2.png')) {
      requests++;
      await gate.future;
      if (fail) throw StateError('Injected image read failure');
    }
    return rootBundle.load(key);
  }
}

Future<ByteData> render(GouacheAssets assets) async {
  final recorder = ui.PictureRecorder();
  final canvas = ui.Canvas(recorder);
  canvas.save();
  for (var frame = 0; frame < 6; frame++) {
    assets.draw(canvas, 'crumble-$frame', const ui.Rect.fromLTWH(0, 0, 32, 32));
  }
  expect(canvas.getSaveCount(), 2);
  canvas.restore();
  // Later drawing must survive the missing sheet and retain its own transform.
  canvas.drawRect(
    const ui.Rect.fromLTWH(32, 0, 32, 32),
    ui.Paint()..color = const ui.Color(0xff2563eb),
  );
  final picture = recorder.endRecording();
  final image = await picture.toImage(64, 32);
  final pixels = (await image.toByteData())!;
  image.dispose();
  picture.dispose();
  return pixels;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late List<FlutterErrorDetails> reports;
  setUp(() {
    reports = [];
    final before = FlutterError.onError;
    FlutterError.onError = reports.add;
    addTearDown(() => FlutterError.onError = before);
  });

  Future<GouacheAssets> omittedSheet(GatedArtworkBundle bundle) =>
      GouacheAssets.load(
        root: 'assets/art/round-door',
        assetIds: {},
        maxDecodeWidth: 256,
        bundle: bundle,
      );

  test('a missing animation sheet stays visible and recovers once at its decode budget', () async {
    final bundle = GatedArtworkBundle();
    final assets = await omittedSheet(bundle);
    addTearDown(assets.dispose);
    var repaints = 0;
    assets.addListener(() => repaints++);
    final before = await render(assets);
    await render(assets);
    expect(before.getUint8((16 * 64 + 16) * 4 + 3), 255);
    expect(before.getUint32((16 * 64 + 48) * 4), 0x2563ebff);
    expect(bundle.requests, 1);
    expect(reports, hasLength(1));
    expect(assets.missingImageIds, {'basalt-crumble-v2'});
    bundle.gate.complete();
    await assets.pendingRecovery;
    expect(repaints, 1);
    expect(assets.images['basalt-crumble-v2']!.width, 256);
    final after = await render(assets);
    expect(
      after.buffer.asUint8List(),
      isNot(orderedEquals(before.buffer.asUint8List())),
    );
    expect(after.getUint32((16 * 64 + 48) * 4), 0x2563ebff);
    expect(bundle.requests, 1);
    // Recovery does not erase the evidence needed to catch a future loader bug.
    expect(assets.missingImageIds, {'basalt-crumble-v2'});
  });

  test(
    'a broken bundled file cannot abort drawing or create a retry loop',
    () async {
      final bundle = GatedArtworkBundle()..fail = true;
      final assets = await omittedSheet(bundle);
      addTearDown(assets.dispose);
      await render(assets);
      bundle.gate.complete();
      await assets.pendingRecovery;
      for (var frame = 0; frame < 20; frame++) {
        final pixels = await render(assets);
        expect(pixels.getUint8((16 * 64 + 16) * 4 + 3), 255);
        expect(pixels.getUint32((16 * 64 + 48) * 4), 0x2563ebff);
      }
      expect(bundle.requests, 1);
      expect(reports, hasLength(2));
      expect(
        reports.last.exceptionAsString(),
        contains('Injected image read failure'),
      );
    },
  );

  test(
    'leaving during recovery cannot revive or notify a disposed scene',
    () async {
      final bundle = GatedArtworkBundle();
      final assets = await omittedSheet(bundle);
      var repaints = 0;
      assets.addListener(() => repaints++);
      await render(assets);
      assets.dispose();
      bundle.gate.complete();
      await assets.pendingRecovery;
      expect(assets.images, isEmpty);
      expect(repaints, 0);
      expect(reports, hasLength(1));
    },
  );
}
