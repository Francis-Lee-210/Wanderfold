import 'dart:async';
import 'dart:ui' show ViewFocusEvent, ViewFocusState, ViewFocusDirection;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart';
import '../support/sensor_capture.dart';
import '../support/v2_room.dart';

void main() {
  setUpAll(loadSensorCaptureFonts);
  testWidgets(
    'a granted camera waits for Start aiming then drives the lens in gameplay',
    (tester) async {
      final device = FakeDevice();
      final room = V2Room()
        ..add(
          ComponentKind.colourLens,
          'lens',
          12,
          14,
          parameters: {'target': 0, 'dwellMs': 250, 'latch': true},
        )
        ..add(ComponentKind.gate, 'door', 22, 14);
      room.link('lens', 'active', 'door', 'open');
      final game = await openNativeRoom(
        tester,
        room,
        () => device,
        () => device.time,
      );
      await flushNative(tester);
      expect(device.active, isFalse);
      expect(find.text('Start aiming'), findsOneWidget);
      await tester.tap(find.text('Start aiming'));
      await flushNative(tester);
      expect(device.active, isTrue);
      expect(device.requested, {SensorFamily.camera});
      expect(find.byType(StationPage), findsNothing);
      expect(find.textContaining('Equivalent controls'), findsNothing);
      expect(find.text('Open camera controls'), findsNothing);
      for (var i = 0; i < 50; i++) {
        device.time += 20000;
        if (device.active) {
          device.emit(SensorReadingKind.cameraFeatures, [.5, 0, 1, 1, 0, 0]);
        }
        await tester.pump(const Duration(milliseconds: 20));
      }
      expect(game.simulation.mechanisms!.view('lens').active, isTrue);
      expect(game.simulation.mechanisms!.view('door').active, isTrue);
      expect(game.simulation.paused, isFalse);
      await captureSensorGame(tester, 'camera-native-locked');
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('first camera permission is requested through the single hint', (
    tester,
  ) async {
    final devices = <FakeDevice>[];
    FakeDevice fresh() {
      final device = FakeDevice()..required.add(SensorFamily.camera);
      devices.add(device);
      return device;
    }

    final room = V2Room()..add(ComponentKind.colourLens, 'lens', 12, 14);
    final game = await openNativeRoom(tester, room, fresh, () => 0);
    await flushNative(tester);
    expect(devices, isEmpty);
    expect(find.text('Start aiming'), findsOneWidget);
    await captureSensorGame(tester, 'camera-first-permission');
    await tester.tap(find.text('Start aiming'));
    await flushNative(tester);
    expect(devices.last.accessRequests, 1);
    expect(devices.last.active, isTrue);
    expect(game.simulation.paused, isFalse);
    expect(find.byType(StationPage), findsNothing);
    expect(find.text('Touch controls'), findsNothing);
  });
  testWidgets(
    'camera permission alert resumes gameplay, actual background does not',
    (tester) async {
      final grant = _AccessGrant();
      final devices = <_PermissionDevice>[];
      _PermissionDevice fresh() {
        final d = _PermissionDevice(grant);
        devices.add(d);
        return d;
      }

      final game = await openNativeRoom(
        tester,
        V2Room()..add(ComponentKind.colourLens, 'lens', 12, 14),
        fresh,
        () => 0,
      );
      await flushNative(tester);
      expect(find.text('Start aiming'), findsOneWidget);
      await tester.tap(find.text('Start aiming'));
      await flushNative(tester);
      expect(devices.last.accessRequests, 1);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      await tester.pump();
      expect(game.simulation.paused, isTrue);
      grant.completion.complete();
      await flushNative(tester);
      expect(game.simulation.paused, isTrue);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump(const Duration(milliseconds: 20));
      await flushNative(tester);
      expect(game.simulation.paused, isFalse);
      expect(devices.last.active, isTrue);
      expect(devices.fold<int>(0, (n, d) => n + d.accessRequests), 1);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      await flushNative(tester);
      expect(devices.last.active, isFalse);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump(const Duration(milliseconds: 20));
      expect(game.simulation.paused, isTrue);
      expect(devices.last.active, isFalse);
      await tester.tap(find.text('Continue'));
      await tester.pump(const Duration(milliseconds: 20));
      await flushNative(tester);
      expect(devices.last.active, isFalse);
      await tester.tap(find.text('Start aiming'));
      await flushNative(tester);
      expect(devices.last.active, isTrue);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'late focus loss cannot resume a permission request that went to background',
    (tester) async {
      final grant = _AccessGrant();
      final devices = <_PermissionDevice>[];
      _PermissionDevice fresh() {
        final d = _PermissionDevice(grant);
        devices.add(d);
        return d;
      }

      final game = await openNativeRoom(
        tester,
        V2Room()..add(ComponentKind.colourLens, 'lens', 12, 14),
        fresh,
        () => 0,
      );
      await flushNative(tester);
      await tester.tap(find.text('Start aiming'));
      await flushNative(tester);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleViewFocusChanged(
        ViewFocusEvent(
          viewId: tester.view.viewId,
          state: ViewFocusState.unfocused,
          direction: ViewFocusDirection.forward,
        ),
      );
      grant.completion.complete();
      await flushNative(tester);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      tester.binding.handleViewFocusChanged(
        ViewFocusEvent(
          viewId: tester.view.viewId,
          state: ViewFocusState.focused,
          direction: ViewFocusDirection.forward,
        ),
      );
      await tester.pump(const Duration(milliseconds: 20));
      await flushNative(tester);
      expect(game.simulation.paused, isTrue);
      expect(devices.every((d) => !d.active), isTrue);
      await tester.tap(find.text('Continue'));
      await tester.pump(const Duration(milliseconds: 20));
      await flushNative(tester);
      expect(devices.last.active, isFalse);
      await tester.tap(find.text('Start aiming'));
      await flushNative(tester);
      expect(devices.last.active, isTrue);
    },
  );

  testWidgets(
    'a delayed barometer access alert resumes after its explicit hint',
    (tester) async {
      var granted = false;
      final devices = <FakeDevice>[];
      FakeDevice fresh() {
        final d = FakeDevice();
        if (!granted) d.required.add(SensorFamily.barometer);
        devices.add(d);
        return d;
      }

      final game = await openNativeRoom(
        tester,
        V2Room()..add(ComponentKind.pressureLift, 'lift', 12, 14),
        fresh,
        () => 0,
      );
      await flushNative(tester);
      expect(devices.first.starts, 0);
      await tester.tap(find.text('Tap to allow air pressure'));
      await flushNative(tester);
      expect(devices.last.starts, 1);
      expect(
        devices.last.accessRequests,
        0,
        reason: 'Core Motion requests access through its start API.',
      );
      // The OS alert can arrive after the platform start future has completed.
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      await flushNative(tester);
      expect(game.simulation.paused, isTrue);
      granted = true;
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump(const Duration(milliseconds: 20));
      await flushNative(tester);
      expect(game.simulation.paused, isFalse);
      expect(devices.last.active, isTrue);
      expect(find.text('Tap to allow air pressure'), findsNothing);
    },
  );

  for (final kind in [
    ComponentKind.proximityWard,
    ComponentKind.pressureLift,
    ComponentKind.regionStar,
  ]) {
    testWidgets(
      '${kind.name} responds to device readings in the ordinary game',
      (tester) async {
        final device = FakeDevice();
        final room = V2Room()
          ..add(
            kind,
            'mechanism',
            12,
            14,
            parameters: kind == ComponentKind.pressureLift
                ? {'ballast': -500}
                : {},
          );
        final game = await openNativeRoom(
          tester,
          room,
          () => device,
          () => device.time,
        );
        await flushNative(tester);
        expect(device.active, isTrue);
        final initialY = game.simulation.mechanisms!.view('mechanism').y;
        for (var i = 0; i < 100; i++) {
          device.time += 20000;
          if (device.active) {
            switch (kind) {
              case ComponentKind.proximityWard:
                device.emit(SensorReadingKind.proximity, [i < 30 ? 1 : 0]);
              case ComponentKind.pressureLift:
                device.emit(SensorReadingKind.pressure, [1013.25]);
              case ComponentKind.regionStar:
                if (i == 0) device.emit(SensorReadingKind.regionSeed, [734]);
              default:
                break;
            }
          }
          await tester.pump(const Duration(milliseconds: 20));
        }
        final mechanism = game.simulation.mechanisms!.view('mechanism');
        expect(mechanism.active, isTrue);
        if (kind == ComponentKind.pressureLift) {
          expect(mechanism.y, lessThan(initialY));
        }
        if (kind == ComponentKind.regionStar) {
          expect(mechanism.seed, 734);
          expect(
            device.active,
            isFalse,
            reason: 'One-shot region access ends after the chart locks.',
          );
        }
        expect(game.simulation.paused, isFalse);
        expect(find.byType(StationPage), findsNothing);
        expect(find.byType(Slider), findsNothing);
        expect(tester.takeException(), isNull);
      },
    );
  }
}

Future<LevelGame> openNativeRoom(
  WidgetTester tester,
  V2Room room,
  SensorDevice Function() device,
  int Function() clock,
) async {
  tester.view.physicalSize = const Size(844, 390);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(
    MaterialApp(
      builder: sensorCaptureBuilder,
      home: LevelScreen.v2(
        document: room.level,
        audio: AudioProbe(),
        sensorDevice: device,
        sensorClockUs: clock,
      ),
    ),
  );
  await tester.pump();
  final game = tester
      .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
      .game!;
  for (var i = 0; i < 30; i++) {
    game.update(1 / 60);
  }
  await tester.pump();
  addTearDown(() async {
    await tester.pumpWidget(const SizedBox.shrink());
    await flushNative(tester);
  });
  return game;
}

Future<void> flushNative(WidgetTester tester) async {
  await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  await tester.pump();
  await tester.pump();
}

class _AccessGrant {
  final completion = Completer<void>();
  bool granted = false;
}

class _PermissionDevice extends FakeDevice {
  _PermissionDevice(this.grant);
  final _AccessGrant grant;
  @override
  Future<Map<SensorFamily, SensorCapability>> probe() {
    if (grant.granted) {
      this.required.remove(SensorFamily.camera);
    } else {
      this.required.add(SensorFamily.camera);
    }
    return super.probe();
  }

  @override
  Future<void> requestAccess(SensorFamily family) async {
    accessRequests++;
    await grant.completion.future;
    grant.granted = true;
  }
}
