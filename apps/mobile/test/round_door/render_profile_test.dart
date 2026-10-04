import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_controller.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';

import '../support/game_audio.dart' show AudioProbe, CaptureCueProbe;
import '../support/echo_chime.dart' show EchoChimeProbe;
import '../sensors/sensor_session_test.dart' show FakeDevice;

import 'route_test.dart' show loadStage;

// Opt-in repeatable paint workload. Timings are evidence, not flaky pass gates
// or a substitute for native Profile frame pacing on the owner's phone.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('profile the shipped village, doorway and causeway painters', () async {
    final c = RoundDoorController(
      stage: await loadStage(),
      audio: AudioProbe(),
      echoChime: EchoChimeProbe(),
      capture: CavernCapture(
        author: true,
        device: FakeDevice(),
        feedbackFactory: CaptureCueProbe.new,
      ),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    addTearDown(() => c.close(save: false));
    for (final zone in ['village', 'threshold', 'causeway']) {
      c.run.inspectSection(
        c.run.stage.sections.indexWhere((s) => s.zone == zone),
      );
      await c.initialize();
      expect(c.artReady, true, reason: c.error);
      final bytes = c.assets!.images.values.fold<int>(
        0,
        (sum, image) => sum + image.width * image.height * 4,
      );
      final watch = Stopwatch();
      for (var i = 0; i < 140; i++) {
        c.run.ticks = i * 2;
        if (i == 20) watch.start();
        final recorder = ui.PictureRecorder();
        RoundDoorScene(
          assets: c.assets!,
          run: c.run,
        ).paint(ui.Canvas(recorder), const ui.Size(960, 540));
        recorder.endRecording().dispose();
      }
      watch.stop();
      // ignore: avoid_print
      print(
        'PAINT_PROFILE $zone us/frame=${watch.elapsedMicroseconds / 120} decodedMiB=${bytes / 1048576}',
      );
    }
  }, skip: Platform.environment['WANDERFOLD_PAINT_PROFILE'] != '1');
}
