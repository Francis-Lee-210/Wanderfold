import '../support/touch_controls.dart';
import '../support/story_storage.dart';

import 'dart:async';
import 'dart:io';

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_audio_notice.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_page.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/main.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';

import '../support/level_recovery.dart';
import '../support/sensor_capture.dart';

import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_page.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_page.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_page.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_page.dart';
import 'package:journalocracy_mobile/gameplay/level_hud.dart';
import 'package:journalocracy_mobile/gameplay/level_menu.dart';
import 'package:journalocracy_mobile/presentation/paper_palette.dart';

import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;
import 'campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;

void prepareCampaignRouteAssets() {
  // Cached asset futures must not retain another widget test's fake clock.
  rootBundle.evict('assets/art/campus-comic/manifest.json');
  for (final name in [
    'swaybound/sensors/methods',
    'swaybound/sensors/events',
    'xyz.luan/audioplayers.global/events',
  ]) {
    final channel = MethodChannel(name);
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, (_) async => null);
    addTearDown(
      () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(channel, null),
    );
  }
}

Future<void> routeFrames(WidgetTester tester) async {
  await tester.pump();
  await tester.pump();
  bool transitioning() => find
      .byWidgetPredicate(
        (widget) =>
            widget is Scaffold || widget is AlertDialog || widget is Dialog,
        skipOffstage: false,
      )
      .evaluate()
      .map((element) => ModalRoute.of(element)?.animation?.status)
      .any(
        (status) =>
            status == AnimationStatus.forward ||
            status == AnimationStatus.reverse,
      );
  // Observe route lifetimes, while the game's ticker continues independently.
  for (var frame = 0; frame < 120 && transitioning(); frame++) {
    await tester.pump(const Duration(milliseconds: 16));
  }
  expect(transitioning(), false);
  // Official campus routes decode production PNGs before Flame starts ticking.
  // Let real asset I/O finish before testing checkpoint-backed navigation.
  for (final element in find.byType(GameWidget<LevelGame>).evaluate()) {
    final game = (element.widget as GameWidget<LevelGame>).game!;
    for (var attempt = 0; !game.isLoaded && attempt < 150; attempt++) {
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 20)),
      );
      await tester.pump(const Duration(milliseconds: 16));
    }
    expect(game.isLoaded, true);
  }
  await tester.pump(const Duration(milliseconds: 16));
}

Future<void> tapText(WidgetTester tester, String text) async {
  final found = find.text(text);
  await tester.ensureVisible(found);
  await tester.tap(found);
  await routeFrames(tester);
  if (text == 'Play Official Levels') {
    expect(find.byType(CampaignAudioNotice), findsOneWidget);
    await tester.pump(CampaignAudioNotice.duration);
    await routeFrames(tester);
    expect(find.byType(CampaignAudioNotice), findsNothing);
  }
}

Future<void> keyboardWalk(WidgetTester tester, LevelGame game, double x) async {
  await tester.sendKeyDownEvent(LogicalKeyboardKey.arrowRight);
  for (
    var t = 0;
    t < 2500 &&
        game.simulation.player.x < x &&
        game.simulation.phase != LevelPhase.completed;
    t++
  ) {
    game.update(1 / 120);
  }
  await tester.pump();
}

Future<void> keyboardJump(WidgetTester tester, LevelGame game) async {
  await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
  game.update(1 / 120);
  for (
    var t = 0;
    t < 240 &&
        !game.simulation.player.grounded &&
        game.simulation.phase == LevelPhase.playing;
    t++
  ) {
    game.update(1 / 120);
  }
  await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
  game.update(1 / 120);
  await tester.pump();
}

