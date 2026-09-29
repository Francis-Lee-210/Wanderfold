import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_dissolve.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'dissolve retains the front, erodes the back and mirrors with facing',
    () async {
      for (final facing in [1.0, -1.0]) {
        for (final progress in [0.0, .4, .9, 1.0]) {
          final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
          canvas.translate(100, 60);
          canvas.scale(facing, 1);
          const bounds = ui.Rect.fromLTWH(-30, -40, 60, 40);
          GouacheDissolve.paint(
            canvas,
            bounds: bounds,
            progress: progress,
            drawBody: () => canvas.drawRect(
              bounds,
              ui.Paint()..color = const ui.Color(0xffff00ff),
            ),
          );
          final picture = recorder.endRecording(),
              image = await picture.toImage(200, 100);
          final pixels = (await image.toByteData())!;
          bool bodyAt(int x) {
            final at = (40 * 200 + x) * 4;
            return pixels.getUint8(at) == 255 &&
                pixels.getUint8(at + 1) == 0 &&
                pixels.getUint8(at + 2) == 255 &&
                pixels.getUint8(at + 3) == 255;
          }

          expect(
            bodyAt((100 - facing * 22).toInt()),
            progress == 0,
            reason: 'back at $progress, facing $facing',
          );
          expect(
            bodyAt((100 + facing * 22).toInt()),
            progress < .9,
            reason: 'front at $progress, facing $facing',
          );
          if (progress == 1) {
            expect(pixels.buffer.asUint8List().every((v) => v == 0), true);
          }
          image.dispose();
          picture.dispose();
        }
      }
    },
  );

  test(
    'D01 storyboard uses original character pixels in both directions',
    () async {
      final assets = await GouacheAssets.load();
      addTearDown(assets.dispose);
      final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
      canvas.drawPaint(ui.Paint()..color = const ui.Color(0xff243d43));
      for (var row = 0; row < 2; row++) {
        for (var col = 0; col < 5; col++) {
          canvas.save();
          canvas.translate(100 + col * 190.0, 210 + row * 240.0);
          canvas.scale(row == 0 ? 4 : -4, 4);
          const bounds = ui.Rect.fromLTWH(-12.1237, -42, 24.2474, 42);
          GouacheDissolve.paint(
            canvas,
            bounds: bounds,
            progress: [0.0, .25, .5, .72, .9][col],
            drawBody: () => assets.draw(canvas, 'hero-0', bounds),
          );
          canvas.restore();
        }
      }
      final picture = recorder.endRecording(),
          image = await picture.toImage(960, 480);
      final evidence = Platform.environment['GLOWWORM_CAPTURE_DIR'];
      if (evidence != null) {
        await Directory(evidence).create(recursive: true);
        final png = (await image.toByteData(format: ui.ImageByteFormat.png))!;
        await File('$evidence/death-d01-storyboard.png')
            .writeAsBytes(png.buffer.asUint8List());
      }
      image.dispose();
      picture.dispose();
    },
  );
}
