import 'dart:async';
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
import 'package:journalocracy_mobile/main.dart';
import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/public_play/api.dart';
import 'package:journalocracy_mobile/public_play/protocol.dart';
import 'package:journalocracy_mobile/public_play/public_play_page.dart';
import 'package:journalocracy_mobile/public_play/public_level_page.dart';
import 'package:journalocracy_mobile/public_play/services.dart';

import 'support.dart';

class PageApi extends RecordingApi {
  bool v2 = false, hidden = false, mismatch = false;
  int starts = 0, details = 0, browses = 0;
  PublicStage get stage {
    final row = fixture(v2 ? 2 : 1)['stage'] as Map<String, dynamic>;
    final document = jsonDecode(
      File(
        v2
            ? 'test/fixtures/prism-crossing-approved-v1.json'
            : 'assets/levels/first-fold.v1.json',
      ).readAsStringSync(),
    );
    row['document'] = document;
    row['version']['snapshot']['contentHash'] = mismatch
        ? '0' * 64
        : v2
        ? LevelDocumentV2.parse(document).contentHash
        : LevelDocumentV1.parse(document).contentHash;
    row['version']['snapshot']['title'] = v2 ? document['title'] : 'First fold';
    row['version']['sources'] = v2
        ? (LevelDocumentV2.parse(document).channels
              .map((c) => c.source.name)
              .toSet()
              .toList()
            ..sort())
        : [];
    return PublicStage.parse(row);
  }

  @override
  Future<PublicStage> detail(PublicAddress address) async {
    details++;
    if (hidden) {
      throw const PlaytestRequestException(
        404,
        'PUBLIC_PLAY_UNAVAILABLE',
        'This version is unavailable.',
      );
    }
    return stage;
  }

  @override
  Future<PublicPage> browse(PublicFilter filter, {String? cursor}) async {
    browses++;
    return PublicPage(hidden ? [] : [stage], null);
  }

  @override
  Future<PublicPlayEntry> start(PublicStage selected) async {
    starts++;
    if (hidden) {
      throw const PlaytestRequestException(
        404,
        'PUBLIC_PLAY_UNAVAILABLE',
        'This version is unavailable.',
      );
    }
    return PublicPlayEntry.parse(
      {...stage.toJson(), 'resultGrant': entry().grant.toJson()},
      selected,
      now: now,
    );
  }
}

class DelayedGrantApi extends PageApi {
  final grant = Completer<PublicPlayEntry>();

  @override
  Future<PublicPlayEntry> start(PublicStage selected) {
    starts++;
    return grant.future;
  }
}

Future<void> frames(WidgetTester tester) async {
  for (var frame = 0; frame < 30; frame++) {
    await tester.pump(const Duration(milliseconds: 16));
  }
}

Future<LevelGame> startRun(
  WidgetTester tester,
  PublicPlayServices services,
  PageApi api,
) async {
  await tester.pumpWidget(
    MaterialApp(
      home: PublicDetailPage(
        services: services,
        address: entry().stage.address,
      ),
    ),
  );
  await tester.pumpAndSettle();
  await tester.ensureVisible(find.text('Play this public version'));
  await tester.tap(find.text('Play this public version'));
  await frames(tester);
  return tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
      as LevelGame;
}

Future<void> walkToGoal(WidgetTester tester, LevelGame game) async {
  await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
  for (var frame = 0; frame < 350; frame++) {
    game.update(1 / 60);
  }
  await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
  await tester.pump();
  await tester.pump();
  expect(game.simulation.phase, LevelPhase.completed);
}

