import 'dart:async';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/campaign/campaign_storage.dart';

import 'campaign_test.dart' show CampaignFileBundle, campaignRun;

void main() {
  late Directory parent;
  late Directory directory;
  late FileCampaignStorage store;

  File slot(int index) => File('${directory.path}/progress-$index.json');
  Future<CampaignProgress> readSlot(int index) async =>
      CampaignProgress.decode(await slot(index).readAsString());
  Future<void> seed(int index, int generation) async {
    await directory.create(recursive: true);
    await slot(index).writeAsString(
      CampaignProgress(generation: generation).encode(),
      flush: true,
    );
  }

  setUp(() async {
    parent = await Directory.systemTemp.createTemp('swaybound-save-slots.');
    directory = Directory('${parent.path}/campaign-v1');
    store = FileCampaignStorage(directory);
  });
  tearDown(() => parent.delete(recursive: true));

  test(
    'skipped generations retain the last two successful disk snapshots',
    () async {
      expect((await store.read()).progress.generation, 0);
      await store.write(CampaignProgress(generation: 1));
      await store.write(CampaignProgress(generation: 3));
      expect((await readSlot(0)).generation, 1);
      expect((await readSlot(1)).generation, 3);
      await store.write(CampaignProgress(generation: 5));
      expect((await readSlot(0)).generation, 5);
      expect((await readSlot(1)).generation, 3);
      await slot(0).writeAsString('damaged latest copy');
      final recovered = await FileCampaignStorage(directory).read();
      expect(recovered.recovered, isTrue);
      expect(recovered.progress.generation, 3);
    },
  );

  for (final latestSlot in [0, 1]) {
    for (final loadFirst in [false, true]) {
      test(
        'reopening selects the actual latest slot $latestSlot (read first: $loadFirst)',
        () async {
          await seed(latestSlot, 8);
          await seed(1 - latestSlot, 6);
          final saved = await slot(latestSlot).readAsBytes();
          final reopened = FileCampaignStorage(directory);
          if (loadFirst) {
            expect((await reopened.read()).progress.generation, 8);
          }
          await reopened.write(CampaignProgress(generation: 10));
          expect(await slot(latestSlot).readAsBytes(), saved);
          expect((await readSlot(1 - latestSlot)).generation, 10);
          await reopened.write(CampaignProgress(generation: 12));
          expect((await readSlot(latestSlot)).generation, 12);
          expect((await readSlot(1 - latestSlot)).generation, 10);
        },
      );
    }
  }

  test(
    'recovery replaces the corrupt copy while retaining the usable fallback',
    () async {
      await seed(0, 1);
      await seed(1, 3);
      await slot(1).writeAsBytes([0xff, 0xfe]);
      final fallback = await slot(0).readAsBytes();
      final recovered = await store.read();
      expect(recovered.recovered, isTrue);
      expect(recovered.progress.generation, 1);
      await store.write(CampaignProgress(generation: 4));
      expect(await slot(0).readAsBytes(), fallback);
      expect((await readSlot(1)).generation, 4);
      expect((await FileCampaignStorage(directory).read()).recovered, isFalse);
      await slot(1).writeAsString('damaged again');
      expect(
        (await FileCampaignStorage(directory).read()).progress.generation,
        1,
      );
    },
  );

  test('an old parity-based save is loaded and retained on the next skipped revision', () async {
    await seed(1, 1);
    await seed(0, 2);
    expect((await store.read()).progress.generation, 2);
    await store.write(CampaignProgress(generation: 4));
    expect((await readSlot(0)).generation, 2);
    expect((await readSlot(1)).generation, 4);
  });

  for (final failRename in [false, true]) {
    test(
      '${failRename ? 'rename' : 'temporary write'} failure does not advance the slot',
      () async {
        await store.write(CampaignProgress(generation: 1));
        final saved = await slot(0).readAsBytes();
        // Real filesystem failures, without changing production IO boundaries.
        final blocked = Directory('${slot(1).path}${failRename ? '' : '.tmp'}');
        await blocked.create();
        await File('${blocked.path}/keep').writeAsString('obstruction');
        await expectLater(
          store.write(CampaignProgress(generation: 3)),
          throwsA(isA<FileSystemException>()),
        );
        expect(await slot(0).readAsBytes(), saved);
        await blocked.delete(recursive: true);
        await store.write(CampaignProgress(generation: 5));
        expect(await slot(0).readAsBytes(), saved);
        expect((await readSlot(1)).generation, 5);
        await store.write(CampaignProgress(generation: 7));
        expect((await readSlot(0)).generation, 7);
        expect((await readSlot(1)).generation, 5);
      },
    );
  }

  test(
    'an interrupted temporary file does not become the active backup',
    () async {
      await seed(0, 1);
      final temporary = File('${slot(1).path}.tmp');
      await temporary.writeAsString(CampaignProgress(generation: 99).encode());
      expect((await store.read()).progress.generation, 1);
      await store.write(CampaignProgress(generation: 3));
      expect((await readSlot(0)).generation, 1);
      expect((await readSlot(1)).generation, 3);
      expect(await temporary.exists(), isFalse);
    },
  );

  for (final futureFormat in [false, true]) {
    test(
      '${futureFormat ? 'future' : 'unreadable'} saves block implicit writes even without an initial read',
      () async {
        await seed(0, 1);
        if (!futureFormat) await slot(0).writeAsString('invalid copy');
        await slot(1).writeAsString(
          futureFormat
              ? '{"schemaVersion":999,"keep":"original"}'
              : 'invalid copy',
        );
        final before = [
          await slot(0).readAsBytes(),
          await slot(1).readAsBytes(),
        ];
        await expectLater(
          store.write(CampaignProgress(generation: 3)),
          throwsFormatException,
        );
        expect(await slot(0).readAsBytes(), before[0]);
        expect(await slot(1).readAsBytes(), before[1]);
      },
    );
  }

  test(
    'a failed reload cannot reuse an earlier successful slot selection',
    () async {
      await seed(0, 1);
      await store.read();
      await slot(1).writeAsString('{"schemaVersion":999,"keep":"original"}');
      final future = await slot(1).readAsBytes();
      await expectLater(store.read(), throwsFormatException);
      await expectLater(
        store.write(CampaignProgress(generation: 3)),
        throwsFormatException,
      );
      expect(await slot(1).readAsBytes(), future);
      expect((await readSlot(0)).generation, 1);
    },
  );

  test(
    'explicit reset preserves the old directory and restarts slot ownership',
    () async {
      await store.write(
        CampaignProgress(generation: 1, lastStage: 'firstlight-quay'),
      );
      final original = await slot(0).readAsBytes();
      await store.preserveBeforeReset();
      await store.write(CampaignProgress(generation: 1));
      expect((await readSlot(0)).lastStage, isNull);
      expect(await slot(1).exists(), isFalse);
      final archive = (await parent.list().toList())
          .whereType<Directory>()
          .singleWhere((entry) => entry.path.contains('.preserved-'));
      expect(
        await File('${archive.path}/progress-0.json').readAsBytes(),
        original,
      );
      await store.write(CampaignProgress(generation: 3));
      expect((await readSlot(0)).generation, 1);
      expect((await readSlot(1)).generation, 3);
    },
  );

  test(
    'controller-coalesced revisions keep two recoverable real files',
    () async {
      final library = await CampaignLibrary.bundled(
        bundle: CampaignFileBundle(),
      );
      final gated = _GatedStorage(store);
      final controller = CampaignController(
        library: () async => library,
        storage: () async => gated,
      );
      addTearDown(controller.dispose);
      addTearDown(() {
        if (!gated.release.isCompleted) gated.release.complete();
      });
      await controller.load();
      controller.complete(library.story.first, campaignRun());
      await gated.started.future;
      controller.enter(library.story.first);
      controller.complete(library.byId('sway-channel'), campaignRun());
      gated.release.complete();
      await controller.retrySave();
      expect(gated.generations, [1, 3]);
      expect(controller.dirty, isFalse);
      final files = await directory
          .list()
          .where((entry) => entry.path.endsWith('.json'))
          .toList();
      expect(files, hasLength(2));
      final snapshots = [await readSlot(0), await readSlot(1)];
      expect(snapshots.map((value) => value.generation).toList()..sort(), [
        1,
        3,
      ]);
      final newest = snapshots.indexWhere((value) => value.generation == 3);
      await slot(newest).writeAsString('damaged after app exit');
      final reloaded = CampaignController(
        library: () async => library,
        storage: () async => FileCampaignStorage(directory),
      );
      addTearDown(reloaded.dispose);
      await reloaded.load();
      expect(reloaded.recovered, isTrue);
      expect(reloaded.readFailed, isFalse);
      expect(reloaded.progress.generation, 1);
      expect(reloaded.progress.cleared.keys, [library.story.first.id]);
      expect(reloaded.canPlay(library.byId('sway-channel')), isTrue);
    },
  );
}

class _GatedStorage implements CampaignStorage {
  _GatedStorage(this.storage);
  final FileCampaignStorage storage;
  final started = Completer<void>();
  final release = Completer<void>();
  final generations = <int>[];

  @override
  Future<ProgressLoad> read() => storage.read();

  @override
  Future<void> preserveBeforeReset() => storage.preserveBeforeReset();

  @override
  Future<void> write(CampaignProgress progress) async {
    generations.add(progress.generation);
    if (generations.length == 1) {
      started.complete();
      await release.future;
    }
    await storage.write(progress);
  }
}
