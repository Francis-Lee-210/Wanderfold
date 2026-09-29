import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_paddle.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scenery.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/scenic_ferry.dart';

import 'sectioned_run_test.dart' as fixture;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'both paddle blades draw over the hull without exposing the guide boots',
    () async {
      final assets = await GouacheAssets.load();
      addTearDown(assets.dispose);
      for (var i = 0; i < 2; i++) {
        final frame = 'npc-row-$i', source = assets.source(frame);
        final target = ui.Rect.fromLTWH(0, 0, source.width, source.height);
        final paddle = GouachePaddle(frame, target, 1);
        final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
        assets.draw(canvas, frame, target);
        canvas.drawRect(
          ui.Rect.fromLTWH(0, 550, target.width, target.height - 550),
          ui.Paint()..color = const ui.Color(0xff122b3a),
        );
        paddle.paint(canvas, assets);
        final picture = recorder.endRecording();
        final image = await picture.toImage(
          source.width.toInt(),
          source.height.toInt(),
        );
        final bytes = (await image.toByteData(
          format: ui.ImageByteFormat.rawRgba,
        ))!;
        final blade =
            (i == 0 ? const ui.Offset(843, 730) : const ui.Offset(1620, 780)) -
            source.topLeft;
        final boot =
            (i == 0 ? const ui.Offset(570, 732) : const ui.Offset(1480, 740)) -
            source.topLeft;
        final mask = paddle.foregroundPath(assets);
        expect(mask.contains(blade), true);
        expect(mask.contains(boot), false);
        final bladeIndex =
            (blade.dy.toInt() * image.width + blade.dx.toInt()) * 4;
        final bootIndex = (boot.dy.toInt() * image.width + boot.dx.toInt()) * 4;
        expect(
          bytes.getUint8(bladeIndex),
          greaterThan(75),
          reason: 'wooden blade must survive the hull layer',
        );
        expect(
          [for (var c = 0; c < 3; c++) bytes.getUint8(bootIndex + c)],
          [18, 43, 58],
          reason: 'boots must remain behind the opaque hull',
        );
        image.dispose();
        picture.dispose();
      }
    },
  );

  test('river formations cover all four shapes, leave the cove clear and attach visible colonies to rock', () async {
    final assets = await GouacheAssets.load();
    addTearDown(assets.dispose);
    final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
    final scenery = GouacheScenery(
      canvas,
      assets,
      const ui.Rect.fromLTWH(0, 0, 4096, 1152),
      time: 0,
      seed: 3,
      reducedMotion: false,
    );
    final pieces = scenery.riverCeilingPieces().toList();
    expect(pieces.length, 11);
    expect(pieces.map((p) => p.$1).toSet(), {0, 1, 2, 3});
    for (final (variant, rect, _) in pieces) {
      expect(rect.right <= 1440 || rect.left >= 2040, true);
      final source = assets.source('ceiling-$variant');
      expect(
        rect.width / rect.height,
        closeTo(source.width / source.height, 1e-8),
      );
    }
    final image = assets.images['ceiling-variants-v1']!;
    final bytes = (await image.toByteData(format: ui.ImageByteFormat.rawRgba))!;
    for (var variant = 0; variant < 4; variant++) {
      final source = assets.source('ceiling-$variant');
      for (final uv in GouacheScenery.riverColonyAnchors[variant]) {
        final x = (source.left + uv.dx * source.width).toInt();
        final y = (source.top + uv.dy * source.height).toInt();
        expect(
          bytes.getUint8((y * image.width + x) * 4 + 3),
          greaterThan(240),
          reason: 'colony anchor must be on opaque rock',
        );
      }
    }
    recorder.endRecording().dispose();
    final points = ui.PictureRecorder(), pointsCanvas = ui.Canvas(points);
    final near = GouacheScenery(
      pointsCanvas,
      assets,
      const ui.Rect.fromLTWH(0, 0, 300, 300),
      time: 0,
      seed: 3,
      reducedMotion: true,
    );
    assets.draw(
      pointsCanvas,
      'ceiling-1',
      const ui.Rect.fromLTWH(0, 0, 230, 200),
    );
    near.riverRockColonies(
      1,
      const ui.Rect.fromLTWH(0, 0, 230, 200),
      mirrored: false,
      density: 1,
    );
    final picture = points.endRecording();
    final painted = await picture.toImage(300, 300);
    final data = (await painted.toByteData(
      format: ui.ImageByteFormat.rawRgba,
    ))!;
    var bright = 0;
    for (var i = 0; i < data.lengthInBytes; i += 4) {
      if (data.getUint8(i) > 140 &&
          data.getUint8(i + 1) > 195 &&
          data.getUint8(i + 2) > 170) {
        bright++;
      }
    }
    expect(bright, greaterThan(12));
    painted.dispose();
    picture.dispose();
  });

  test('river review captures both strokes, stowed paddle, pointing and shore at phone aspect', () async {
    final assets = await GouacheAssets.load();
    addTearDown(assets.dispose);
    final stage = await fixture.load();
    final evidence = Platform.environment['GLOWWORM_CAPTURE_DIR'];
    for (final close in [false, true]) {
      final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
      final beats = close
          ? [20.0, 20.5, 55.8, 57.5, 60.8, 120.0]
          : [0.0, 24.0, 48.0, 76.0, 106.0, 120.0];
      for (var i = 0; i < beats.length; i++) {
        final run = SectionedRun(stage)
          ..restore(await fixture.rest(stage, 3, scenic: 0));
        run.cruiseSeconds = beats[i] * stage.scenicSeconds / 120;
        run.boatX = 1440 + 2210 * ScenicFerry.travelFraction(beats[i]);
        run.ticks = (run.cruiseSeconds * 120).round();
        if (beats[i] == 120) run.skipToDock();
        canvas.save();
        canvas.translate(i % 2 * 874.0, i ~/ 2 * 402.0);
        canvas.clipRect(const ui.Rect.fromLTWH(0, 0, 874, 402));
        if (close) {
          canvas.scale(2.7);
          canvas.translate(-210, -160);
        }
        GouacheScene(
          assets: assets,
          world: run.world,
          run: run,
        ).paint(canvas, const ui.Size(874, 402));
        canvas.restore();
      }
      final picture = recorder.endRecording();
      final image = await picture.toImage(1748, 1206);
      if (evidence != null) {
        await Directory(evidence).create(recursive: true);
        final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
        await File(
          '$evidence/${close ? 'paddle-layering' : 'river-colonies'}.png',
        ).writeAsBytes(bytes.buffer.asUint8List());
      }
      image.dispose();
      picture.dispose();
    }
  });
}
