import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/easter_eggs/cameo.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_controller.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_scene.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';

import '../glowworm/sectioned_run_test.dart' show load;
import '../round_door/route_test.dart' show loadStage;
import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show AudioProbe;
import '../support/sensor_capture.dart' show loadSensorCaptureFonts;
import 'meeting_test.dart' show walk;

Future<void> capture(
  String name,
  void Function(ui.Canvas, ui.Size) paint,
) async {
  for (final size in [const ui.Size(874, 402), const ui.Size(1280, 720)]) {
    final recorder = ui.PictureRecorder();
    paint(ui.Canvas(recorder), size);
    final picture = recorder.endRecording();
    final image = await picture.toImage(
      size.width.toInt(),
      size.height.toInt(),
    );
    final png = (await image.toByteData(format: ui.ImageByteFormat.png))!;
    expect(png.lengthInBytes, greaterThan(10000));
    final dir = Platform.environment['CAMEO_CAPTURE_DIR'];
    if (dir != null) {
      await Directory(dir).create(recursive: true);
      await File('$dir/$name-${size.width.toInt()}.png')
          .writeAsBytes(png.buffer.asUint8List());
    }
    image.dispose();
    picture.dispose();
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(loadSensorCaptureFonts);
  test('production render captures all three cameo scenes and preserves gift closeup', () async {
    final cave = SectionedRun(await load())
      ..inspectSection(1)
      ..setPaused(false);
    walk(cave, -1, 170);
    expect(cave.inMeeting, true);
    final art = await GouacheAssets.load(
      extraRoot: cameoArtRoot,
      extraAssetIds: cameoMeetingAssets,
    );
    addTearDown(art.dispose);
    await capture(
      'meeting',
      GouacheScene(assets: art, world: cave.world, run: cave).paint,
    );
    final scenic = ScenicController(
      stage: await ScenicStage.load((p) => File(p).readAsString()),
      audio: AudioProbe(),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    addTearDown(scenic.close);
    await scenic.inspect(10);
    await capture('orchard-entry', ScenicScene(controller: scenic).paint);
    scenic.run.setPaused(false);
    var greeting = false;
    final motionDirectory = Platform.environment['CAMEO_MOTION_DIR'];
    if (motionDirectory != null) {
      await Directory(motionDirectory).create(recursive: true);
    }
    for (var i = 0; i < 1200 && !scenic.run.departure; i++) {
      scenic.run.step(const PlayerInputFrame(horizontal: 1));
      if (motionDirectory != null && i % 6 == 0) {
        final recorder = ui.PictureRecorder();
        ScenicScene(controller: scenic)
            .paint(ui.Canvas(recorder), const ui.Size(874, 402));
        final picture = recorder.endRecording();
        final image = await picture.toImage(874, 402);
        final png = (await image.toByteData(format: ui.ImageByteFormat.png))!;
        await File(
          '$motionDirectory/${(i ~/ 6).toString().padLeft(4, '0')}.png',
        ).writeAsBytes(png.buffer.asUint8List());
        image.dispose();
        picture.dispose();
      }
      if (!greeting && scenic.run.cameos.walkers.any((a) => a.greeting)) {
        greeting = true;
        await capture(
          'orchard-greeting',
          ScenicScene(controller: scenic).paint,
        );
      }
    }
    expect(greeting, true);
    expect(scenic.run.cameos.allExited, true);
    await capture('orchard-departed', ScenicScene(controller: scenic).paint);
    final stage = await loadStage();
    final round = RoundDoorController(
      stage: stage,
      capture: CavernCapture(author: true, device: FakeDevice()),
      audio: AudioProbe(),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    addTearDown(() => round.close(save: false));
    await round.inspectSection(
      stage.sections.indexWhere((s) => s.zone == 'feast'),
    );
    round.run.sceneStarted = true;
    for (final time in [10.0, 24.0]) {
      round.run.sceneSeconds = time;
      await capture(
        time == 10 ? 'banquet' : 'brush-gift',
        RoundDoorScene(assets: round.assets!, run: round.run).paint,
      );
    }
  });
}
