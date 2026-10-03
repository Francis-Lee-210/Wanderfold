import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/story/story_catalogue.dart';
import 'package:journalocracy_mobile/story/story_progress.dart';
import 'package:journalocracy_mobile/story/story_storage.dart';
import 'package:journalocracy_mobile/story/story_page_painter.dart';
import 'package:journalocracy_mobile/story/story_playback_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';

import '../support/story_storage.dart';
export '../support/story_storage.dart';
import '../campaign/campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;

Future<ui.Image> tinyImage(String _) async {
  final recorder = ui.PictureRecorder();
  ui.Canvas(recorder).drawColor(const ui.Color(0xff88aaaa), ui.BlendMode.src);
  final picture = recorder.endRecording();
  try {
    return await picture.toImage(233, 100);
  } finally {
    picture.dispose();
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late CampaignLibrary library;
  late StoryCatalogue catalogue;
  setUpAll(() async {
    library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    catalogue = StoryCatalogue.decode(
      await File('assets/art/story-cg/catalogue.json').readAsString(),
    );
  });
  CampaignController campaign(
    MemoryCampaignStorage store,
    MemoryStoryStorage story,
  ) {
    final c = CampaignController(
      library: () async => library,
      storage: () async => store,
      storyStorage: () async => story,
    );
    addTearDown(c.dispose);
    return c;
  }

  test(
    'six stable stories, every asset and full-page-first reading order',
    () async {
      expect(catalogue.sequences.map((s) => s.id), storyIds);
      var images = 0;
      for (final s in catalogue.sequences) {
        expect(s.at(0).panel, -1);
        expect(s.transcript, isNotEmpty);
        for (final page in s.pages) {
          expect(await File(page.image).exists(), isTrue);
          images++;
          for (final panel in page.panels) {
            final bytes = await File(panel.image).readAsBytes();
            images++;
            final data = ByteData.sublistView(bytes);
            final size = ui.Size(
              data.getUint32(16).toDouble(),
              data.getUint32(20).toDouble(),
            );
            for (final ratio in [16 / 9, 19.5 / 9, 20 / 9, 21 / 9]) {
              final rect = StoryPagePainter.shotSource(
                size,
                ratio,
                panel.essential,
              );
              expect(
                rect.width / rect.height,
                closeTo(ratio, .0001),
                reason: '${panel.id} needs more illustrated overscan',
              );
              final essential = ui.Rect.fromLTWH(
                panel.essential.left * size.width,
                panel.essential.top * size.height,
                panel.essential.width * size.width,
                panel.essential.height * size.height,
              );
              expect(rect.inflate(.01).contains(essential.topLeft), isTrue);
              expect(rect.inflate(.01).contains(essential.bottomRight), isTrue);
            }
          }
        }
      }
      expect(images, 38);
    },
  );
  test(
    'catalogue rejects duplicate identity, unsafe assets and invalid geometry',
    () async {
      final source = await File('assets/art/story-cg/catalogue.json')
          .readAsString();
      for (final mutate in <void Function(Map)>[
        (raw) => raw['sequences'][1]['id'] = storyIds[0],
        (raw) => raw['sequences'][0]['pages'][0]['image'] =
            'https://example.test/x.png',
        (raw) => raw['sequences'][0]['pages'][0]['panels'][0]['focus'] = [
          -1,
          0,
          1,
          1,
        ],
      ]) {
        final raw = jsonDecode(source) as Map;
        mutate(raw);
        expect(
          () => StoryCatalogue.decode(jsonEncode(raw)),
          throwsFormatException,
        );
      }
    },
  );
  test(
    'fresh intro once, watched and skipped distinct, no campaign mutation',
    () async {
      final storage = MemoryCampaignStorage(), stories = MemoryStoryStorage();
      final c = campaign(storage, stories);
      await c.stories.initialize();
      final before = c.progress.encode();
      expect(await c.stories.queue(0), isTrue);
      await c.stories.bookmark(storyIds[0], 2, 1);
      await c.stories.outcome(storyIds[0], StoryOutcome.skipped);
      expect(
        stories.value!.records[storyIds[0]]!.outcome,
        StoryOutcome.skipped,
      );
      await c.stories.handedOff(storyIds[0]);
      expect(await c.stories.queue(0), isFalse);
      expect(c.progress.encode(), before);
      expect(await c.stories.queue(1), isFalse);
    },
  );
  test(
    'missing sidecar on established campaign backfills without a replay storm',
    () async {
      final store = MemoryCampaignStorage(), story = MemoryStoryStorage();
      for (final level in library.story) {
        store.value = store.value.completed(level, campaignRun());
      }
      final before = store.value.encode();
      final c = campaign(store, story);
      await c.stories.initialize();
      expect(c.stories.progress.records.length, 6);
      expect(
        c.stories.progress.records.values.every(
          (r) => r.outcome == StoryOutcome.legacyHandled,
        ),
        isTrue,
      );
      for (var i = 0; i < 6; i++) {
        expect(await c.stories.queue(i), isFalse);
      }
      expect(store.value.encode(), before);
    },
  );
  test('post-clear crash before intent reconciles a new profile without duplicate clear', () async {
    final store = MemoryCampaignStorage(), story = MemoryStoryStorage();
    final first = campaign(store, story);
    await first.stories.initialize();
    for (final level in library.story.take(15)) {
      first.complete(level, campaignRun());
    }
    await first.retrySave();
    final before = store.value.encode();
    final reopened = campaign(store, story);
    await reopened.stories.initialize();
    expect(reopened.stories.unlocked(2), isTrue);
    expect(reopened.stories.handled(2), isFalse);
    expect(await reopened.stories.queue(2), isTrue);
    await reopened.stories.outcome(storyIds[2], StoryOutcome.watched);
    expect(store.value.encode(), before);
    expect(store.value.cleared['glowworm-cavern']!.clears, 1);
  });
  test('legacy 5-4 access alone never proves Sky Tower completion', () async {
    final store = MemoryCampaignStorage()
      ..value = CampaignProgress(generation: 8, legacyRoundDoorAccess: true);
    final c = campaign(store, MemoryStoryStorage());
    await c.stories.initialize();
    expect(c.stories.unlocked(4), isFalse);
    expect(c.stories.unlocked(5), isFalse);
  });
  test(
    'validated orchard checkpoint unlocks CG05; tower entry does not',
    () async {
      for (final section in [9, 10]) {
        final store = MemoryCampaignStorage();
        for (final level in library.story.take(16)) {
          store.value = store.value.completed(level, campaignRun());
        }
        final stage = library.byId('nz-scenic-journey');
        final run = ScenicRun(stage.scenic!)..inspect(section);
        store.value = store.value.checkpointSaved(stage.id, run.snapshot());
        final c = campaign(store, MemoryStoryStorage());
        await c.stories.initialize();
        expect(c.stories.unlocked(4), section == 10);
      }
    },
  );
  test(
    'unreadable story never erases campaign or overwrites protected bytes',
    () async {
      final store = MemoryCampaignStorage(),
          story = MemoryStoryStorage()..failRead = true;
      store.value = store.value.completed(library.story.first, campaignRun());
      final before = store.value.encode();
      final c = campaign(store, story);
      await c.stories.initialize();
      expect(c.stories.readFailed, isTrue);
      expect(await c.stories.queue(0), isFalse);
      await c.stories.save();
      expect(story.value, isNull);
      expect(store.value.encode(), before);
      story.failRead = false;
      await c.stories.retry();
      expect(c.stories.readFailed, isFalse);
    },
  );
  test(
    'retrying protected story storage retains new session outcomes',
    () async {
      final store = MemoryCampaignStorage(),
          story = MemoryStoryStorage()..failRead = true;
      for (final level in library.story.take(14)) {
        store.value = store.value.completed(level, campaignRun());
      }
      final c = campaign(store, story);
      await c.stories.initialize();
      c.complete(library.byId('glowworm-cavern'), campaignRun());
      await c.retrySave();
      await c.stories.reconcile();
      expect(await c.stories.queue(2), isTrue);
      await c.stories.bookmark(storyIds[2], 2, 1);
      await c.stories.outcome(storyIds[2], StoryOutcome.watched);
      await c.stories.retry();
      expect(
        c.stories.progress.records[storyIds[2]]!.outcome,
        StoryOutcome.watched,
      );
      story.failRead = false;
      await c.stories.retry();
      expect(c.stories.readFailed, isFalse);
      expect(story.value!.records[storyIds[2]]!.outcome, StoryOutcome.watched);
      expect(story.value!.records[storyIds[2]]!.step, 2);
      expect(story.value!.pending!.handoff, isTrue);
    },
  );
  test('story initialization awaits an in-flight campaign load', () async {
    final gate = Completer<CampaignLibrary>();
    final c = CampaignController(
      library: () => gate.future,
      storage: () async => MemoryCampaignStorage(),
      storyStorage: () async => MemoryStoryStorage(),
    );
    addTearDown(c.dispose);
    final a = c.load(), b = c.stories.initialize();
    expect(c.loading, isTrue);
    expect(c.stories.initialized, isFalse);
    gate.complete(library);
    await Future.wait([a, b]);
    expect(c.stories.initialized, isTrue);
    expect(await c.stories.queue(0), isTrue);
  });
  test(
    'interruption on the initial overview retains a started bookmark',
    () async {
      final store = MemoryCampaignStorage(), story = MemoryStoryStorage();
      final c = campaign(store, story);
      await c.stories.queue(0);
      expect(c.stories.progress.records[storyIds[0]]!.started, isFalse);
      await c.stories.bookmark(storyIds[0], 0, 1);
      final reopened = campaign(store, story);
      await reopened.stories.initialize();
      expect(reopened.stories.progress.records[storyIds[0]]!.step, 0);
      expect(reopened.stories.progress.records[storyIds[0]]!.started, isTrue);
      expect(reopened.stories.progress.pending!.id, storyIds[0]);
    },
  );
  test(
    'serialized writes retain newest bookmark and retry failed outcome',
    () async {
      final story = MemoryStoryStorage();
      final c = campaign(MemoryCampaignStorage(), story);
      await c.stories.initialize();
      await c.stories.queue(0);
      story.gate = Completer<void>();
      final a = c.stories.bookmark(storyIds[0], 1, 1);
      await Future<void>.delayed(Duration.zero);
      final b = c.stories.bookmark(storyIds[0], 3, 1);
      story.gate!.complete();
      await Future.wait([a, b]);
      expect(story.peak, 1);
      expect(story.value!.records[storyIds[0]]!.step, 3);
      story.failWrite = true;
      await c.stories.outcome(storyIds[0], StoryOutcome.watched);
      expect(c.stories.dirty, isTrue);
      expect(c.stories.error, isNotNull);
      story.failWrite = false;
      await c.stories.retry();
      expect(c.stories.dirty, isFalse);
    },
  );
  test(
    'durable reset intent resumes after campaign reset write fails',
    () async {
      final store = MemoryCampaignStorage(), story = MemoryStoryStorage();
      final c = campaign(store, story);
      await c.stories.initialize();
      await c.stories.queue(0);
      await c.stories.outcome(storyIds[0], StoryOutcome.watched);
      store.failWrite = true;
      await c.stories.reset();
      expect(story.value!.resetPending, isTrue);
      store.failWrite = false;
      final reopened = campaign(store, story);
      await reopened.stories.initialize();
      expect(story.value!.resetPending, isFalse);
      expect(reopened.stories.progress.records, isEmpty);
      expect(await reopened.stories.queue(0), isTrue);
    },
  );
  test(
    'two file slots recover corruption and protect unknown future formats',
    () async {
      final directory = await Directory.systemTemp.createTemp('story-storage-');
      addTearDown(() => directory.delete(recursive: true));
      final store = FileStoryStorage(directory);
      await store.read();
      await store.write(StoryProgress(generation: 1));
      await store.write(StoryProgress(generation: 2));
      await store.file(1).writeAsString('broken');
      final loaded = await FileStoryStorage(directory).read();
      expect(loaded.recovered, isTrue);
      expect(loaded.progress.generation, 1);
      const future = '{"schemaVersion":99}';
      await store.file(1).writeAsString(future);
      final guarded = FileStoryStorage(directory);
      await expectLater(guarded.read(), throwsFormatException);
      await expectLater(
        guarded.write(StoryProgress(generation: 3)),
        throwsFormatException,
      );
      expect(await store.file(1).readAsString(), future);
    },
  );
  test(
    'player pauses time, preserves bookmark and owns bounded decoded images',
    () async {
      final bookmarks = <int>[];
      final c = StoryPlaybackController(
        catalogue.sequences.first,
        loadImage: tinyImage,
        onBookmark: (step) async => bookmarks.add(step),
      );
      addTearDown(c.dispose);
      await c.initialize();
      expect(c.position.panel, -1);
      expect(c.pageImage, isNotNull);
      await c.pause();
      final elapsed = c.elapsed;
      c.tick(const Duration(seconds: 10));
      expect(c.elapsed, elapsed);
      await c.manual(1);
      expect(c.position.panel, 0);
      expect(c.panelImage, isNotNull);
      expect(c.decodedBytes, lessThan(48 * 1024 * 1024));
      expect(bookmarks.last, 1);
      expect(c.paused, isTrue);
      final pausedElapsed = c.elapsed;
      await c.play();
      c.tick(const Duration(milliseconds: 50));
      expect(c.elapsed, pausedElapsed + .05);
      await c.close();
      expect(c.decodedBytes, 0);
    },
  );
}
