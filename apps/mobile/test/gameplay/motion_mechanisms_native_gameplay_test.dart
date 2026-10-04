import 'dart:math' as math;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../support/game_audio.dart';
import '../support/v2_room.dart';

/// Only the platform boundary is substituted. Raw vectors/quaternions pass
/// through NativeSensorDevice, SensorSession and the ordinary game loop. The
/// clock has a real monotonic rate and a distinct native boot-time origin.
/// This verifies integration, not physical sensor accuracy or phone comfort.
class _NativeMotionBoundary {
  _NativeMotionBoundary(this.tester) {
    messenger.setMockMethodCallHandler(methods, (call) async {
      calls.add(call.method);
      switch (call.method) {
        case 'probe':
          return {
            for (final family in SensorFamily.values)
              family.name: {
                'support': 'available',
                'permission': 'notRequired',
                'reason': '',
              },
          };
        case 'readClock':
          return time;
        case 'start':
          final arguments = call.arguments as Map;
          session = arguments['session'] as int;
          starts.add(List<String>.from(arguments['families'] as List));
          active = true;
          return null;
        case 'stop':
          active = false;
          return null;
        default:
          throw StateError('Unexpected sensor method ${call.method}');
      }
    });
    messenger.setMockMethodCallHandler(events, (_) async => null);
  }

  static const methods = MethodChannel('swaybound/sensors/methods');
  static const events = MethodChannel('swaybound/sensors/events');
  final WidgetTester tester;
  final _clock = Stopwatch()..start();
  final calls = <String>[];
  final starts = <List<String>>[];
  int session = 0;
  bool active = false;
  int get time => 123000000 + _clock.elapsedMicroseconds;
  TestDefaultBinaryMessenger get messenger =>
      tester.binding.defaultBinaryMessenger;

  Future<void> frame(
    Map<SensorReadingKind, List<double>> readings, {
    bool interleaved = false,
  }) async {
    await tester.runAsync(() async {
      await Future<void>.delayed(const Duration(milliseconds: 20));
      final timestamp = time;
      for (final entry in readings.entries) {
        await messenger.handlePlatformMessage(
          events.name,
          const StandardMethodCodec().encodeSuccessEnvelope({
            'session': session,
            'kind': entry.key.name,
            'timestampUs':
                timestamp -
                (interleaved
                    ? switch (entry.key) {
                        SensorReadingKind.attitude => 8000,
                        SensorReadingKind.rotationRate => 4000,
                        _ => 0,
                      }
                    : 0),
            'values': entry.value,
            'quality': 1000,
            'quarterTurns': 1,
          }),
          null,
        );
      }
    });
    await tester.pump(const Duration(milliseconds: 20));
  }

  Future<void> heading(bool north) => frame({
    SensorReadingKind.gravity: const [0, 0, -1],
    // In landscape-left, native -X points toward the screen's upper edge.
    SensorReadingKind.magneticField: [north ? -40 : 40, 0, -8],
  });

  Future<void> rotation(double degrees, {bool interleaved = false}) {
    final halfAngle = degrees * math.pi / 360;
    return frame({
      SensorReadingKind.gravity: const [0, 0, -1],
      SensorReadingKind.rotationRate: const [0, 0, 0],
      SensorReadingKind.attitude: [
        0,
        0,
        math.sin(halfAngle),
        math.cos(halfAngle),
      ],
    }, interleaved: interleaved);
  }

  Future<void> balance() => frame(const {
    SensorReadingKind.acceleration: [0, 0, 0],
    SensorReadingKind.rotationRate: [0, 0, 0],
  });

  void dispose() {
    messenger.setMockMethodCallHandler(methods, null);
    messenger.setMockMethodCallHandler(events, null);
  }
}

Future<LevelGame> _open(WidgetTester tester, V2Room room) async {
  tester.view.physicalSize = const Size(844, 390);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(
    MaterialApp(
      home: LevelScreen.v2(document: room.level, audio: AudioProbe()),
    ),
  );
  addTearDown(() async {
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump();
    await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  });
  await tester.pump();
  final game = tester
      .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
      .game!;
  // Let the authored spawn fall onto ordinary static terrain inside the
  // activation zone. Never move the player or mechanism by editing state.
  for (var tick = 0; tick < 75; tick++) {
    game.update(1 / 60);
  }
  await tester.pump();
  expect(game.simulation.player.grounded, isTrue);
  expect(game.simulation.nearbyStations, contains('mechanism'));
  return game;
}

