import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_controller.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_scene.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show AudioProbe, CaptureCueProbe;
import 'route_test.dart' show loadStage;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('production region atlases render supported viewports along all seven routes', () async {
    final stage = await loadStage();
    final controller = RoundDoorController(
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
    addTearDown(() => controller.close(save: false));
    expect(stage.sections, hasLength(7));
    for (var section = 0; section < stage.sections.length; section++) {
      controller.run.inspectSection(section);
      await controller.initialize();
      expect(controller.artReady, true, reason: controller.error);
      final run = controller.run;
      var samples = 0;
      // Sweep the complete world with the production cropped atlas. Selected
      // scenic captures alone miss the middle of the long Friends Crossing.
      for (var x = 32.0; x < run.world.geometry.width; x += 224) {
        var supported = false;
        for (var feet = 32.0; feet <= run.world.geometry.height; feet += 32) {
          try {
            run.world.placeAtSafeSupport(x: x, feet: feet);
            supported = true;
            break;
          } on FormatException {
            // A render sample needs a valid support, never altered map geometry.
          }
        }
        if (!supported) continue;
        samples++;
        final recorder = ui.PictureRecorder();
        final canvas = ui.Canvas(recorder);
        try {
          RoundDoorScene(
            assets: controller.assets!,
            run: run,
          ).paint(canvas, const ui.Size(844, 390));
          expect(canvas.getSaveCount(), 1);
          final picture = recorder.endRecording();
          final image = await picture.toImage(844, 390);
          image.dispose();
          picture.dispose();
        } catch (error) {
          if (recorder.isRecording) recorder.endRecording().dispose();
          fail('${run.section.zone} at x=$x failed to paint: $error');
        }
      }
      expect(samples, greaterThan(0), reason: run.section.zone);
      expect(
        controller.assets!.missingImageIds,
        isEmpty,
        reason: run.section.zone,
      );
    }
  });
}
