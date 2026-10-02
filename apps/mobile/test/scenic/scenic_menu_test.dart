import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/level_hud.dart';
import 'package:journalocracy_mobile/gameplay/level_menu.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_page.dart';
import 'package:journalocracy_mobile/gameplay/thumb_controls.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_page.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';
import 'package:journalocracy_mobile/presentation/paper_theme.dart';

import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;
import '../support/game_audio.dart';
import 'scenic_controller_test.dart' show emptyArt;

Future<void> tapMenu(WidgetTester tester, String text) async {
  await tester.ensureVisible(find.text(text));
  await tester.tap(find.text(text));
  await tester.pump();
}

void main() {
  late ScenicStage stage;
  setUpAll(() async {
    stage = await ScenicStage.load((p) => File(p).readAsString());
  });

  Future<ScenicController> mount(
    WidgetTester tester, {
    Future<bool> Function()? save,
    PreferencesController? preferences,
    bool pushed = false,
  }) async {
    tester.view.physicalSize = const Size(874, 402);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final c = ScenicController(
      stage: stage,
      loadArt: (_) => emptyArt(),
      audio: AudioProbe(),
      saveCheckpoint: (_) async => save == null ? true : await save(),
      onCompleted: (_) {},
    );
    // Menu-only fixtures leave art unloaded, so no mock scene is painted.
    // Campaign tests separately exercise the complete production art and HUD.
    c.busy = true;
    final navigator = GlobalKey<NavigatorState>();
    Widget app = MaterialApp(
      navigatorKey: navigator,
      theme: paperTheme(),
      home: pushed
          ? const Scaffold(body: Text('Journey fixture'))
          : ScenicPage(controller: c),
    );
    if (preferences != null) {
      app = PreferencesScope(controller: preferences, child: app);
    }
    await tester.pumpWidget(app);
    if (pushed) {
      unawaited(
        navigator.currentState!.push<void>(
          MaterialPageRoute(builder: (_) => ScenicPage(controller: c)),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
    }
    c.busy = false;
    return c;
  }

  testWidgets(
    'shared pause menus replace each other and Escape returns to pause',
    (tester) async {
      final c = await mount(tester);
      expect(find.byType(LevelHud), findsOneWidget);
      expect(find.byType(LevelMenuPanel), findsOneWidget);
      expect(
        find.descendant(
          of: find.byType(ScenicPage),
          matching: find.byType(ModalBarrier),
        ),
        findsOneWidget,
      );
      expect(find.text('Take a breath'), findsOneWidget);
      expect(find.byType(ThumbControls), findsNothing);
      await tapMenu(tester, 'Stage guide');
      expect(find.byType(LevelGuideStep), findsNWidgets(11));
      expect(find.byType(LevelMenuPanel), findsOneWidget);
      expect(find.text('Take a breath'), findsNothing);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pump();
      expect(find.text('Take a breath'), findsOneWidget);
      expect(c.run.paused, isTrue);
      await tapMenu(tester, 'Restart options');
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Return to checkpoint'),
            )
            .onPressed,
        isNull,
      );
      expect(find.text('Restart entire level'), findsOneWidget);
      await tapMenu(tester, 'Back to pause');
      for (final size in [const Size(667, 375), const Size(1194, 834)]) {
        tester.view.physicalSize = size;
        await tester.pump();
        expect(tester.takeException(), isNull);
      }
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );

  testWidgets(
    'settings returns to paused shared menu without resuming travel',
    (tester) async {
      final preferences = PreferencesController(
        storage: () async => MemoryPreferencesStorage(),
      );
      await preferences.load();
      addTearDown(preferences.dispose);
      final c = await mount(tester, preferences: preferences);
      await tapMenu(tester, 'Settings');
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.byType(PreferencesPage), findsOneWidget);
      expect(c.run.paused, isTrue);
      Navigator.of(tester.element(find.byType(PreferencesPage))).pop();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('Take a breath'), findsOneWidget);
      expect(c.run.paused, isTrue);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );

  testWidgets(
    'failed save keeps the route and unsaved exit requires its own confirmation',
    (tester) async {
      final pending = Completer<bool>();
      var saves = 0;
      final c = await mount(
        tester,
        pushed: true,
        save: () {
          saves++;
          return pending.future;
        },
      );
      await tapMenu(tester, 'Return to journey');
      expect(find.text('Leave this level?'), findsOneWidget);
      await tapMenu(tester, 'Leave level');
      expect(c.saving, isTrue);
      expect(find.text('Saving checkpoint…'), findsOneWidget);
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Leave level'),
            )
            .onPressed,
        isNull,
      );
      pending.complete(false);
      await tester.pump();
      await tester.pump();
      expect(find.byType(ScenicPage), findsOneWidget);
      expect(find.text('Retry saving checkpoint'), findsOneWidget);
      await tapMenu(tester, 'Leave without saving');
      expect(find.text('Leave without saving?'), findsOneWidget);
      expect(find.byType(LevelMenuPanel), findsOneWidget);
      expect(
        find.text('Only the last successfully saved checkpoint will remain.'),
        findsOneWidget,
      );
      await tapMenu(tester, 'Leave without saving');
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('Journey fixture'), findsOneWidget);
      expect(saves, 1);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(c.closed, isTrue);
      expect(tester.takeException(), isNull);
    },
  );
}
