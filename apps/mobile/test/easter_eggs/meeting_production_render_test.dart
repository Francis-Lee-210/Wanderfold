import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/easter_eggs/cameo.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';

import '../glowworm/sectioned_run_test.dart' show load;
import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show CaptureCueProbe;
import 'meeting_test.dart' show walk;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  for (final platform in [TargetPlatform.android, TargetPlatform.iOS]) {
    test(
      'CG handoff renders the meeting and traveller on ${platform.name}',
      () async {
        debugDefaultTargetPlatformOverride = platform;
        addTearDown(() => debugDefaultTargetPlatformOverride = null);
        final controller = GlowwormController(
          stage: await load(),
          capture: CavernCapture(
            author: true,
            device: FakeDevice(),
            feedbackFactory: CaptureCueProbe.new,
          )..audible = false,
          saveCheckpoint: (_) async => true,
          onCompleted: (_) {},
        );
        addTearDown(controller.close);
        // Campaign prepares this same atlas before CG02 creates the stage.
        final prepared = await GlowwormController.loadArtwork();
        controller.assets = prepared;
        await controller.initialize();
        expect(controller.assets, same(prepared));
        expect(prepared.images.keys, containsAll(cameoMeetingAssets));
        expect(controller.error, isNull);
        final run = controller.run
          ..inspectSection(1)
          ..setPaused(false);
        walk(run, -1, 100);
        expect(run.inMeeting, isTrue);

        Future<ui.Image> render(ui.Size size) async {
          final recorder = ui.PictureRecorder();
          final canvas = ui.Canvas(recorder, ui.Offset.zero & size);
          GouacheScene(
            assets: prepared,
            world: run.world,
            run: run,
          ).paint(canvas, size);
          expect(canvas.getSaveCount(), 1);
          expect(prepared.missingImageIds, isEmpty);
          final picture = recorder.endRecording();
          final image = await picture.toImage(
            size.width.toInt(),
            size.height.toInt(),
          );
          picture.dispose();
          return image;
        }

        for (final size in [const ui.Size(715, 328), const ui.Size(874, 402)]) {
          final image = await render(size);
          final pixels = (await image.toByteData())!;
          final room = run.meeting!, player = run.player;
          // A nonempty cave background alone is not enough: the traveller must
          // contribute visible pixels after all props/NPCs have been painted.
          room.player = player.copyWith(x: -100);
          final without = await render(size);
          final blank = (await without.toByteData())!;
          room.player = player;
          var changedPixels = 0;
          for (var i = 0; i < pixels.lengthInBytes; i += 4) {
            if (pixels.getUint32(i) != blank.getUint32(i)) changedPixels++;
          }
          expect(changedPixels, greaterThan(100));
          without.dispose();
          final dir = Platform.environment['CAMEO_CAPTURE_DIR'];
          if (dir != null) {
            await Directory(dir).create(recursive: true);
            final png = (await image.toByteData(
              format: ui.ImageByteFormat.png,
            ))!;
            await File(
              '$dir/meeting-${platform.name}-${size.width.toInt()}.png',
            ).writeAsBytes(png.buffer.asUint8List());
          }
          image.dispose();
        }
        for (var i = 0; i < 1000 && run.inMeeting; i++) {
          walk(run, 1, 1);
        }
        expect(run.inMeeting, isFalse);
        walk(run, -1, 100);
        expect(run.inMeeting, isTrue);
        (await render(const ui.Size(715, 328))).dispose();
      },
    );
  }
}
