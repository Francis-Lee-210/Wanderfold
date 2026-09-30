import 'dart:io';

import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_run.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';

import '../support/sensor_capture.dart' show loadSensorCaptureFonts;
import 'route_test.dart' show loadStage;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(loadSensorCaptureFonts);
  test(
    'production art renders all regions, gift stages and actor scale',
    () async {
      final stage = await loadStage(),
          assets = await GouacheAssets.load(root: 'assets/art/round-door');
      addTearDown(assets.dispose);
      final dir = Platform.environment['ROUND_DOOR_CAPTURE_DIR'];
      if (dir != null) await Directory(dir).create(recursive: true);
      for (final frame in <(int, double?, String)>[
        (0, null, 'start-no-cloak'),
        (0, 9.5, 'cloak-magic'),
        (0, 12, 'cloak-front'),
        (1, null, 'ash-entry'),
        (1, 0, 'flame-warning'),
        (1, 1, 'flame-active'),
        (2, null, 'causeway'),
        (3, 5, 'companions'),
        (4, null, 'pursuit'),
        (5, null, 'return'),
        (6, 8, 'feast-serving'),
        (6, 13, 'feast-toast'),
        (6, 24, 'brush-magic'),
        (6, 28, 'brush-front'),
      ]) {
        final r = RoundDoorRun(stage)..inspectSection(frame.$1);
        if (frame.$1 == 3) {
          r.setPaused(false);
          r.world.placeAtSafeSupport(x: 530, feet: 480);
          for (var i = 0; i < 300 && !r.cinematic; i++) {
            r.step(
              PlayerInputFrame.idle,
              WorldInputFrame({
                ChannelSource.tiltX: WorldSample(
                  value: i < 30 ? 0 : 650,
                  tick: r.ticks + 1,
                  origin: WorldInputOrigin.synthetic,
                ),
              }),
            );
          }
          expect(r.world.mechanisms!.view('aid-crossing').active, true);
        }
        if (frame.$1 == 1 && frame.$2 != null) {
          r.world.placeAtSafeSupport(x: 560, feet: 480);
          r.world.flames!.ticks = frame.$2 == 0 ? 500 : 570;
        } else if (frame.$2 case final t?) {
          r.sceneStarted = true;
          r.sceneSeconds = t;
          r.ticks = (t * 120).round();
        }
        if (frame.$1 == 4) {
          r.world.placeAtSafeSupport(x: 810, feet: 480);
          r.pursuit.start();
          r.pursuit.x = 500;
          r.pursuit.seconds = 4;
        }
        final recorder = ui.PictureRecorder();
        RoundDoorScene(
          assets: assets,
          run: r,
        ).paint(ui.Canvas(recorder), const ui.Size(960, 540));
        final picture = recorder.endRecording(),
            image = await picture.toImage(960, 540),
            data = (await image.toByteData(format: ui.ImageByteFormat.png))!
                .buffer
                .asUint8List();
        expect(data.length, greaterThan(10000));
        if (dir != null) await File('$dir/${frame.$3}.png').writeAsBytes(data);
        image.dispose();
        picture.dispose();
      }
    },
  );
}
