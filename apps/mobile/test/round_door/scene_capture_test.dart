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
      for (final frame in <(String, double?, String)>[
        ('village', null, 'village'),
        ('village', 1, 'village-water-raised'),
        ('village', 2, 'orchard-deliveries'),
        ('threshold', null, 'start-no-cloak'),
        ('threshold', 9.5, 'cloak-magic'),
        ('threshold', 12, 'cloak-front'),
        ('ash', null, 'ash-entry'),
        ('ash', 0, 'flame-warning'),
        ('ash', 1, 'flame-active'),
        ('ash', 10, 'thermal-lift'),
        ('ash', 11, 'cloak-glide'),
        ('ash', 12, 'pressure-warning'),
        ('ash', 13, 'pressure-release'),
        ('ash', 14, 'rockfall-warning'),
        ('ash', 15, 'rockfall-falling'),
        ('causeway', 1, 'lava-warning'),
        ('causeway', 2, 'lava-high'),
        ('causeway', null, 'causeway'),
        ('companions', 5, 'companions'),
        ('pursuit', null, 'pursuit'),
        ('return', null, 'return'),
        ('feast', 8, 'feast-serving'),
        ('feast', 13, 'feast-toast'),
        ('feast', 24, 'brush-magic'),
        ('feast', 28, 'brush-front'),
      ]) {
        final r = RoundDoorRun(
          stage,
        )..inspectSection(stage.sections.indexWhere((s) => s.zone == frame.$1));
        if (frame.$1 == 'companions') {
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
        if (frame.$1 == 'village' && frame.$2 != null) {
          r.world.setPaused(false);
          r.world.placeAtSafeSupport(x: 344, feet: 480);
          for (var i = 0; i < 250; i++) {
            r.world.step(
              PlayerInputFrame.idle,
              worldInput: WorldInputFrame({
                ChannelSource.tiltY: WorldSample(
                  value: i < 30 ? 0 : 650,
                  tick: r.world.ticks + 1,
                  origin: WorldInputOrigin.synthetic,
                ),
              }),
            );
          }
          if (frame.$2 == 2) {
            r.world.placeAtSafeSupport(x: 1100, feet: 480);
            r.encounters.ticks = 420;
          }
        } else if (frame.$1 == 'ash' && frame.$2 != null && frame.$2! >= 10) {
          r.setPaused(false);
          if (frame.$2! < 12) {
            r.world.placeAtSafeSupport(x: 750, feet: 480);
            for (var i = 0; i < (frame.$2 == 10 ? 60 : 145); i++) {
              r.step(
                PlayerInputFrame(
                  horizontal: 1,
                  jumpPressed: i == 0,
                  jumpHeld: true,
                ),
                WorldInputFrame.empty,
              );
            }
          } else if (frame.$2! < 14) {
            r.world.placeAtSafeSupport(x: 1310, feet: 480);
            for (var i = 0; i < (frame.$2 == 12 ? 60 : 175); i++) {
              r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
            }
          } else {
            r.world.placeAtSafeSupport(x: 2272, feet: 480);
            for (var i = 0; i < (frame.$2 == 14 ? 60 : 285); i++) {
              r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
            }
          }
        } else if (frame.$1 == 'causeway' && frame.$2 != null) {
          r.world.placeAtSafeSupport(x: 2450, feet: 416);
          r.encounters.ticks = frame.$2 == 1 ? 570 : 1000;
        } else if (frame.$1 == 'ash' && frame.$2 != null) {
          r.world.placeAtSafeSupport(x: 560, feet: 480);
          r.world.flames!.ticks = frame.$2 == 0 ? 500 : 570;
        } else if (frame.$2 case final t?) {
          r.sceneStarted = true;
          r.sceneSeconds = t;
          r.ticks = (t * 120).round();
        }
        if (frame.$1 == 'pursuit') {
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
