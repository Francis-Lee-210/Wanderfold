import '../support/touch_controls.dart';
import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/main.dart';
import 'package:journalocracy_mobile/playtests/link_inbox.dart';
import 'package:journalocracy_mobile/playtests/playtest_page.dart';
import 'package:journalocracy_mobile/playtests/qr_scanner_page.dart';
import 'package:journalocracy_mobile/playtests/services.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';

import '../support/level_recovery.dart';
import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;

import 'playtest_page_test.dart' show WidgetApi;
import 'result_queue_test.dart' show MemoryStorage;

// Public, non-issued credentials. No grant in the local database uses these.
final linkA = 'swaybound://play/session?token=${'A' * 43}';
final linkB = 'swaybound://play/session?token=${'B' * 43}';
final linkC = 'swaybound://play/session?token=${'C' * 43}';
const invalidNotice = 'Link notice';

Future<WidgetApi> boot(WidgetTester tester, {String initial = '/'}) async {
  // These routing/result tests do not host a native playback plugin. Audio
  // ordering is exercised separately through the injected GameAudio boundary.
  final preferencesStore = MemoryPreferencesStorage()
    ..value = const PlayerPreferences(music: false, soundEffects: false);
  final preferences = PreferencesController(
    storage: () async => preferencesStore,
  );
  await preferences.load();
  addTearDown(preferences.dispose);
  final api = WidgetApi();
  final services = PlaytestServices(
    api: api,
    storage: () async => MemoryStorage(),
  );
  tester.binding.platformDispatcher.defaultRouteNameTestValue = initial;
  tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
  addTearDown(() async {
    await tester.pumpWidget(const SizedBox.shrink());
    services.dispose();
    tester.binding.platformDispatcher.clearDefaultRouteNameTestValue();
  });
  await tester.pumpWidget(
    SwayboundApp(playtests: services, preferences: preferences),
  );
  await tester.pumpAndSettle();
  return api;
}

Future<void> sendLink(WidgetTester tester, String link) async {
  final reply = await tester.binding.defaultBinaryMessenger
      .handlePlatformMessage(
        SystemChannels.navigation.name,
        const JSONMethodCodec().encodeMethodCall(
          MethodCall('pushRouteInformation', {'location': link, 'state': null}),
        ),
        null,
      );
  expect(const JSONMethodCodec().decodeEnvelope(reply!), isTrue);
  await tester.pump();
}

String fieldValue(WidgetTester tester) =>
    tester.widget<TextField>(find.byType(TextField)).controller!.text;

Future<void> finishTransition(WidgetTester tester, Finder page) async {
  await tester.pump();
  await tester.pump();
  final route = ModalRoute.of(tester.element(page))!;
  for (
    var frame = 0;
    frame < 120 && route.animation!.status != AnimationStatus.completed;
    frame++
  ) {
    await tester.pump(const Duration(milliseconds: 16));
  }
  expect(route.animation!.status, AnimationStatus.completed);
}

