import 'dart:async';

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/level_recovery_dialog.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../sensors/media_sensor_device_test.dart' show FixtureNative;
import '../support/game_audio.dart';
import '../support/level_recovery.dart';
import '../support/sensor_capture.dart';
import '../support/v2_room.dart';

Future<void> settleDialog(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 300));
  await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  await tester.pump();
  await tester.pump();
}

void main() {
  setUpAll(loadSensorCaptureFonts);

  testWidgets(
    'HUD and keyboard restart need a choice; cancel keeps the current world',
    (tester) async {
      final h = _Harness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      h.reachCheckpoint();
      final sim = h.game.simulation;
      final position = sim.player.x;
      await tester.tap(find.byTooltip('Restart options'));
      await settleDialog(tester);
      expect(find.byType(LevelRecoveryDialog), findsOneWidget);
      final ticks = sim.ticks;
      h.game.update(1);
      expect(sim.ticks, ticks);
      expect(sim.player.x, position);
      expect(sim.mechanisms!.view('gate').active, isFalse);
      expect(sim.attempts, 1);
      // Even a duplicate callback cannot open a second dialog.
      tester
          .widget<IconButton>(
            find.byWidgetPredicate(
              (widget) =>
                  widget is IconButton && widget.tooltip == 'Restart options',
            ),
          )
          .onPressed!();
      await tester.pump();
      expect(find.byType(LevelRecoveryDialog), findsOneWidget);
      await tester.tap(find.text('Cancel'));
      await settleDialog(tester);
      expect(sim.paused, isFalse);
      expect(sim.player.x, position);
      expect(sim.hasCheckpoint, isTrue);
      expect(sim.attempts, 1);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyR);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyR);
      await settleDialog(tester);
      expect(find.byType(LevelRecoveryDialog), findsOneWidget);
      expect(sim.attempts, 1);
      await tester.tap(find.text('Cancel'));
      await settleDialog(tester);
      expect(h.game.inputProvider().horizontal, 0);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'checkpoint return restores saved mechanisms and counts one attempt',
    (tester) async {
      final h = _Harness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      h.reachCheckpoint();
      await tester.tap(find.byTooltip('Restart options'));
      await settleDialog(tester);
      await captureSensorGame(tester, 'checkpoint-recovery-options');
      await tester.ensureVisible(find.text('Return to checkpoint'));
      await tester.tap(find.text('Return to checkpoint'));
      await settleDialog(tester);
      final sim = h.game.simulation;
      expect(sim.player.x, 176);
      expect(sim.isCheckpointVisited(0), isTrue);
      expect(sim.mechanisms!.view('gate').active, isTrue);
      expect(sim.attempts, 2);
      expect(sim.deaths, 0);
      expect(sim.paused, isFalse);
      expect(h.game.inputProvider().horizontal, 0);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'full restart requires its explicit action and clears only this run',
    (tester) async {
      final h = _Harness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      h.reachCheckpoint();
      await tester.tap(find.byTooltip('Restart options'));
      await settleDialog(tester);
      expect(h.game.simulation.hasCheckpoint, isTrue);
      await confirmFullRestart(tester);
      final sim = h.game.simulation;
      expect(sim.player.x, 80);
      expect(sim.hasCheckpoint, isFalse);
      expect(sim.mechanisms!.view('gate').active, isFalse);
      expect(sim.attempts, 2);
      expect(sim.paused, isFalse);
    },
  );

  testWidgets(
    'no-checkpoint choice is disabled and cancelling from Pause stays paused',
    (tester) async {
      final h = _Harness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await tester.tap(find.byTooltip('Pause level'));
      await tester.pump();
      await tester.ensureVisible(
        find.widgetWithText(TextButton, 'Restart options'),
      );
      await tester.tap(find.widgetWithText(TextButton, 'Restart options'));
      await settleDialog(tester);
      expect(find.text('No checkpoint reached yet.'), findsOneWidget);
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Return to checkpoint'),
            )
            .onPressed,
        isNull,
      );
      await tester.tap(find.text('Cancel'));
      await settleDialog(tester);
      expect(h.game.simulation.paused, isTrue);
      expect(h.game.simulation.attempts, 1);
    },
  );

  for (final confirm in [false, true]) {
    testWidgets(
      'background during restart dialog keeps the game paused (confirm=$confirm)',
      (tester) async {
        final h = _Harness();
        await h.open(tester);
        addTearDown(() => h.close(tester));
        h.reachCheckpoint();
        await tester.tap(find.byTooltip('Restart options'));
        await settleDialog(tester);
        tester.binding.handleAppLifecycleStateChanged(
          AppLifecycleState.inactive,
        );
        tester.binding.handleAppLifecycleStateChanged(
          AppLifecycleState.resumed,
        );
        if (confirm) {
          await confirmFullRestart(tester);
        } else {
          await tester.tap(find.text('Cancel'));
          await settleDialog(tester);
        }
        expect(h.game.simulation.paused, isTrue);
        expect(h.game.simulation.attempts, confirm ? 2 : 1);
        await tester.ensureVisible(find.text('Continue'));
        await tester.tap(find.text('Continue'));
        await tester.pump();
        expect(h.game.simulation.paused, isFalse);
      },
    );
  }

  testWidgets(
    'exit and system Back protect unfinished progress with confirmation',
    (tester) async {
      final h = _Harness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      h.reachCheckpoint();
      final position = h.game.simulation.player.x;
      await tester.tap(find.byTooltip('Exit level'));
      await settleDialog(tester);
      expect(find.byType(LeaveLevelDialog), findsOneWidget);
      await captureSensorGame(tester, 'checkpoint-exit-confirmation');
      await tester.tap(find.text('Keep playing'));
      await settleDialog(tester);
      expect(h.game.simulation.player.x, position);
      expect(h.game.simulation.hasCheckpoint, isTrue);
      expect(h.game.simulation.paused, isFalse);
      await tester.binding.handlePopRoute();
      await settleDialog(tester);
      expect(find.byType(LeaveLevelDialog), findsOneWidget);
      await confirmLeaveLevel(tester);
      await settleDialog(tester);
      expect(find.byType(LevelScreen), findsNothing);
      expect(find.text('Home fixture'), findsOneWidget);
    },
  );

  testWidgets(
    'restoration waits for sensor shutdown and ignores repeated actions',
    (tester) async {
      final h = _Harness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      h.reachCheckpoint();
      final device = h.devices.last;
      expect(device.starts, greaterThan(0));
      final closing = Completer<void>();
      device.stopGate = closing;
      await tester.tap(find.byTooltip('Restart options'));
      await settleDialog(tester);
      await tester.ensureVisible(find.text('Return to checkpoint'));
      await tester.tap(find.text('Return to checkpoint'));
      await settleDialog(tester);
      expect(h.game.simulation.attempts, 1);
      expect(h.game.simulation.paused, isTrue);
      tester
          .widget<IconButton>(
            find.byWidgetPredicate(
              (widget) =>
                  widget is IconButton && widget.tooltip == 'Restart options',
            ),
          )
          .onPressed!();
      await tester.pump();
      expect(find.byType(LevelRecoveryDialog), findsNothing);
      closing.complete();
      await tester.runAsync(() => Future<void>.delayed(Duration.zero));
      await settleDialog(tester);
      expect(h.game.simulation.attempts, 2);
      expect(h.game.simulation.mechanisms!.view('gate').active, isTrue);
    },
  );

  testWidgets(
    'audio stop failure leaves the current world paused and recoverable',
    (tester) async {
      final h = _Harness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      h.reachCheckpoint();
      h.audio.failStop = true;
      await tester.tap(find.byTooltip('Restart options'));
      await confirmFullRestart(tester);
      expect(h.game.simulation.attempts, 1);
      expect(h.game.simulation.hasCheckpoint, isTrue);
      expect(h.game.simulation.paused, isTrue);
      expect(find.textContaining('Game audio could not stop'), findsOneWidget);
    },
  );

  for (final scale in [1.0, 1.8]) {
    testWidgets(
      'small landscape recovery choices remain reachable at text scale $scale',
      (tester) async {
        final h = _Harness();
        await h.open(tester, size: const Size(568, 320), scale: scale);
        addTearDown(() => h.close(tester));
        h.reachCheckpoint();
        await tester.tap(find.byTooltip('Restart options'));
        await settleDialog(tester);
        await tester.ensureVisible(find.text('Return to checkpoint'));
        expect(find.text('Return to checkpoint').hitTestable(), findsOneWidget);
        await tester.ensureVisible(find.text('Restart entire level'));
        expect(find.text('Restart entire level').hitTestable(), findsOneWidget);
        expect(find.text('Cancel').hitTestable(), findsOneWidget);
        await tester.pump(const Duration(milliseconds: 200));
        await captureSensorGame(tester, 'checkpoint-recovery-small-$scale');
        await tester.tap(find.text('Cancel'));
        await settleDialog(tester);
        await tester.tap(find.byTooltip('Exit level'));
        await settleDialog(tester);
        expect(find.text('Keep playing').hitTestable(), findsOneWidget);
        expect(find.text('Leave level').hitTestable(), findsOneWidget);
        await captureSensorGame(tester, 'checkpoint-exit-small-$scale');
        await tester.tap(find.text('Keep playing'));
        await settleDialog(tester);
        expect(h.game.simulation.hasCheckpoint, isTrue);
        expect(tester.takeException(), isNull);
      },
    );
  }
}

