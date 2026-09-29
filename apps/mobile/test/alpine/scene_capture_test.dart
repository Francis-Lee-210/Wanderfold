import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_run.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'authored_route_test.dart' show loadStage;
import '../support/sensor_capture.dart' show loadSensorCaptureFonts;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(loadSensorCaptureFonts);
  test(
    'production painter renders every environment and official scene pose',
    () async {
      final stage = await loadStage();
      final assets = await GouacheAssets.load(root: 'assets/art/alpine');
      addTearDown(assets.dispose);
      final directory = Platform.environment['ALPINE_CAPTURE_DIR'];
      if (directory != null) await Directory(directory).create(recursive: true);
      Future<void> capture(AlpineRun run, String name) async {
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
          await File('$directory/$name.png').writeAsBytes(bytes);
        }
        image.dispose();
        picture.dispose();
      }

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
        (5, 6),
        (5, 7.5),
        (5, 8.5),
        (5, 11),
        (5, 15),
        (5, 21),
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
        await capture(run, '${run.section.zone}-${scene?.round() ?? 0}');
      }
      for (final index in [0, 3]) {
        final run = AlpineRun(stage)..inspectSection(index);
        run.world.placeAtSafeSupport(x: 656, feet: 1600);
        run.world.setPaused(false);
        for (var i = 0; i < 60; i++) {
          run.world.step(PlayerInputFrame.idle);
        }
        await capture(run, '${run.section.zone}-warning');
        for (var i = 0; i < (index == 0 ? 250 : 430); i++) {
          run.world.step(PlayerInputFrame.idle);
        }
        await capture(run, '${run.section.zone}-falling');
      }
      for (var i = 0; i < 4; i++) {
        final run = AlpineRun(stage)..inspectSection(2);
        run.sceneStarted = true;
        run.sceneSeconds = 19.12 + i * .28;
        await capture(run, 'camp-stride-$i');
      }
      for (final voice in [false, true]) {
        final run = AlpineRun(stage)..inspectSection(3);
        run.world.placeAtSafeSupport(x: 620, feet: 832);
        run.world.setPaused(false);
        for (var i = 0; i < 330; i++) {
          run.world.step(
            PlayerInputFrame(horizontal: i < 180 ? -1 : 0),
            climbIntent: 0,
            worldInput: WorldInputFrame({
              ChannelSource.audioLevel: WorldSample(
                value: voice || i < 180 ? 700 : 0,
                tick: run.world.ticks + 1,
                origin: WorldInputOrigin.synthetic,
              ),
            }),
          );
        }
        expect(run.world.alpine!.climbing, false);
        expect(run.world.alpine!.resisting, voice);
        await capture(run, voice ? 'storm-resist' : 'storm-slide');
      }
      final cliff = AlpineRun(stage)..inspectSection(4);
      cliff.world.placeAtSafeSupport(x: 336, feet: 1408);
      await capture(cliff, 'cliff-gap');
      for (final (index, x, feet, name) in <(int, double, double, String)>[
        (0, 272, 1216, 'foothills-crossing'),
        (1, 464, 768, 'snowline-high'),
        (3, 656, 896, 'upper-high'),
        (4, 400, 864, 'cliff-second'),
        (4, 336, 288, 'cliff-third'),
      ]) {
        final run = AlpineRun(stage)..inspectSection(index);
        run.world.placeAtSafeSupport(x: x, feet: feet);
        await capture(run, name);
      }
      final prism = AlpineRun(stage)..inspectSection(1);
      prism.world.placeAtSafeSupport(x: 272, feet: 1216);
      prism.world.setPaused(false);
      for (var i = 0; i < 24; i++) {
        prism.world.step(
          PlayerInputFrame.idle,
          worldInput: WorldInputFrame({
            ChannelSource.relativeRotation: WorldSample(
              value: 0,
              tick: prism.world.ticks + 1,
              origin: WorldInputOrigin.synthetic,
            ),
          }),
        );
      }
      await capture(prism, 'prism-aim');
      for (var i = 0; i < 150; i++) {
        prism.world.step(
          PlayerInputFrame.idle,
          worldInput: WorldInputFrame({
            ChannelSource.tiltX: WorldSample(
              value: 650,
              tick: prism.world.ticks + 1,
              origin: WorldInputOrigin.synthetic,
            ),
          }),
        );
      }
      expect(
        prism.world.mechanisms!.view('crossing').active,
        false,
        reason: 'A tilt alone cannot align a prism bridge',
      );
      for (var i = 0; i < 200; i++) {
        prism.world.step(
          PlayerInputFrame.idle,
          worldInput: WorldInputFrame({
            ChannelSource.relativeRotation: WorldSample(
              value: -250,
              tick: prism.world.ticks + 1,
              origin: WorldInputOrigin.synthetic,
            ),
          }),
        );
      }
      expect(
        prism.world.mechanisms!.view('crossing').active,
        true,
        reason: 'Mirror target + dwell forms a horizontal light bridge',
      );
      await capture(prism, 'prism-formed');
    },
  );
}
