import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import '../support/sensor_capture.dart' show loadSensorCaptureFonts;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(loadSensorCaptureFonts);
  test(
    'horizontal examples cross both bridges with ordinary movement',
    () async {
      final assets = await GouacheAssets.load(root: 'assets/art/alpine');
      addTearDown(assets.dispose);
      for (final theme in ['rain', 'snow']) {
        final level = LevelDocumentV2.parse(
          jsonDecode(
            File('../web/public/levels/alpine-$theme.horizontal.json')
                .readAsStringSync(),
          ),
        );
        final world = LevelSimulation.fromV2(level);
        var stationTicks = 0;
        for (
          var i = 0;
          i < 6000 && world.phase != LevelPhase.completed && world.deaths == 0;
          i++
        ) {
          final solving = world.nearbyStations.any(
            (id) => !world.mechanisms!.view(id).active,
          );
          stationTicks = solving ? stationTicks + 1 : 0;
          world.step(
            PlayerInputFrame(horizontal: solving ? 0 : 1),
            worldInput: WorldInputFrame({
              ChannelSource.tiltX: WorldSample(
                value: stationTicks <= 24 ? 0 : 650,
                tick: world.ticks + 1,
                origin: WorldInputOrigin.synthetic,
              ),
              ChannelSource.relativeRotation: WorldSample(
                value: 0,
                tick: world.ticks + 1,
                origin: WorldInputOrigin.synthetic,
              ),
            }),
          );
        }
        expect(world.deaths, 0, reason: theme);
        expect(
          world.phase,
          LevelPhase.completed,
          reason: '$theme x=${world.player.x}',
        );
        expect(world.mechanisms!.view('snow-bridge').active, true);
        expect(world.mechanisms!.view('snow-light-bridge').active, true);
        final directory = Platform.environment['ALPINE_CAPTURE_DIR'];
        if (directory != null) {
          await Directory(directory).create(recursive: true);
          final preview = LevelSimulation.fromV2(level);
          preview.placeAtSafeSupport(x: 336, feet: 480);
          for (var tick = 0; tick < 180; tick++) {
            preview.step(
              PlayerInputFrame.idle,
              worldInput: WorldInputFrame({
                ChannelSource.tiltX: WorldSample(
                  value: tick < 30 ? 0 : 650,
                  tick: preview.ticks + 1,
                  origin: WorldInputOrigin.synthetic,
                ),
              }),
            );
          }
          final recorder = ui.PictureRecorder();
          AlpineScene(
            assets: assets,
            world: preview,
          ).paint(ui.Canvas(recorder), const ui.Size(960, 540));
          final picture = recorder.endRecording(),
              image = await picture.toImage(960, 540);
          await File('$directory/horizontal-$theme.png').writeAsBytes(
            (await image.toByteData(format: ui.ImageByteFormat.png))!.buffer
                .asUint8List(),
          );
          image.dispose();
          picture.dispose();
        }
      }
    },
  );
}