void main() {
  test('inbox retains one latest link, coalesces active links and permits reopening', () {
    final inbox = PlaytestLinkInbox();
    addTearDown(inbox.dispose);
    inbox.receive(linkA);
    inbox.receive(linkA);
    expect(inbox.openNext(), linkA);
    inbox.receive(linkA);
    expect(inbox.openNext(), isNull);
    inbox.receive(linkB);
    inbox.receive(linkC);
    inbox.receive(linkA);
    inbox.closeActive();
    expect(inbox.openNext(), linkC);
    inbox.closeActive();
    expect(inbox.openNext(), isNull);
    inbox.receive(linkA);
    expect(inbox.openNext(), linkA);
  });

  test(
    'invalid input preserves a pending valid link and retains no raw text',
    () {
      final inbox = PlaytestLinkInbox();
      addTearDown(inbox.dispose);
      inbox.receive(linkA);
      inbox.receive('swaybound://play/session?token=malformed');
      expect(inbox.hasInvalidLink, isTrue);
      expect(inbox.openNext(), linkA);
      inbox.closeActive();
      expect(inbox.openNext(), isNull);
      inbox.dismissInvalidLink();
      expect(inbox.hasInvalidLink, isFalse);
    },
  );

  test('system links reject PINs, extra fields, alternate destinations and overlong data', () {
    for (final invalid in [
      '123456',
      'https://example.invalid/session?token=${'A' * 43}',
      linkA.replaceFirst('//play/', '//other/'),
      linkA.replaceFirst('/session?', '/session/extra?'),
      linkA.replaceFirst('//play/', '//user@play/'),
      linkA.replaceFirst('//play/', '//play:3000/'),
      '$linkA#fragment',
      '$linkA&token=${'B' * 43}',
      '$linkA&next=http://127.0.0.1:3000',
      'swaybound://play/session?token=%ff',
      'x' * 10000,
    ]) {
      final inbox = PlaytestLinkInbox();
      inbox.receive(invalid);
      expect(inbox.hasInvalidLink, isTrue);
      expect(inbox.openNext(), isNull);
      inbox.dispose();
    }
  });

  final platforms = TargetPlatformVariant({
    TargetPlatform.android,
    TargetPlatform.iOS,
  });
  testWidgets(
    'cold link establishes Home and prefills without resolving or starting capture',
    (tester) async {
      final api = await boot(tester, initial: linkA);
      expect(find.byType(PlaytestPage), findsOneWidget);
      expect(fieldValue(tester), linkA);
      expect(api.resolves, 0);
      expect(find.byType(QrScannerPage), findsNothing);
      expect(find.byType(GameWidget<LevelGame>), findsNothing);
      final route = ModalRoute.of(tester.element(find.byType(PlaytestPage)))!;
      expect(route.settings.name, '/playtest');
      expect(route.settings.arguments, isNull);
      await tester.pageBack();
      await tester.pumpAndSettle();
      expect(controlSemantics('Wanderfold'), findsOneWidget);
      expect(find.byType(PlaytestPage), findsNothing);
      expect(tester.takeException(), isNull);
    },
    variant: platforms,
  );

  testWidgets(
    'malformed cold and warm routes stay on Home with a dismissible notice',
    (tester) async {
      final api = await boot(tester, initial: '$linkA&extra=secret');
      expect(find.byType(PlaytestPage), findsNothing);
      expect(find.text(invalidNotice), findsOneWidget);
      expect(find.textContaining('extra=secret'), findsNothing);
      expect(tester.takeException(), isNull);
      await tester.tap(find.text(invalidNotice));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Dismiss link notice'));
      await tester.pumpAndSettle();
      expect(find.text(invalidNotice), findsNothing);
      await sendLink(tester, linkA.replaceFirst('//play/', '//other/'));
      await tester.pumpAndSettle();
      expect(find.text(invalidNotice), findsOneWidget);
      expect(find.byType(PlaytestPage), findsNothing);
      expect(api.resolves, 0);
      expect(tester.takeException(), isNull);
    },
    variant: platforms,
  );

  testWidgets(
    'warm links coalesce until Back and a later delivery may reopen',
    (tester) async {
      final api = await boot(tester);
      await sendLink(tester, linkA);
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextField), '001234');
      await sendLink(tester, linkA);
      await tester.pumpAndSettle();
      expect(fieldValue(tester), '001234');
      await sendLink(tester, linkB);
      await sendLink(tester, linkC);
      await tester.pumpAndSettle();
      expect(fieldValue(tester), '001234');
      await tester.pageBack();
      await tester.pumpAndSettle();
      expect(fieldValue(tester), linkC);
      await tester.pageBack();
      await tester.pumpAndSettle();
      expect(find.byType(PlaytestPage), findsNothing);
      await sendLink(tester, linkA);
      await tester.pumpAndSettle();
      expect(fieldValue(tester), linkA);
      expect(api.resolves, 0);
    },
    variant: platforms,
  );

  testWidgets(
    'background links wait for resume and do not start network work',
    (tester) async {
      final api = await boot(tester);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      await sendLink(tester, linkA);
      await tester.pumpAndSettle();
      expect(find.byType(PlaytestPage), findsNothing);
      expect(api.resolves, 0);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();
      expect(fieldValue(tester), linkA);
      expect(api.resolves, 0);
    },
    variant: platforms,
  );

  testWidgets(
    'system links preserve scanner and manually entered PIN until returning Home',
    (tester) async {
      final api = await boot(tester);
      await tester.tap(find.text('Workshop'));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Enter workshop playtest'));
      await tester.tap(find.text('Enter workshop playtest'));
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextField), '001234');
      await tester.tap(find.text('Scan workshop QR'));
      await tester.pumpAndSettle();
      final scanner = tester.state(find.byType(QrScannerPage));
      await sendLink(tester, linkA);
      await tester.pumpAndSettle();
      expect(tester.state(find.byType(QrScannerPage)), same(scanner));
      expect(find.text('Start camera'), findsOneWidget);
      await tester.tap(find.text('Use PIN instead'));
      await tester.pumpAndSettle();
      expect(fieldValue(tester), '001234');
      await tester.pageBack();
      await tester.pumpAndSettle();
      expect(find.text('Workshop'), findsOneWidget);
      expect(find.byType(PlaytestPage), findsNothing);
      await tester.pageBack();
      await tester.pumpAndSettle();
      expect(fieldValue(tester), linkA);
      expect(api.resolves, 0);
    },
    variant: platforms,
  );

  testWidgets(
    'explicit Load verifies the snapshot; later links retain the actual game until exit',
    (tester) async {
      final api = await boot(tester, initial: linkA);
      api.mismatch = true;
      await tester.tap(find.text('Load playtest'));
      await tester.pumpAndSettle();
      expect(find.textContaining('Snapshot hash mismatch'), findsOneWidget);
      expect(find.byType(GameWidget<LevelGame>), findsNothing);
      api.mismatch = false;
      await tester.tap(find.text('Load playtest'));
      await tester.pumpAndSettle();
      expect(api.credential, {'token': 'A' * 43});
      await tester.ensureVisible(find.text('Play verified snapshot'));
      await tester.tap(find.text('Play verified snapshot'));
      await finishTransition(tester, find.byType(PlaytestLevelPage));
      final game = tester
          .widget<GameWidget>(find.byType(GameWidget<LevelGame>))
          .game;
      await sendLink(tester, linkB);
      await sendLink(tester, '$linkA&unexpected=true');
      expect(
        tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game,
        same(game),
      );
      expect(api.resolves, 2);
      await tester.tap(find.byTooltip('Exit level'));
      await confirmLeaveLevel(tester);
      await tester.pumpAndSettle();
      expect(find.text('Play verified snapshot'), findsOneWidget);
      await tester.pageBack();
      await tester.pumpAndSettle();
      expect(fieldValue(tester), linkB);
      expect(api.resolves, 2);
      expect(tester.takeException(), isNull);
    },
    variant: platforms,
  );
}
