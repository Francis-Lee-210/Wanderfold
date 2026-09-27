import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/sensor_signal.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_capture.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_page.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_world.dart';

import '../../sensors/sensor_session_test.dart' show FakeDevice;
import '../../support/sensor_capture.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(loadSensorCaptureFonts);
  testWidgets(
    'small landscape starts, pauses on background and never auto resumes',
    (tester) async {
      tester.view.physicalSize = const Size(667, 375);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final d = FakeDevice();
      final capture = PrototypeCapture(author: true, device: d)
        ..audible = false;
      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData.dark(),
          home: GlowwormPrototypePage(capture: capture),
        ),
      );
      await tester.tap(find.text('Start'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 50));
      expect(find.text('Pause'), findsOneWidget);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      await tester.pump();
      expect(find.text('Start'), findsOneWidget);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();
      expect(find.text('Start'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );
  testWidgets('held walk and jump touch controls move the running world', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(844, 390);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final world = PrototypeWorld();
    final capture = PrototypeCapture(author: true, device: FakeDevice())
      ..audible = false;
    await tester.pumpWidget(
      MaterialApp(
        home: GlowwormPrototypePage(capture: capture, initialWorld: world),
      ),
    );
    await tester.tap(find.text('Start'));
    await tester.pump();
    final walking = await tester.startGesture(tester.getCenter(find.text('→')));
    for (var i = 0; i < 20; i++) {
      await tester.pump(const Duration(milliseconds: 16));
    }
    expect(world.player.x, greaterThan(120));
    final jumping = await tester.startGesture(
      tester.getCenter(find.text('Jump')),
      pointer: 2,
    );
    for (var i = 0; i < 8; i++) {
      await tester.pump(const Duration(milliseconds: 16));
    }
    expect(world.player.grounded, false);
    expect(world.player.y, lessThan(300));
    await jumping.up();
    await walking.up();
    await tester.pumpWidget(const SizedBox());
    await tester.pump();
  });
  testWidgets(
    'valid sound is consumed while tilt is calibrating; bad audio never freezes touch',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final d = FakeDevice();
      final capture = PrototypeCapture(device: d, clockUs: () => d.time)
        ..audible = false;
      final world = PrototypeWorld(room: PrototypeRoom.cave);
      await tester.pumpWidget(
        MaterialApp(
          home: GlowwormPrototypePage(capture: capture, initialWorld: world),
        ),
      );
      await tester.tap(find.text('Start'));
      await tester.pump();
      for (var i = 0; i <= 60; i++) {
        d.time = i * 50000;
        d.emit(SensorReadingKind.audioFeatures, [.01, 0, 220, 1]);
      }
      d.time += 50000;
      d.emit(SensorReadingKind.audioFeatures, [.08, 0, 220, 1]);
      d.emit(SensorReadingKind.gravity, [0, 0, -1]);
      d.time += 50000;
      d.emit(SensorReadingKind.audioFeatures, [.08, 0, 220, 1]);
      expect(
        capture.session.signal(ChannelSource.tiltX).state,
        SensorSignalState.calibrating,
      );
      await tester.pump(const Duration(milliseconds: 16));
      expect(world.pulseCount, 1);
      expect(world.lamp, greaterThan(17.9));
      expect(world.swarm, greaterThan(34.9));
      // A clipped packet must suppress invalid audio, not the touch movement clock.
      d.time += 50000;
      d.emit(SensorReadingKind.audioFeatures, [.2, .2, 220, 1]);
      final before = world.player.x;
      final walking = await tester.startGesture(
        tester.getCenter(find.text('→')),
      );
      for (var i = 0; i < 10; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      await walking.up();
      expect(world.player.x, greaterThan(before + 10));
      expect(world.pulseCount, 1);
      expect(world.lamp, lessThan(17.9));
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );
  testWidgets(
    'native derived sound refreshes both lights during a continuous tilt slide',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final d = FakeDevice();
      final capture = PrototypeCapture(device: d, clockUs: () => d.time)
        ..audible = false;
      final world = PrototypeWorld(room: PrototypeRoom.cave);
      await tester.pumpWidget(
        MaterialApp(
          home: GlowwormPrototypePage(capture: capture, initialWorld: world),
        ),
      );
      await tester.tap(find.text('Start'));
      await tester.pump();
      for (var i = 0; i <= 60; i++) {
        d.time = i * 50000;
        d.emit(SensorReadingKind.gravity, [0, 0, -1]);
        d.emit(SensorReadingKind.audioFeatures, [.01, 0, 220, 1]);
      }
      d.time += 50000;
      d.emit(SensorReadingKind.gravity, [0, .3, -.954]);
      d.emit(SensorReadingKind.audioFeatures, [.08, 0, 220, 1]);
      d.time += 50000;
      d.emit(SensorReadingKind.gravity, [0, .3, -.954]);
      d.emit(SensorReadingKind.audioFeatures, [.08, 0, 220, 1]);
      await tester.pump(const Duration(milliseconds: 16));
      expect(world.crouched, true);
      expect(world.pulseCount, 1);
      for (var i = 0; i < 35; i++) {
        d.time += 16000;
        d.emit(SensorReadingKind.gravity, [0, .3, -.954]);
        d.emit(SensorReadingKind.audioFeatures, [.01, 0, 220, 1]);
        await tester.pump(const Duration(milliseconds: 16));
      }
      expect(world.player.x, greaterThan(620));
      expect(world.lamp, lessThan(17.5));
      d.time += 16000;
      d.emit(SensorReadingKind.gravity, [0, .3, -.954]);
      d.emit(SensorReadingKind.audioFeatures, [.08, 0, 220, 1]);
      d.time += 50000;
      d.emit(SensorReadingKind.gravity, [0, .3, -.954]);
      d.emit(SensorReadingKind.audioFeatures, [.08, 0, 220, 1]);
      await tester.pump(const Duration(milliseconds: 16));
      expect(world.pulseCount, 2);
      expect(world.lamp, greaterThan(17.9));
      expect(world.swarm, greaterThan(34.9));
      expect(world.crouched, true);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );
  for (final room in PrototypeRoom.values) {
    testWidgets('${room.name} real painter evidence and compact controls', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final world = PrototypeWorld(room: room);
      if (room == PrototypeRoom.cave) {
        world.player = const PlayerKinematicState(
          x: 760,
          y: 305.09,
          grounded: true,
        );
        world.lamp = 18;
        world.swarm = 35;
        world.swarmX = 825;
      }
      if (room == PrototypeRoom.scenic) {
        world.ferry = FerryPhase.cruise;
        world.phaseTime = 65;
        world.boatX = 933.75;
      }
      final capture = PrototypeCapture(author: true, device: FakeDevice())
        ..audible = false;
      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData.dark(),
          builder: sensorCaptureBuilder,
          home: GlowwormPrototypePage(capture: capture, initialWorld: world),
        ),
      );
      await tester.pump();
      expect(tester.takeException(), isNull);
      await captureSensorGame(tester, 'p2-${room.name}-author-fixture');
      if (room == PrototypeRoom.scenic) {
        await tester.drag(find.byType(ListView).last, const Offset(-600, 0));
        await tester.pump();
        await tester.tap(find.text('Skip to dock'));
        await tester.pump();
        expect(world.complete, false);
        expect(world.paused, true);
        expect(world.ferry, FerryPhase.landed);
      }
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    });
  }
}
