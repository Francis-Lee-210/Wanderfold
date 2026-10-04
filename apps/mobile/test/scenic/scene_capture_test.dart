import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_scene.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';

import '../support/game_audio.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('walking across a composed city view visibly changes the traveller position', () async {
    final stage = await ScenicStage.load((p) => File(p).readAsString());
    final c = ScenicController(
      stage: stage,
      audio: AudioProbe(),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    addTearDown(c.close);
    Future<List<int>> render(String name) async {
      final recorder = ui.PictureRecorder();
      ScenicScene(
        controller: c,
        reducedMotion: true,
      ).paint(ui.Canvas(recorder), const ui.Size(1280, 720));
      expect(c.assets!.missingImageIds, isEmpty);
      final picture = recorder.endRecording();
      final image = await picture.toImage(1280, 720);
      final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!
          .buffer
          .asUint8List();
      if (Platform.environment['SCENIC_CAPTURE_DIR']
          case final String directory) {
        await Directory(directory).create(recursive: true);
        await File('$directory/$name.png').writeAsBytes(bytes);
      }
      image.dispose();
      picture.dispose();
      return bytes;
    }

    for (final section in [8, 9]) {
      await c.inspect(section);
      final r = c.run;
      r.world.placeAtSafeSupport(x: 160, feet: 480);
      final before = await render('${r.section.zone}-before-walk');
      r.setPaused(false);
      for (var tick = 0; tick < 360; tick++) {
        r.step(const PlayerInputFrame(horizontal: 1));
      }
      for (var tick = 0; tick < 30; tick++) {
        r.step(PlayerInputFrame.idle);
      }
      expect(r.x, greaterThan(500));
      final after = await render('${r.section.zone}-after-walk');
      expect(
        after,
        isNot(orderedEquals(before)),
        reason:
            '${r.section.zone}: real forward travel must not render '
            'as the same stationary traveller against the same background',
      );
    }
  });
  test(
    'all eleven production scenes and loading covers render within the image budget',
    () async {
      final stage = await ScenicStage.load((p) => File(p).readAsString());
      final c = ScenicController(
        stage: stage,
        audio: AudioProbe(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(c.close);
      final directory = Platform.environment['SCENIC_CAPTURE_DIR'];
      if (directory != null) {
        await Directory(directory).create(recursive: true);
      }
      final movie = Platform.environment['SCENIC_MOTION_DIR'];
      if (movie != null) {
        await Directory(movie).create(recursive: true);
      }
      var frameNumber = 0;
      Future<void> capture(String name, {bool motion = false}) async {
        final recorder = ui.PictureRecorder();
        ScenicScene(controller: c)
            .paint(ui.Canvas(recorder), const ui.Size(1280, 720));
        expect(c.assets!.missingImageIds, isEmpty);
        final picture = recorder.endRecording();
        final image = await picture.toImage(1280, 720);
        final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!
            .buffer
            .asUint8List();
        expect(bytes.length, greaterThan(5000));
        if (!motion && directory != null) {
          await File('$directory/$name.png').writeAsBytes(bytes);
        }
        if (motion) {
          await File('$movie/${(frameNumber++).toString().padLeft(5, '0')}.png')
              .writeAsBytes(bytes);
        }
        image.dispose();
        picture.dispose();
      }

      for (var i = 0; i < stage.sections.length; i++) {
        await c.inspect(i);
        expect(c.error, isNull);
        final r = c.run;
        r.world.placeAtSafeSupport(x: r.width * .5, feet: 480);
        if (r.transport) r.ride = ScenicRide.riding;
        await capture(r.section.zone);
        final bytes = c.assets!.images.values.fold(
          0,
          (n, image) => n + image.width * image.height * 4,
        );
        expect(bytes, lessThan(48 * 1048576));
        c.transitionKind = r.section.transition;
        c.cover = ScenicCover.holding;
        await capture('${r.section.zone}-cover');
        c.cover = ScenicCover.none;
        if (movie != null) {
          r.setPaused(false);
          for (var frame = 0; frame < 45; frame++) {
            for (var tick = 0; tick < 8; tick++) {
              r.step(const PlayerInputFrame(horizontal: 1));
              c.ambientSeconds += 1 / 120;
            }
            await capture('', motion: true);
          }
          for (var frame = 0; frame < 18; frame++) {
            c.cover = ScenicCover.closing;
            c.coverSeconds = frame / 15;
            c.ambientSeconds += 1 / 15;
            await capture('', motion: true);
          }
          c.cover = ScenicCover.none;
        }
        if (i == 1) {
          r.world.placeAtSafeSupport(x: r.width * .9, feet: 480);
          await capture('dunes-sea-reveal');
        }
        if (i == 5 || i == 6) {
          r.ride = ScenicRide.ashore;
          r.setPaused(false);
          r.world.placeAtSafeSupport(x: r.momentX(0), feet: 480);
          r.enjoy();
          for (var tick = 0; tick < 360; tick++) {
            r.step(PlayerInputFrame.idle);
          }
          await capture('${r.section.zone}-moment');
        }
      }
    },
    timeout: Timeout(
      Duration(
        minutes: Platform.environment.containsKey('SCENIC_MOTION_DIR') ? 6 : 2,
      ),
    ),
  );
}
