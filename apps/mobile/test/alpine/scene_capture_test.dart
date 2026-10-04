import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_run.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_art.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_landscape_cache.dart';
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
      GouacheAssets? assets;
      AlpineLandscapeCache? landscape;
      String? zone;
      addTearDown(() {
        landscape?.dispose();
        assets?.dispose();
      });
      final directory = Platform.environment['ALPINE_CAPTURE_DIR'];
      if (directory != null) await Directory(directory).create(recursive: true);
      Future<void> capture(
        AlpineRun run,
        String name, {
        String? outputDirectory,
      }) async {
        if (zone != run.section.zone) {
          landscape?.dispose();
          landscape = null;
          assets?.dispose();
          assets = null;
          assets = await GouacheAssets.load(
            root: 'assets/art/alpine',
            chapterCues: !run.section.scenic,
            assetIds: AlpineArt.assetsFor(run.section.zone),
          );
          landscape = await AlpineLandscapeCache.build(
            assets!,
            run.section.document,
            run.section.zone,
          );
          zone = run.section.zone;
          final bytes =
              assets!.images.values.fold<int>(
                0,
                (sum, i) => sum + i.width * i.height * 4,
              ) +
              (landscape?.rgbaBytes ?? 0);
          expect(
            bytes,
            lessThan(140 * 1048576),
            reason:
                'Current region artwork stays within the source/cache budget',
          );
        }
        if (landscape case final cache?) {
          final p = run.world.player;
          final cameraY = (p.y - 405 * .72).clamp(0.0, 1643.0);
          await cache.prepare(
            ui.Rect.fromLTWH(0, cameraY, 720, 405),
            2622 / 720,
          );
          final sourceBytes = assets!.images.values.fold<int>(
            0,
            (sum, image) => sum + image.width * image.height * 4,
          );
          expect(
            sourceBytes + cache.rgbaBytes,
            lessThanOrEqualTo(140 * 1048576),
          );
        }
        final recorder = ui.PictureRecorder();
        AlpineScene(
          assets: assets!,
          landscape: landscape,
          world: run.world,
          run: run,
          devicePixelRatio: 2622 / 960,
        ).paint(ui.Canvas(recorder), const ui.Size(960, 540));
        expect(assets!.missingImageIds, isEmpty);
        final picture = recorder.endRecording();
        final image = await picture.toImage(960, 540);
        final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!
            .buffer
            .asUint8List();
        expect(bytes.length, greaterThan(10000));
        final destination = outputDirectory ?? directory;
        if (destination != null) {
          await File('$destination/$name.png').writeAsBytes(bytes);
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
      for (final index in [0, 1, 3]) {
        final run = AlpineRun(stage)..inspectSection(index);
        run.world.placeAtSafeSupport(
          x: index == 1 ? 752 : 656,
          feet: index == 1 ? 960 : 1600,
        );
        run.world.setPaused(false);
        for (var i = 0; i < 60; i++) {
          run.world.step(PlayerInputFrame.idle);
        }
        expect(
          run.world.alpine!.hazards.first.phase,
          AlpineHazardPhase.warning,
        );
        await capture(run, '${run.section.zone}-warning');
        for (var i = 0; i < 600; i++) {
          run.world.step(PlayerInputFrame.idle);
          final hazard = run.world.alpine!.hazards.first;
          if (hazard.phase == AlpineHazardPhase.falling &&
              hazard.front!.bottom >=
                  (hazard.entity.y + hazard.entity.height * .55) * 32) {
            break;
          }
        }
        expect(
          run.world.alpine!.hazards.first.phase,
          AlpineHazardPhase.falling,
        );
        await capture(run, '${run.section.zone}-falling');
      }
      for (var i = 0; i < 4; i++) {
        final run = AlpineRun(stage)..inspectSection(2);
        run.sceneStarted = true;
        run.sceneSeconds = 19.05 + i * .32;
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
      cliff.world.placeAtSafeSupport(x: 304, feet: 1856);
      cliff.world.setPaused(false);
      for (var i = 0; i < 80; i++) {
        cliff.world.step(PlayerInputFrame.idle, climbIntent: -1);
      }
      cliff.world.step(
        PlayerInputFrame.idle,
        climbIntent: -1,
        worldInput: WorldInputFrame({
          ChannelSource.audioPulse: WorldSample(
            value: 1,
            sequence: 1,
            tick: cliff.world.ticks + 1,
            origin: WorldInputOrigin.synthetic,
          ),
        }),
      );
      expect(cliff.world.alpine!.anchorId, 'first-pin-56');
      cliff.world.step(
        const PlayerInputFrame(
          horizontal: 1,
          jumpPressed: true,
          jumpHeld: true,
        ),
      );
      for (var i = 0; i < 35; i++) {
        cliff.world.step(const PlayerInputFrame(horizontal: 1, jumpHeld: true));
      }
      await capture(cliff, 'painted-safety-rope');
      for (final (index, x, feet, name) in <(int, double, double, String)>[
        (3, 140, 1280, 'upper-slope-footer-left'),
        (3, 690, 1152, 'upper-slope-footer-right'),
        (0, 272, 1344, 'foothills-left-middle'),
        (1, 272, 1344, 'snowline-left-middle'),
        (3, 272, 1344, 'upper-left-middle'),
        (0, 272, 1216, 'foothills-crossing'),
        (1, 464, 768, 'snowline-high'),
        (3, 656, 896, 'upper-high'),
        (4, 400, 864, 'cliff-second'),
        (4, 336, 288, 'cliff-third'),
        (0, 160, 1280, 'foothills-left'),
        (1, 190, 576, 'snowline-left'),
        (1, 910, 320, 'snowline-right'),
        (3, 160, 576, 'upper-left'),
        (0, 410, 448, 'foothills-wood-bridge'),
        (1, 410, 448, 'snowline-wood-bridge'),
        (3, 410, 448, 'upper-wood-bridge'),
      ]) {
        final run = AlpineRun(stage)..inspectSection(index);
        run.world.placeAtSafeSupport(x: x, feet: feet);
        await capture(run, name);
      }
      // Inspect wooden bridges both folded and fully deployed on every
      // gameplay environment, at the actual author-signal activation areas.
      for (final index in [0, 1, 3]) {
        final run = AlpineRun(stage)..inspectSection(index);
        run.world.placeAtSafeSupport(
          x: index == 0 ? 272 : 410,
          feet: index == 0 ? 1216 : 448,
        );
        run.world.setPaused(false);
        for (var tick = 0; tick < 240; tick++) {
          run.world.step(
            PlayerInputFrame.idle,
            worldInput: WorldInputFrame({
              ChannelSource.tiltX: WorldSample(
                value: tick < 24 ? 0 : 650,
                tick: run.world.ticks + 1,
                origin: WorldInputOrigin.synthetic,
              ),
            }),
          );
        }
        expect(
          run.world.mechanisms!
              .view(index == 0 ? 'crossing' : 'high-crossing')
              .foldProgress,
          greaterThan(.99),
        );
        await capture(run, '${run.section.zone}-wood-open');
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
      for (final index in [0, 1]) {
        final run = AlpineRun(stage)..inspectSection(index);
        final ledge = run.section.document.entities.firstWhere(
          (e) => e.kind == ComponentKind.crumblingLedge,
        );
        run.world.placeAtSafeSupport(x: 656, feet: 1600);
        for (var frame = 0; frame <= 6; frame++) {
          run.world.cavern!.cracking[ledge.id] =
              frame / 6 * ledge.integer('warningMs') / 1000;
          await capture(run, '${run.section.zone}-crumble-$frame');
        }
      }
      final motionDirectory = Platform.environment['ALPINE_MOTION_CAPTURE_DIR'];
      if (motionDirectory != null) {
        await Directory(motionDirectory).create(recursive: true);
        final camp = AlpineRun(stage)..inspectSection(2);
        camp.sceneStarted = true;
        for (var frame = 0; frame < 90; frame++) {
          camp.sceneSeconds = 18.6 + frame / 30;
          await capture(
            camp,
            'camp-${frame.toString().padLeft(3, '0')}',
            outputDirectory: motionDirectory,
          );
        }
      }
    },
    timeout: const Timeout(Duration(minutes: 2)),
  );
}