class _Harness {
  final audio = AudioProbe();
  final devices = <_Device>[];
  final navigator = GlobalKey<NavigatorState>();
  late LevelGame game;

  Future<void> open(
    WidgetTester tester, {
    Size size = const Size(844, 390),
    double scale = 1,
  }) async {
    tester.view.physicalSize = size;
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final room = V2Room()
      ..add(ComponentKind.checkpoint, 'rest', 5, 16)
      ..add(
        ComponentKind.resonanceSwitch,
        'switch',
        10,
        13,
        parameters: {'cooldownMs': 100},
      )
      ..add(ComponentKind.gate, 'gate', 20, 14)
      ..link('switch', 'pulse', 'gate', 'toggle');
    await tester.pumpWidget(
      MaterialApp(
        navigatorKey: navigator,
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context)
              .copyWith(textScaler: TextScaler.linear(scale)),
          child: sensorCaptureBuilder(context, child),
        ),
        home: const Scaffold(body: Text('Home fixture')),
      ),
    );
    unawaited(
      navigator.currentState!.push<void>(
        MaterialPageRoute(
          builder: (_) => LevelScreen.v2(
            document: room.level,
            audio: audio,
            sensorDevice: () {
              final device = _Device();
              devices.add(device);
              return device;
            },
            sensorClockUs: () => 0,
          ),
        ),
      ),
    );
    await settleDialog(tester);
    game = tester
        .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
        .game!;
    game.update(1 / 60);
    await tester.pump();
    await tester.runAsync(() => Future<void>.delayed(Duration.zero));
    await tester.pump();
  }

  void reachCheckpoint() {
    final sim = game.simulation;
    void pulse(int sequence) => sim.step(
      PlayerInputFrame.idle,
      worldInput: WorldInputFrame({
        ChannelSource.motionPulse: WorldSample(
          value: 1,
          tick: sim.ticks + 1,
          sequence: sequence,
          origin: WorldInputOrigin.synthetic,
        ),
      }),
    );
    pulse(1);
    for (var i = 0; i < 180 && sim.player.x < 230; i++) {
      sim.step(const PlayerInputFrame(horizontal: 1));
    }
    for (var i = 0; i < 40; i++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.hasCheckpoint, isTrue);
    pulse(2);
    expect(sim.mechanisms!.view('gate').active, isFalse);
  }

  Future<void> close(WidgetTester tester) async {
    for (final device in devices) {
      final gate = device.stopGate;
      if (gate != null && !gate.isCompleted) gate.complete();
    }
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump();
    await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  }
}

class _Device extends FixtureNative {
  Completer<void>? stopGate;
  @override
  Future<void> stop() async {
    await stopGate?.future;
  }
}
