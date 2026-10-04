import '../support/touch_controls.dart';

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
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:record/record.dart';
import 'package:journalocracy_mobile/sensors/media_sensor_device.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/media_sensor_device_test.dart'
    show FixtureNative, FixtureRecorder;
import '../support/game_audio.dart';
import '../support/sensor_capture.dart';
import '../support/v2_room.dart';

void main() {
  setUpAll(loadSensorCaptureFonts);
  testWidgets(
    'ordinary world headlamp captures calibrated audio outside a grounded station and releases on pause',
    (tester) async {
      final h = _MicrophoneHarness(kind: ComponentKind.headlamp)
        ..native.permission = SensorPermission.granted;
      await h.open(tester);
      addTearDown(() => h.close(tester));
      h.game.simulation.cavern!.lampSeconds = 0;
      expect(h.game.simulation.nearbyStations, isEmpty);
      expect(h.native.starts, 1);
      for (var i = 0; i < 45; i++) {
        await h.sound(tester, quiet: true);
      }
      await h.sound(tester);
      expect(h.game.simulation.cavern!.lampSeconds, greaterThan(0));
      expect(find.text('Lamp lit · sound again to refresh'), findsOneWidget);
      await tester.tap(find.byTooltip('Pause level'));
      await h.flush(tester);
      expect(h.recorder.disposed, true);
      final before = h.game.simulation.cavern!.lampSeconds;
      await h.sound(tester);
      expect(h.game.simulation.cavern!.lampSeconds, before);
      expect(tester.takeException(), isNull);
    },
  );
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
      expect(find.text('Make a steady sound'), findsOneWidget);
      h.recorder.disposeGate = Completer<void>();
      final before = h.game.simulation.ticks;
      for (var frame = 0; frame < 10; frame++) {
        await h.sound(tester);
        if (frame == 0) {
          expect(find.textContaining('Keep sounding…'), findsOneWidget);
        }
      }
      final world = h.game.simulation.mechanisms!;
      expect(
        world.view('bellows').active,
        isTrue,
        reason:
            'input=${world.view('bellows').inputValue}, progress=${world.view('bellows').progress}, ticks=${h.game.simulation.ticks}, paused=${h.game.simulation.paused}',
      );
      expect(world.view('door').active, isTrue);
      expect(find.text('Door open'), findsOneWidget);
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
      final jump = controlSemantics('JUMP');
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

  testWidgets(
    'microphone HUD follows calibration, rhythm mistakes and completion',
    (tester) async {
      final h = _MicrophoneHarness(kind: ComponentKind.rhythmLock)
        ..native.permission = SensorPermission.granted;
      await h.open(tester);
      addTearDown(() => h.close(tester));
      final button = find.byKey(const ValueKey('recalibrate-microphone'));
      expect(tester.widget<IconButton>(button).onPressed, isNull);
      await h.sound(tester, quiet: true);
      expect(find.text('Keep quiet · 2.0s'), findsOneWidget);
      for (var i = 0; i < 10; i++) {
        await h.sound(tester, quiet: true);
      }
      expect(find.text('Keep quiet · 1.5s'), findsOneWidget);
      await captureSensorGame(tester, 'microphone-status-calibration');
      for (var i = 0; i < 30; i++) {
        await h.sound(tester, quiet: true);
      }
      expect(find.text('2 beats · 0.5s apart'), findsOneWidget);
      expect(tester.widget<IconButton>(button).onPressed, isNotNull);
      await h.sound(tester);
      expect(find.text('1/2 beats · keep pace'), findsOneWidget);
      await captureSensorGame(tester, 'microphone-status-first-beat');
      for (var i = 0; i < 4; i++) {
        await h.sound(tester, quiet: true);
      }
      await h.sound(tester);
      expect(find.text('Too fast · slow down'), findsOneWidget);
      await captureSensorGame(tester, 'microphone-status-too-fast');
      for (var i = 0; i < 15; i++) {
        await h.sound(tester, quiet: true);
      }
      expect(find.text('Timed out · try again'), findsOneWidget);
      await h.sound(tester);
      expect(find.text('1/2 beats · keep pace'), findsOneWidget);
      for (var i = 0; i < 9; i++) {
        await h.sound(tester, quiet: true);
      }
      await h.sound(tester);
      expect(find.text('Rhythm complete'), findsOneWidget);
      expect(button, findsNothing);
      expect(h.game.simulation.mechanisms!.view('door').active, isTrue);
      await captureSensorGame(tester, 'microphone-status-complete');
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'recalibrate clears the attempt and serializes capture without pausing',
    (tester) async {
      final h = _MicrophoneHarness(kind: ComponentKind.rhythmLock)
        ..native.permission = SensorPermission.granted;
      await h.open(tester);
      addTearDown(() => h.close(tester));
      for (var i = 0; i < 41; i++) {
        await h.sound(tester, quiet: true);
      }
      await h.sound(tester);
      expect(find.text('1/2 beats · keep pace'), findsOneWidget);
      final before = h.game.simulation.player;
      final old = h.recorder;
      old.disposeGate = Completer<void>();
      final button = find.byKey(const ValueKey('recalibrate-microphone'));
      await tester.tap(button);
      await h.flush(tester);
      expect(tester.widget<IconButton>(button).onPressed, isNull);
      await tester.tap(button);
      await h.sound(tester); // Late PCM from the old owner cannot count.
      expect(h.native.starts, 1);
      expect(h.game.simulation.mechanisms!.view('bellows').beats, 0);
      expect(h.game.simulation.paused, isFalse);
      expect(h.game.simulation.player.x, before.x);
      expect(h.game.simulation.player.y, before.y);
      old.disposeGate!.complete();
      await h.flush(tester);
      expect(h.native.starts, 2);
      expect(h.native.requests, 0);
      expect(h.recorder, isNot(same(old)));
      await h.sound(tester, quiet: true);
      expect(find.text('Keep quiet · 2.0s'), findsOneWidget);
      for (var i = 0; i < 40; i++) {
        await h.sound(tester, quiet: true);
      }
      await h.sound(tester);
      expect(h.game.simulation.mechanisms!.view('bellows').active, isFalse);
      expect(find.text('1/2 beats · keep pace'), findsOneWidget);
      for (var i = 0; i < 9; i++) {
        await h.sound(tester, quiet: true);
      }
      await h.sound(tester);
      expect(find.text('Rhythm complete'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'leaving gameplay during recalibration cancels its pending restart',
    (tester) async {
      final h = _MicrophoneHarness()
        ..native.permission = SensorPermission.granted;
      await h.open(tester);
      addTearDown(() => h.close(tester));
      for (var i = 0; i < 41; i++) {
        await h.sound(tester, quiet: true);
      }
      final old = h.recorder;
      old.disposeGate = Completer<void>();
      await tester.tap(find.byKey(const ValueKey('recalibrate-microphone')));
      await h.flush(tester);
      await tester.pumpWidget(const SizedBox.shrink());
      old.disposeGate!.complete();
      await h.flush(tester);
      expect(h.native.starts, 1);
      expect(h.recorders.length, 1);
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets(
    'bad audio and a stopped stream never masquerade as rhythm errors',
    (tester) async {
      final h = _MicrophoneHarness(kind: ComponentKind.rhythmLock)
        ..native.permission = SensorPermission.granted;
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await h.sound(tester);
      expect(find.text('Too noisy · find quiet'), findsOneWidget);
      await h.sound(tester, quiet: true);
      expect(find.text('Keep quiet · 2.0s'), findsOneWidget);
      for (var i = 0; i < 10; i++) {
        await h.sound(tester, quiet: true);
      }
      expect(find.text('Keep quiet · 1.5s'), findsOneWidget);
      h.native.time += 200000;
      await tester.pump(const Duration(milliseconds: 200));
      await h.flush(tester);
      expect(
        find.text('Keep quiet · 1.5s'),
        findsOneWidget,
        reason: 'No sampled data means no countdown progress.',
      );
      h.native.time += 1000000;
      await tester.pump(const Duration(milliseconds: 50));
      await h.flush(tester);
      expect(find.text('No audio · tap to retry'), findsOneWidget);
      expect(find.text('Timed out · try again'), findsNothing);
      await tester.tap(find.byKey(const ValueKey('recalibrate-microphone')));
      await h.flush(tester);
      await h.sound(tester, quiet: true);
      h.recorder.states.add(RecordState.pause);
      await h.flush(tester);
      await tester.pump(const Duration(milliseconds: 50));
      await h.flush(tester);
      expect(find.text('Microphone paused · tap to retry'), findsOneWidget);
      expect(find.text('Too fast · slow down'), findsNothing);
      expect(h.native.requests, 0);
    },
  );

  testWidgets(
    'recalibration retains a completed mechanism and visited checkpoint',
    (tester) async {
      final h = _MicrophoneHarness(
        kind: ComponentKind.rhythmLock,
        previousProgress: true,
      )..native.permission = SensorPermission.granted;
      await h.open(tester);
      addTearDown(() => h.close(tester));
      final sim = h.game.simulation;
      for (var i = 0; i < 40; i++) {
        sim.step(const PlayerInputFrame(horizontal: 1));
      }
      for (var i = 0; i < 20; i++) {
        sim.step(PlayerInputFrame.idle);
      }
      // Finish an earlier non-microphone mechanism using the real simulation.
      for (var i = 0; i < 12; i++) {
        sim.step(
          PlayerInputFrame.idle,
          worldInput: WorldInputFrame(
            {
              ChannelSource.relativeRotation: WorldSample(
                value: 0,
                tick: sim.ticks + 1,
                origin: WorldInputOrigin.synthetic,
              ),
            },
            targets: const {ChannelSource.relativeRotation: 'previous-wheel'},
          ),
        );
      }
      expect(sim.mechanisms!.view('previous-wheel').active, isTrue);
      expect(sim.isCheckpointVisited(0), isTrue);
      final attempts = sim.attempts;
      for (var i = 0; i < 41; i++) {
        await h.sound(tester, quiet: true);
      }
      await h.sound(tester);
      await tester.tap(find.byKey(const ValueKey('recalibrate-microphone')));
      await h.flush(tester);
      await h.sound(tester, quiet: true);
      expect(sim.mechanisms!.view('bellows').beats, 0);
      expect(sim.mechanisms!.view('previous-wheel').active, isTrue);
      expect(sim.isCheckpointVisited(0), isTrue);
      expect(sim.attempts, attempts);
      expect(sim.deaths, 0);
    },
  );

  for (final (size, scale) in [
    (const Size(568, 320), 1.0),
    (const Size(568, 320), 1.8),
    (const Size(844, 390), 1.8),
  ]) {
    testWidgets('microphone hint fits $size at text scale $scale', (
      tester,
    ) async {
      final h = _MicrophoneHarness(kind: ComponentKind.rhythmLock)
        ..native.permission = SensorPermission.granted;
      await h.open(tester, size: size, textScale: scale);
      addTearDown(() => h.close(tester));
      for (var i = 0; i < 41; i++) {
        await h.sound(tester, quiet: true);
      }
      expect(find.text('2 beats · 0.5s apart'), findsOneWidget);
      final hint = tester.getRect(
        find.byKey(const ValueKey('sensor-gameplay-hint')),
      );
      final button = tester.getRect(
        find.byKey(const ValueKey('recalibrate-microphone')),
      );
      final jump = tester.getRect(controlSemantics('JUMP'));
      expect(hint.left, greaterThanOrEqualTo(0));
      expect(hint.right, lessThanOrEqualTo(size.width));
      expect(hint.bottom, lessThan(jump.top));
      expect(button.height, greaterThanOrEqualTo(48));
      expect(tester.takeException(), isNull);
      await captureSensorGame(
        tester,
        'microphone-layout-${size.width.toInt()}-$scale',
      );
    });
  }
}

class _MicrophoneHarness {
  _MicrophoneHarness({
    this.latch = true,
    this.kind = ComponentKind.echoBellows,
    this.previousProgress = false,
  }) {
    native.permission = SensorPermission.required;
  }
  final bool latch;
  final ComponentKind kind;
  final bool previousProgress;
  final native = _MicrophonePlatform();
  final recorders = <_Recorder>[_Recorder()];
  _Recorder get recorder => recorders.last;
  final audio = AudioProbe();
  late LevelGame game;

  Future<void> open(
    WidgetTester tester, {
    Size size = const Size(844, 390),
    double textScale = 1,
  }) async {
    tester.view.physicalSize = size;
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final worldAction =
        kind == ComponentKind.headlamp || kind == ComponentKind.lightSwarm;
    final room = V2Room()
      ..add(
        kind,
        'bellows',
        kind == ComponentKind.headlamp ? 0 : 12,
        kind == ComponentKind.headlamp ? 0 : 14,
        parameters: {
          if (!worldAction) 'latch': latch,
          if (kind == ComponentKind.echoBellows) ...{
            'threshold': 120,
            'chargeMs': 250,
          },
          if (kind == ComponentKind.rhythmLock) ...{
            'beats': 2,
            'intervalMs': 500,
            'toleranceMs': 200,
          },
        },
      );
    if (!worldAction) {
      room.add(ComponentKind.gate, 'door', 22, 14);
      room.link('bellows', 'active', 'door', 'open');
    }
    if (previousProgress) {
      room.add(
        ComponentKind.prismWheel,
        'previous-wheel',
        26,
        14,
        parameters: {'dwellMs': 100, 'latch': true},
      );
      room.add(ComponentKind.checkpoint, 'saved-checkpoint', 3, 16);
    }
    await tester.pumpWidget(
      MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context)
              .copyWith(textScaler: TextScaler.linear(textScale)),
          child: sensorCaptureBuilder(context, child),
        ),
        home: LevelScreen.v2(
          document: room.level,
          audio: audio,
          sensorDevice: () => MediaSensorDevice(
            native: _NativeBoundary(native),
            recorderFactory: () {
              if (recorder.disposed) recorders.add(_Recorder());
              return recorder;
            },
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
    expect(
      game.simulation.nearbyStations,
      worldAction ? isEmpty : contains('bellows'),
    );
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
    for (final recorder in recorders) {
      await recorder.close();
    }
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
