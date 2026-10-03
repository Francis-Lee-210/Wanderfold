import '../support/story_storage.dart';

import 'dart:async';
import 'dart:io';

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_page.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/level_menu.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';

import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;

import '../support/level_recovery.dart';
import '../support/sensor_capture.dart';
import '../support/v2_room.dart';
import 'campaign_test.dart' show MemoryCampaignStorage, CampaignFileBundle;
import 'campaign_widget_test.dart'
    show routeFrames, keyboardWalk, keyboardJump, tapText;
import 'checkpoint_resume_test.dart' show checkpointStage;

Future<void> _captureCheckpointNotice(WidgetTester tester, String name) async {
  if (Platform.environment['SWAYBOUND_SENSOR_CAPTURE'] == null) return;
  await tester.pump(const Duration(milliseconds: 150));
  await captureSensorGame(tester, '$name-fade-in');
  await tester.pump(const Duration(milliseconds: 150));
  await captureSensorGame(tester, name);
  await tester.pump(const Duration(milliseconds: 2400));
  await tester.pump(const Duration(milliseconds: 150));
  await captureSensorGame(tester, '$name-fade-out');
  await tester.pump(const Duration(milliseconds: 150));
  await captureSensorGame(tester, '$name-hidden');
}

class _Harness {
  _Harness({OfficialLevel? official, CampaignLibrary? officialLibrary}) {
    final room = V2Room()..add(ComponentKind.checkpoint, 'checkpoint', 5, 16);
    level = official ?? checkpointStage(room);
    library =
        officialLibrary ??
        CampaignLibrary(chapters: {1: 'Journey'}, levels: [level]);
    controller = createController();
  }
  final storage = MemoryCampaignStorage();
  final prefs = PreferencesController(
    storage: () async =>
        MemoryPreferencesStorage()
          ..value = const PlayerPreferences(music: false, soundEffects: false),
  );
  late final OfficialLevel level;
  late final CampaignLibrary library;
  late CampaignController controller;
  late LevelGame game;
  CampaignController createController() => CampaignController(
    // These stage regressions predate CGs; story entry has its own coverage.
    storyStorage: () async => MemoryStoryStorage.handled(),
    library: () async => library,
    storage: () async => storage,
  );

  Future<void> menu(WidgetTester tester, {double scale = 1}) async {
    await controller.load();
    await prefs.load();
    await tester.pumpWidget(
      MaterialApp(
        builder: (context, child) => PreferencesScope(
          controller: prefs,
          child: MediaQuery(
            data: MediaQuery.of(context)
                .copyWith(textScaler: TextScaler.linear(scale)),
            child: sensorCaptureBuilder(context, child),
          ),
        ),
        home: PreferencesScope(
          controller: prefs,
          child: CampaignPage(controller: controller),
        ),
      ),
    );
    await routeFrames(tester);
  }

  Future<void> start(WidgetTester tester) async {
    await tester.tap(find.byKey(const ValueKey('campaign-start')));
    await routeFrames(tester);
    game = tester
        .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
        .game!;
    await tester.runAsync(() => Future<void>.delayed(Duration.zero));
    await tester.pump();
  }

  Future<void> reach(WidgetTester tester) async {
    await keyboardWalk(tester, game, 230);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowRight);
    game.update(1 / 60);
    await controller.retrySave();
    await tester.pump();
    expect(game.simulation.hasCheckpoint, true);
  }

  Future<void> close(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox.shrink());
    await routeFrames(tester);
    await controller.retrySave();
    controller.dispose();
    prefs.dispose();
  }
}

