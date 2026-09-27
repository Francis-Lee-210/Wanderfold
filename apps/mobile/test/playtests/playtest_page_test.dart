import 'dart:convert';
import 'dart:io';

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/playtests/playtest_page.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';
import 'package:journalocracy_mobile/playtests/services.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';

import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;

import 'protocol_test.dart' show fixture, FakeTransport;
import 'result_queue_test.dart' show now, MemoryStorage;

class WidgetApi extends PlaytestApi {
  WidgetApi() : super(FakeTransport(), clock: () => now);
  final accepted = <String, PlaytestReport>{};
  int resolves = 0, reports = 0;
  bool mismatch = false, loseReply = false, v2 = false;
  Map<String, String>? credential;
  @override
  Future<ResolvedPlaytest> resolve(String text) async {
    credential = parsePlaytestCredential(text);
    resolves++;
    final row = fixture(v2 ? 2 : 1)['resolved'] as Map<String, dynamic>;
    final document = jsonDecode(
      File(
        v2
            ? 'assets/levels/firstlight-quay.v2.json'
            : 'assets/levels/first-fold.v1.json',
      ).readAsStringSync(),
    );
    row['snapshot']['document'] = document;
    if (v2) row['snapshot']['title'] = document['title'];
    row['snapshot']['contentHash'] = mismatch
        ? '0' * 64
        : v2
        ? LevelDocumentV2.parse(document).contentHash
        : LevelDocumentV1.parse(document).contentHash;
    return ResolvedPlaytest.parse(row, now: now);
  }

  @override
  Future<ResultReceipt> report(
    String sessionId,
    String token,
    PlaytestReport report,
  ) async {
    reports++;
    if (accepted.containsKey(report.id) &&
        accepted[report.id]!.canonical != report.canonical) {
      throw StateError('A retry changed its payload');
    }
    accepted[report.id] = report;
    if (loseReply) {
      loseReply = false;
      throw const PlaytestRequestException(
        0,
        'TIMEOUT',
        'The response was lost.',
      );
    }
    return ResultReceipt(newCompletionId(), now);
  }
}

Future<void> openHub(WidgetTester tester, PlaytestServices services) async {
  // These routing/result tests do not host a native playback plugin. Audio
  // ordering is exercised separately through the injected GameAudio boundary.
  final preferencesStore = MemoryPreferencesStorage()
    ..value = const PlayerPreferences(music: false, soundEffects: false);
  final preferences = PreferencesController(
    storage: () async => preferencesStore,
  );
  await preferences.load();
  addTearDown(preferences.dispose);
  await tester.pumpWidget(
    PreferencesScope(
      controller: preferences,
      child: MaterialApp(home: PlaytestPage(services: services)),
    ),
  );
  await tester.pumpAndSettle();
}

Future<LevelGame> enterRun(WidgetTester tester) async {
  await tester.enterText(find.byType(TextField), '001234');
  await tester.tap(find.text('Load playtest'));
  await tester.pumpAndSettle();
  await tester.ensureVisible(find.text('Play verified snapshot'));
  await tester.tap(find.text('Play verified snapshot'));
  await tester.pump();
  for (var index = 0; index < 25; index++) {
    await tester.pump(const Duration(milliseconds: 16));
  }
  return tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
      as LevelGame;
}

Future<void> complete(WidgetTester tester, LevelGame game) async {
  await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
  for (var index = 0; index < 350; index++) {
    game.update(1 / 60);
  }
  await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
  await tester.pump();
  await tester.pump();
  expect(game.simulation.phase, LevelPhase.completed);
}

