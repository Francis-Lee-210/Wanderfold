import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_controller.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_scene.dart';
import 'package:journalocracy_mobile/gameplay/campus/campus_appearance.dart';
import 'package:journalocracy_mobile/gameplay/campus/campus_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_scene.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';

import '../alpine/authored_route_test.dart' as alpine;
import '../campaign/campaign_test.dart' show CampaignFileBundle;
import '../glowworm/sectioned_run_test.dart' as glowworm;
import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show AudioProbe, CaptureCueProbe;

CavernCapture capture() => CavernCapture(
  author: true,
  device: FakeDevice(),
  feedbackFactory: CaptureCueProbe.new,
);

Future<void> paint(String label, void Function(ui.Canvas) draw) async {
  final recorder = ui.PictureRecorder();
  final canvas = ui.Canvas(recorder);
  try {
    draw(canvas);
    expect(canvas.getSaveCount(), 1, reason: label);
    final picture = recorder.endRecording();
    final image = await picture.toImage(844, 390);
    image.dispose();
    picture.dispose();
  } catch (error, stack) {
    if (recorder.isRecording) recorder.endRecording().dispose();
    fail('$label: $error\n$stack');
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'all fourteen campus atlases render the full map, not only its entrance',
    () async {
      final library = await CampaignLibrary.bundled(
        bundle: CampaignFileBundle(),
      );
      final stages = library.story.where((level) => level.chapter <= 4);
      expect(stages, hasLength(14));
      for (final stage in stages) {
        final appearance = CampusAppearance.forStage(stage.id)!;
        final assets = await GouacheAssets.load(
          root: 'assets/art/campus-comic',
          assetIds: appearance.assetIds,
        );
        try {
          final world = LevelSimulation.fromV2(stage.document);
          final scene = CampusScene(
            document: stage.document,
            simulation: world,
            appearance: appearance,
            assets: assets,
            visibleBounds: () => ui.Rect.fromLTWH(
              0,
              0,
              world.geometry.width,
              world.geometry.height,
            ),
          );
          scene.update(1 / 60);
          await paint(stage.id, scene.render);
          expect(assets.missingImageIds, isEmpty, reason: stage.id);
        } finally {
          assets.dispose();
        }
      }
    },
  );

  test('all four cavern regions render supported views with the production asset set', () async {
    final controller = GlowwormController(
      stage: await glowworm.load(),
      capture: capture(),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    addTearDown(controller.close);
    await controller.initialize();
    expect(controller.assets, isNotNull, reason: controller.error);
    for (var section = 0; section < 4; section++) {
      controller.run.inspectSection(section);
      final world = controller.run.world;
      var samples = 0;
      for (var x = 48.0; x < world.geometry.width; x += 320) {
        for (var feet = 32.0; feet <= world.geometry.height; feet += 32) {
          try {
            world.placeAtSafeSupport(x: x, feet: feet);
          } on FormatException {
            continue;
          }
          await paint('${controller.run.section.zone} $x/$feet', (canvas) {
            GouacheScene(
              assets: controller.assets!,
              world: world,
              run: controller.run,
              inspectionLighting: true,
            ).paint(canvas, const ui.Size(844, 390));
          });
          samples++;
          break;
        }
      }
      expect(samples, greaterThan(0));
      expect(controller.assets!.missingImageIds, isEmpty);
    }
  });

  test(
    'all six Alpine scene atlases cover the whole mountain height',
    () async {
      final controller = AlpineController(
        stage: await alpine.loadStage(),
        capture: capture(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(() => controller.close(save: false));
      for (var section = 0; section < 6; section++) {
        controller.run.inspectSection(section);
        await controller.initialize();
        expect(controller.artReady, true, reason: controller.error);
        final world = controller.run.world;
        for (var top = 0.0; top < world.geometry.height; top += 256) {
          await controller.landscape?.prepare(
            ui.Rect.fromLTWH(0, top, 1247, 576),
            1,
          );
          await paint('${controller.run.section.zone} y=$top', (canvas) {
            AlpineScene(
              assets: controller.assets!,
              landscape: controller.landscape,
              world: world,
              run: controller.run,
              cameraTopForInspection: () => top,
            ).paint(canvas, const ui.Size(844, 390));
          });
        }
        expect(controller.assets!.missingImageIds, isEmpty);
      }
    },
  );

  test(
    'all eleven Scenic atlases cover walking and transport along each route',
    () async {
      final controller = ScenicController(
        stage: await ScenicStage.load((path) => File(path).readAsString()),
        audio: AudioProbe(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(controller.close);
      for (var section = 0; section < 11; section++) {
        await controller.inspect(section);
        expect(controller.artReady, true, reason: controller.error);
        final run = controller.run;
        for (final riding in [false, if (run.transport) true]) {
          run.ride = riding ? ScenicRide.riding : ScenicRide.ashore;
          for (var x = 64.0; x < run.width - 32; x += 256) {
            run.world.placeAtSafeSupport(x: x, feet: 480);
            await paint('${run.section.zone} x=$x riding=$riding', (canvas) {
              ScenicScene(controller: controller)
                  .paint(canvas, const ui.Size(844, 390));
            });
          }
        }
        expect(controller.assets!.missingImageIds, isEmpty);
      }
    },
  );
}
