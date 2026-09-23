import 'dart:async';
import 'dart:math' as math;
import 'dart:typed_data';

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/audio/game_audio.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/media_sensor_device.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/media_sensor_device_test.dart'
    show FixtureNative, FixtureRecorder;
import '../support/game_audio.dart';
import '../support/sensor_capture.dart';
import '../support/v2_room.dart';

void main() {
  setUpAll(loadSensorCaptureFonts);
  testWidgets('a granted microphone starts capture in ordinary gameplay', (
    tester,
  ) async {
    final h = _MicrophoneHarness()
      ..native.permission = SensorPermission.granted;
    await h.open(tester);
    addTearDown(() => h.close(tester));
    await h.flush(tester);
    expect(h.native.requests, 0);
    expect(h.native.starts, 1);
    expect(h.recorder.config, isNotNull);
    expect(find.text('Use microphone'), findsNothing);
    expect(find.textContaining('Equivalent controls'), findsNothing);
    expect(find.byType(StationPage), findsNothing);
    expect(h.game.simulation.paused, isFalse);
  });

  testWidgets(
    'raw microphone PCM opens the live bellows and linked gate without pausing',
    (tester) async {
      final h = _MicrophoneHarness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      expect(h.native.requests, 0);
      expect(h.native.starts, 0);
      h.audio.stopGate = Completer<void>();
      await tester.tap(find.text('Tap to allow microphone'));
      await tester.pump();
      expect(h.audio.active, isFalse);
      expect(
        h.recorder.config,
        isNull,
        reason:
            'Game sound must finish stopping before microphone acquisition.',
      );
      expect(h.game.simulation.paused, isFalse);
      h.audio.stopGate!.complete();
      await h.flush(tester);
      expect(h.native.requests, 1);
      expect(h.recorder.config, isNotNull);
      expect(find.byType(StationPage), findsNothing);
      for (var frame = 0; frame < 45; frame++) {
        await h.sound(tester, quiet: true);
      }
      await captureSensorGame(tester, 'microphone-live-calibration');
      h.recorder.disposeGate = Completer<void>();
      final before = h.game.simulation.ticks;
      for (var frame = 0; frame < 10; frame++) {
        await h.sound(tester);
      }
      final world = h.game.simulation.mechanisms!;
      expect(
        world.view('bellows').active,
        isTrue,
        reason:
            'input=${world.view('bellows').inputValue}, progress=${world.view('bellows').progress}, ticks=${h.game.simulation.ticks}, paused=${h.game.simulation.paused}',
      );
      expect(world.view('door').active, isTrue);
      expect(h.game.simulation.ticks, greaterThan(before));
      expect(h.game.simulation.paused, isFalse);
      expect(
        h.recorder.disposed,
        isTrue,
        reason: 'A latched mechanism releases microphone ownership.',
      );
      expect(h.audio.active, isFalse);
      expect(
        h.audio.cues,
        isEmpty,
        reason:
            'Success must wait for the complete native microphone shutdown.',
      );
      h.recorder.disposeGate!.complete();
      await h.flush(tester);
      expect(h.audio.active, isTrue);
      expect(
        h.audio.cues,
        [SoundCue.mechanismSuccess],
        reason:
            'The source and its linked gate share one success confirmation.',
      );
      await captureSensorGame(tester, 'microphone-live-locked');
      // Late data after release cannot undo the permanent crossing.
      await h.sound(tester, quiet: true);
      expect(world.view('door').active, isTrue);
      expect(h.audio.cues, [SoundCue.mechanismSuccess]);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'denied microphone access stays in gameplay with one permission hint',
    (tester) async {
      final h = _MicrophoneHarness()
        ..native.permission = SensorPermission.denied;
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await h.flush(tester);
      expect(h.native.requests, 0);
      expect(h.native.starts, 0);
      expect(h.recorder.config, isNull);
      expect(h.audio.active, isTrue);
      expect(find.text('Microphone is off in Settings'), findsOneWidget);
      expect(find.text('Touch controls'), findsNothing);
      expect(find.textContaining('Equivalent controls'), findsNothing);
      expect(find.byType(StationPage), findsNothing);
      expect(h.game.simulation.paused, isFalse);
    },
  );

  testWidgets(
    'a non-latching microphone queues one success until leaving its shore',
    (tester) async {
      final h = _MicrophoneHarness(latch: false)
        ..native.permission = SensorPermission.granted;
      h.recorder.disposeGate = Completer<void>();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await h.flush(tester);
      for (var frame = 0; frame < 45; frame++) {
        await h.sound(tester, quiet: true);
      }
      for (var frame = 0; frame < 20; frame++) {
        await h.sound(tester);
      }
      expect(h.recorder.config, isNotNull);
      expect(h.game.simulation.mechanisms!.view('bellows').active, isTrue);
      expect(h.audio.active, isFalse);
      expect(h.audio.cues, isEmpty);
      final jump = find.text('JUMP');
      final gesture = await tester.startGesture(tester.getCenter(jump));
      await tester.pump(const Duration(milliseconds: 30));
      await gesture.up();
      await tester.pump(const Duration(milliseconds: 16));
      await h.flush(tester);
      expect(h.game.simulation.nearbyStations, isEmpty);
      expect(h.recorder.disposed, isTrue);
      expect(
        h.audio.active,
        isFalse,
        reason: 'The full capture shutdown barrier has not completed.',
      );
      expect(h.audio.cues, isEmpty);
      h.recorder.disposeGate!.complete();
      for (var frame = 0; frame < 20 && !h.audio.active; frame++) {
        await tester.pump(const Duration(milliseconds: 10));
        await h.flush(tester);
      }
      expect(h.audio.active, isTrue);
      expect(h.audio.cues, [SoundCue.mechanismSuccess]);
      expect(h.game.simulation.mechanisms!.view('bellows').inputValue, isNull);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('pause cancels success still waiting for microphone shutdown', (
    tester,
  ) async {
    final h = _MicrophoneHarness()
      ..native.permission = SensorPermission.granted;
    await h.open(tester);
    addTearDown(() => h.close(tester));
    for (var frame = 0; frame < 45; frame++) {
      await h.sound(tester, quiet: true);
    }
    h.recorder.disposeGate = Completer<void>();
    for (var frame = 0; frame < 10; frame++) {
      await h.sound(tester);
    }
    expect(h.game.simulation.mechanisms!.view('bellows').active, isTrue);
    expect(h.audio.cues, isEmpty);
    await tester.tap(find.byTooltip('Pause level'));
    await tester.pump();
    h.recorder.disposeGate!.complete();
    await h.flush(tester);
    expect(h.audio.active, isFalse);
    expect(h.audio.cues, isEmpty);
    await tester.tap(find.text('Continue'));
    await h.flush(tester);
    expect(h.audio.active, isTrue);
    expect(
      h.audio.cues,
      isEmpty,
      reason: 'Continue must not replay stale success.',
    );
  });

  testWidgets(
    'live rhythm capture pauses without exposing slider or stop controls',
    (tester) async {
      final h = _MicrophoneHarness(kind: ComponentKind.rhythmLock)
        ..native.permission = SensorPermission.granted;
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await h.flush(tester);
      expect(h.recorder.config, isNotNull);
      expect(find.widgetWithText(TextButton, 'Stop'), findsNothing);
      expect(find.textContaining('Equivalent controls'), findsNothing);
      expect(h.game.simulation.paused, isFalse);
      h.game.setUserPaused(true);
      await h.flush(tester);
      expect(tester.takeException(), isNull);
      expect(h.recorder.disposed, isTrue);
    },
  );

  testWidgets(
    'failed game-audio shutdown prevents capture and reports a retry',
    (tester) async {
      final h = _MicrophoneHarness()
        ..audio.failStop = true
        ..native.permission = SensorPermission.granted;
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await h.flush(tester);
      expect(h.native.requests, 0);
      expect(h.recorder.config, isNull);
      expect(find.text('Tap to retry microphone'), findsOneWidget);
      expect(h.game.simulation.paused, isFalse);
    },
  );
}

class _MicrophoneHarness {
  _MicrophoneHarness({
    this.latch = true,
    this.kind = ComponentKind.echoBellows,
  }) {
    native.permission = SensorPermission.required;
  }
  final bool latch;
  final ComponentKind kind;
  final native = _MicrophonePlatform();
  final recorder = _Recorder();
  final audio = AudioProbe();
  late LevelGame game;

  Future<void> open(WidgetTester tester) async {
    tester.view.physicalSize = const Size(844, 390);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final room = V2Room()
      ..add(
        kind,
        'bellows',
        12,
        14,
        parameters: {
          'latch': latch,
          if (kind == ComponentKind.echoBellows) ...{
            'threshold': 120,
            'chargeMs': 250,
          },
        },
      )
      ..add(ComponentKind.gate, 'door', 22, 14);
    room.link('bellows', 'active', 'door', 'open');
    await tester.pumpWidget(
      MaterialApp(
        builder: sensorCaptureBuilder,
        home: LevelScreen.v2(
          document: room.level,
          audio: audio,
          sensorDevice: () => MediaSensorDevice(
            native: _NativeBoundary(native),
            recorderFactory: () => recorder,
            clockUs: () => native.time,
          ),
          sensorClockUs: () => native.time,
        ),
      ),
    );
    await tester.pump();
    game = tester
        .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
        .game!;
    for (var i = 0; i < 10; i++) {
      game.update(1 / 60);
    }
    await tester.pump();
    await flush(tester);
    expect(game.simulation.nearbyStations, contains('bellows'));
  }

  Future<void> flush(WidgetTester tester) async {
    await tester.pump();
    await tester.runAsync(() => Future<void>.delayed(Duration.zero));
    await tester.pump();
  }

  Future<void> sound(WidgetTester tester, {bool quiet = false}) async {
    native.time += 50000;
    final bytes = ByteData(1600);
    for (var i = 0; i < 800; i++) {
      bytes.setInt16(
        i * 2,
        ((quiet ? 200 : 10000) * math.sin(2 * math.pi * 220 * i / 16000))
            .round(),
        Endian.little,
      );
    }
    recorder.audio.add(bytes.buffer.asUint8List());
    await tester.pump(const Duration(milliseconds: 50));
    await flush(tester);
  }

  Future<void> close(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox.shrink());
    await flush(tester);
    await recorder.close();
  }
}

/// A device is disposable; OS permission and monotonic time survive its owner.
class _MicrophonePlatform {
  SensorPermission permission = SensorPermission.required;
  int time = 0, requests = 0, starts = 0;
}

class _NativeBoundary extends FixtureNative {
  _NativeBoundary(this.platform);
  final _MicrophonePlatform platform;

  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async => {
    for (final family in SensorFamily.values)
      family: SensorCapability(
        family,
        SensorSupport.available,
        family == SensorFamily.microphone
            ? platform.permission
            : SensorPermission.notRequired,
        'Fixture capability',
      ),
  };

  @override
  Future<void> requestAccess(SensorFamily family) async {
    expect(family, SensorFamily.microphone);
    platform.requests++;
    platform.permission = SensorPermission.granted;
  }

  @override
  Future<void> start(Set<SensorFamily> families, int session) async {
    platform.starts++;
  }

  @override
  Future<int> readClock() async => platform.time + 1000000;
}

class _Recorder extends FixtureRecorder {
  Completer<void>? disposeGate;
  @override
  Future<void> dispose() async {
    await super.dispose();
    await disposeGate?.future;
  }
}
