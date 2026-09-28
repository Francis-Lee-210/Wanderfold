import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_run.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';

import 'authored_route_test.dart' show loadStage;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'production painter renders every environment and official scene pose',
    () async {
      final stage = await loadStage();
      final assets = await GouacheAssets.load(root: 'assets/art/alpine');
      addTearDown(assets.dispose);
      final directory = Platform.environment['ALPINE_CAPTURE_DIR'];
      if (directory != null) await Directory(directory).create(recursive: true);
      final frames = <(int, double?)>[
        (0, null),
        (1, null),
        (3, null),
        (4, null),
        (2, null),
        (2, 2),
        (2, 7),
        (2, 11),
        (2, 16),
        (2, 22),
        (2, 28),
        (2, 31),
        (5, 2),
        (5, 25),
        (5, 44),
      ];
      for (final (index, scene) in frames) {
        final run = AlpineRun(stage)..inspectSection(index);
        if (scene != null) {
          run.world.placeAtSafeSupport(x: index == 5 ? 255 : 330, feet: 480);
          run.sceneStarted = true;
          run.sceneSeconds = scene;
          run.ticks = (scene * 120).round();
          if (index == 2 && scene >= 30) {
            run.sceneDone = true;
            run.world.placeAtSafeSupport(x: 730, feet: 480);
          }
        }
        final recorder = ui.PictureRecorder();
        AlpineScene(
          assets: assets,
          world: run.world,
          run: run,
        ).paint(ui.Canvas(recorder), const ui.Size(960, 540));
        final picture = recorder.endRecording();
        final image = await picture.toImage(960, 540);
        final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!
            .buffer
            .asUint8List();
        expect(bytes.length, greaterThan(10000));
        if (directory != null) {
          await File(
            '$directory/${run.section.zone}-${scene?.round() ?? 0}.png',
          ).writeAsBytes(bytes);
        }
        image.dispose();
        picture.dispose();
      }
    },
  );
}
