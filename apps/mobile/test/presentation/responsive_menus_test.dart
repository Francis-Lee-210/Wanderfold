import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_page.dart';
import 'package:journalocracy_mobile/gameplay/level_menu.dart';
import 'package:journalocracy_mobile/preferences/controls_page.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_page.dart';
import 'package:journalocracy_mobile/presentation/paper_theme.dart';
import 'package:journalocracy_mobile/story/story_gallery_page.dart';
import 'package:journalocracy_mobile/story/story_replay_strip.dart';
import 'package:journalocracy_mobile/presentation/platform_layout.dart';

import '../campaign/campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage;
import '../campaign/campaign_widget_test.dart' show prepareCampaignRouteAssets;
import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;
import '../support/story_storage.dart';
import '../support/sensor_capture.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late CampaignLibrary library;
  setUp(prepareCampaignRouteAssets);
  setUpAll(() async {
    library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    await loadSensorCaptureFonts();
  });
  testWidgets(
    'iOS retains its verified settings, inline controls and chapter CG strip',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      expect(adaptiveAndroidMenus, isFalse);
      final settings = PreferencesController(
        storage: () async => MemoryPreferencesStorage(),
      );
      await settings.load();
      addTearDown(settings.dispose);
      final theme = paperTheme();
      expect(theme.appBarTheme.toolbarHeight, isNull);
      expect(theme.appBarTheme.titleTextStyle, isNull);
      await tester.pumpWidget(
        MaterialApp(
          theme: theme,
          home: PreferencesPage(controller: settings),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('game-volume')), findsOneWidget);
      expect(find.byKey(const ValueKey('motion-sensitivity')), findsOneWidget);
      expect(find.text('Device status and calibration'), findsOneWidget);
      expect(find.text('Audio and haptics'), findsNothing);
      await tester.pumpWidget(
        MaterialApp(
          theme: theme,
          home: ControlsPage(controller: settings),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.byType(Slider), findsNWidgets(4));
      final campaign = CampaignController(
        library: () async => library,
        storage: () async => MemoryCampaignStorage(),
        storyStorage: () async => MemoryStoryStorage.handled(),
      );
      await campaign.load();
      await campaign.stories.initialize();
      addTearDown(campaign.dispose);
      await tester.pumpWidget(
        MaterialApp(
          theme: theme,
          home: CampaignPage(controller: campaign),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.byType(StoryReplayStrip), findsOneWidget);
      expect(find.byKey(const ValueKey('story-replay-0')), findsOneWidget);
      expect(find.byTooltip('Story gallery'), findsNothing);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
    variant: TargetPlatformVariant.only(TargetPlatform.iOS),
  );
  // Constraint families, not model names: short/wide phones, display zoom,
  // cutouts, navigation insets, tablets, narrow windows and enlarged text.
  for (final size in [
    const Size(640, 288),
    const Size(715, 328),
    const Size(844, 390),
    const Size(960, 432),
    const Size(1280, 800),
  ]) {
    for (final scale in [1.0, 1.3, 2.0]) {
      testWidgets('responsive menus at $size / text $scale', (tester) async {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        const safe = EdgeInsets.fromLTRB(20, 0, 20, 16);
        final settings = PreferencesController(
          storage: () async => MemoryPreferencesStorage(),
        );
        await settings.load();
        addTearDown(settings.dispose);
        final campaign = CampaignController(
          library: () async => library,
          storage: () async => MemoryCampaignStorage(),
          storyStorage: () async => MemoryStoryStorage.handled(),
        );
        await campaign.load();
        await campaign.stories.initialize();
        addTearDown(campaign.dispose);
        Future<void> mount(Widget page) async {
          await tester.pumpWidget(
            MaterialApp(
              theme: paperTheme(),
              builder: (context, child) => MediaQuery(
                data: MediaQuery.of(context).copyWith(
                  padding: safe,
                  viewPadding: safe,
                  textScaler: TextScaler.linear(scale),
                ),
                child: RepaintBoundary(key: sensorCaptureKey, child: child!),
              ),
              home: page,
            ),
          );
          await tester.pumpAndSettle();
        }

        void visible(Finder finder) {
          expect(finder.hitTestable(), findsOneWidget);
          final rect = tester.getRect(finder);
          expect(rect.left, greaterThanOrEqualTo(safe.left));
          expect(rect.top, greaterThanOrEqualTo(safe.top));
          expect(rect.right, lessThanOrEqualTo(size.width - safe.right + .1));
          expect(
            rect.bottom,
            lessThanOrEqualTo(size.height - safe.bottom + .1),
          );
        }

        void singleLine(String label) {
          final rich = find.descendant(
            of: find.text(label),
            matching: find.byType(RichText),
          );
          final paragraph = tester.renderObject<RenderParagraph>(rich);
          expect(paragraph.didExceedMaxLines, isFalse, reason: label);
          final lines = paragraph
              .getBoxesForSelection(
                TextSelection(baseOffset: 0, extentOffset: label.length),
              )
              .map((b) => b.top)
              .toSet();
          expect(lines, hasLength(1), reason: label);
        }

        final name = '${size.width.toInt()}x${size.height.toInt()}-$scale';
        await mount(ControlsPage(controller: settings));
        for (final label in ['Save', 'Undo', 'Back']) {
          visible(find.text(label));
          singleLine(label);
        }
        expect(tester.takeException(), isNull);
        if (scale == 1 || size.width == 715) {
          await captureSensorGame(tester, 'controls-$name');
        }

        await mount(CampaignPage(controller: campaign));
        for (var chapter = 1; chapter <= 5; chapter++) {
          await tester.tap(
            find.byTooltip('$chapter · ${library.chapters[chapter]}'),
          );
          await tester.pumpAndSettle();
          visible(find.byKey(const ValueKey('campaign-start')));
          if (scale == 1) {
            for (final level in library.story.where(
              (s) => s.chapter == chapter,
            )) {
              visible(find.byKey(ValueKey('campaign-card-${level.id}')));
            }
            final gridScroll = find.descendant(
              of: find.byType(GridView),
              matching: find.byType(Scrollable),
            );
            expect(
              tester
                  .state<ScrollableState>(gridScroll)
                  .position
                  .maxScrollExtent,
              0,
              reason: 'Every stage fits without scrolling at $size',
            );
          }
          expect(find.byKey(const ValueKey('story-replay-0')), findsNothing);
          expect(tester.takeException(), isNull);
        }
        if (scale == 1 || size.width == 715) {
          await captureSensorGame(tester, 'journey-$name');
        }
        await tester.tap(find.byTooltip('Story gallery'));
        await tester.pumpAndSettle();
        expect(find.byType(StoryGalleryPage), findsOneWidget);
        for (var i = 0; i < 6; i++) {
          final replay = find.byKey(ValueKey('story-replay-$i'));
          if (scale == 1) visible(replay);
        }
        expect(tester.takeException(), isNull);
        if (scale == 1 || size.width == 715) {
          await captureSensorGame(tester, 'stories-$name');
        }
        // Replace the route tree, so the next page starts at the root again.
        await tester.pumpWidget(const SizedBox.shrink());
        await mount(PreferencesPage(controller: settings));
        for (final label in [
          'Controls',
          'Audio and haptics',
          'Motion and sensors',
        ]) {
          if (scale == 1) visible(find.text(label));
        }
        expect(tester.takeException(), isNull);
        if (scale == 1 || size.width == 715) {
          await captureSensorGame(tester, 'settings-$name');
        }
        await tester.ensureVisible(find.text('Audio and haptics'));
        await tester.tap(find.text('Audio and haptics'));
        await tester.pumpAndSettle();
        expect(find.text('Try haptic feedback'), findsOneWidget);
        expect(tester.takeException(), isNull);
        if (scale == 1) await captureSensorGame(tester, 'audio-$name');
        await tester.pumpWidget(const SizedBox.shrink());
        await mount(
          Scaffold(
            body: SafeArea(
              child: LevelMenuPanel(
                page: 'pause',
                title: 'Take a breath',
                children: [
                  const Text('Your place is waiting.'),
                  FilledButton(onPressed: () {}, child: const Text('Continue')),
                  for (final label in [
                    'Restart options',
                    'Stage guide',
                    'Settings',
                    'Return to journey',
                  ])
                    OutlinedButton(onPressed: () {}, child: Text(label)),
                ],
              ),
            ),
          ),
        );
        if (scale == 1) {
          for (final label in [
            'Continue',
            'Restart options',
            'Stage guide',
            'Settings',
            'Return to journey',
          ]) {
            visible(find.text(label));
          }
          await captureSensorGame(tester, 'pause-$name');
        }
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pump();
      });
    }
  }
}
