import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/audio/game_audio.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../support/game_audio.dart';

/// Emulates only the native MethodChannel/EventChannel boundary. Acquisition
/// timestamps use a distinct boot-clock origin and real monotonic time, as do
/// the production SensorSession clocks. No normalized input or game state is
/// injected. These tests do not claim to exercise physical iPhone hardware.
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
          return null;
        case 'stop':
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
  int get time => 123000000 + _clock.elapsedMicroseconds;
  TestDefaultBinaryMessenger get messenger =>
      tester.binding.defaultBinaryMessenger;

  Future<void> gravity({
    required int quarterTurns,
    required double rightDegrees,
    int? oldSession,
    int? capturedAtUs,
  }) async {
    final angle = rightDegrees * math.pi / 180;
    // A screen-relative right tilt has opposite native Y signs when the phone
    // is held in the two landscape orientations.
    final y = math.sin(angle) * (quarterTurns == 1 ? 1 : -1);
    await tester.runAsync(() async {
      await Future<void>.delayed(const Duration(milliseconds: 20));
      await messenger.handlePlatformMessage(
        events.name,
        const StandardMethodCodec().encodeSuccessEnvelope({
          'session': oldSession ?? session,
          'kind': 'gravity',
          'timestampUs': capturedAtUs ?? time,
          'values': [0.0, y, -math.cos(angle)],
          'quality': 1000,
          'quarterTurns': quarterTurns,
        }),
        null,
      );
    });
    await tester.pump(const Duration(milliseconds: 20));
  }

  Future<void> hold(int quarterTurns, double degrees, int frames) async {
    for (var frame = 0; frame < frames; frame++) {
      await gravity(quarterTurns: quarterTurns, rightDegrees: degrees);
    }
  }

  void dispose() {
    messenger.setMockMethodCallHandler(methods, null);
    messenger.setMockMethodCallHandler(events, null);
  }
}

Future<LevelGame> _approachBridge(WidgetTester tester, AudioProbe audio) async {
  final document = LevelDocumentV2.parse(
    jsonDecode(File('assets/levels/prism-crossing.v2.json').readAsStringSync()),
  );
  await tester.pumpWidget(
    MaterialApp(
      home: LevelScreen.v2(document: document, audio: audio),
    ),
  );
  await tester.pump();
  final game = tester
      .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
      .game!;
  await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
  for (var frame = 0; frame < 34; frame++) {
    game.update(1 / 60);
  }
  await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
  for (var frame = 0; frame < 10; frame++) {
    game.update(1 / 60);
  }
  await tester.pump();
  await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  await tester.pump();
  await tester.pump();
  expect(game.simulation.nearbyStations, contains('folding-bridge'));
  return game;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  for (final quarterTurns in [1, 3]) {
    testWidgets(
      '1-4 native tilt lowers and locks the bridge during gameplay in landscape $quarterTurns',
      (tester) async {
        tester.view.physicalSize = const Size(844, 390);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final native = _NativeMotionBoundary(tester);
        addTearDown(native.dispose);
        final audio = AudioProbe();
        final game = await _approachBridge(tester, audio);
        addTearDown(() async {
          await tester.pumpWidget(const SizedBox.shrink());
          await tester.pump();
        });
        final world = game.simulation.mechanisms!;

        expect(world.view('folding-bridge').locked, isFalse);
        expect(
          find.byKey(const ValueKey('sensor-gameplay-hint')),
          findsOneWidget,
          reason: 'The same small hint guides the native sensor in ordinary gameplay.',
        );
        expect(find.text('Use phone tilt'), findsNothing);
        expect(find.text('Touch controls'), findsNothing);
        expect(find.byType(StationPage), findsNothing);
        expect(find.byType(LevelScreen), findsOneWidget);
        expect(game.simulation.paused, isFalse);
        expect(native.starts, [contains('accelerometer')]);

        await native.hold(quarterTurns, 0, 40);
        expect(world.view('folding-bridge').inputValue, 0);
        // The gameplay HUD refreshes at its existing one-second cadence.
        for (var frame = 0; frame < 60; frame++) {
          if (find
              .text('Tilt right to lower the bridge')
              .evaluate()
              .isNotEmpty) {
            break;
          }
          game.update(1 / 60);
          await tester.pump();
        }
        expect(find.text('Tilt right to lower the bridge'), findsOneWidget);
        final originalTicks = game.simulation.ticks;
        await native.hold(quarterTurns, 12, 10);
        final partlyLowered = world.view('folding-bridge');
        expect(partlyLowered.foldProgress, greaterThan(0));
        expect(partlyLowered.locked, isFalse);
        expect(audio.cues, isNot(contains(SoundCue.mechanismSuccess)));
        expect(game.simulation.ticks, greaterThan(originalTicks));

        if (quarterTurns == 1) {
          final oldSession = native.session;
          final oldCaptureTime = native.time;
          final stopsBeforePause = native.calls
              .where((call) => call == 'stop')
              .length;
          await tester.tap(find.byTooltip('Pause level'));
          await tester.pump();
          await tester.pump();
          expect(game.simulation.paused, isTrue);
          expect(
            native.calls.where((call) => call == 'stop').length,
            greaterThan(stopsBeforePause),
          );
          expect(
            game
                .worldInputProvider!(game.simulation.ticks + 1)
                .samples[ChannelSource.tiltX],
            isNull,
          );
          await native.gravity(
            quarterTurns: quarterTurns,
            rightDegrees: 12,
            oldSession: oldSession,
            capturedAtUs: oldCaptureTime,
          );
          await tester.tap(find.text('Continue'));
          await tester.pump();
          await tester.pump(const Duration(milliseconds: 100));
          await tester.runAsync(() => Future<void>.delayed(Duration.zero));
          await tester.pump();
          await tester.pump();
          expect(game.simulation.paused, isFalse);
          expect(native.starts, hasLength(2));
          await native.gravity(
            quarterTurns: quarterTurns,
            rightDegrees: 12,
            oldSession: oldSession,
            capturedAtUs: oldCaptureTime,
          );
          expect(
            game
                .worldInputProvider!(game.simulation.ticks + 1)
                .samples[ChannelSource.tiltX],
            isNull,
            reason: 'Continue starts fresh capture; samples acquired before pause must not reach the bridge.',
          );
          expect(
            world.view('folding-bridge').foldProgress,
            lessThanOrEqualTo(partlyLowered.foldProgress),
          );
          await native.hold(quarterTurns, 0, 40);
        }

        await native.hold(quarterTurns, 12, 90);
        final locked = world.view('folding-bridge');
        expect(locked.foldProgress, 1);
        expect(locked.locked, isTrue);
        expect(locked.active, isTrue);
        expect(
          audio.cues.where((cue) => cue == SoundCue.mechanismSuccess),
          hasLength(1),
        );
        expect(game.simulation.paused, isFalse);
        expect(find.byType(StationPage), findsNothing);
        expect(find.text('Bridge locked — safe to cross'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );
  }
}
