import 'dart:ui' show ViewFocusDirection, ViewFocusEvent, ViewFocusState;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart';
import '../support/sensor_capture.dart';
import '../support/v2_room.dart';
import 'world/wind_field_control_test.dart' show addWind;

class _WindGame {
  _WindGame(this.tester);
  final WidgetTester tester;
  final devices = <FakeDevice>[];
  late LevelGame game;
  int clock = 0;
  FakeDevice get device => devices.last;

  Future<void> open(V2Room room) async {
    tester.view.physicalSize = const Size(844, 390);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(
        builder: sensorCaptureBuilder,
        home: LevelScreen.v2(
          document: room.level,
          audio: AudioProbe(),
          sensorDevice: () {
            final next = FakeDevice()..time = clock;
            devices.add(next);
            return next;
          },
          sensorClockUs: () => clock,
        ),
      ),
    );
    await tester.pump();
    game = tester
        .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
        .game!;
    await frames(4);
    addTearDown(() async {
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(() => Future<void>.delayed(Duration.zero));
      await tester.pump();
    });
  }

  Future<void> frames(int count, {List<double>? gravity}) async {
    for (var i = 0; i < count; i++) {
      clock += 20000;
      if (devices.isNotEmpty && device.active) {
        device.time = clock;
        device.emit(SensorReadingKind.gravity, gravity ?? [0, 0, -1]);
      }
      game.update(1 / 60);
      await tester.pump();
      await tester.runAsync(() => Future<void>.delayed(Duration.zero));
    }
  }
}

