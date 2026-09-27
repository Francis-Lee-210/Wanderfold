import 'dart:async';
import 'dart:ui' show ViewFocusDirection, ViewFocusEvent, ViewFocusState;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/level_menu.dart';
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

void expectSingleMenu(String title) {
  expect(find.byType(LevelMenuPanel), findsOneWidget);
  expect(find.byType(AlertDialog), findsNothing);
  final panel = find.byType(LevelMenuPanel);
  for (final heading in [
    'Take a breath',
    'Restart options',
    'Leave this level?',
    'Leave without saving?',
    'Stage guide',
  ]) {
    final text = find.descendant(of: panel, matching: find.text(heading));
    // Restart options can also be a button on the pause page.
    if ((heading == 'Restart options' || heading == 'Stage guide') &&
        title == 'Take a breath') {
      continue;
    }
    expect(text, heading == title ? findsOneWidget : findsNothing);
  }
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
      expectSingleMenu('Restart options');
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
      expectSingleMenu('Restart options');
      await tester.tap(find.text('Keep playing'));
      await settleDialog(tester);
      expect(sim.paused, isFalse);
      expect(sim.player.x, position);
      expect(sim.hasCheckpoint, isTrue);
      expect(sim.attempts, 1);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyR);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyR);
      await settleDialog(tester);
      expectSingleMenu('Restart options');
      expect(sim.attempts, 1);
      await tester.tap(find.text('Keep playing'));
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
        find.widgetWithText(OutlinedButton, 'Restart options'),
      );
      await tester.tap(find.widgetWithText(OutlinedButton, 'Restart options'));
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
      await tester.tap(find.text('Back to pause'));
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
          await tester.pump();
          await tester.tap(find.text('Back to pause'));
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
      expectSingleMenu('Leave this level?');
      await captureSensorGame(tester, 'checkpoint-exit-confirmation');
      await tester.tap(find.text('Keep playing'));
      await settleDialog(tester);
      expect(h.game.simulation.player.x, position);
      expect(h.game.simulation.hasCheckpoint, isTrue);
      expect(h.game.simulation.paused, isFalse);
      await tester.binding.handlePopRoute();
      await settleDialog(tester);
      expectSingleMenu('Leave this level?');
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
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.binding.handlePopRoute();
      expectSingleMenu('Restart options');
      tester
          .widget<IconButton>(
            find.byWidgetPredicate(
              (widget) =>
                  widget is IconButton && widget.tooltip == 'Restart options',
            ),
          )
          .onPressed!();
      await tester.pump();
      expectSingleMenu('Restart options');
      expect(find.text('Restoring level…'), findsOneWidget);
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
      expect(find.textContaining('Could not stop audio'), findsOneWidget);
      expectSingleMenu('Restart options');
      h.audio.failStop = false;
      await confirmFullRestart(tester);
      expect(h.game.simulation.hasCheckpoint, isFalse);
      expect(h.game.simulation.paused, isFalse);
    },
  );

  testWidgets('pause submenus replace the panel and Back returns to pause', (
    tester,
  ) async {
    final h = _Harness();
    await h.open(tester, withGuide: true);
    addTearDown(() => h.close(tester));
    h.reachCheckpoint();
    await tester.tap(find.byTooltip('Pause level'));
    await tester.pump();
    expectSingleMenu('Take a breath');
    await settleDialog(tester);
    await tester.pump(const Duration(milliseconds: 200));
    await captureSensorGame(tester, 'pause-menu');
    await tester.tap(find.widgetWithText(OutlinedButton, 'Restart options'));
    await tester.pump();
    expectSingleMenu('Restart options');
    await tester.binding.handlePopRoute();
    await tester.pump();
    expectSingleMenu('Take a breath');
    expect(h.game.simulation.paused, isTrue);
    await tester.ensureVisible(find.text('Stage guide'));
    await tester.tap(find.text('Stage guide'));
    await tester.pump();
    expectSingleMenu('Stage guide');
    final ticks = h.game.simulation.ticks;
    h.game.update(1);
    expect(h.game.simulation.ticks, ticks);
    await settleDialog(tester);
    await tester.pump(const Duration(milliseconds: 200));
    await captureSensorGame(tester, 'stage-guide-in-game');
    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pump();
    expectSingleMenu('Take a breath');
    expect(h.game.simulation.paused, isTrue);
    await tester.ensureVisible(find.text('Return home'));
    await tester.tap(find.text('Return home'));
    await tester.pump();
    expectSingleMenu('Leave this level?');
    await tester.tap(find.text('Back to pause'));
    await tester.pump();
    expectSingleMenu('Take a breath');
    expect(h.game.simulation.paused, isTrue);
    await tester.tap(find.text('Continue'));
    await tester.pump();
    expect(find.byType(LevelMenuPanel), findsNothing);
    expect(h.game.simulation.paused, isFalse);
  });

  testWidgets(
    'Escape cancels an active-game submenu; outside taps cannot resume',
    (tester) async {
      final h = _Harness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      h.reachCheckpoint();
      await tester.tap(find.byTooltip('Restart options'));
      await tester.pump();
      final attempts = h.game.simulation.attempts;
      await tester.tapAt(const Offset(20, 200));
      await tester.pump();
      expectSingleMenu('Restart options');
      expect(h.game.simulation.paused, isTrue);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pump();
      expect(find.byType(LevelMenuPanel), findsNothing);
      expect(h.game.simulation.paused, isFalse);
      expect(h.game.simulation.attempts, attempts);
      await tester.tap(find.byTooltip('Exit level'));
      await tester.pump();
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();
      await tester.binding.handlePopRoute();
      await tester.pump();
      expectSingleMenu('Take a breath');
      expect(h.game.simulation.paused, isTrue);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('lost window focus requires Continue after a menu cancellation', (
    tester,
  ) async {
    final h = _Harness();
    await h.open(tester);
    addTearDown(() => h.close(tester));
    await tester.tap(find.byTooltip('Restart options'));
    await tester.pump();
    for (final state in [ViewFocusState.unfocused, ViewFocusState.focused]) {
      tester.binding.handleViewFocusChanged(
        ViewFocusEvent(
          viewId: tester.view.viewId,
          state: state,
          direction: ViewFocusDirection.forward,
        ),
      );
    }
    await tester.pump();
    expect(find.text('Back to pause'), findsOneWidget);
    await tester.tap(find.text('Back to pause'));
    await tester.pump();
    expectSingleMenu('Take a breath');
    expect(h.game.simulation.paused, isTrue);
    await tester.tap(find.text('Continue'));
    await tester.pump();
    expect(h.game.simulation.paused, isFalse);
  });

  for (final scale in [1.0, 1.8]) {
    testWidgets(
      'small landscape recovery choices remain reachable at text scale $scale',
      (tester) async {
        final h = _Harness();
        await h.open(
          tester,
          size: const Size(568, 320),
          scale: scale,
          withGuide: true,
        );
        addTearDown(() => h.close(tester));
        h.reachCheckpoint();
        await tester.tap(find.byTooltip('Pause level'));
        await tester.pump();
        await settleDialog(tester);
        await tester.pump(const Duration(milliseconds: 200));
        await captureSensorGame(tester, 'pause-menu-small-$scale');
        await tester.ensureVisible(find.text('Stage guide'));
        await tester.tap(find.text('Stage guide'));
        await tester.pump();
        expectSingleMenu('Stage guide');
        await settleDialog(tester);
        await tester.pump(const Duration(milliseconds: 200));
        await captureSensorGame(tester, 'stage-guide-small-$scale');
        await tester.ensureVisible(find.textContaining('Reach the checkpoint'));
        expect(find.text('Back to pause').hitTestable(), findsOneWidget);
        await tester.tap(find.text('Back to pause'));
        await tester.pump();
        expectSingleMenu('Take a breath');
        expect(h.game.simulation.paused, isTrue);
        await tester.ensureVisible(find.text('Continue'));
        await tester.tap(find.text('Continue'));
        await tester.pump();
        await tester.tap(find.byTooltip('Restart options'));
        await settleDialog(tester);
        await tester.ensureVisible(find.text('Return to checkpoint'));
        expect(find.text('Return to checkpoint').hitTestable(), findsOneWidget);
        await tester.ensureVisible(find.text('Restart entire level'));
        expect(find.text('Restart entire level').hitTestable(), findsOneWidget);
        expect(find.text('Keep playing').hitTestable(), findsOneWidget);
        await tester.pump(const Duration(milliseconds: 200));
        await captureSensorGame(tester, 'checkpoint-recovery-small-$scale');
        await tester.tap(find.text('Keep playing'));
        await settleDialog(tester);
        await tester.tap(find.byTooltip('Exit level'));
        await settleDialog(tester);
        expect(find.text('Keep playing').hitTestable(), findsOneWidget);
        await tester.ensureVisible(find.text('Leave level'));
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
    bool withGuide = false,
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
            instructions: withGuide
                ? const [
                    'Walk to the next gold mark and pause before using a mechanism.',
                    'Hold the phone steadily while the sensor prepares. The status hint tells you what to do next.',
                    'Reach the checkpoint to preserve your progress, then continue towards the exit.',
                  ]
                : const [],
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