void main() {
  testWidgets(
    'leaving public detail during a grant request cannot open the cancelled run',
    (tester) async {
      final api = DelayedGrantApi();
      final services = PublicPlayServices(
        api: api,
        storage: () async => MemoryStorage(),
      );
      addTearDown(services.dispose);
      await tester.pumpWidget(
        MaterialApp(home: PublicPlayPage(services: services)),
      );
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('First fold'));
      await tester.tap(find.text('First fold'));
      await tester.pumpAndSettle();
      final detailState = tester.state(find.byType(PublicDetailPage));
      final detailRoute = ModalRoute.of(detailState.context)!;
      await tester.ensureVisible(find.text('Play this public version'));
      await tester.tap(find.text('Play this public version'));
      await tester.pump();
      expect(api.starts, 1);

      await tester.pageBack();
      await tester.pump();
      expect(detailRoute.isCurrent, isFalse);
      expect(detailState.mounted, isTrue);
      expect(detailRoute.animation!.status, AnimationStatus.reverse);
      api.grant.complete(PublicPlayEntry(api.stage, entry().grant));
      await tester.pump();
      await tester.pump();
      expect(find.byType(PublicLevelPage), findsNothing);
      expect(api.reports, isEmpty);
      await tester.pumpAndSettle();
      expect(find.byType(PublicDetailPage), findsNothing);
      expect(find.byType(PublicPlayPage), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
  testWidgets(
    'public fixed-version entry obtains grant then real keyboard completion survives an uncertain receipt',
    (tester) async {
      final api = PageApi()..errorStatus = 0, disk = MemoryStorage();
      final services = PublicPlayServices(api: api, storage: () async => disk);
      addTearDown(services.dispose);
      final game = await startRun(tester, services, api);
      expect(api.starts, 1);
      expect(api.reports, isEmpty);
      await walkToGoal(tester, game);
      expect(api.reports, hasLength(1));
      final result = api.reports.single;
      expect(result.completion.contentHash, game.contentHash);
      expect(
        result.completion.json['durationMs'],
        (game.simulation.elapsedSeconds * 1000).round(),
      );
      expect(result.completion.json['attempts'], game.simulation.attempts);
      expect(result.completion.json['inputUsage'], {
        'movement': ['keyboard'],
        'world': [],
      });
      expect(disk.state.pending, hasLength(1));
      api.errorStatus = null;
      await tester.ensureVisible(find.text('Retry sending public results'));
      await tester.tap(find.text('Retry sending public results'));
      await tester.pump();
      await tester.pump();
      expect(api.reports, hasLength(2));
      expect(api.reports.last.canonical, result.canonical);
      expect(disk.state.pending, isEmpty);
      expect(disk.state.history, hasLength(1));
      expect(
        find.text('Received by the workshop for this public version.'),
        findsOneWidget,
      );
      expect(
        tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game,
        same(game),
      );
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
  testWidgets(
    'fixed approved Prism snapshot retains its replay and reports only after actual goal',
    (tester) async {
      final api = PageApi()..v2 = true;
      // The published snapshot remains immutable when the campaign is revised.
      expect(
        (api.stage.document as LevelDocumentV2).contentHash,
        'ec733d39aa0b13e8cd640f7a357a39fe1d0c8361d87382d87c22b35b5269a350',
      );
      final owned = PublicPlayServices(
        api: api,
        storage: () async => MemoryStorage(),
      );
      addTearDown(owned.dispose);
      await tester.pumpWidget(
        MaterialApp(
          home: PublicDetailPage(
            services: owned,
            address: entry().stage.address,
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Play an input replay'));
      await tester.tap(find.text('Play an input replay'));
      await tester.pumpAndSettle();
      await tester.enterText(
        find.byType(TextField),
        File('assets/replays/prism-crossing.json').readAsStringSync(),
      );
      await tester.ensureVisible(find.text('Validate run replay'));
      await tester.tap(find.text('Validate run replay'));
      await tester.pump();
      expect(api.starts, 0);
      expect(api.reports, isEmpty);
      await tester.ensureVisible(find.text('Play replay from start'));
      await tester.tap(find.text('Play replay from start'));
      await frames(tester);
      final game =
          tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
              as LevelGame;
      for (var frame = 0; frame < 600; frame++) {
        game.update(1 / 60);
      }
      await tester.pump();
      await tester.pump();
      expect(game.simulation.phase, LevelPhase.completed);
      expect(api.starts, 1);
      expect(api.reports, hasLength(1));
      expect(api.reports.single.completion.contentHash, game.contentHash);
      expect(api.reports.single.completion.json['inputUsage'], {
        'movement': ['replay'],
        'world': [
          {
            'source': 'stability',
            'origins': ['replay'],
          },
          {
            'source': 'relativeRotation',
            'origins': ['replay'],
          },
        ],
      });
      expect(
        find.text('Received by the workshop for this public version.'),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
  testWidgets(
    'hash mismatch or a hidden version never starts game; public browsing has empty and refresh states',
    (tester) async {
      final api = PageApi()..mismatch = true;
      final services = PublicPlayServices(
        api: api,
        storage: () async => MemoryStorage(),
      );
      addTearDown(services.dispose);
      await tester.pumpWidget(
        MaterialApp(
          home: PublicDetailPage(
            services: services,
            address: entry().stage.address,
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Play this public version'), findsNothing);
      expect(find.byType(GameWidget<LevelGame>), findsNothing);
      expect(api.starts, 0);
      api.mismatch = false;
      await tester.tap(find.text('Reload fixed version'));
      await tester.pumpAndSettle();
      api.hidden = true;
      await tester.ensureVisible(find.text('Play this public version'));
      await tester.tap(find.text('Play this public version'));
      await tester.pumpAndSettle();
      expect(find.text('This version is unavailable.'), findsOneWidget);
      expect(find.byType(GameWidget<LevelGame>), findsNothing);
      await tester.pumpWidget(
        MaterialApp(home: PublicPlayPage(services: services)),
      );
      await tester.pumpAndSettle();
      expect(
        find.text('No reviewed stages match these filters.'),
        findsOneWidget,
      );
      api.hidden = false;
      await tester.ensureVisible(find.text('Refresh stages'));
      await tester.tap(find.text('Refresh stages'));
      await tester.pumpAndSettle();
      expect(find.text('First fold'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets(
    'cold public link opens fixed detail without granting; Home exposes published stages',
    (tester) async {
      final api = PageApi();
      final owned = PublicPlayServices(
        api: api,
        storage: () async => MemoryStorage(),
      );
      addTearDown(owned.dispose);
      tester.binding.platformDispatcher.defaultRouteNameTestValue =
          entry().stage.address.appLink;
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      addTearDown(
        tester.binding.platformDispatcher.clearDefaultRouteNameTestValue,
      );
      await tester.pumpWidget(SwayboundApp(publicPlay: owned));
      await tester.pumpAndSettle();
      expect(find.byType(PublicDetailPage), findsOneWidget);
      expect(api.starts, 0);
      expect(api.details, 1);
      final route = ModalRoute.of(
        tester.element(find.byType(PublicDetailPage)),
      )!;
      expect(route.settings.name, '/public-stage');
      expect(route.settings.arguments, isNull);
      await tester.pageBack();
      await tester.pumpAndSettle();
      expect(find.text('Play Official Levels'), findsOneWidget);
      await tester.tap(find.text('Workshop'));
      await tester.pumpAndSettle();
      expect(find.text('Published stages'), findsOneWidget);
      expect(find.text('Enter workshop playtest'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
}
