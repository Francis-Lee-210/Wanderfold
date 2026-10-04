import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_page.dart';
import 'package:journalocracy_mobile/campaign/campaign_audio_notice.dart';
import 'package:journalocracy_mobile/story/story_player_page.dart';
import 'package:journalocracy_mobile/story/story_gallery_page.dart';
import 'package:journalocracy_mobile/story/story_catalogue.dart';
import 'package:journalocracy_mobile/story/story_progress.dart';

import '../campaign/campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage;
import '../support/story_storage.dart';

Future<void> settleStoryRoute(WidgetTester tester, Finder target) async {
  for (var i = 0; i < 80; i++) {
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 20)),
    );
    await tester.pump(const Duration(milliseconds: 16));
    for (final element in target.evaluate()) {
      final route = ModalRoute.of(element);
      if (route?.isCurrent == true &&
          route?.animation?.status == AnimationStatus.completed) {
        return;
      }
    }
  }
  expect(target, findsOneWidget);
}

void main() {
  testWidgets(
    'official Home auto intro once; unlocked replay preserves campaign, story and selected card',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final library = await tester.runAsync(
        () => CampaignLibrary.bundled(bundle: CampaignFileBundle()),
      );
      final bytes = <String, ByteData>{};
      await tester.runAsync(() async {
        await for (final file in Directory(
          'assets/art/story-cg',
        ).list(recursive: true)) {
          if (file is File) {
            bytes[file.path] = ByteData.sublistView(await file.readAsBytes());
          }
        }
      });
      rootBundle.evict('assets/art/story-cg/catalogue.json');
      tester.binding.defaultBinaryMessenger.setMockMessageHandler(
        'flutter/assets',
        (message) async {
          final name = const StringCodec().decodeMessage(message)!;
          if (name == 'AssetManifest.bin') {
            return const StandardMessageCodec().encodeMessage({});
          }
          return bytes[name];
        },
      );
      addTearDown(
        () => tester.binding.defaultBinaryMessenger.setMockMessageHandler(
          'flutter/assets',
          null,
        ),
      );
      for (final name in [
        'xyz.luan/audioplayers.global/events',
        'xyz.luan/audioplayers',
        'xyz.luan/audioplayers.global',
      ]) {
        tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
          MethodChannel(name),
          (call) async {
            if (name == 'xyz.luan/audioplayers' && call.method == 'create') {
              final channel = MethodChannel(
                'xyz.luan/audioplayers/events/${(call.arguments as Map)['playerId']}',
              );
              tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
                channel,
                (_) async => null,
              );
              addTearDown(
                () => tester.binding.defaultBinaryMessenger
                    .setMockMethodCallHandler(channel, null),
              );
            }
            return null;
          },
        );
        addTearDown(
          () => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
            MethodChannel(name),
            null,
          ),
        );
      }
      final disk = MemoryCampaignStorage(), storyDisk = MemoryStoryStorage();
      final c = CampaignController(
        library: () async => library!,
        storage: () async => disk,
        storyStorage: () async => storyDisk,
      );
      addTearDown(c.dispose);
      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) => Scaffold(
              body: FilledButton(
                onPressed: () => openOfficialJourney(context, c),
                child: const Text('Play Official Levels'),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Play Official Levels'));
      await tester.pump();
      expect(find.byType(CampaignAudioNotice), findsOneWidget);
      await tester.pump();
      await tester.pump(CampaignAudioNotice.duration);
      await tester.pump();
      await settleStoryRoute(tester, find.byType(StoryPlayerPage));
      expect(c.progress.lastStage, isNull);
      expect(c.progress.cleared, isEmpty);
      expect(c.stories.progress.pending!.id, storyIds[0]);
      await tester.tap(find.byTooltip('Skip story'));
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(FilledButton, 'Skip story'));
      await settleStoryRoute(tester, find.byType(CampaignPage));
      expect(
        c.stories.progress.records[storyIds[0]]!.outcome,
        StoryOutcome.skipped,
      );
      expect(c.stories.progress.pending, isNull);
      final campaignBytes = c.progress.encode(),
          storyBytes = c.stories.progress.encode();
      final selected = tester
          .widget<Text>(find.byKey(const ValueKey('campaign-selected-stage')))
          .data;
      await tester.tap(find.byTooltip('Story gallery'));
      await settleStoryRoute(tester, find.byType(StoryGalleryPage));
      await tester.tap(find.byKey(const ValueKey('story-replay-0')));
      await settleStoryRoute(tester, find.byType(StoryPlayerPage));
      await tester.tap(find.byTooltip('Close replay'));
      await settleStoryRoute(tester, find.byType(StoryGalleryPage));
      Navigator.of(tester.element(find.byType(StoryGalleryPage))).pop();
      await settleStoryRoute(tester, find.byType(CampaignPage));
      expect(c.progress.encode(), campaignBytes);
      expect(c.stories.progress.encode(), storyBytes);
      expect(
        tester
            .widget<Text>(find.byKey(const ValueKey('campaign-selected-stage')))
            .data,
        selected,
      );
      Navigator.of(tester.element(find.byType(CampaignPage))).pop();
      await tester.pumpAndSettle();
      await tester.tap(find.text('Play Official Levels'));
      await tester.pump();
      expect(find.byType(CampaignAudioNotice), findsOneWidget);
      await tester.pump();
      await tester.pump(CampaignAudioNotice.duration);
      await tester.pump();
      await settleStoryRoute(tester, find.byType(CampaignPage));
      expect(find.byType(StoryPlayerPage), findsNothing);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );
}
