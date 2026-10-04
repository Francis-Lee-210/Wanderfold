import 'dart:io';

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/gameplay/campus/campus_appearance.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_page.dart';
import 'package:journalocracy_mobile/gameplay/level_hud.dart';
import 'package:journalocracy_mobile/gameplay/level_menu.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/thumb_controls.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/main.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_page.dart';

import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;
import '../support/sensor_capture.dart';
import '../support/story_storage.dart';
import 'campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;
import 'campaign_widget_test.dart'
    show prepareCampaignRouteAssets, routeFrames, tapText, keyboardWalk;

void expectClearHud(WidgetTester tester, String title) {
  final hud = find.byType(LevelHud);
  expect(hud, findsOneWidget);
  for (final label in [title, 'Attempt 1']) {
    final text = tester.widget<Text>(
      find.descendant(of: hud, matching: find.text(label)),
    );
    expect(text.style?.color, Colors.white);
    expect(text.style?.shadows, isNull);
    expect(text.style?.foreground, isNull);
    expect(text.style?.backgroundColor, isNull);
    expect(text.style?.background, isNull);
  }
  expect(
    find.descendant(of: hud, matching: find.byType(IconButton)),
    findsNWidgets(3),
  );
}

void main() {
  late CampaignLibrary library;
  setUpAll(() async {
    library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    await loadSensorCaptureFonts();
    if (Platform.environment['SWAYBOUND_SENSOR_CAPTURE'] != null) {
      final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK']!;
      await (FontLoader('Georgia')..addFont(
            File('$sdk/bin/cache/artifacts/material_fonts/Roboto-Regular.ttf')
                .readAsBytes()
                .then(ByteData.sublistView),
          ))
          .load();
    }
  });

  testWidgets(
    'Home opens all fourteen campus stages with shared controls and hands 4-4 to 5-1',
    (tester) async {
      prepareCampaignRouteAssets();
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      tester.view.padding = const FakeViewPadding(
        left: 47,
        right: 47,
        bottom: 21,
      );
      tester.view.viewPadding = const FakeViewPadding(
        left: 47,
        right: 47,
        bottom: 21,
      );
      addTearDown(tester.view.reset);
      final campus = library.story
          .where((stage) => stage.chapter <= 4)
          .toList();
      expect(campus, hasLength(14));
      final store = MemoryCampaignStorage();
      final campaign = CampaignController(
        library: () async => library,
        storage: () async => store,
        storyStorage: () async => MemoryStoryStorage.handled(),
      );
      await campaign.load();
      addTearDown(campaign.dispose);
      // Fixture prerequisites only. The last tutorial remains uncleared so its
      // real exit/callback must unlock Chapter 5 during this test.
      for (final stage in campus.take(13)) {
        campaign.complete(stage, campaignRun());
      }
      await campaign.retrySave();
      final prefs = PreferencesController(
        storage: () async => MemoryPreferencesStorage()
          ..value = const PlayerPreferences(music: false, soundEffects: false),
      );
      await prefs.load();
      addTearDown(prefs.dispose);
      await tester.pumpWidget(
        RepaintBoundary(
          key: sensorCaptureKey,
          child: SwayboundApp(campaign: campaign, preferences: prefs),
        ),
      );
      await routeFrames(tester);
      await tapText(tester, 'Play Official Levels');
      for (final stage in campus) {
        await tester.tap(
          find.byTooltip(
            '${stage.chapter} · ${library.chapters[stage.chapter]}',
          ),
        );
        await routeFrames(tester);
        final card = find.byKey(ValueKey('campaign-select-${stage.id}'));
        await tester.ensureVisible(card);
        await tester.tap(card);
        await routeFrames(tester);
        if (stage.number == 1) {
          await captureSensorGame(tester, 'campus-chapter-${stage.chapter}');
        }
        await tester.tap(find.byKey(const ValueKey('campaign-start')));
        await routeFrames(tester);
        final screen = tester.widget<LevelScreen>(find.byType(LevelScreen));
        expect(
          screen.campusAppearance,
          same(CampusAppearance.forStage(stage.id)),
        );
        expect(screen.documentV2!.contentHash, stage.contentHash);
        expectClearHud(tester, stage.title);
        final game = tester
            .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
            .game!;
        expect(game.isLoaded, true);
        for (var frame = 0; frame < 60; frame++) {
          await tester.pump(const Duration(milliseconds: 16));
        }
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 100)),
        );
        await tester.pump(const Duration(milliseconds: 16));
        expect(game.simulation.paused, false);
        expect(game.simulation.deaths, 0);
        expect(game.simulation.player.grounded, true, reason: stage.id);
        if (stage.id == 'firstlight-quay') {
          final startX = game.simulation.player.x;
          await keyboardWalk(tester, game, startX + 32);
          await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowRight);
          await tester.pump(const Duration(milliseconds: 16));
          expect(game.simulation.player.x, greaterThan(startX));
        }
        expect(find.byType(ThumbControls), findsOneWidget);
        expect(find.byType(LevelMenuPanel), findsNothing);
        await captureSensorGame(tester, 'campus-playing-${stage.id}');

        if (stage.id == 'homeward-light') {
          expect(campaign.canPlay(library.byId('glowworm-cavern')), false);
          // Place this UI fixture on the final safe bank. Full traversal and
          // every mechanism are exercised by homeward_light_test.dart.
          game.simulation.placeAtSafeSupport(x: 2256, feet: 512);
          await keyboardWalk(tester, game, 2300);
          await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowRight);
          await campaign.retrySave();
          await tester.pump();
          expect(game.simulation.phase, LevelPhase.completed);
          expect(campaign.canPlay(library.byId('glowworm-cavern')), true);
          expect(find.byType(LevelMenuPanel), findsOneWidget);
          await captureSensorGame(tester, 'campus-completed');
          await tapText(
            tester,
            'Next · ${library.byId('glowworm-cavern').title}',
          );
          expect(find.byType(LevelScreen), findsNothing);
          expect(find.byType(GlowwormPage), findsOneWidget);
          final continueButton = find.widgetWithText(FilledButton, 'Continue');
          for (
            var frame = 0;
            frame < 200 &&
                tester.widget<FilledButton>(continueButton).onPressed == null;
            frame++
          ) {
            await tester.runAsync(
              () => Future<void>.delayed(const Duration(milliseconds: 20)),
            );
            await tester.pump(const Duration(milliseconds: 16));
          }
          expect(
            tester.widget<FilledButton>(continueButton).onPressed,
            isNotNull,
          );
          expectClearHud(tester, '5-1 · Sheep Trail');
          expect(find.byType(LevelMenuPanel), findsOneWidget);
          await captureSensorGame(tester, 'campus-next-chapter-five');
          break;
        }

        await tester.tap(find.byTooltip('Pause level'));
        await tester.pump();
        expect(find.byType(LevelMenuPanel), findsOneWidget);
        expect(find.byType(ThumbControls), findsNothing);
        expect(find.widgetWithText(FilledButton, 'Continue'), findsOneWidget);
        for (final action in [
          'Restart options',
          'Stage guide',
          'Settings',
          'Return to journey',
        ]) {
          expect(find.widgetWithText(OutlinedButton, action), findsOneWidget);
        }
        if (stage.id == 'firstlight-quay') {
          await captureSensorGame(tester, 'campus-pause');
          await tapText(tester, 'Stage guide');
          expect(find.byType(LevelGuideStep), findsWidgets);
          expect(find.byType(LevelMenuPanel), findsOneWidget);
          await captureSensorGame(tester, 'campus-guide');
          await tapText(tester, 'Back to pause');
          await tapText(tester, 'Restart options');
          expect(
            find.widgetWithText(OutlinedButton, 'Restart entire level'),
            findsOneWidget,
          );
          await captureSensorGame(tester, 'campus-restart');
          await tapText(tester, 'Back to pause');
          await tapText(tester, 'Settings');
          expect(find.byType(PreferencesPage), findsOneWidget);
          await tapText(tester, 'Controls');
          await tapText(tester, 'Swap control sides');
          await tapText(tester, 'Save');
          await tapText(tester, 'Back');
          expect(prefs.value.mirrorControls, true);
          await tester.pageBack();
          await routeFrames(tester);
          expect(game.simulation.paused, true);
          await tapText(tester, 'Continue');
          expect(
            tester.widget<ThumbControls>(find.byType(ThumbControls)).mirrored,
            true,
          );
          await tester.tap(find.byTooltip('Pause level'));
          await tester.pump();
        }
        await tapText(tester, 'Return to journey');
        await tapText(tester, 'Leave level');
        expect(find.text('Your journey'), findsOneWidget);
      }
      expect(store.value.cleared['homeward-light']!.clears, 1);
      expect(store.preserved, 0);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await routeFrames(tester);
    },
  );
}