void main() {
  late CampaignLibrary library;
  late PreferencesController prefs;
  setUpAll(() async {
    await loadSensorCaptureFonts();
    if (Platform.environment['SWAYBOUND_SENSOR_CAPTURE'] != null) {
      // Desktop fixture stand-in for the device's Georgia title face.
      final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK']!;
      await (FontLoader('Georgia')..addFont(
            File('$sdk/bin/cache/artifacts/material_fonts/Roboto-Regular.ttf')
                .readAsBytes()
                .then(ByteData.sublistView),
          ))
          .load();
    }
    library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
  });
  setUp(() async {
    prepareCampaignRouteAssets();
    // Campaign progression tests do not host a native playback plugin. Audio
    // stop/exit ordering is covered by the injected audio lifecycle tests.
    final preferencesStore = MemoryPreferencesStorage()
      ..value = const PlayerPreferences(music: false, soundEffects: false);
    prefs = PreferencesController(storage: () async => preferencesStore);
    await prefs.load();
    addTearDown(prefs.dispose);
  });
  testWidgets(
    'normal home opens chapter five, its guide and the full campaign menu',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final store = MemoryCampaignStorage();
      final controller = CampaignController(
        // These stage regressions predate CGs; story entry has its own coverage.
        storyStorage: () async => MemoryStoryStorage.handled(),
        library: () async => library,
        storage: () async => store,
      );
      await controller.load();
      addTearDown(controller.dispose);
      for (final name in [
        'swaybound/sensors/methods',
        'swaybound/sensors/events',
        // Playback is disabled, but the real backend subscribes on creation.
        'xyz.luan/audioplayers.global/events',
      ]) {
        final channel = MethodChannel(name);
        tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
          channel,
          (_) async => null,
        );
        addTearDown(
          () => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
            channel,
            null,
          ),
        );
      }
      // Test-owned history only; production unlocking and real saved progress are unchanged.
      for (final level in library.story.where((e) => e.chapter < 5)) {
        controller.complete(level, campaignRun());
      }
      await controller.retrySave();
      await tester.pumpWidget(
        RepaintBoundary(
          key: sensorCaptureKey,
          child: SwayboundApp(campaign: controller, preferences: prefs),
        ),
      );
      await routeFrames(tester);
      await captureSensorGame(tester, 'normal-home');
      await tapText(tester, 'Play Official Levels');
      await tester.tap(find.byTooltip('4 · ${library.chapters[4]}'));
      await routeFrames(tester);
      expect(find.byTooltip('Story gallery'), findsOneWidget);
      expect(find.byKey(const ValueKey('story-replay-1')), findsNothing);
      await tester.tap(find.byTooltip('5 · ${library.chapters[5]}'));
      await routeFrames(tester);
      expect(find.byKey(const ValueKey('story-replay-1')), findsNothing);
      expect(
        find.byKey(const ValueKey('campaign-card-glowworm-cavern')),
        findsOneWidget,
      );
      expect(find.text('Start stage'), findsOneWidget);
      await captureSensorGame(tester, 'chapter-five');
      await tapText(tester, 'Start stage');
      expect(find.byType(GlowwormPage), findsOneWidget);
      expect(find.text('Take a breath'), findsOneWidget);
      await tapText(tester, 'Stage guide');
      expect(find.textContaining('The cave depths:'), findsOneWidget);
      await tapText(tester, 'Back to pause');
      await tapText(tester, 'Settings');
      for (
        var i = 0;
        i < 60 && find.text('Settings ready.').evaluate().isEmpty;
        i++
      ) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      expect(find.text('Settings ready.'), findsOneWidget);
      await tester.pageBack();
      await routeFrames(tester);
      await tapText(tester, 'Return to journey');
      await tapText(tester, 'Leave level');
      expect(find.text('Your journey'), findsOneWidget);
      controller.complete(library.byId('glowworm-cavern'), campaignRun());
      await controller.retrySave();
      await tester.pump();
      final alpineCard = find.byKey(
        const ValueKey('campaign-select-alpine-ascent'),
      );
      await tester.ensureVisible(alpineCard);
      await tester.tap(alpineCard);
      await routeFrames(tester);
      await captureSensorGame(tester, 'chapter-five-alpine-selected');
      await tapText(tester, 'Start stage');
      expect(find.byType(AlpinePage), findsOneWidget);
      expect(find.text('Take a breath'), findsOneWidget);
      expect(find.text('Inspect region · fresh run'), findsNothing);
      expect(find.text('Copy diagnostic report'), findsNothing);
      if (Platform.environment['SWAYBOUND_SENSOR_CAPTURE'] != null) {
        final alpine = tester.widget<AlpinePage>(find.byType(AlpinePage));
        // Let image decoding and the widget test's asset-channel callbacks both
        // progress; awaiting the fake-zone initialization alone can deadlock.
        for (
          var frame = 0;
          frame < 180 && !alpine.controller.artReady;
          frame++
        ) {
          await tester.runAsync(
            () => Future<void>.delayed(const Duration(milliseconds: 20)),
          );
          await tester.pump();
        }
        expect(alpine.controller.artReady, true);
        await tester.pump();
      }
      await captureSensorGame(tester, 'alpine-campaign-pause');
      await tapText(tester, 'Stage guide');
      expect(find.textContaining('Rain on the foothills:'), findsOneWidget);
      await captureSensorGame(tester, 'alpine-campaign-guide');
      await tapText(tester, 'Back to pause');
      await tapText(tester, 'Return to journey');
      await tapText(tester, 'Leave level');
      expect(find.text('Your journey'), findsOneWidget);
      final roundDoorLevel = library.byId('round-door-journey');
      expect(controller.canPlay(roundDoorLevel), false);
      controller.complete(library.byId('alpine-ascent'), campaignRun());
      await controller.retrySave();
      await tester.pump();
      final scenicCard = find.byKey(
        const ValueKey('campaign-select-nz-scenic-journey'),
      );
      await tester.ensureVisible(scenicCard);
      await tester.tap(scenicCard);
      await routeFrames(tester);
      await tapText(tester, 'Start stage');
      expect(find.byType(ScenicPage), findsOneWidget);
      expect(
        tester.widget<ScenicPage>(find.byType(ScenicPage)).diagnostics,
        false,
      );
      expect(controller.canPlay(roundDoorLevel), false);
      final scenic = tester.widget<ScenicPage>(find.byType(ScenicPage));
      expect(scenic.title, '5-3 · The Colours Along the Way');
      for (var frame = 0; frame < 180 && !scenic.controller.artReady; frame++) {
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 20)),
        );
        await tester.pump();
      }
      expect(scenic.controller.artReady, true);
      await tester.pump(const Duration(milliseconds: 250));
      expect(find.byType(LevelHud), findsOneWidget);
      expect(find.byType(LevelMenuPanel), findsOneWidget);
      expect(find.text('Take a breath'), findsOneWidget);
      expect(find.byType(DropdownButton<int>), findsNothing);
      expect(
        Theme.of(tester.element(find.byType(LevelHud))).colorScheme.primary,
        PaperPalette.ink,
      );
      await captureSensorGame(tester, 'scenic-campaign-pause');
      await tapText(tester, 'Stage guide');
      expect(find.byType(LevelGuideStep), findsNWidgets(11));
      await captureSensorGame(tester, 'scenic-campaign-guide');
      await tapText(tester, 'Back to pause');
      await tapText(tester, 'Restart options');
      expect(find.text('Resume saved scene'), findsOneWidget);
      expect(find.text('Restart entire level'), findsOneWidget);
      await captureSensorGame(tester, 'scenic-campaign-restart');
      await tapText(tester, 'Back to pause');
      await tapText(tester, 'Continue');
      expect(controlSemantics('INTERACT'), findsOneWidget);
      expect(controlSemantics('JUMP'), findsNothing);
      await captureSensorGame(tester, 'scenic-campaign-playing');
      await tester.tap(find.byTooltip('Exit level'));
      await routeFrames(tester);
      expect(find.text('Leave this level?'), findsOneWidget);
      await captureSensorGame(tester, 'scenic-campaign-leave');
      await tapText(tester, 'Leave level');
      expect(find.text('Your journey'), findsOneWidget);
      expect(
        controller.resumeFor(library.byId('nz-scenic-journey')),
        isNotNull,
      );
      await tapText(tester, 'Continue stage');
      final resumedScenic = tester
          .widget<ScenicPage>(find.byType(ScenicPage))
          .controller;
      // Test-owned final-scene setup. Completion still comes from the actual
      // production controller and the normal campaign callback, not a UI mock.
      for (var frame = 0; frame < 180 && !resumedScenic.artReady; frame++) {
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 20)),
        );
        await tester.pump();
      }
      var inspected = false;
      unawaited(resumedScenic.inspect(10).then((_) => inspected = true));
      for (var frame = 0; frame < 180 && !inspected; frame++) {
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 20)),
        );
      }
      expect(inspected, true);
      resumedScenic.run.world.placeAtSafeSupport(
        x: resumedScenic.run.width - 120,
        feet: 480,
      );
      await resumedScenic.resume();
      // The farewell procession must leave before the far-right handoff.
      for (var tick = 0; tick < 1200 && !resumedScenic.run.completed; tick++) {
        resumedScenic.step(const PlayerInputFrame(horizontal: 1));
      }
      await controller.retrySave();
      await tester.pump();
      expect(resumedScenic.run.completed, true);
      expect(resumedScenic.run.cameos.allExited, true);
      expect(controller.canPlay(roundDoorLevel), true);
      expect(controller.progress.cleared['nz-scenic-journey']!.clears, 1);
      expect(controller.resumeFor(library.byId('nz-scenic-journey')), isNull);
      expect(find.text('Play again'), findsOneWidget);
      await captureSensorGame(tester, 'scenic-campaign-complete');
      await tapText(tester, 'Next · 5-4 · Beyond the Round Door');
      expect(find.byType(RoundDoorPage), findsOneWidget);
      final roundDoor = tester.widget<RoundDoorPage>(
        find.byType(RoundDoorPage),
      );
      expect(roundDoor.title, '5-4 · Beyond the Round Door');
      expect(roundDoor.diagnostics, false);
      expect(find.text('Inspect region · fresh run'), findsNothing);
      expect(find.text('Copy diagnostic report'), findsNothing);
      expect(find.byType(LevelHud), findsOneWidget);
      expect(find.byType(LevelMenuPanel), findsOneWidget);
      expect(
        Theme.of(tester.element(find.byType(LevelHud))).colorScheme.primary,
        PaperPalette.ink,
      );
      for (
        var frame = 0;
        frame < 180 && !roundDoor.controller.artReady;
        frame++
      ) {
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 20)),
        );
        await tester.pump();
      }
      expect(roundDoor.controller.artReady, true);
      await captureSensorGame(tester, 'round-door-campaign-pause');
      await tapText(tester, 'Restart options');
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Return to checkpoint'),
            )
            .onPressed,
        isNull,
      );
      await tapText(tester, 'Back to pause');
      await tapText(tester, 'Stage guide');
      expect(find.textContaining('The watermill orchard:'), findsOneWidget);
      expect(find.byType(LevelMenuPanel), findsOneWidget);
      await captureSensorGame(tester, 'round-door-campaign-guide');
      await tapText(tester, 'Back to pause');
      await tapText(tester, 'Settings');
      expect(find.text('Settings ready.'), findsOneWidget);
      await tester.pageBack();
      await routeFrames(tester);
      expect(roundDoor.controller.run.paused, true);
      await tapText(tester, 'Return to journey');
      await tapText(tester, 'Leave level');
      expect(find.text('Your journey'), findsOneWidget);
      expect(controller.progress.cleared.containsKey(roundDoorLevel.id), false);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await routeFrames(tester);
    },
  );

  testWidgets(
    'real offline campaign completion unlocks the next stage and restores through a new app owner',
    (tester) async {
      tester.view.physicalSize = const Size(1000, 600);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final store = MemoryCampaignStorage();
      final controller = CampaignController(
        // These stage regressions predate CGs; story entry has its own coverage.
        storyStorage: () async => MemoryStoryStorage.handled(),
        library: () async => library,
        storage: () async => store,
      );
      await controller.load();
      addTearDown(controller.dispose);
      await tester.pumpWidget(
        SwayboundApp(campaign: controller, preferences: prefs),
      );
      await routeFrames(tester);
      await tapText(tester, 'Play Official Levels');
      expect(
        find.text('Locked'),
        findsNWidgets(
          library.story.where((level) => level.chapter == 1).length - 1,
        ),
      );
      await tester.tap(find.byTooltip('2 · The needle gardens'));
      await routeFrames(tester);
      expect(
        find.byKey(const ValueKey('campaign-card-north-garden')),
        findsOneWidget,
      );
      expect(
        find.text('Locked'),
        findsNWidgets(
          library.story.where((level) => level.chapter == 2).length,
        ),
      );
      expect(find.text('1-4 · Folding Crossing'), findsNothing);
      await tester.tap(find.byTooltip('1 · The waking shore'));
      await routeFrames(tester);
      await tester.tap(
        find.byKey(const ValueKey('campaign-guide-firstlight-quay')),
      );
      await routeFrames(tester);
      expect(
        find.text('Movement and jump · No sensor permission needed.'),
        findsOneWidget,
      );
      await tester.tap(find.byTooltip('Close stage guide'));
      await routeFrames(tester);
      await tester.tap(find.byKey(const ValueKey('campaign-start')));
      await routeFrames(tester);
      expect(find.byType(Dialog), findsNothing);
      final game =
          tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
              as LevelGame;
      expect(find.text('Sensor station'), findsNothing);
      expect(find.textContaining('Equivalent controls'), findsNothing);
      await keyboardWalk(tester, game, 228);
      await keyboardJump(tester, game);
      await keyboardWalk(tester, game, 364);
      await keyboardJump(tester, game);
      await keyboardWalk(tester, game, 600);
      await keyboardJump(tester, game);
      await keyboardWalk(tester, game, 720);
      await keyboardJump(tester, game);
      await keyboardWalk(tester, game, 935);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowRight);
      await controller.retrySave();
      await tester.pump();
      expect(game.simulation.phase, LevelPhase.completed);
      expect(controller.progress.cleared['firstlight-quay']!.lastInputModes, [
        'movement:keyboard',
      ]);
      expect(find.text('Next · 1-2 · Sway Channel'), findsOneWidget);
      expect(
        find.descendant(
          of: find.byType(LevelScreen),
          matching: find.text('Progress saved on this device.'),
        ),
        findsOneWidget,
      );
      await tapText(tester, 'Next · 1-2 · Sway Channel');
      expect(find.byType(Dialog), findsNothing);
      final second =
          tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
              as LevelGame;
      expect(identical(game, second), false);
      expect(second.simulation.phase, LevelPhase.playing);
      await tester.tap(find.byTooltip('Pause level'));
      await tester.pump();
      await tapText(tester, 'Stage guide');
      expect(find.textContaining('Walk onto the ferry'), findsOneWidget);
      await tapText(tester, 'Back to pause');
      expect(second.simulation.paused, true);
      // The first route's future has already ended at Next's replacement.
      // Deliver a later run completion through the controller to check that
      // the returning selector follows current progress, not a captured ID.
      controller.complete(library.byId('sway-channel'), campaignRun());
      await controller.retrySave();
      await tester.pump();
      await tapText(tester, 'Return to journey');
      await confirmLeaveLevel(tester);
      await routeFrames(tester);
      expect(find.text('Your journey'), findsOneWidget);
      expect(
        tester
            .widget<Text>(find.byKey(const ValueKey('campaign-selected-stage')))
            .data,
        '1-3 · Foldlift Walk',
      );
      await tester.pumpWidget(const SizedBox.shrink());
      await routeFrames(tester);
      final restored = CampaignController(
        // These stage regressions predate CGs; story entry has its own coverage.
        storyStorage: () async => MemoryStoryStorage.handled(),
        library: () async => library,
        storage: () async => store,
      );
      await restored.load();
      addTearDown(restored.dispose);
      await tester.pumpWidget(
        MaterialApp(home: CampaignPage(controller: restored)),
      );
      await tester.pump();
      expect(
        tester
            .widget<Text>(find.byKey(const ValueKey('campaign-selected-stage')))
            .data,
        '1-3 · Foldlift Walk',
      );
      expect(restored.progress.cleared.length, 2);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
  for (final retiredHistory in [false, true]) {
    testWidgets(
      'all chapter tabs remain reachable without experiment entries (retired history: $retiredHistory)',
      (tester) async {
        tester.view.physicalSize = const Size(1000, 600);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final store = MemoryCampaignStorage();
        if (retiredHistory) {
          store.value = CampaignProgress(
            lastStage: 'region-lab',
            cleared: [
              for (final id in CampaignLibrary.retiredExperimentStageIds)
                ClearedStage(
                  id: id,
                  contentHash: library.story.first.contentHash,
                  bestDurationMs: 10000,
                  fewestAttempts: 1,
                  clears: 1,
                  lastInputModes: const ['movement:touch'],
                ),
            ],
          );
        }
        final controller = CampaignController(
          // These stage regressions predate CGs; story entry has its own coverage.
          storyStorage: () async => MemoryStoryStorage.handled(),
          library: () async => library,
          storage: () async => store,
        );
        await controller.load();
        addTearDown(controller.dispose);
        await tester.pumpWidget(
          PreferencesScope(
            controller: prefs,
            child: MaterialApp(home: CampaignPage(controller: controller)),
          ),
        );
        await routeFrames(tester);
        expect(find.text('0 / 18'), findsOneWidget);
        expect(
          find.text('The remaining chapters are still being made.'),
          findsNothing,
        );
        for (final chapter in [1, 2, 3, 4, 5]) {
          await tester.tap(
            find.byTooltip('$chapter · ${library.chapters[chapter]}'),
          );
          await routeFrames(tester);
          for (final level in library.story.where(
            (level) => level.chapter == chapter,
          )) {
            expect(
              find.byKey(ValueKey('campaign-card-${level.id}')),
              findsOneWidget,
            );
          }
          expect(find.text('Locked'), findsNWidgets(chapter >= 4 ? 4 : 3));
          expect(find.byTooltip('Device experiments'), findsNothing);
          expect(find.text('Device experiments'), findsNothing);
          expect(find.byIcon(Icons.science_outlined), findsNothing);
          expect(
            find.byKey(const ValueKey('campaign-card-three-bearings')),
            findsNothing,
          );
        }
        expect(find.byTooltip('Device experiments'), findsNothing);
        for (final id in const [
          'uncover-lab',
          'ambient-lab',
          'pressure-lab',
          'region-lab',
        ]) {
          expect(find.byKey(ValueKey('campaign-card-$id')), findsNothing);
        }
        await controller.retrySave();
        expect(store.value.cleared.length, retiredHistory ? 4 : 0);
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pump();
      },
    );
  }
  testWidgets(
    'renumbered chapter two cards, guides and games share a title without changing map identity',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final store = MemoryCampaignStorage();
      for (final level in library.story.take(6)) {
        store.value = store.value.completed(level, campaignRun());
      }
      store.value = store.value.entered('three-bearings');
      final controller = CampaignController(
        // These stage regressions predate CGs; story entry has its own coverage.
        storyStorage: () async => MemoryStoryStorage.handled(),
        library: () async => library,
        storage: () async => store,
      );
      await controller.load();
      addTearDown(controller.dispose);
      await tester.pumpWidget(
        PreferencesScope(
          controller: prefs,
          child: MaterialApp(home: CampaignPage(controller: controller)),
        ),
      );
      await routeFrames(tester);
      expect(
        find.byKey(const ValueKey('campaign-card-three-bearings')),
        findsNothing,
      );
      for (final id in ['prism-observatory', 'chime-relay']) {
        final level = library.byId(id);
        expect(
          find.descendant(
            of: find.byKey(ValueKey('campaign-card-$id')),
            matching: find.text(level.title),
          ),
          findsOneWidget,
        );
        await tester.tap(find.byKey(ValueKey('campaign-select-$id')));
        await tester.pump();
        await tester.tap(find.byKey(ValueKey('campaign-guide-$id')));
        await routeFrames(tester);
        expect(
          find.descendant(
            of: find.byKey(const ValueKey('campaign-stage-guide')),
            matching: find.text(level.title),
          ),
          findsOneWidget,
        );
        await tester.tap(find.byTooltip('Close stage guide'));
        await routeFrames(tester);
        await tester.tap(find.byKey(const ValueKey('campaign-start')));
        await routeFrames(tester);
        final screen = tester.widget<LevelScreen>(find.byType(LevelScreen));
        expect(screen.title, level.title);
        expect(screen.documentV2!.title, level.document.title);
        expect(screen.documentV2!.contentHash, level.contentHash);
        expect(find.text(level.title), findsOneWidget);
        expect(find.text(level.document.title), findsNothing);
        await tester.tap(find.byTooltip('Pause level'));
        await tester.pump();
        await tapText(tester, 'Return to journey');
        await confirmLeaveLevel(tester);
        await routeFrames(tester);
      }
      await controller.retrySave();
      expect(store.value.cleared, hasLength(6));
      expect(store.preserved, 0);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
  testWidgets(
    'small landscape supports briefing, explicit reset cancellation and visible save failure',
    (tester) async {
      tester.view.physicalSize = const Size(568, 320);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final store = MemoryCampaignStorage()..failWrite = true;
      final controller = CampaignController(
        // These stage regressions predate CGs; story entry has its own coverage.
        storyStorage: () async => MemoryStoryStorage.handled(),
        library: () async => library,
        storage: () async => store,
      );
      await controller.load();
      addTearDown(controller.dispose);
      controller.enter(library.story.first);
      await controller.retrySave();
      await tester.pumpWidget(
        MaterialApp(home: CampaignPage(controller: controller)),
      );
      await tester.pump();
      expect(find.text('Retry saving'), findsOneWidget);
      await tester.tap(find.byTooltip('Journey information'));
      await routeFrames(tester);
      await tapText(tester, 'Reset journey progress');
      await routeFrames(tester);
      await tapText(tester, 'Keep progress');
      expect(store.preserved, 0);
      await tester.tap(
        find.byKey(const ValueKey('campaign-guide-firstlight-quay')),
      );
      await routeFrames(tester);
      await tester.tap(find.byTooltip('Close stage guide'));
      await routeFrames(tester);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
}
