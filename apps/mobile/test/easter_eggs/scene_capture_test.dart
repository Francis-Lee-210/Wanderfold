import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:crypto/crypto.dart';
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
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';

import '../glowworm/sectioned_run_test.dart' show load;
import '../round_door/route_test.dart' show loadStage;
import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show AudioProbe, CaptureCueProbe;
import '../support/sensor_capture.dart' show loadSensorCaptureFonts;
import 'meeting_test.dart' show walk;

Future<Uint8List> render(
  void Function(ui.Canvas, ui.Size) paint, {
  ui.Size size = const ui.Size(874, 402),
}) async {
  final recorder = ui.PictureRecorder();
  paint(ui.Canvas(recorder), size);
  final picture = recorder.endRecording();
  final image = await picture.toImage(size.width.toInt(), size.height.toInt());
  final png = (await image.toByteData(format: ui.ImageByteFormat.png))!;
  final bytes = Uint8List.fromList(png.buffer.asUint8List());
  image.dispose();
  picture.dispose();
  return bytes;
}

Future<String> renderHash(void Function(ui.Canvas, ui.Size) paint) async =>
    sha256.convert(await render(paint)).toString();

Future<void> capture(
  String name,
  void Function(ui.Canvas, ui.Size) paint,
) async {
  for (final size in [const ui.Size(874, 402), const ui.Size(1280, 720)]) {
    final png = await render(paint, size: size);
    expect(png.lengthInBytes, greaterThan(10000));
    final dir = Platform.environment['CAMEO_CAPTURE_DIR'];
    if (dir != null) {
      await Directory(dir).create(recursive: true);
      await File('$dir/$name-${size.width.toInt()}.png').writeAsBytes(png);
    }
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
    walk(cave, 0, 120);
    final meetingPaint = GouacheScene(
      assets: art,
      world: cave.world,
      run: cave,
    ).paint;
    final initialLights = await renderHash(meetingPaint);
    walk(cave, 0, 600);
    expect(await renderHash(meetingPaint), isNot(initialLights));
    cave.setPaused(true);
    final pausedLights = await renderHash(meetingPaint);
    walk(cave, 0, 600);
    expect(await renderHash(meetingPaint), pausedLights);
    final quietMeeting = GouacheScene(
      assets: art,
      world: cave.world,
      run: cave,
      reducedMotion: true,
    ).paint;
    final quietLights = await renderHash(quietMeeting);
    cave.meeting!.ticks += 600;
    expect(await renderHash(quietMeeting), quietLights);
    final meetingMotion = Platform.environment['CAMEO_MEETING_MOTION_DIR'];
    if (meetingMotion != null) {
      await Directory(meetingMotion).create(recursive: true);
      for (var frame = 0; frame < 160; frame++) {
        cave.meeting!.ticks = frame * 6;
        await File('$meetingMotion/${frame.toString().padLeft(4, '0')}.png')
            .writeAsBytes(await render(meetingPaint));
      }
    }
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
    for (var i = 0; i < 2400 && !scenic.run.departure; i++) {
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
      capture: CavernCapture(
        feedbackFactory: CaptureCueProbe.new,
        author: true,
        device: FakeDevice(),
      ),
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
    round.run.sceneSeconds = 10;
    for (final (name, seconds) in [
      ('banquet-paw', 2.2),
      ('banquet-flight', 5.0),
      ('banquet-landed', 10.5),
    ]) {
      round.run.ticks = (seconds * 120).round();
      await capture(
        name,
        RoundDoorScene(assets: round.assets!, run: round.run).paint,
      );
    }
    round.run.ticks = 600;
    round.run.setPaused(true);
    final feastPaint = RoundDoorScene(
      assets: round.assets!,
      run: round.run,
    ).paint;
    final pausedFeast = await renderHash(feastPaint);
    for (var i = 0; i < 600; i++) {
      round.run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
    }
    expect(await renderHash(feastPaint), pausedFeast);
    final quietFeast = RoundDoorScene(
      assets: round.assets!,
      run: round.run,
      reducedMotion: true,
    ).paint;
    final quietAnimals = await renderHash(quietFeast);
    round.run.ticks += 120;
    expect(await renderHash(quietFeast), quietAnimals);
    final banquetMotion = Platform.environment['CAMEO_BANQUET_MOTION_DIR'];
    if (banquetMotion != null) {
      await Directory(banquetMotion).create(recursive: true);
      for (var frame = 0; frame < 280; frame++) {
        round.run.ticks = frame * 6;
        await File('$banquetMotion/${frame.toString().padLeft(4, '0')}.png')
            .writeAsBytes(await render(feastPaint));
      }
    }
  });
}