void main() {
  late CampaignLibrary bundled;
  setUpAll(() async {
    await loadSensorCaptureFonts();
    // This fixture disables playback. Audioplayers still opens its global
    // event stream at construction; native audio itself is tested separately.
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(
          const MethodChannel('xyz.luan/audioplayers.global/events'),
          (_) async => null,
        );
    if (Platform.environment['SWAYBOUND_SENSOR_CAPTURE'] != null) {
      await (FontLoader('Georgia')..addFont(
            File('/System/Library/Fonts/Supplemental/Georgia.ttf')
                .readAsBytes()
                .then(ByteData.sublistView),
          ))
          .load();
    }
    bundled = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
  });
  tearDownAll(() {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(
          const MethodChannel('xyz.luan/audioplayers.global/events'),
          null,
        );
  });
  for (final scale in [1.0, 1.8]) {
    testWidgets(
      'official exit and cold launch resume a paused checkpoint at text scale $scale',
      (tester) async {
        tester.view.physicalSize = scale == 1
            ? const Size(844, 390)
            : const Size(568, 320);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final h = _Harness();
        addTearDown(() => h.close(tester));
        await h.menu(tester, scale: scale);
        await h.start(tester);
        await h.reach(tester);
        expect(h.storage.value.resumes, contains(h.level.id));
        await _captureCheckpointNotice(
          tester,
          'official-checkpoint-saved-$scale',
        );
        await tester.tap(find.byTooltip('Exit level'));
        await routeFrames(tester);
        expect(find.text('Save and leave'), findsOneWidget);
        await captureSensorGame(tester, 'official-checkpoint-exit-$scale');
        await tapText(tester, 'Save and leave');
        expect(find.text('Continue stage'), findsOneWidget);
        await captureSensorGame(tester, 'official-checkpoint-menu-$scale');
        final ticks = h.storage.value.resumes[h.level.id]!.ticks;
        await tester.pumpWidget(const SizedBox.shrink());
        await routeFrames(tester);
        h.controller.dispose();
        h.storage.value = CampaignProgress.decode(h.storage.value.encode());
        h.controller = h.createController();
        await h.menu(tester, scale: scale);
        await h.start(tester);
        expect(h.game.simulation.player.x, 176);
        expect(h.game.simulation.paused, true);
        expect(h.game.simulation.ticks, ticks);
        expect(h.game.simulation.attempts, 2);
        expect(find.text('Restored to your last checkpoint'), findsOneWidget);
        await captureSensorGame(tester, 'official-checkpoint-resumed-$scale');
        await tester.ensureVisible(find.text('Continue'));
        await tester.pump();
        await captureSensorGame(
          tester,
          'official-checkpoint-resumed-actions-$scale',
        );
        await tapText(tester, 'Continue');
        expect(h.game.simulation.paused, false);
        expect(tester.takeException(), isNull);
      },
    );
  }

  testWidgets('failed save keeps the game available and retry permits exit', (
    tester,
  ) async {
    final h = _Harness();
    addTearDown(() => h.close(tester));
    await h.menu(tester);
    await h.start(tester);
    h.storage.failWrite = true;
    await h.reach(tester);
    expect(h.storage.value.resumes, isEmpty);
    await tester.tap(find.byTooltip('Exit level'));
    await routeFrames(tester);
    await tapText(tester, 'Save and leave');
    expect(find.byType(LevelScreen), findsOneWidget);
    expect(h.game.simulation.paused, true);
    expect(find.text('Retry saving checkpoint'), findsOneWidget);
    expect(find.byType(LevelMenuPanel), findsOneWidget);
    expect(find.text('Take a breath'), findsNothing);
    await captureSensorGame(tester, 'leave-menu-save-failed');
    h.storage.failWrite = false;
    await tapText(tester, 'Retry saving checkpoint');
    expect(h.storage.value.resumes, contains(h.level.id));
    expect(find.byType(LevelScreen), findsNothing);
    expect(find.text('Continue stage'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'full restart clears the durable checkpoint and completion clears a later one',
    (tester) async {
      final h = _Harness();
      addTearDown(() => h.close(tester));
      await h.menu(tester);
      await h.start(tester);
      await h.reach(tester);
      await tester.tap(find.byTooltip('Restart options'));
      await routeFrames(tester);
      await confirmFullRestart(tester);
      expect(h.game.simulation.hasCheckpoint, false);
      expect(h.storage.value.resumes, isEmpty);
      await h.reach(tester);
      expect(h.storage.value.resumes, contains(h.level.id));
      await keyboardWalk(tester, h.game, 960);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowRight);
      await h.controller.retrySave();
      expect(h.game.simulation.phase, LevelPhase.completed);
      expect(h.storage.value.resumes, isEmpty);
      expect(h.storage.value.cleared, contains(h.level.id));
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('background flushes statistics and foreground remains paused', (
    tester,
  ) async {
    final h = _Harness();
    addTearDown(() => h.close(tester));
    await h.menu(tester);
    await h.start(tester);
    await h.reach(tester);
    final ticks = h.game.simulation.ticks;
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    await tester.pump();
    await h.controller.retrySave();
    expect(h.storage.value.resumes[h.level.id]!.ticks, ticks);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    expect(h.game.simulation.paused, true);
    expect(h.game.simulation.ticks, ticks);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'starting from the selector requires confirmation and preserves a cancelled checkpoint',
    (tester) async {
      final h = _Harness();
      addTearDown(() => h.close(tester));
      await h.menu(tester);
      await h.start(tester);
      await h.reach(tester);
      await tester.tap(find.byTooltip('Exit level'));
      await routeFrames(tester);
      await tapText(tester, 'Save and leave');
      await tester.tap(find.byTooltip('Start from beginning'));
      await routeFrames(tester);
      await captureSensorGame(tester, 'restart-saved-stage-menu');
      await tapText(tester, 'Cancel');
      expect(h.storage.value.resumes, contains(h.level.id));
      await tester.tap(find.byTooltip('Start from beginning'));
      await routeFrames(tester);
      await tapText(tester, 'Start from beginning');
      expect(h.storage.value.resumes, isEmpty);
      expect(find.byType(LevelScreen), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets(
    'confirmed unsaved exit is available after persistent disk failure',
    (tester) async {
      final h = _Harness();
      addTearDown(() => h.close(tester));
      await h.menu(tester);
      await h.start(tester);
      h.storage.failWrite = true;
      await h.reach(tester);
      await tester.tap(find.byTooltip('Exit level'));
      await routeFrames(tester);
      await tapText(tester, 'Save and leave');
      await tapText(tester, 'Leave without saving');
      expect(find.text('Leave without saving?'), findsOneWidget);
      await captureSensorGame(tester, 'leave-unsaved-menu');
      await tapText(tester, 'Back');
      expect(find.byType(LevelScreen), findsOneWidget);
      expect(find.text('Leave this level?'), findsOneWidget);
      expect(find.text('Take a breath'), findsNothing);
      await tapText(tester, 'Leave without saving');
      final confirm = find.descendant(
        of: find.byType(LevelMenuPanel),
        matching: find.text('Leave without saving'),
      );
      await tester.tap(confirm);
      await routeFrames(tester);
      expect(find.byType(LevelScreen), findsNothing);
      expect(h.storage.value.resumes, isEmpty);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'save and leave waits for disk and repeated taps do not start another writer',
    (tester) async {
      tester.view.physicalSize = const Size(568, 320);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final h = _Harness();
      addTearDown(() => h.close(tester));
      await h.menu(tester, scale: 1.8);
      await h.start(tester);
      await h.reach(tester);
      h.storage.gate = Completer<void>();
      await tester.tap(find.byTooltip('Exit level'));
      await routeFrames(tester);
      await tapText(tester, 'Save and leave');
      expect(find.byType(LevelScreen), findsOneWidget);
      expect(find.byType(LevelMenuPanel), findsOneWidget);
      expect(find.text('Leave this level?'), findsOneWidget);
      expect(find.text('Take a breath'), findsNothing);
      expect(find.text('Saving…').hitTestable(), findsOneWidget);
      await tester.ensureVisible(find.text('Save and leave'));
      await tester.pump();
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Save and leave'),
            )
            .onPressed,
        isNull,
      );
      await captureSensorGame(tester, 'leave-menu-saving-large-text');
      await tester.tap(find.text('Save and leave'));
      await tester.binding.handlePopRoute();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pump();
      expect(find.text('Leave this level?'), findsOneWidget);
      expect(find.byType(AlertDialog), findsNothing);
      expect(h.storage.peak, 1);
      h.storage.gate!.complete();
      await h.controller.retrySave();
      await routeFrames(tester);
      expect(find.byType(LevelScreen), findsNothing);
    },
  );
  testWidgets('automatic checkpoint saving never prevents an immediate pause', (
    tester,
  ) async {
    final room = V2Room()
      ..add(ComponentKind.checkpoint, 'first', 5, 16)
      ..add(ComponentKind.checkpoint, 'second', 10, 16);
    final h = _Harness(official: checkpointStage(room));
    addTearDown(() => h.close(tester));
    await h.menu(tester);
    await h.start(tester);
    await h.reach(tester);
    final gate = Completer<void>();
    h.storage.gate = gate;
    addTearDown(() {
      if (!gate.isCompleted) gate.complete();
    });
    await keyboardWalk(tester, h.game, 390);
    expect(h.game.simulation.isCheckpointVisited(1), isTrue);
    expect(h.storage.active, greaterThan(0));
    await tester.tap(find.byTooltip('Pause level'));
    await tester.pump();
    expect(h.game.simulation.paused, isTrue);
    expect(find.text('Take a breath'), findsOneWidget);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowRight);
    gate.complete();
    await h.controller.retrySave();
    await tester.pump();
    expect(h.game.simulation.paused, isTrue);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'a failed full restart stays in its menu and retries without losing progress',
    (tester) async {
      final h = _Harness();
      addTearDown(() => h.close(tester));
      await h.menu(tester);
      await h.start(tester);
      await h.reach(tester);
      h.storage.failWrite = true;
      await tester.tap(find.byTooltip('Restart options'));
      await routeFrames(tester);
      await confirmFullRestart(tester);
      expect(find.byType(LevelMenuPanel), findsOneWidget);
      expect(find.text('Restart options'), findsOneWidget);
      expect(find.text('Take a breath'), findsNothing);
      expect(find.text('Not saved. Please retry.'), findsOneWidget);
      expect(h.game.simulation.hasCheckpoint, isTrue);
      expect(h.game.simulation.attempts, 1);
      expect(h.game.simulation.paused, isTrue);
      h.storage.failWrite = false;
      await confirmFullRestart(tester);
      expect(h.game.simulation.hasCheckpoint, isFalse);
      expect(h.game.simulation.attempts, 2);
      expect(h.game.simulation.paused, isFalse);
      expect(h.storage.value.resumes, isEmpty);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'bundled Firstlight Quay saves, exits, resumes through its guide and completes',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final h = _Harness(
        official: bundled.byId('firstlight-quay'),
        officialLibrary: bundled,
      );
      addTearDown(() => h.close(tester));
      await h.menu(tester);
      if (Platform.environment['SWAYBOUND_SENSOR_CAPTURE'] != null) {
        await tester.tap(find.byTooltip('Journey information'));
        await routeFrames(tester);
        await captureSensorGame(tester, 'journey-information-menu');
        await tapText(tester, 'Reset journey progress');
        await captureSensorGame(tester, 'reset-journey-menu');
        await tapText(tester, 'Keep progress');
      }
      await h.start(tester);
      if (Platform.environment['SWAYBOUND_SENSOR_CAPTURE'] != null) {
        await tester.tap(find.byTooltip('Pause level'));
        await routeFrames(tester);
        await captureSensorGame(tester, 'firstlight-pause-menu');
        await tapText(tester, 'Stage guide');
        expect(find.text('Take a breath'), findsNothing);
        expect(find.byType(LevelMenuPanel), findsOneWidget);
        await captureSensorGame(tester, 'firstlight-stage-guide');
        await tapText(tester, 'Back to pause');
        await tester.ensureVisible(find.textContaining('Local map ·'));
        await tester.pump();
        await captureSensorGame(tester, 'firstlight-pause-menu-bottom');
        await tapText(tester, 'Continue');
      }
      await keyboardWalk(tester, h.game, 228);
      await keyboardJump(tester, h.game);
      await keyboardWalk(tester, h.game, 364);
      await keyboardJump(tester, h.game);
      await keyboardWalk(tester, h.game, 600);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowRight);
      await h.controller.retrySave();
      await tester.pump();
      expect(h.storage.value.resumes, contains(h.level.id));
      await _captureCheckpointNotice(tester, 'firstlight-checkpoint-saved');
      await tester.tap(find.byTooltip('Exit level'));
      await routeFrames(tester);
      await captureSensorGame(tester, 'firstlight-checkpoint-exit');
      await tapText(tester, 'Save and leave');
      await captureSensorGame(tester, 'firstlight-checkpoint-menu');
      await tester.tap(find.byKey(ValueKey('campaign-guide-${h.level.id}')));
      await routeFrames(tester);
      await captureSensorGame(tester, 'campaign-stage-guide');
      final guideStart = find.byKey(const ValueKey('campaign-guide-start'));
      expect(
        find.descendant(of: guideStart, matching: find.text('Continue stage')),
        findsOneWidget,
      );
      await tester.tap(guideStart);
      await routeFrames(tester);
      h.game = tester
          .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
          .game!;
      expect(h.game.simulation.player.x, 560);
      expect(h.game.simulation.paused, true);
      await captureSensorGame(tester, 'firstlight-checkpoint-resumed');
      await tapText(tester, 'Continue');
      await keyboardWalk(tester, h.game, 600);
      await keyboardJump(tester, h.game);
      await keyboardWalk(tester, h.game, 720);
      await keyboardJump(tester, h.game);
      await keyboardWalk(tester, h.game, 935);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowRight);
      await h.controller.retrySave();
      expect(h.game.simulation.phase, LevelPhase.completed);
      await captureSensorGame(tester, 'level-completed-menu');
      expect(h.storage.value.resumes, isEmpty);
      expect(h.storage.value.cleared[h.level.id]!.lastInputModes, [
        'movement:keyboard',
      ]);
      expect(tester.takeException(), isNull);
    },
  );
}
