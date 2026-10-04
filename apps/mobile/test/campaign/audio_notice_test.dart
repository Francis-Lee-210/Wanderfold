import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_audio_notice.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_page.dart';

import '../support/sensor_capture.dart';
import '../support/story_storage.dart';
import 'campaign_test.dart' show CampaignFileBundle, MemoryCampaignStorage;

void main() {
  setUpAll(loadSensorCaptureFonts);

  Future<CampaignController> home(
    WidgetTester tester, {
    bool repeatTap = false,
  }) async {
    final library = (await tester.runAsync(
      () => CampaignLibrary.bundled(bundle: CampaignFileBundle()),
    ))!;
    final controller = CampaignController(
      library: () async => library,
      storage: () async => MemoryCampaignStorage(),
      storyStorage: () async => MemoryStoryStorage.handled(),
    );
    addTearDown(controller.dispose);
    await controller.load();
    await controller.stories.initialize();
    await tester.pumpWidget(
      MaterialApp(
        builder: sensorCaptureBuilder,
        home: Builder(
          builder: (context) => Scaffold(
            body: TextButton(
              onPressed: () {
                openOfficialJourney(context, controller);
                if (repeatTap) openOfficialJourney(context, controller);
              },
              child: const Text('Play Official Levels'),
            ),
          ),
        ),
      ),
    );
    return controller;
  }

  testWidgets(
    'every official entry shows two seconds of black/white advice, once per tap sequence',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final controller = await home(tester, repeatTap: true);
      final before = controller.progress.encode();
      for (var visit = 0; visit < 2; visit++) {
        await tester.tap(find.text('Play Official Levels'));
        await tester.pump();
        await tester.pump();
        expect(find.byType(CampaignAudioNotice), findsOneWidget);
        expect(find.byType(CampaignPage), findsNothing);
        expect(
          tester
              .widget<Text>(find.text(CampaignAudioNotice.message))
              .style!
              .color,
          Colors.white,
        );
        expect(
          tester.widget<Icon>(find.byIcon(Icons.headphones)).color,
          Colors.white,
        );
        expect(
          tester
              .widget<Scaffold>(
                find.descendant(
                  of: find.byType(CampaignAudioNotice),
                  matching: find.byType(Scaffold),
                ),
              )
              .backgroundColor,
          Colors.black,
        );
        expect(
          tester.getRect(find.byIcon(Icons.headphones)).right,
          lessThan(tester.getRect(find.text(CampaignAudioNotice.message)).left),
        );
        await captureSensorGame(tester, 'official-audio-notice');
        await tester.pump(const Duration(milliseconds: 1999));
        expect(find.byType(CampaignAudioNotice), findsOneWidget);
        await tester.pump(const Duration(milliseconds: 1));
        // Complete the animation on the next frame, then flush route removal.
        await tester.pump(const Duration(milliseconds: 16));
        await tester.pump();
        expect(find.byType(CampaignAudioNotice), findsNothing);
        await tester.pumpAndSettle();
        expect(find.byType(CampaignAudioNotice), findsNothing);
        expect(find.byType(CampaignPage), findsOneWidget);
        Navigator.of(tester.element(find.byType(CampaignPage))).pop();
        await tester.pumpAndSettle();
        expect(controller.stories.openingJourney, false);
      }
      expect(controller.progress.encode(), before);
    },
  );

  testWidgets('background time never consumes the visible reading dwell', (
    tester,
  ) async {
    await home(tester);
    await tester.tap(find.text('Play Official Levels'));
    await tester.pump();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    await tester.pump(const Duration(seconds: 5));
    expect(find.byType(CampaignAudioNotice), findsOneWidget);
    expect(find.byType(CampaignPage), findsNothing);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1499));
    expect(find.byType(CampaignAudioNotice), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 1));
    await tester.pump(const Duration(milliseconds: 16));
    await tester.pump();
    expect(find.byType(CampaignAudioNotice), findsNothing);
    await tester.pumpAndSettle();
    expect(find.byType(CampaignPage), findsOneWidget);
    await tester.pumpWidget(const SizedBox.shrink());
  });

  testWidgets('reduced motion retains the two-second reading time', (
    tester,
  ) async {
    tester.platformDispatcher.accessibilityFeaturesTestValue =
        const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    await home(tester);
    await tester.tap(find.text('Play Official Levels'));
    await tester.pump();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1999));
    expect(find.byType(CampaignAudioNotice), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 1));
    await tester.pump(const Duration(milliseconds: 16));
    await tester.pump();
    expect(find.byType(CampaignAudioNotice), findsNothing);
    await tester.pumpAndSettle();
    expect(find.byType(CampaignPage), findsOneWidget);
  });

  testWidgets('cancelled advice cannot later open the journey', (tester) async {
    final controller = await home(tester);
    await tester.tap(find.text('Play Official Levels'));
    await tester.pump();
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    await tester.pump(const Duration(seconds: 3));
    expect(find.byType(CampaignPage), findsNothing);
    expect(find.byType(CampaignAudioNotice), findsNothing);
    expect(controller.stories.openingJourney, false);
  });

  testWidgets('advice fits a small landscape phone with large text', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(568, 320);
    tester.view.devicePixelRatio = 1;
    tester.platformDispatcher.textScaleFactorTestValue = 2;
    addTearDown(tester.view.reset);
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await home(tester);
    await tester.tap(find.text('Play Official Levels'));
    await tester.pump();
    await tester.pump();
    expect(tester.takeException(), isNull);
    await captureSensorGame(tester, 'official-audio-notice-large-text');
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
