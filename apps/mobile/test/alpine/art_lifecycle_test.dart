import '../support/game_audio.dart' show CaptureCueProbe;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import 'authored_route_test.dart' show loadStage;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'region changes release old art; same-region initialization reuses it',
    () async {
      final controller = AlpineController(
        stage: await loadStage(),
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          author: true,
          device: FakeDevice(),
        ),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(() => controller.close(save: false));
      await controller.initialize();
      expect(controller.artReady, true);
      final first = controller.assets!, mountain = controller.landscape!;
      await controller.initialize();
      expect(identical(controller.assets, first), true);
      expect(identical(controller.landscape, mountain), true);
      await controller.inspectSection(2);
      expect(controller.artReady, true);
      expect(controller.landscape, isNull);
      expect(controller.assets!.images.length, 5);
      expect(mountain.debugDisposed, true);
      expect(first.images.values.every((image) => image.debugDisposed), true);
      final camp = controller.assets!;
      await controller.inspectSection(4);
      final cliff = controller.assets!, cliffLandscape = controller.landscape!;
      expect(cliffLandscape.streamsWholePainting, true);
      expect(cliff.images.containsKey('stage-painted-cliff-v1-preview'), true);
      expect(cliff.images.containsKey('stage-left-peak-v4'), false);
      expect(cliff.images.containsKey('stage-right-peak-v4'), false);
      expect(cliff.images.containsKey('stage-snow-quiet-buttress-v1'), false);
      expect(cliff.images.containsKey('alpine-hazard-rock-v1'), true);
      expect(camp.images.values.every((image) => image.debugDisposed), true);
      await controller.restart();
      expect(cliffLandscape.debugDisposed, true);
      expect(cliff.images.values.every((image) => image.debugDisposed), true);
      expect(controller.run.section.zone, 'foothills');
      expect(controller.artReady, true);
      expect(controller.landscape, isNotNull);
      expect(camp.images.values.every((image) => image.debugDisposed), true);
    },
  );
  test('closing while art decodes discards the pending region', () async {
    final controller = AlpineController(
      stage: await loadStage(),
      capture: CavernCapture(
        feedbackFactory: CaptureCueProbe.new,
        author: true,
        device: FakeDevice(),
      ),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    final loading = controller.initialize();
    await controller.close(save: false);
    await loading;
    expect(controller.closed, true);
    expect(controller.assets, isNull);
    expect(controller.landscape, isNull);
  });
}
