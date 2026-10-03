import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/input/gameplay_sensor_input.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/v2_room.dart';
import '../support/game_audio.dart';
import '../support/sensor_capture.dart';

void main() {
  setUpAll(loadSensorCaptureFonts);
  testWidgets(
    'an overlapping world action can be selected instead of a grounded station',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final room = V2Room()
        ..add(ComponentKind.headlamp, 'lamp', 0, 0)
        ..add(
          ComponentKind.prismBridge,
          'bridge',
          10,
          14,
          parameters: {'target': 500},
        );
      final devices = <FakeDevice>[];
      await tester.pumpWidget(
        MaterialApp(
          builder: sensorCaptureBuilder,
          home: LevelScreen.v2(
            document: room.level,
            audio: AudioProbe(),
            sensorDevice: () {
              final device = FakeDevice();
              devices.add(device);
              return device;
            },
          ),
        ),
      );
      await tester.pump();
      final game = tester
          .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
          .game!;
      for (var tick = 0; tick < 10; tick++) {
        game.update(1 / 60);
      }
      await tester.pump();
      await tester.runAsync(() => Future<void>.delayed(Duration.zero));
      await tester.pump();
      expect(game.controlTargetId, 'bridge');
      expect(game.simulation.nearbyStations, ['bridge']);
      final chooser = find.byKey(const ValueKey('choose-mechanism'));
      await tester.tap(chooser);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 350));
      await tester.tap(
        find.text(
          ComponentCatalogue.standard.components[ComponentKind.headlamp]!.label,
        ),
      );
      await tester.pump(const Duration(milliseconds: 350));
      await tester.runAsync(() => Future<void>.delayed(Duration.zero));
      await tester.pump(const Duration(milliseconds: 20));
      expect(game.controlTargetId, 'lamp');
      expect(game.simulation.nearbyStations, ['bridge']);
      expect(game.simulation.paused, false);
      expect(devices.first.active, false);
      expect(devices.last.requested, contains(SensorFamily.microphone));
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(() => Future<void>.delayed(Duration.zero));
      await tester.pump();
    },
  );
  for (final kind in [
    ComponentKind.railPlatform,
    ComponentKind.ferryPlatform,
    ComponentKind.tiltElevator,
    ComponentKind.pressureLift,
  ]) {
    testWidgets(
      '${kind.name} v2 keeps native ownership through an airborne jump',
      (tester) async {
        tester.view.physicalSize = const Size(844, 390);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final room = V2Room();
        room.entity('start')['y'] = 15;
        room.add(kind, 'moving', 2, 16)
          ..['definitionVersion'] = 2
          ..['activation'] = null;
        var clock = 0;
        final device = FakeDevice();
        await tester.pumpWidget(
          MaterialApp(
            home: LevelScreen.v2(
              document: room.level,
              audio: AudioProbe(),
              sensorDevice: () => device..time = clock,
              sensorClockUs: () => clock,
            ),
          ),
        );
        await tester.pump();
        final game = tester
            .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
            .game!;
        for (var i = 0; i < 10; i++) {
          game.update(1 / 60);
        }
        await tester.pump();
        await tester.runAsync(() => Future<void>.delayed(Duration.zero));
        await tester.pump();
        expect(game.controlTargetId, 'moving');
        expect(device.active, isTrue);
        final source = room.level.channels.single.source;
        expect(
          device.requested,
          contains(
            source == ChannelSource.pressure
                ? SensorFamily.barometer
                : SensorFamily.accelerometer,
          ),
        );
        final starts = device.starts;
        await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
        for (var i = 0; i < 12; i++) {
          clock += 10000;
          device.time = clock;
          device.emit(SensorReadingKind.gravity, [0, 0, -1]);
          game.update(1 / 120);
          await tester.pump();
          expect(game.controlTargetId, 'moving');
          expect(game.simulation.eligibleMovingIds, contains('moving'));
        }
        expect(game.simulation.player.grounded, isFalse);
        expect(game.simulation.riddenMovingMechanism, isNull);
        expect(
          device.starts,
          starts,
          reason: 'Jumping must not replace the native session',
        );
        expect(device.active, isTrue);
        await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.runAsync(() => Future<void>.delayed(Duration.zero));
        await tester.pump();
        expect(device.active, isFalse);
        expect(tester.takeException(), isNull);
      },
    );
  }
  test('microphone pulse identity survives stopping and restarting capture', () async {
    final room = V2Room()
      ..add(
        ComponentKind.rhythmLock,
        'rhythm',
        10,
        14,
        parameters: {'beats': 2, 'intervalMs': 800, 'toleranceMs': 150},
      );
    final level = LevelSimulation.fromV2(room.level);
    final devices = [FakeDevice(), FakeDevice()];
    var now = 0, deviceIndex = 0;
    final input = GameplaySensorInput(
      device: () => devices[deviceIndex]..time = now,
      clockUs: () => now,
    );
    addTearDown(input.stop);
    void step(double rms) {
      now = (level.ticks + 1) * 1000000 ~/ 120;
      final device = devices[deviceIndex]..time = now;
      // Match PCM feature acquisition cadence, not the 120 Hz simulation clock.
      if (rms > .01 || level.ticks % 6 == 0) {
        device.emit(SensorReadingKind.audioFeatures, [rms, 0, 0, 0]);
      }
      final tick = level.ticks + 1;
      level.step(
        PlayerInputFrame.idle,
        worldInput: input.takeFrame(tick, 'rhythm', WorldInputFrame.empty),
      );
    }

    await input.start('rhythm', ChannelSource.audioPulse);
    for (var i = 0; i < 260; i++) {
      step(.005);
    }
    step(.05);
    expect(level.mechanisms!.view('rhythm').beats, 1);
    await input.stop();
    deviceIndex++;
    await input.start('rhythm', ChannelSource.audioPulse);
    for (var i = 0; i < 260; i++) {
      step(.005);
    }
    step(.05);
    expect(
      level.mechanisms!.view('rhythm').beats,
      1,
      reason: 'The first pulse of the new capture must not be discarded.',
    );
    for (var i = 0; i < 96; i++) {
      step(.005);
    }
    step(.05);
    expect(level.mechanisms!.view('rhythm').active, isTrue);
  });

  test(
    'native selection drives only the selected prism in overlapping areas',
    () async {
      final room = V2Room()
        ..add(ComponentKind.prismBridge, 'first', 10, 14)
        ..add(ComponentKind.prismBridge, 'second', 20, 14);
      final level = LevelSimulation.fromV2(room.level);
      final device = FakeDevice();
      final input = GameplaySensorInput(
        device: () => device,
        clockUs: () => device.time,
      );
      addTearDown(input.stop);
      await input.start('first', ChannelSource.relativeRotation);
      for (var i = 0; i < 45; i++) {
        device.time += 20000;
        device.emit(SensorReadingKind.gravity, [0, 0, -1]);
        device.emit(SensorReadingKind.rotationRate, [0, 0, 0]);
        device.emit(SensorReadingKind.attitude, [0, 0, 0, 1]);
        final tick = level.ticks + 1;
        level.step(
          PlayerInputFrame.idle,
          worldInput: input.takeFrame(tick, 'first', WorldInputFrame.empty),
        );
      }
      expect(level.nearbyStations, containsAll(['first', 'second']));
      expect(level.mechanisms!.view('first').inputValue, 0);
      expect(
        level.mechanisms!.view('second').inputValue,
        isNull,
        reason: 'One selected native source must not control every prism sharing its channel.',
      );
    },
  );

  testWidgets(
    'two overlapping prisms can be selected independently without pausing',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final room = V2Room()
        ..add(
          ComponentKind.prismBridge,
          'first',
          10,
          14,
          parameters: {'target': 500},
        )
        ..add(
          ComponentKind.prismBridge,
          'second',
          20,
          14,
          parameters: {'target': 500},
        );
      var clock = 0;
      final devices = [FakeDevice(), FakeDevice()];
      var nextDevice = 0;
      await tester.pumpWidget(
        MaterialApp(
          builder: sensorCaptureBuilder,
          home: LevelScreen.v2(
            document: room.level,
            audio: AudioProbe(),
            sensorDevice: () => devices[nextDevice++]..time = clock,
            sensorClockUs: () => clock,
          ),
        ),
      );
      await tester.pump();
      final game = tester
          .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
          .game!;
      for (var i = 0; i < 10; i++) {
        game.update(1 / 60);
      }
      await tester.pump();

      Future<void> startAndTurn(FakeDevice device) async {
        await tester.pump();
        await tester.runAsync(() => Future<void>.delayed(Duration.zero));
        await tester.pump();
        for (var i = 0; i < 40; i++) {
          clock += 20000;
          device.time = clock;
          device.emit(SensorReadingKind.gravity, [0, 0, -1]);
          device.emit(SensorReadingKind.rotationRate, [0, 0, 0]);
          device.emit(SensorReadingKind.attitude, [0, 0, 0, 1]);
          await tester.pump(const Duration(milliseconds: 20));
        }
      }

      await startAndTurn(devices.first);
      expect(game.simulation.mechanisms!.view('first').inputValue, 0);
      expect(game.simulation.mechanisms!.view('second').inputValue, isNull);
      final chooser = find.byKey(const ValueKey('choose-mechanism'));
      await tester.ensureVisible(chooser);
      await tester.pump();
      await tester.tap(chooser);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 350));
      await tester.tap(find.text('Prism bridge 2'));
      await tester.pump(const Duration(milliseconds: 350));
      expect(game.simulation.paused, isFalse);
      await tester.pump(const Duration(milliseconds: 20));
      await tester.runAsync(() => Future<void>.delayed(Duration.zero));
      await tester.pump();
      expect(game.controlTargetId, 'second');
      await startAndTurn(devices.last);
      expect(game.simulation.mechanisms!.view('second').inputValue, 0);
      expect(game.simulation.mechanisms!.view('first').inputValue, isNull);
      await captureSensorGame(tester, 'prism-select-second');
      expect(devices.first.active, isFalse);
      expect(game.simulation.paused, isFalse);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(() => Future<void>.delayed(Duration.zero));
      await tester.pump();
    },
  );
}
