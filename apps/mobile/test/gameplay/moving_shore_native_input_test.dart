import 'dart:math' as math;
import 'dart:ui' show ViewFocusDirection, ViewFocusEvent, ViewFocusState;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart';
import '../support/sensor_capture.dart';
import '../support/v2_room.dart';

const _movingKinds = [
  ComponentKind.railPlatform,
  ComponentKind.pressureLift,
  ComponentKind.ferryPlatform,
  ComponentKind.tiltElevator,
];

void main() {
  setUpAll(loadSensorCaptureFonts);

  for (final kind in _movingKinds) {
    testWidgets(
      '${kind.name} v2 reentry waits for Use platform and fresh capture',
      (tester) async {
        final h = _Harness(kind);
        await h.open(tester);
        addTearDown(() => h.close(tester));
        await h.frames(tester, 70);
        expect(h.view.inputValue, 0);
        final original = h.position;
        await h.frames(tester, 4, drive: true);
        expect(h.position, isNot(original));

        h.leave();
        await h.frames(tester, 1, drive: true);
        await h.flush(tester);
        final stopped = h.position;
        expect(h.game.controlTargetId, isNull);
        expect(h.devices.single.active, isFalse);
        expect(h.view.inputValue, isNull);

        h.returnToPlatform();
        // This also delivers late non-neutral readings from the closed session.
        await h.frames(tester, 75, drive: true);
        expect(h.game.simulation.eligibleMovingIds, contains('moving'));
        expect(h.game.controlTargetId, isNull);
        expect(h.devices, hasLength(1));
        expect(h.position, stopped);
        expect(h.view.inputValue, isNull);
        expect(
          find.byKey(const ValueKey('use-moving-platform')),
          findsOneWidget,
        );

        await h.usePlatform(tester);
        expect(h.devices, hasLength(2));
        expect(h.devices.last.active, isTrue);
        await h.frames(tester, 1);
        expect(h.view.inputValue, isNull, reason: 'Reentry must recalibrate.');
        await h.frames(tester, 70);
        expect(h.game.controlTargetId, 'moving');
        expect(h.view.inputValue, 0);
        await h.frames(tester, 4, drive: true);
        expect(h.position, isNot(stopped));
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets('${kind.name} v1 retains automatic capture on reentry', (
      tester,
    ) async {
      final h = _Harness(kind, version: 1);
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await h.frames(tester, 70);
      expect(h.view.inputValue, 0);
      h.leave();
      await h.frames(tester, 1);
      await h.flush(tester);
      expect(h.devices.single.active, isFalse);
      h.returnToPlatform();
      await h.frames(tester, 1);
      await h.flush(tester);
      expect(h.devices, hasLength(2));
      expect(h.devices.last.active, isTrue);
      expect(h.game.controlTargetId, 'moving');
      expect(find.byKey(const ValueKey('use-moving-platform')), findsNothing);
    });

    for (final interruption in [
      'pause',
      'blur',
      'background',
      'death',
      'restart',
    ]) {
      testWidgets(
        '${kind.name} v2 $interruption requires a new Use operation',
        (tester) async {
          final h = _Harness(kind);
          await h.open(tester);
          addTearDown(() => h.close(tester));
          await h.frames(tester, 70);
          expect(h.view.inputValue, 0);
          switch (interruption) {
            case 'pause':
              await tester.tap(find.byTooltip('Pause level'));
              await tester.pump();
              await tester.tap(find.text('Continue'));
              await tester.pump();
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
              expect(h.game.simulation.paused, isTrue);
              await tester.tap(find.text('Continue'));
              await tester.pump();
            case 'background':
              tester.binding.handleAppLifecycleStateChanged(
                AppLifecycleState.inactive,
              );
              tester.binding.handleAppLifecycleStateChanged(
                AppLifecycleState.paused,
              );
              tester.binding.handleAppLifecycleStateChanged(
                AppLifecycleState.resumed,
              );
              await tester.pump();
              expect(h.game.simulation.paused, isTrue);
              await tester.tap(find.text('Continue'));
              await tester.pump();
            case 'death':
              expect(h.game.simulation.defeatByActor(), isTrue);
              await h.frames(tester, 70);
              expect(h.game.simulation.phase, LevelPhase.playing);
              expect(h.game.simulation.deaths, 1);
            case 'restart':
              h.game.restart();
          }
          await h.frames(tester, 75, drive: true);
          await h.flush(tester);
          expect(h.game.simulation.paused, isFalse);
          expect(h.game.controlTargetId, isNull);
          expect(h.devices, hasLength(1));
          expect(h.devices.single.active, isFalse);
          expect(h.view.inputValue, isNull);
          expect(h.position, (64.0, 512.0));
          await h.usePlatform(tester);
          await h.frames(tester, 70);
          expect(h.game.controlTargetId, 'moving');
          expect(h.devices, hasLength(2));
          expect(h.view.inputValue, 0);
          expect(tester.takeException(), isNull);
        },
      );
    }
  }

  for (final chooser in [false, true]) {
    for (final backgrounded in [false, true]) {
      testWidgets(
        'pressure operation handles a late access alert (chooser=$chooser, background=$backgrounded)',
        (tester) async {
          final h = _Harness(ComponentKind.pressureLift);
          if (chooser) {
            h.room.add(ComponentKind.pressureLift, 'second', 2, 14)
              ..['definitionVersion'] = 2
              ..['activation'] = null;
            (h.room.data['terrain'] as List)[13 * 32 + 1] = 'oneWay';
          }
          await h.open(tester);
          addTearDown(() => h.close(tester));
          await h.frames(tester, 70);
          h.pressureAccessRequired = true;
          if (chooser) {
            h.game.simulation.placeAtSafeSupport(x: 60, feet: 416);
            h.game.hudRevision.value++;
            await h.frames(tester, 1);
            await tester.tap(find.byKey(const ValueKey('choose-mechanism')));
            await tester.pumpAndSettle();
            await tester.tap(find.text('Pressure island 2'));
            await tester.pumpAndSettle();
            await h.frames(tester, 1);
            await h.flush(tester);
          } else {
            h.leave();
            await h.frames(tester, 1);
            await h.flush(tester);
            h.returnToPlatform();
            await h.frames(tester, 1);
            await h.usePlatform(tester);
          }
          expect(h.devices.last.active, isTrue);
          // Core Motion may return from start before presenting its permission alert.
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.inactive,
          );
          await tester.pump();
          if (backgrounded) {
            tester.binding.handleAppLifecycleStateChanged(
              AppLifecycleState.paused,
            );
            await tester.pump();
          }
          h.pressureAccessRequired = false;
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.resumed,
          );
          await h.flush(tester);
          if (backgrounded) {
            expect(h.game.simulation.paused, isTrue);
            await tester.tap(find.text('Continue'));
            await tester.pump();
            await h.frames(tester, 1);
            await h.flush(tester);
            expect(h.game.controlTargetId, isNull);
            expect(h.devices.every((device) => !device.active), isTrue);
            await h.usePlatform(tester);
          }
          expect(h.game.simulation.paused, isFalse);
          await h.frames(tester, 1);
          await h.flush(tester);
          await h.frames(tester, 70);
          final target = chooser ? 'second' : 'moving';
          expect(h.game.controlTargetId, target);
          expect(h.game.simulation.mechanisms!.view(target).inputValue, 0);
          if (chooser) expect(h.view.inputValue, isNull);
          expect(
            find.byKey(const ValueKey('use-moving-platform')),
            findsNothing,
          );
        },
      );
    }
  }

  testWidgets(
    'overlapping moving and fixed targets keep one native source owner',
    (tester) async {
      final h = _Harness(ComponentKind.railPlatform);
      h.room.add(ComponentKind.railPlatform, 'second', 2, 14)
        ..['definitionVersion'] = 2
        ..['activation'] = null;
      (h.room.data['terrain'] as List)[13 * 32 + 2] = 'oneWay';
      h.room.add(ComponentKind.foldingBridge, 'fixed', 12, 12);
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await h.frames(tester, 70);
      expect(h.view.inputValue, 0);
      expect(h.game.simulation.mechanisms!.view('fixed').inputValue, isNull);
      // An upper ledge overlaps both moving regions without physically riding
      // either board, so an explicit choice can retain ownership after landing.
      h.game.simulation.placeAtSafeSupport(x: 80, feet: 416);
      h.game.hudRevision.value++;
      await h.frames(tester, 1);
      expect(h.game.simulation.riddenMovingMechanism, isNull);
      expect(
        h.game.simulation.eligibleMovingIds,
        containsAll(['moving', 'second']),
      );
      expect(h.game.controlTargetId, 'moving');
      expect(h.game.simulation.mechanisms!.view('second').inputValue, isNull);
      await tester.tap(find.byKey(const ValueKey('choose-mechanism')));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Tilt rail 2'));
      await tester.pumpAndSettle();
      await h.frames(tester, 1);
      await h.flush(tester);
      await h.frames(tester, 1);
      await h.flush(tester);
      expect(h.game.controlTargetId, 'second');
      expect(h.devices.first.active, isFalse);
      expect(h.devices, hasLength(2));
      await h.frames(tester, 70);
      expect(h.game.simulation.mechanisms!.view('second').inputValue, 0);
      expect(h.view.inputValue, isNull);
      expect(h.game.simulation.mechanisms!.view('fixed').inputValue, isNull);
      expect(tester.takeException(), isNull);
    },
  );
}

