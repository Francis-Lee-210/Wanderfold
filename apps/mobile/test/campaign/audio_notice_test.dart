import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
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

  for (final width in [568.0, 715.0, 844.0, 1024.0]) {
    for (final textScale in [1.0, 2.0]) {
      testWidgets('advice stays centred on one line at $width / $textScale', (
        tester,
      ) async {
        tester.view.physicalSize = Size(width, 390);
        tester.view.devicePixelRatio = 1;
        // An asymmetric cutout and bottom system inset must not shift the group.
        tester.view.padding = FakeViewPadding(left: 44, bottom: 21);
        tester.view.viewPadding = FakeViewPadding(left: 44, bottom: 21);
        tester.platformDispatcher.textScaleFactorTestValue = textScale;
        addTearDown(tester.view.reset);
        addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
        await tester.pumpWidget(
          const MaterialApp(
            builder: sensorCaptureBuilder,
            home: CampaignAudioNotice(),
          ),
        );
        final paragraph = tester.renderObject<RenderParagraph>(
          find.descendant(
            of: find.text(CampaignAudioNotice.message),
            matching: find.byType(RichText),
          ),
        );
        expect(
          paragraph.getBoxesForSelection(
            TextSelection(
              baseOffset: 0,
              extentOffset: CampaignAudioNotice.message.length,
            ),
          ),
          hasLength(1),
        );
        expect(paragraph.didExceedMaxLines, isFalse);
        final row = tester.renderObject<RenderBox>(
          find.descendant(
            of: find.byType(CampaignAudioNotice),
            matching: find.byType(Row),
          ),
        );
        final bounds = MatrixUtils.transformRect(
          row.getTransformTo(null),
          Offset.zero & row.size,
        );
        expect(bounds.center.dx, closeTo(width / 2, .01));
        expect(bounds.center.dy, closeTo(195, .01));
        expect(bounds.left, greaterThanOrEqualTo(68 - .01));
        expect(bounds.right, lessThanOrEqualTo(width - 68 + .01));
        expect(tester.takeException(), isNull);
        if (width == 568 && textScale == 2) {
          await captureSensorGame(tester, 'official-audio-notice-large-text');
        }
        await tester.pumpWidget(const SizedBox.shrink());
      });
    }
  }
}
