import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scenery.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/scenic_ferry.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';

import 'sectioned_run_test.dart' as fixture;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'voyage stops once, stays continuous and reaches the same final shore',
    () {
      var previous = 0.0;
      for (var i = 0; i <= 14400; i++) {
        final t = i / 120, position = ScenicFerry.travelFraction(t);
        expect(position, inInclusiveRange(previous, previous + .0001));
        if (t >= 56 && t <= 61) {
          expect(position, ScenicFerry.travelFraction(56));
        }
        previous = position;
      }
      expect(previous, 1);
      for (final boundary in [53.0, 56.0, 61.0, 64.0]) {
        final left = ScenicFerry.travelFraction(boundary - .001);
        final right = ScenicFerry.travelFraction(boundary + .001);
        expect(right - left, lessThan(.00002));
      }
      expect(ScenicFerry.guidePose(57), 'npc-6');
      expect(ScenicFerry.rowing(57), false);
      expect(ScenicFerry.guidePose(60.8), 'npc-row-0');
      expect(ScenicFerry.rowing(65), true);
    },
  );

  test(
    'pause, scenic restore and skip remain safe during the pointing stop',
    () async {
      final stage = await fixture.load();
      final run = SectionedRun(stage)
        ..restore(await fixture.rest(stage, 3, scenic: 1))
        ..setPaused(false);
      while (run.scenicStorySeconds < 57) {
        run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      final atStop = run.boatX;
      for (var i = 0; i < 240; i++) {
        run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
        expect(run.boatX, atStop);
      }
      run.setPaused(true);
      final time = run.cruiseSeconds;
      for (var i = 0; i < 120; i++) {
        run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(run.cruiseSeconds, time);
      expect(run.boatX, atStop);
      final resumed = SectionedRun(stage)..restore(run.snapshot()!);
      expect(resumed.paused, true);
      expect(resumed.scenicStorySeconds, 40);
      expect(resumed.boatX, 1440 + 2210 * ScenicFerry.travelFraction(40));
      run.setPaused(false);
      while (run.scenicStorySeconds < 65) {
        run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(run.boatX, greaterThan(atStop));
      run.skipToDock();
      expect(run.ferryPhase, FerryPhase.shore);
      expect(run.boatX, 3650);
      expect(run.completed, false);
    },
  );

  test('ceiling silhouettes stay attached, proportional and stable across camera moves', () async {
    final assets = await GouacheAssets.load();
    addTearDown(assets.dispose);
    final recorder = ui.PictureRecorder();
    final canvas = ui.Canvas(recorder);
    Iterable<(int, String, ui.Rect)> pieces(double x) => GouacheScenery(
      canvas,
      assets,
      ui.Rect.fromLTWH(x, 420, 800, 400),
      time: 0,
      seed: 2,
      reducedMotion: false,
    ).ceilingPieces(558);
    final first = pieces(600).toList(), next = pieces(680).toList();
    expect(first.map((v) => v.$2).toSet().length, 4);
    for (final (i, name, rect) in first) {
      expect(rect.top, lessThan(558));
      expect(rect.bottom, lessThan(630));
      final source = assets.source(name);
      expect(
        rect.width / rect.height,
        closeTo(source.width / source.height, 1e-8),
      );
      for (final other in next.where((v) => v.$1 == i)) {
        expect(other.$3, rect);
        expect(other.$2, name);
      }
    }
    recorder.endRecording().dispose();
  });

  test(
    'original hero heads and NPC pointing render through the river sequence',
    () async {
      final assets = await GouacheAssets.load();
      addTearDown(assets.dispose);
      final stage = await fixture.load();
      final evidence = Platform.environment['GLOWWORM_CAPTURE_DIR'];
      for (final zoom in [false, true]) {
        final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
        final times = zoom
            ? [15.0, 20.0, 57.5]
            : [50.0, 55.8, 57.5, 59.0, 60.8, 65.0];
        for (var i = 0; i < times.length; i++) {
          final run = SectionedRun(stage)
            ..restore(await fixture.rest(stage, 3, scenic: 0));
          run.cruiseSeconds = times[i] * stage.scenicSeconds / 120;
          run.boatX = 1440 + 2210 * ScenicFerry.travelFraction(times[i]);
          run.ticks = (run.cruiseSeconds * 120).round();
          canvas.save();
          canvas.translate(
            zoom ? i * 600.0 : i % 2 * 600.0,
            zoom ? 0 : i ~/ 2 * 300.0,
          );
          canvas.clipRect(const ui.Rect.fromLTWH(0, 0, 600, 300));
          if (zoom) {
            canvas.scale(2.7);
            canvas.translate(-145, -120);
          }
          GouacheScene(
            assets: assets,
            world: run.world,
            run: run,
          ).paint(canvas, const ui.Size(600, 300));
          canvas.restore();
        }
        final picture = recorder.endRecording();
        final image = await picture.toImage(
          zoom ? 1800 : 1200,
          zoom ? 300 : 900,
        );
        if (evidence != null) {
          await Directory(evidence).create(recursive: true);
          final bytes = (await image.toByteData(
            format: ui.ImageByteFormat.png,
          ))!;
          await File(
            '$evidence/${zoom ? 'boat-heads-pointing' : 'midriver-stop'}.png',
          ).writeAsBytes(bytes.buffer.asUint8List());
        }
        image.dispose();
        picture.dispose();
      }
      expect(ScenicFerry.heroLook(15), 1);
      expect(ScenicFerry.heroLook(20), 0);
      expect(ScenicFerry.heroLook(57.5), 2);
      expect(
        assets.manifest['sprites']['hero-head-right']['asset'],
        'hero-atlas-v1',
      );
      expect(assets.manifest['sprites']['npc-6']['asset'], 'npc-atlas-v2');
    },
  );
}
