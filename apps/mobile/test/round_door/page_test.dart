import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_page.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show AudioProbe;
import '../support/sensor_capture.dart'
    show loadSensorCaptureFonts, sensorCaptureBuilder;
import 'route_test.dart' show loadStage;

void main() {
  setUpAll(loadSensorCaptureFonts);
  for (final size in [const Size(844, 390), const Size(667, 375)]) {
    testWidgets('shared menu/input lifecycle at $size', (tester) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = (await tester.runAsync(loadStage))!, audio = AudioProbe();
      final c = RoundDoorController(
        stage: stage,
        capture: CavernCapture(author: true, device: FakeDevice()),
        audio: audio,
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      c.preferences = const PlayerPreferences(
        music: false,
        soundEffects: false,
      );
      await tester.runAsync(c.initialize);
      await tester.pumpWidget(
        MaterialApp(
          builder: sensorCaptureBuilder,
          home: RoundDoorPage(controller: c),
        ),
      );
      await tester.pump();
      expect(find.text('Take a breath'), findsOneWidget);
      await tester.tap(find.text('Continue'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 40));
      expect(c.run.paused, false);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
      for (var i = 0; i < 15; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      expect(c.run.player.x, greaterThan(112));
      await tester.tap(find.byTooltip('Pause level'));
      await tester.pump();
      final tick = c.run.ticks;
      await tester.pump(const Duration(seconds: 1));
      expect(c.run.ticks, tick);
      await tester.tap(find.text('Stage guide'));
      await tester.pump();
      expect(find.text('Back to pause'), findsOneWidget);
      expect(c.run.paused, true);
      await tester.tap(find.text('Back to pause'));
      await tester.pump();
      await tester.tap(find.text('Continue'));
      await tester.pump();
      expect(c.run.world.player.jumpBufferTimeRemaining, 0);
      expect(tester.takeException(), isNull);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    });
  }
}
