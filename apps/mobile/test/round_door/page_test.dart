import '../support/touch_controls.dart';

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_page.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/thumb_controls.dart';
import 'package:journalocracy_mobile/presentation/paper_theme.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show AudioProbe, CaptureCueProbe;
import '../support/sensor_capture.dart'
    show captureSensorGame, loadSensorCaptureFonts, sensorCaptureBuilder;
import 'route_test.dart' show loadStage, zoneIndex, drive, sound;

void main() {
  setUpAll(loadSensorCaptureFonts);
  testWidgets('voice echo listens without a button or keyboard shortcut', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(667, 375);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final stage = (await tester.runAsync(loadStage))!;
    final c = RoundDoorController(
      stage: stage,
      capture: CavernCapture(
        feedbackFactory: CaptureCueProbe.new,
        author: true,
        device: FakeDevice(),
      ),
      audio: AudioProbe(),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    )..preferences = const PlayerPreferences(music: false, soundEffects: false);
    c.run.inspectSection(zoneIndex(stage, 'companions'));
    c.run.setPaused(false);
    drive(c.run, stopWhen: (r) => r.rescue!.nearbyEcho(r.world) != null);
    c.run.setPaused(true);
    await tester.runAsync(c.initialize);
    await tester.pumpWidget(
      MaterialApp(
        builder: sensorCaptureBuilder,
        home: RoundDoorPage(controller: c),
      ),
    );
    await tester.tap(find.text('Continue'));
    await tester.pump();
    expect(find.text('Strike echo · E'), findsNothing);
    final status = find.text('Listening · clap to echo');
    expect(status, findsNothing);
    await tester.sendKeyEvent(LogicalKeyboardKey.keyE);
    expect(c.run.rescue!.usedEchoes, isEmpty);
    sound(c.run);
    await tester.pump();
    expect(c.run.rescue!.usedEchoes, hasLength(1));
    expect(c.run.rescue!.echoSeconds, greaterThan(0));
    expect(c.run.pursuit.diverted, true);
    expect(find.text('Take a breath'), findsNothing);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
    await tester.pump();
  });
  testWidgets(
    'automatic story/save transition stays in the game; explicit pause wins',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = (await tester.runAsync(loadStage))!, audio = AudioProbe();
      var saveSucceeds = true;
      final c =
          RoundDoorController(
              stage: stage,
              capture: CavernCapture(
                feedbackFactory: CaptureCueProbe.new,
                author: true,
                device: FakeDevice(),
              ),
              audio: audio,
              saveCheckpoint: (_) async => saveSucceeds,
              onCompleted: (_) {},
            )
            ..preferences = const PlayerPreferences(
              music: false,
              soundEffects: false,
            );
      c.run.inspectSection(zoneIndex(stage, 'threshold'));
      await tester.runAsync(c.initialize);
      await tester.pumpWidget(
        MaterialApp(
          builder: sensorCaptureBuilder,
          home: RoundDoorPage(controller: c),
        ),
      );
      await tester.tap(find.text('Continue'));
      await tester.pump();
      audio.stopGate = Completer<void>();
      c.run.world.placeAtSafeSupport(x: c.run.sceneAnchor, feet: 480);
      c.step(const PlayerInputFrame(horizontal: 0));
      await tester.pump();
      expect(c.run.cinematic, true);
      expect(c.busy, false);
      expect(c.run.paused, false);
      expect(find.text('Take a breath'), findsNothing);
      // Saving failures are visible without changing the user's pause state.
      saveSucceeds = false;
      await c.persist();
      await tester.pump();
      expect(
        find.textContaining('Progress could not be saved.'),
        findsOneWidget,
      );
      expect(find.text('Take a breath'), findsNothing);
      c.run.sceneSeconds = 4;
      c.run.skipScene();
      c.run.world.placeAtSafeSupport(x: 944, feet: 416);
      c.step(const PlayerInputFrame(horizontal: 0));
      await tester.pump();
      expect(c.busy, true);
      expect(c.run.paused, false);
      expect(find.text('Take a breath'), findsNothing);
      final pendingPause = c.pause(save: false);
      await tester.pump();
      expect(find.text('Take a breath'), findsOneWidget);
      audio.stopGate!.complete();
      await pendingPause;
      await tester.pump();
      expect(c.run.paused, true);
      expect(c.busy, false);
      expect(audio.active, false);
      saveSucceeds = true;
      await tester.runAsync(c.initialize);
      await c.persist();
      await tester.tap(find.text('Continue'));
      await tester.pump();
      expect(c.run.paused, false);
      expect(find.text('Take a breath'), findsNothing);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      await tester.pump();
      final pausedTick = c.run.ticks;
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump(const Duration(seconds: 1));
      expect(c.run.paused, true);
      expect(c.run.ticks, pausedTick);
      expect(find.text('Take a breath'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );
  for (final size in [const Size(844, 390), const Size(667, 375)]) {
    testWidgets('shared menu/input lifecycle at $size', (tester) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = (await tester.runAsync(loadStage))!, audio = AudioProbe();
      final c = RoundDoorController(
        stage: stage,
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          author: true,
          device: FakeDevice(),
        ),
        audio: audio,
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      c.preferences = PlayerPreferences(
        music: false,
        soundEffects: false,
        mirrorControls: size.width == 667,
      );
      await tester.runAsync(c.initialize);
      await tester.pumpWidget(
        MaterialApp(
          theme: paperTheme(),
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
      expect(find.byType(ThumbControls), findsOneWidget);
      final right = movementStick;
      final jump = actionCircle;
      expect(
        tester.getCenter(right).dx > tester.getCenter(jump).dx,
        c.preferences.mirrorControls,
      );
      final startX = c.run.player.x;
      final movement = await startJoystick(tester);
      for (var i = 0; i < 12; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      await movement.up();
      expect(c.run.player.x, greaterThan(startX));
      await captureSensorGame(
        tester,
        'round-door-controls-${size.width.toInt()}',
      );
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