void main() {
  setUpAll(loadSensorCaptureFonts);

  for (final interruption in ['blur', 'background', 'death']) {
    testWidgets(
      'wind $interruption stops the old capture and resumes with fresh calibration',
      (tester) async {
        final room = V2Room();
        addWind(room, 'wind');
        final run = _WindGame(tester);
        await run.open(room);
        await run.frames(40);
        final first = run.device;
        await run.frames(3, gravity: [0, -.1, -.995]);
        expect(
          run.game.simulation.mechanisms!.view('wind').windStrength,
          isNonZero,
        );
        switch (interruption) {
          case 'blur':
            for (final state in [
              ViewFocusState.unfocused,
              ViewFocusState.focused,
            ]) {
              tester.binding.handleViewFocusChanged(
                ViewFocusEvent(
                  viewId: tester.view.viewId,
                  state: state,
                  direction: ViewFocusDirection.forward,
                ),
              );
              await tester.pump();
            }
          case 'background':
            for (final state in [
              AppLifecycleState.inactive,
              AppLifecycleState.paused,
              AppLifecycleState.resumed,
            ]) {
              tester.binding.handleAppLifecycleStateChanged(state);
            }
            await tester.pump();
          case 'death':
            expect(run.game.simulation.defeatByActor(), isTrue);
            await run.frames(2);
        }
        expect(first.active, isFalse);
        expect(run.game.simulation.mechanisms!.view('wind').windStrength, 0);
        if (interruption == 'death') {
          for (var frame = 0; frame < 60 && run.devices.length == 1; frame++) {
            await run.frames(1);
          }
          expect(run.game.simulation.deaths, 1);
        } else {
          expect(run.game.simulation.paused, isTrue);
          await tester.tap(find.text('Continue'));
          await run.frames(3);
        }
        expect(run.devices, hasLength(2));
        expect(run.device.active, isTrue);
        expect(run.game.simulation.mechanisms!.view('wind').inputValue, isNull);
        expect(find.byKey(const ValueKey('use-moving-platform')), findsNothing);
        await run.frames(40);
        expect(run.game.simulation.mechanisms!.view('wind').inputValue, 0);
        expect(tester.takeException(), isNull);
      },
    );
  }

  testWidgets(
    'wind owns airborne movement, then opens a fresh capture after reentry and pause',
    (tester) async {
      final room = V2Room();
      addWind(room, 'wind');
      final run = _WindGame(tester);
      await run.open(room);
      await run.frames(40);
      expect(run.game.controlTargetId, 'wind');
      expect(run.device.active, isTrue);
      expect(run.game.simulation.mechanisms!.view('wind').inputValue, 0);
      final first = run.device;
      await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
      await run.frames(8, gravity: [0, -.12, -.993]);
      expect(run.game.simulation.player.grounded, isFalse);
      expect(run.game.simulation.eligibleWindIds, contains('wind'));
      expect(run.game.controlTargetId, 'wind');
      expect(run.device, same(first));
      expect(
        run.game.simulation.mechanisms!.view('wind').windStrength,
        isNonZero,
      );
      await captureSensorGame(tester, 'wind-airborne-control');
      await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
      for (
        var frame = 0;
        frame < 120 && run.game.simulation.eligibleWindIds.contains('wind');
        frame++
      ) {
        await run.frames(1);
      }
      await run.frames(2);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
      expect(run.game.simulation.eligibleWindIds, isEmpty);
      expect(first.active, isFalse);
      expect(run.game.simulation.mechanisms!.view('wind').windStrength, 0);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyA);
      for (
        var frame = 0;
        frame < 80 && !run.game.simulation.eligibleWindIds.contains('wind');
        frame++
      ) {
        await run.frames(1);
      }
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyA);
      await run.frames(3);
      expect(run.devices, hasLength(2));
      expect(run.device.active, isTrue);
      expect(
        run.game.simulation.mechanisms!.view('wind').windStrength,
        0,
        reason: 'Returning starts calibration; the earlier tilt is gone.',
      );
      expect(find.byKey(const ValueKey('use-moving-platform')), findsNothing);
      await run.frames(40);
      final second = run.device;
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pump();
      expect(run.game.simulation.paused, isTrue);
      expect(second.active, isFalse);
      expect(run.game.simulation.mechanisms!.view('wind').windStrength, 0);
      await tester.tap(find.text('Continue'));
      await run.frames(3);
      expect(run.devices, hasLength(3));
      expect(run.device.active, isTrue);
      expect(run.game.simulation.mechanisms!.view('wind').inputValue, isNull);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('overlapping wind selection releases the earlier source owner', (
    tester,
  ) async {
    final room = V2Room();
    addWind(room, 'a');
    addWind(room, 'b');
    final run = _WindGame(tester);
    await run.open(room);
    await run.frames(40);
    expect(
      run.game.controlTargetId,
      'a',
      reason: 'Same anchors use the stable ID tie-break.',
    );
    final first = run.device;
    await run.frames(3, gravity: [0, -.1, -.995]);
    expect(run.game.simulation.mechanisms!.view('a').windStrength, isNonZero);
    expect(run.game.simulation.mechanisms!.view('b').inputValue, isNull);
    final chooser = find.byKey(const ValueKey('choose-mechanism'));
    await tester.ensureVisible(chooser);
    await tester.tap(chooser);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 350));
    await tester.tap(find.text('Folded wind 2'));
    await tester.pump(const Duration(milliseconds: 350));
    await run.frames(4);
    expect(first.active, isFalse);
    expect(run.game.controlTargetId, 'b');
    await run.frames(40);
    expect(run.game.simulation.mechanisms!.view('b').inputValue, 0);
    expect(run.game.simulation.mechanisms!.view('a').inputValue, isNull);
    expect(run.game.simulation.mechanisms!.view('a').windStrength, 0);
    await captureSensorGame(tester, 'wind-selected-second');
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'a selected theme world action stays selected inside overlapping wind',
    (tester) async {
      final room = V2Room();
      addWind(room, 'wind');
      room.add(ComponentKind.slideZone, 'slide', 0, 10)
        ..['width'] = 8
        ..['height'] = 7;
      final run = _WindGame(tester);
      await run.open(room);
      await run.frames(40);
      expect(run.game.controlTargetId, 'wind');
      final first = run.device;
      final chooser = find.byKey(const ValueKey('choose-mechanism'));
      await tester.ensureVisible(chooser);
      await tester.tap(chooser);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 350));
      await tester.tap(find.text('Tilt slide reach'));
      await tester.pump(const Duration(milliseconds: 350));
      await run.frames(40);
      expect(first.active, isFalse);
      expect(run.game.controlTargetId, 'slide');
      expect(run.device.active, isTrue);
      expect(run.game.simulation.eligibleWindIds, contains('wind'));
      await run.frames(3, gravity: [0, -.1, -.995]);
      expect(run.game.controlTargetId, 'slide');
      expect(run.game.simulation.mechanisms!.view('wind').inputValue, isNull);
      expect(run.game.simulation.mechanisms!.view('wind').windStrength, 0);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'ridden platform wins wind overlap and keeps its existing Use after pause',
    (tester) async {
      final room = V2Room();
      room.entity('start')['y'] = 15;
      addWind(room, 'wind');
      room.add(ComponentKind.railPlatform, 'platform', 2, 16)
        ..['definitionVersion'] = 2
        ..['activation'] = null;
      final run = _WindGame(tester);
      await run.open(room);
      await run.frames(15);
      expect(run.game.simulation.riddenMovingMechanism?.entity.id, 'platform');
      expect(run.game.controlTargetId, 'platform');
      expect(run.game.simulation.eligibleWindIds, contains('wind'));
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pump();
      await tester.tap(find.text('Continue'));
      await run.frames(4);
      expect(find.byKey(const ValueKey('use-moving-platform')), findsOneWidget);
      expect(run.device.active, isFalse);
      expect(run.game.simulation.mechanisms!.view('wind').inputValue, isNull);
    },
  );
}