// Keep the old event stream available so tests can deliver late callbacks after
// stop/dispose. SensorSession must have already detached from those readings.
class _LateDevice extends FakeDevice {
  @override
  Future<void> dispose() => stop();
}

class _Harness {
  _Harness(this.kind, {this.version = 2}) {
    room.entity('start')['y'] = 15;
    if (legacyStation) room.entity('start')['x'] = 1;
    final terrain = room.data['terrain'] as List;
    terrain[16 * 32] = terrain[16 * 32 + 1] = 'solid';
    room.add(kind, 'moving', 2, 16)
      ..['definitionVersion'] = version
      ..['activation'] = version == 2
          ? null
          : {'x': 1, 'y': 12, 'width': 4, 'height': 5};
  }

  final ComponentKind kind;
  final int version;
  bool get legacyStation =>
      version == 1 &&
      (kind == ComponentKind.railPlatform ||
          kind == ComponentKind.pressureLift);
  final room = V2Room();
  final devices = <_LateDevice>[];
  late LevelGame game;
  var clock = 0;
  var pressureAccessRequired = false;
  MechanismView get view => game.simulation.mechanisms!.view('moving');
  (double, double) get position => (view.x, view.y);

  Future<void> open(WidgetTester tester) async {
    tester.view.physicalSize = const Size(844, 390);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(
        home: LevelScreen.v2(
          document: room.level,
          audio: AudioProbe(),
          sensorDevice: () {
            final device = _LateDevice()..time = clock;
            if (pressureAccessRequired) {
              device.required.add(SensorFamily.barometer);
            }
            devices.add(device);
            return device;
          },
          sensorClockUs: () => clock,
        ),
      ),
    );
    await tester.pump();
    game = tester
        .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
        .game!;
    game.pauseEngine();
    await frames(tester, 10);
    await flush(tester);
    expect(game.controlTargetId, 'moving');
    expect(devices.single.active, isTrue);
  }

  Future<void> frames(
    WidgetTester tester,
    int count, {
    bool drive = false,
  }) async {
    for (var i = 0; i < count; i++) {
      clock += 20000;
      if (devices.isNotEmpty) {
        final device = devices.last..time = clock;
        if (kind == ComponentKind.pressureLift) {
          device.emit(SensorReadingKind.pressure, [drive ? 1073.25 : 1013.25]);
        } else {
          final angle = drive ? 20 * math.pi / 180 : 0.0;
          device.emit(SensorReadingKind.gravity, [
            kind == ComponentKind.tiltElevator ? -math.sin(angle) : 0,
            kind == ComponentKind.tiltElevator ? 0 : math.sin(angle),
            -math.cos(angle),
          ]);
        }
      }
      game.update(.02);
      // The real Flame ticker schedules this frame. This harness pauses its
      // ticker so only the explicit simulation steps above advance the world.
      tester.binding.scheduleFrame();
      await tester.pump();
    }
  }

  void leave() => game.simulation.placeAtSafeSupport(x: 600, feet: 544);
  void returnToPlatform() => game.simulation.placeAtSafeSupport(
    x: legacyStation ? 48 : view.x + 16,
    feet: legacyStation ? 512 : view.y,
  );

  Future<void> usePlatform(WidgetTester tester) async {
    await flush(tester);
    await tester.tap(find.byKey(const ValueKey('use-moving-platform')));
    await flush(tester);
  }

  Future<void> flush(WidgetTester tester) async {
    await tester.pump();
    await tester.runAsync(() => Future<void>.delayed(Duration.zero));
    await tester.pump();
  }

  Future<void> close(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox.shrink());
    await flush(tester);
    for (final device in devices) {
      await device.controller.close();
    }
  }
}
