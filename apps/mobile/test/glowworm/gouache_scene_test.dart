import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';

import 'sectioned_run_test.dart' as fixture;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('terrain texture remains at the same world position across a camera tile boundary', () async {
    final assets = await GouacheAssets.load();
    addTearDown(assets.dispose);
    final stage = await fixture.load();
    for (final section in [0, 10]) {
      final run = SectionedRun(stage)..inspectSection(section);
      Future<ui.Image> render(double x) async {
        run.world.placeAtSafeSupport(x: x, feet: section == 0 ? 672 : 768);
        final recorder = ui.PictureRecorder();
        GouacheScene(
          assets: assets,
          world: run.world,
          run: run,
        ).paint(ui.Canvas(recorder), const ui.Size(800, 450));
        final picture = recorder.endRecording();
        final image = await picture.toImage(800, 450);
        picture.dispose();
        return image;
      }

      final a = await render(1050), b = await render(1082);
      final aa = (await a.toByteData())!, bb = (await b.toByteData())!;
      var difference = 0;
      for (var y = 365; y < 420; y++) {
        for (var x = 410; x < 470; x++) {
          for (var c = 0; c < 3; c++) {
            difference +=
                (aa.getUint8((y * 800 + x) * 4 + c) -
                        bb.getUint8((y * 800 + x - 32) * 4 + c))
                    .abs();
          }
        }
      }
      a.dispose();
      b.dispose();
      expect(
        difference / (55 * 60 * 3),
        lessThan(.1),
        reason: 'section $section',
      );
    }
  });
  test(
    'production atlases decode and render pasture, darkness, light and ferry',
    () async {
      final assets = await GouacheAssets.load();
      addTearDown(assets.dispose);
      expect(assets.images.length, 14);
      final stage = await fixture.load();
      final evidence = Platform.environment['GLOWWORM_CAPTURE_DIR'];
      for (final spec in [('pasture', 0), ('cave', 10), ('hall', 24)]) {
        final run = SectionedRun(stage)..inspectSection(spec.$2);
        if (spec.$1 == 'pasture') {
          run.world.placeAtSafeSupport(x: 1850, feet: 576);
        }
        if (spec.$1 == 'cave') {
          run.world.placeAtSafeSupport(x: 600, feet: 768);
          run.world.setPaused(false);
          run.world.step(
            const PlayerInputFrame(),
            worldInput: fixture.signal(1, pulse: true),
          );
        }
        if (spec.$1 == 'hall') {
          run.restore(await fixture.rest(stage, 24, scenic: 1));
        }
        final recorder = ui.PictureRecorder();
        GouacheScene(
          assets: assets,
          world: run.world,
          run: run,
          time: 12,
        ).paint(ui.Canvas(recorder), const ui.Size(1200, 650));
        final picture = recorder.endRecording(),
            image = await picture.toImage(1200, 650);
        final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
        expect(bytes!.lengthInBytes, greaterThan(30000));
        if (evidence != null) {
          await Directory(evidence).create(recursive: true);
          await File('$evidence/${spec.$1}.png')
              .writeAsBytes(bytes.buffer.asUint8List());
        }
        image.dispose();
        picture.dispose();
      }
    },
  );
}