void _expectPlaying(LevelGame game) {
  expect(find.byType(LevelScreen), findsOneWidget);
  expect(find.byType(StationPage), findsNothing);
  expect(game.simulation.paused, isFalse);
  expect(game.simulation.deaths, 0);
}

Future<void> _awaitStarted(
  WidgetTester tester,
  _NativeMotionBoundary native,
  LevelGame game,
  Set<SensorFamily> families,
) async {
  await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  await tester.pump();
  await tester.pump();
  expect(find.textContaining('Use phone'), findsNothing);
  expect(find.textContaining('Equivalent controls'), findsNothing);
  expect(native.starts, hasLength(1));
  expect(native.starts.single, unorderedEquals(families.map((f) => f.name)));
  expect(native.active, isTrue);
  _expectPlaying(game);
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  for (final version in [1, 2]) {
    testWidgets(
      'raw magnetic heading turns and locks compass v$version in the game',
      (tester) async {
        final native = _NativeMotionBoundary(tester);
        addTearDown(native.dispose);
        final room = V2Room()
          ..add(
            ComponentKind.compassBridge,
            'mechanism',
            10,
            8,
            parameters: {'direction': 'north', 'dwellMs': 1000},
          );
        room.entity('mechanism')['definitionVersion'] = version;
        final game = await _open(tester, room);
        final world = game.simulation.mechanisms!;
        await _awaitStarted(tester, native, game, {
          SensorFamily.accelerometer,
          SensorFamily.magnetometer,
        });
        final startedAt = game.simulation.ticks;
        for (var frame = 0; frame < 12; frame++) {
          await native.heading(false);
        }
        expect(world.view('mechanism').inputValue, 500);
        expect(world.view('mechanism').locked, isFalse);
        for (var frame = 0; frame < 40; frame++) {
          await native.heading(true);
        }
        final aligning = world.view('mechanism');
        expect(aligning.inputValue, 0);
        expect(aligning.progress, greaterThan(0));
        expect(aligning.locked, isFalse);
        for (var frame = 0; frame < 40; frame++) {
          await native.heading(true);
        }
        expect(world.view('mechanism').locked, isTrue);
        expect(world.view('mechanism').active, isTrue);
        expect(game.simulation.ticks, greaterThan(startedAt));
        _expectPlaying(game);
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'raw attitude rotates and unfolds prism v$version in the game',
      (tester) async {
        final native = _NativeMotionBoundary(tester);
        addTearDown(native.dispose);
        final room = V2Room()
          ..add(
            ComponentKind.prismBridge,
            'mechanism',
            10,
            14,
            parameters: {'target': 250, 'tolerance': 60, 'dwellMs': 500},
          );
        room.entity('mechanism')['definitionVersion'] = version;
        final game = await _open(tester, room);
        final world = game.simulation.mechanisms!;
        await _awaitStarted(tester, native, game, {
          SensorFamily.accelerometer,
          SensorFamily.gyroscope,
        });
        final startedAt = game.simulation.ticks;
        for (var frame = 0; frame < 42; frame++) {
          await native.rotation(0, interleaved: true);
        }
        expect(world.view('mechanism').inputValue, 0);
        expect(world.view('mechanism').progress, 0);
        final playerPosition = (
          game.simulation.player.x,
          game.simulation.player.y,
        );
        for (var frame = 0; frame < 10; frame++) {
          await native.rotation(version == 2 ? 45 : 8.5, interleaved: true);
          expect((
            game.simulation.player.x,
            game.simulation.player.y,
          ), playerPosition);
          expect(world.view('mechanism').inputValue, 250);
        }
        final aligning = world.view('mechanism');
        expect(aligning.inputValue, 250);
        expect(aligning.progress, greaterThan(0));
        expect(aligning.locked, isFalse);
        for (var frame = 0; frame < 50; frame++) {
          await native.rotation(version == 2 ? 45 : 8.5, interleaved: true);
          expect((
            game.simulation.player.x,
            game.simulation.player.y,
          ), playerPosition);
        }
        expect(world.view('mechanism').locked, isTrue);
        expect(world.view('mechanism').active, isTrue);
        expect(world.view('mechanism').foldProgress, 1);
        expect(game.simulation.ticks, greaterThan(startedAt));
        _expectPlaying(game);
        expect(tester.takeException(), isNull);
      },
    );
  }

  testWidgets('balance capture stops on pause and recalibrates after resume', (
    tester,
  ) async {
    final native = _NativeMotionBoundary(tester);
    addTearDown(native.dispose);
    final room = V2Room()
      ..add(
        ComponentKind.stabilityBridge,
        'mechanism',
        10,
        16,
        parameters: {'chargeMs': 400, 'holdMs': 500, 'graceMs': 100},
      );
    final game = await _open(tester, room);
    final world = game.simulation.mechanisms!;
    await _awaitStarted(tester, native, game, {
      SensorFamily.accelerometer,
      SensorFamily.gyroscope,
    });
    final startedAt = game.simulation.ticks;
    var charged = false;
    for (var frame = 0; frame < 100; frame++) {
      await native.balance();
      final view = world.view('mechanism');
      if (!view.active && view.progress > 0) charged = true;
      if (view.active) break;
    }
    expect(charged, isTrue);
    expect(world.view('mechanism').active, isTrue);
    expect(world.view('mechanism').inputValue, 1000);
    for (var frame = 0; frame < 20; frame++) {
      await native.balance();
    }
    expect(world.view('mechanism').active, isTrue);
    expect(world.view('mechanism').inputValue, 1000);
    expect(native.active, isTrue);
    expect(native.starts, hasLength(1));
    final stopsBefore = native.calls.where((call) => call == 'stop').length;
    game.setUserPaused(true);
    await tester.pump();
    await tester.runAsync(() => Future<void>.delayed(Duration.zero));
    final pausedAt = game.simulation.ticks;
    for (var frame = 0; frame < 40; frame++) {
      // Late raw readings must not revive a paused gameplay owner.
      await native.balance();
    }
    expect(native.active, isFalse);
    expect(native.starts, hasLength(1));
    expect(
      native.calls.where((call) => call == 'stop').length,
      greaterThan(stopsBefore),
    );
    expect(world.view('mechanism').inputValue, isNull);
    expect(game.simulation.ticks, pausedAt);
    game.setUserPaused(false);
    await tester.pump(const Duration(milliseconds: 16));
    await tester.runAsync(() => Future<void>.delayed(Duration.zero));
    await tester.pump();
    expect(native.starts, hasLength(2));
    expect(native.active, isTrue);
    // Expire the old 500 ms hold on the game clock without fresh readings.
    // Real sensor time is deliberately independent of the pumped game clock:
    // 30 delayed samples can exceed the 800 ms calibration window under load.
    for (var tick = 0; tick < 60; tick++) {
      game.update(1 / 60);
    }
    await tester.pump();
    expect(world.view('mechanism').active, isFalse);
    expect(world.view('mechanism').progress, 0);
    // Five fresh samples cannot span a complete stability window: a gap above
    // 100 ms resets it. Check recalibration without assuming wall-clock speed.
    for (var frame = 0; frame < 5; frame++) {
      await native.balance();
    }
    // The old held balance cannot recharge the fresh session.
    expect(world.view('mechanism').active, isFalse);
    expect(world.view('mechanism').progress, 0);
    for (var frame = 0; frame < 70; frame++) {
      await native.balance();
      // The bridge lasts only 500 ms. Observe its first reactivation rather
      // than an arbitrary final frame that may land in its next charge cycle
      // when the real native clock runs faster than the pumped game clock.
      if (world.view('mechanism').active) break;
    }
    expect(world.view('mechanism').active, isTrue);
    expect(game.simulation.ticks, greaterThan(startedAt));
    _expectPlaying(game);
    expect(tester.takeException(), isNull);
  });
}
