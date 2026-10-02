import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_scene.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_transition.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';

import '../campaign/campaign_test.dart' show CampaignFileBundle;
import '../support/game_audio.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'all regional shots resolve their production sprites at phone sizes',
    () async {
      final stage = await ScenicStage.load((p) => File(p).readAsString());
      final c = ScenicController(
        stage: stage,
        audio: AudioProbe(),
        loadArt: (s) => GouacheAssets.load(
          bundle: CampaignFileBundle(),
          root: 'assets/art/scenic',
          assetIds: s.artIds,
          maxDecodeWidth: 1024,
        ),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(c.close);
      final folder = Platform.environment['SCENIC_CAPTURE_DIR'];
      Future<void> shot(String name) async {
        for (final size in [
          const ui.Size(874, 402),
          const ui.Size(1194, 834),
        ]) {
          final recorder = ui.PictureRecorder();
          ScenicScene(controller: c).paint(ui.Canvas(recorder), size);
          final picture = recorder.endRecording();
          if (folder != null && size.width == 874) {
            final image = await picture.toImage(
              size.width.toInt(),
              size.height.toInt(),
            );
            final data = (await image.toByteData(
              format: ui.ImageByteFormat.png,
            ))!;
            final file = File('$folder/$name.png');
            await file.parent.create(recursive: true);
            await file.writeAsBytes(data.buffer.asUint8List());
            image.dispose();
          }
          picture.dispose();
        }
      }

      for (var i = 0; i < stage.sections.length; i++) {
        await c.inspect(i);
        await shot('${c.run.section.zone}-entry');
        c.transitionKind = c.run.section.transition;
        c.cover = ScenicCover.closing;
        c.coverSeconds = .6;
        await shot('${c.run.section.zone}-closing');
        c.cover = ScenicCover.holding;
        for (final beat in [.1, .8, 1.5, 2.4]) {
          c.coverSeconds = beat;
          await shot('${c.run.section.zone}-covered-$beat');
        }
        c.cover = ScenicCover.none;
        if (i > 0) {
          final outgoing = stage.sections[i - 1].transition;
          expect(
            c.assets!.images.keys,
            containsAll(ScenicTransition.artIds(outgoing)),
          );
          for (final id in ScenicTransition.artIds(outgoing)) {
            final image = c.assets!.images[id]!;
            expect(image.width, 1024);
            expect(image.width / image.height, inInclusiveRange(2.15, 2.19));
          }
          c.transitionKind = outgoing;
          c.cover = ScenicCover.opening;
          c.coverSeconds = .45;
          await shot('${c.run.section.zone}-opening');
          c.cover = ScenicCover.none;
        }
        c.run.world.placeAtSafeSupport(x: c.run.momentX(0), feet: 480);
        c.run.setPaused(false);
        c.run.interact();
        c.run.momentSeconds = 2;
        await shot('${c.run.section.zone}-moment');
        if (i == 0 || i == 3) {
          c.run.momentSeconds = .1;
          await shot('${c.run.section.zone}-before-growth');
          c.run.momentSeconds = c.run.momentDuration - .1;
          await shot('${c.run.section.zone}-revealed');
        }
        if (i == 4) {
          for (var pose = 0; pose < 4; pose++) {
            c.run.momentSeconds = 2 + pose / 4;
            await shot('napier-pose-$pose');
          }
        }
        if (i == 6) {
          c.run.world.placeAtSafeSupport(x: c.run.leftLanding, feet: 480);
          c.run.ride = ScenicRide.ashore;
          await shot('milford-moored');
          c.run.ride = ScenicRide.riding;
          c.run.rideSeconds = 0;
          await shot('milford-boarded');
          c.run.ride = ScenicRide.riding;
          c.run.rideSeconds = 3;
          c.run.world.placeAtSafeSupport(x: c.run.leftLanding + 200, feet: 480);
          await shot('milford-wide');
        }
        if (i == 2) {
          c.run.sequence = ScenicSequence.surf;
          await shot('beach-surf');
          c.run.sequence = ScenicSequence.carry;
          await shot('beach-carry');
        }
        if (i == 7) {
          c.run.sequence = ScenicSequence.aurora;
          c.run.activeMoment = 1;
          c.run.world.placeAtSafeSupport(x: c.run.momentX(1), feet: 480);
          await shot('tekapo-aurora');
        }
        if (i == 8) {
          c.run.sequence = ScenicSequence.fireworks;
          for (final beat in [1.0, 2.5, 4.5, 7.0, 9.5, 11.5]) {
            c.run.momentSeconds = beat;
            await shot('street-fireworks-$beat');
          }
        }
        if (i == 9) {
          c.run.momentSeconds = .15;
          await shot('tower-first-person-start');
          c.run.momentSeconds = 10;
          await shot('tower-full-panorama');
        }
        if (i == 10) {
          c.run.world.placeAtSafeSupport(x: c.run.width - 140, feet: 480);
          c.run.furthestX = c.run.x;
          await shot('orchard-alone');
        }
      }
    },
  );
}