void main() {
  testWidgets(
    'verified snapshot replay is reviewed, invalidated on edit, then reports the actual completed route',
    (tester) async {
      final api = WidgetApi()..v2 = true;
      final services = PlaytestServices(
        api: api,
        storage: () async => MemoryStorage(),
      );
      addTearDown(services.dispose);
      await openHub(tester, services);
      await tester.enterText(find.byType(TextField), '001234');
      await tester.tap(find.text('Load playtest'));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Replay this snapshot'));
      await tester.tap(find.text('Replay this snapshot'));
      await tester.pumpAndSettle();
      final text = File('assets/replays/firstlight-quay.json')
          .readAsStringSync();
      final wrong = jsonDecode(text) as Map<String, dynamic>;
      wrong['contentHash'] = '0' * 64;
      await tester.enterText(find.byType(TextField), jsonEncode(wrong));
      await tester.ensureVisible(find.text('Validate run replay'));
      await tester.tap(find.text('Validate run replay'));
      await tester.pump();
      expect(
        find.text('This replay belongs to a different map snapshot.'),
        findsOneWidget,
      );
      expect(find.text('Play replay from start'), findsNothing);
      expect(api.reports, 0);
      await tester.enterText(find.byType(TextField), text);
      await tester.ensureVisible(find.text('Validate run replay'));
      await tester.tap(find.text('Validate run replay'));
      await tester.pump();
      expect(
        find.text('531 ticks · 4.4 seconds · snapshot matches'),
        findsOneWidget,
      );
      expect(find.byType(GameWidget<LevelGame>), findsNothing);
      await tester.enterText(find.byType(TextField), '{');
      await tester.pump();
      expect(find.text('Play replay from start'), findsNothing);
      await tester.ensureVisible(find.text('Load matching example'));
      await tester.tap(find.text('Load matching example'));
      await tester.pump();
      await tester.ensureVisible(find.text('Play replay from start'));
      await tester.tap(find.text('Play replay from start'));
      await tester.pump();
      for (var frame = 0; frame < 25; frame++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      final game =
          tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
              as LevelGame;
      for (var frame = 0; frame < 350; frame++) {
        game.update(1 / 60);
      }
      await tester.pump();
      await tester.pump();
      expect(find.text('Light restored'), findsOneWidget);
      expect(api.reports, 1);
      final report = api.accepted.values.single;
      expect(report.contentHash, game.contentHash);
      expect(report.json['durationMs'], 4425);
      expect(report.json['attempts'], 1);
      expect(report.json['inputUsage'], {
        'movement': ['replay'],
        'world': [],
      });
      expect(find.text('Received by the local workshop.'), findsWidgets);
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Play again'),
            )
            .onPressed,
        isNull,
      );
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
  testWidgets('invalid credentials and mismatched snapshot never open a game', (
    tester,
  ) async {
    final api = WidgetApi();
    final services = PlaytestServices(
      api: api,
      storage: () async => MemoryStorage(),
    );
    addTearDown(services.dispose);
    await openHub(tester, services);
    await tester.enterText(find.byType(TextField), 'bad');
    await tester.tap(find.text('Load playtest'));
    await tester.pumpAndSettle();
    expect(api.resolves, 0);
    expect(find.text('Play verified snapshot'), findsNothing);
    api.mismatch = true;
    await tester.enterText(find.byType(TextField), '001234');
    await tester.tap(find.text('Load playtest'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Snapshot hash mismatch'), findsOneWidget);
    expect(find.byType(GameWidget<LevelGame>), findsNothing);
  });
  testWidgets(
    'actual gameplay queues one exact result and lost replies retry without replacing the run',
    (tester) async {
      final api = WidgetApi()..loseReply = true;
      final services = PlaytestServices(
        api: api,
        storage: () async => MemoryStorage(),
      );
      addTearDown(services.dispose);
      await openHub(tester, services);
      final game = await enterRun(tester);
      expect(api.credential, {'pin': '001234'});
      await complete(tester, game);
      final report = api.accepted.values.single;
      expect(report.contentHash, game.contentHash);
      expect(
        report.json['durationMs'],
        (game.simulation.elapsedSeconds * 1000).round(),
      );
      expect(report.json['attempts'], game.simulation.attempts);
      expect(report.json['inputUsage'], {
        'movement': ['keyboard'],
        'world': [],
      });
      expect(find.textContaining('Saved on this device.'), findsOneWidget);
      for (var index = 0; index < 10; index++) {
        game.update(1);
      }
      expect(api.reports, 1);
      await tester.ensureVisible(find.text('Retry sending results'));
      await tester.tap(find.text('Retry sending results'));
      await tester.pump();
      await tester.pump();
      expect(api.reports, 2);
      expect(api.accepted, hasLength(1));
      expect(
        find.descendant(
          of: find.byType(PlaytestLevelPage),
          matching: find.text('Received by the local workshop.'),
        ),
        findsOneWidget,
      );
      expect(
        tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game,
        same(game),
      );
      await tester.ensureVisible(find.text('Play again'));
      await tester.tap(find.text('Play again'));
      await tester.pump();
      await complete(tester, game);
      expect(api.accepted, hasLength(2));
      expect(api.accepted.values.last.json['attempts'], 2);
    },
  );
  testWidgets(
    'failed local save blocks restart and exit until the same completion is saved',
    (tester) async {
      final api = WidgetApi();
      final storage = MemoryStorage();
      final services = PlaytestServices(api: api, storage: () async => storage);
      addTearDown(services.dispose);
      await openHub(tester, services);
      final game = await enterRun(tester);
      storage.fail = true;
      await complete(tester, game);
      expect(api.reports, 0);
      expect(find.text('Retry saving result'), findsOneWidget);
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Play again'),
            )
            .onPressed,
        isNull,
      );
      await tester.ensureVisible(find.text('Return home'));
      await tester.tap(find.text('Return home'));
      await tester.pump();
      expect(find.text('Light restored'), findsOneWidget);
      storage.fail = false;
      await tester.ensureVisible(find.text('Retry saving result'));
      await tester.tap(find.text('Retry saving result'));
      await tester.pump();
      await tester.pump();
      expect(api.reports, 1);
      expect(
        find.descendant(
          of: find.byType(PlaytestLevelPage),
          matching: find.text('Received by the local workshop.'),
        ),
        findsOneWidget,
      );
      await tester.ensureVisible(find.text('Return home'));
      await tester.tap(find.text('Return home'));
      await tester.pumpAndSettle();
      expect(find.text('Local playtest'), findsOneWidget);
    },
  );
}
