import '../support/story_storage.dart';

import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_page.dart';
import 'package:journalocracy_mobile/campaign/campaign_stage_card.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';
import 'package:journalocracy_mobile/presentation/paper_palette.dart';

import '../support/level_recovery.dart';
import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;
import 'campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;
import 'campaign_widget_test.dart' show prepareCampaignRouteAssets, routeFrames;

const _captureKey = ValueKey('campaign-capture');

Future<void> _capture(WidgetTester tester, String name, Size size) async {
  final output = Platform.environment['SWAYBOUND_CAMPAIGN_CAPTURE'];
  if (output == null) return;
  final boundary = tester.renderObject<RenderRepaintBoundary>(
    find.byKey(_captureKey),
  );
  await tester.runAsync(() async {
    final image = await boundary.toImage();
    expect(image.width, size.width.toInt());
    expect(image.height, size.height.toInt());
    final data = await image.toByteData(format: ui.ImageByteFormat.png);
    final file = File('$output/$name.png');
    await file.parent.create(recursive: true);
    await file.writeAsBytes(data!.buffer.asUint8List());
    image.dispose();
  });
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late CampaignLibrary library;
  setUp(prepareCampaignRouteAssets);
  setUpAll(() async {
    library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    if (Platform.environment['SWAYBOUND_CAMPAIGN_CAPTURE'] == null) return;
    final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK'];
    if (sdk == null) return;
    for (final entry in {
      'Roboto': '$sdk/bin/cache/artifacts/material_fonts/Roboto-Regular.ttf',
      'MaterialIcons':
          '$sdk/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
      'Georgia': '/System/Library/Fonts/Supplemental/Georgia.ttf',
    }.entries) {
      final file = File(entry.value);
      if (!await file.exists()) continue;
      final loader = FontLoader(entry.key)
        ..addFont(file.readAsBytes().then(ByteData.sublistView));
      await loader.load();
    }
  });

  for (final layout in [
    (
      name: 'journey-844x390',
      size: const Size(844, 390),
      safe: const EdgeInsets.fromLTRB(47, 0, 47, 21),
      scale: 1.0,
    ),
    (
      name: 'journey-568x320',
      size: const Size(568, 320),
      safe: EdgeInsets.zero,
      scale: 1.0,
    ),
    (
      name: 'journey-large-text',
      size: const Size(844, 390),
      safe: const EdgeInsets.fromLTRB(47, 0, 47, 21),
      scale: 1.8,
    ),
  ]) {
    testWidgets(
      '${layout.name} keeps selection, optional guides and launch usable',
      (tester) async {
        tester.view.physicalSize = layout.size;
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final store = MemoryCampaignStorage();
        for (final level in library.story.take(2)) {
          store.value = store.value.completed(level, campaignRun());
        }
        final originalProgress = store.value.encode();
        final controller = CampaignController(
          // These stage regressions predate CGs; story entry has its own coverage.
          storyStorage: () async => MemoryStoryStorage.handled(),
          library: () async => library,
          storage: () async => store,
        );
        await controller.load();
        addTearDown(controller.dispose);
        final settingsStore = MemoryPreferencesStorage()
          ..value = const PlayerPreferences(music: false, soundEffects: false);
        final preferences = PreferencesController(
          storage: () async => settingsStore,
        );
        await preferences.load();
        addTearDown(preferences.dispose);
        await tester.pumpWidget(
          PreferencesScope(
            controller: preferences,
            child: MaterialApp(
              theme: ThemeData(
                fontFamily: 'Roboto',
                colorScheme: ColorScheme.fromSeed(
                  seedColor: PaperPalette.moss,
                  primary: PaperPalette.ink,
                  surface: PaperPalette.paper,
                ),
                scaffoldBackgroundColor: PaperPalette.mist,
              ),
              builder: (context, child) => MediaQuery(
                data: MediaQuery.of(context).copyWith(
                  textScaler: TextScaler.linear(layout.scale),
                  padding: layout.safe,
                  viewPadding: layout.safe,
                  disableAnimations: true,
                ),
                child: RepaintBoundary(key: _captureKey, child: child!),
              ),
              home: Builder(
                builder: (context) => Scaffold(
                  body: Center(
                    child: FilledButton(
                      onPressed: () => Navigator.push<void>(
                        context,
                        MaterialPageRoute(
                          builder: (_) => CampaignPage(controller: controller),
                        ),
                      ),
                      child: const Text('Open journey'),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.tap(find.text('Open journey'));
        await routeFrames(tester);

        final start = find.byKey(const ValueKey('campaign-start'));
        void expectLaunchVisible() {
          final rect = tester.getRect(start);
          expect(rect.height, greaterThanOrEqualTo(48));
          expect(rect.left, greaterThanOrEqualTo(layout.safe.left));
          expect(
            rect.right,
            lessThanOrEqualTo(layout.size.width - layout.safe.right),
          );
          expect(
            rect.bottom,
            lessThanOrEqualTo(layout.size.height - layout.safe.bottom),
          );
        }

        for (final level in library.story.take(4)) {
          expect(find.text(level.summary), findsNothing);
          expect(find.text(level.briefing.first), findsNothing);
        }
        expect(find.text('2 / 18'), findsOneWidget);
        expectLaunchVisible();
        expect(tester.takeException(), isNull);
        await _capture(tester, layout.name, layout.size);

        Future<void> select(String id, {double scrollDelta = 120}) async {
          final target = find.byKey(ValueKey('campaign-select-$id'));
          if (target.evaluate().isEmpty) {
            await tester.scrollUntilVisible(
              target,
              scrollDelta,
              scrollable: find.descendant(
                of: find.byType(GridView),
                matching: find.byType(Scrollable),
              ),
            );
          }
          await tester.ensureVisible(target);
          await tester.pump();
          await tester.tap(target);
          await tester.pump();
          expectLaunchVisible();
        }

        await select('firstlight-quay', scrollDelta: -120);
        expect(find.text('Play again'), findsOneWidget);
        await select('prism-crossing');
        expect(tester.widget<FilledButton>(start).onPressed, isNull);
        expect(
          tester
              .widget<CampaignStageCard>(
                find.byKey(const ValueKey('campaign-card-prism-crossing')),
              )
              .selected,
          isTrue,
        );
        final info = find.byKey(
          const ValueKey('campaign-guide-prism-crossing'),
        );
        final infoRect = tester.getRect(info);
        expect(infoRect.width, greaterThanOrEqualTo(48));
        expect(infoRect.height, greaterThanOrEqualTo(48));
        await tester.tap(info);
        await routeFrames(tester);
        expect(
          find.byKey(const ValueKey('campaign-stage-guide')),
          findsOneWidget,
        );
        expect(
          find.text(library.byId('prism-crossing').summary),
          findsOneWidget,
        );
        expect(
          tester
              .widget<FilledButton>(
                find.byKey(const ValueKey('campaign-guide-start')),
              )
              .onPressed,
          isNull,
        );
        expect(tester.takeException(), isNull);
        await _capture(tester, '${layout.name}-guide', layout.size);
        final lastLine = find.text(
          library.byId('prism-crossing').briefing.last,
        );
        await Scrollable.ensureVisible(tester.element(lastLine), alignment: 1);
        await tester.pump();
        final readingArea = tester.getRect(
          find.byKey(const ValueKey('campaign-guide-scroll')),
        );
        expect(
          tester.getRect(lastLine).bottom,
          lessThanOrEqualTo(readingArea.bottom + 1),
        );
        expect(
          find.byTooltip('Close stage guide').hitTestable(),
          findsOneWidget,
        );
        await tester.tap(find.byTooltip('Close stage guide'));
        await routeFrames(tester);
        // Selecting cards and reading even locked guides cannot change a save.
        expect(store.value.encode(), originalProgress);

        await select('windridge-walk', scrollDelta: -120);
        expect(tester.widget<FilledButton>(start).onPressed, isNotNull);
        if (layout.scale == 1) {
          await tester.tap(start);
          await routeFrames(tester);
          expect(
            tester.takeException(),
            isNull,
            reason: 'Immediately after Start stage',
          );
          expect(find.byType(LevelScreen), findsOneWidget);
          expect(find.byType(Dialog), findsNothing);
          await tester.tap(find.byTooltip('Pause level'));
          await tester.pump();
          expect(
            tester.takeException(),
            isNull,
            reason: 'Immediately after Pause',
          );
          await tester.ensureVisible(find.text('Return to journey'));
          await tester.tap(find.text('Return to journey'));
          await confirmLeaveLevel(tester);
          await routeFrames(tester);
          expect(find.byType(CampaignPage), findsOneWidget);
          expect(controller.progress.cleared.length, 2);
        }
        await tester.tap(find.byTooltip('Back to home'));
        await routeFrames(tester);
        expect(find.text('Open journey'), findsOneWidget);
        expect(tester.takeException(), isNull);
        await controller.retrySave();
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pump();
      },
    );
  }
}
