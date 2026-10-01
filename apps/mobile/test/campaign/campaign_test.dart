import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/campaign/campaign_storage.dart';
import 'package:journalocracy_mobile/gameplay/run_completion.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

class CampaignFileBundle extends CachingAssetBundle {
  CampaignFileBundle({this.overrides = const {}});
  final Map<String, String> overrides;
  @override
  Future<ByteData> load(String key) async {
    final bytes = overrides.containsKey(key)
        ? utf8.encode(overrides[key]!)
        : await File(key).readAsBytes();
    return ByteData.sublistView(Uint8List.fromList(bytes));
  }
}

class MemoryCampaignStorage implements CampaignStorage {
  CampaignProgress value = CampaignProgress();
  bool failRead = false, failWrite = false;
  int writes = 0, active = 0, peak = 0, preserved = 0;
  Completer<void>? gate;
  @override
  Future<ProgressLoad> read() async {
    if (failRead) throw const FormatException('Fixture unreadable');
    return (progress: value, recovered: false);
  }

  @override
  Future<void> write(CampaignProgress progress) async {
    writes++;
    active++;
    if (active > peak) peak = active;
    try {
      await gate?.future;
      if (failWrite) throw const FileSystemException('Fixture full');
      value = progress;
    } finally {
      active--;
    }
  }

  @override
  Future<void> preserveBeforeReset() async {
    preserved++;
    value = CampaignProgress();
    failRead = false;
  }
}

RunCompletion campaignRun({
  int time = 10000,
  int attempts = 1,
  WorldInputOrigin origin = WorldInputOrigin.equivalent,
}) => RunCompletion(
  attempts: attempts,
  durationMs: time,
  movement: [MovementInputMode.touch],
  world: {
    ChannelSource.tiltX: [origin],
  },
);

void main() {
  late CampaignLibrary library;
  late OfficialLevel retiredGarden;
  setUpAll(() async {
    library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    retiredGarden = OfficialLevel(
      id: 'three-bearings',
      chapter: 2,
      number: 2,
      laboratory: false,
      summary: 'Archived duplicate compass lesson.',
      briefing: [],
      document: LevelDocumentV2.parse(
        jsonDecode(
          await File('assets/levels/three-bearings.v2.json').readAsString(),
        ),
      ),
    );
  });
  test('bundled maps retain workshop identities and reject a mismatched or unsafe manifest', () async {
    expect(library.story.map((e) => e.id), [
      'firstlight-quay',
      'sway-channel',
      'windridge-walk',
      'prism-crossing',
      'north-garden',
      'prism-observatory',
      'chime-relay',
      'echo-workshop',
      'quiet-gallery',
      'colour-garden',
      'shadow-theatre',
      'wind-and-colour',
      'needle-walk',
      'resonant-isles',
      'homeward-light',
      'glowworm-cavern',
      'alpine-ascent',
      'nz-scenic-journey',
      'round-door-journey',
    ]);
    expect(
      library.levels
          .where((level) => level.laboratory)
          .map((level) => level.id),
      ['uncover-lab', 'ambient-lab', 'pressure-lab', 'region-lab'],
    );
    expect(library.levels, hasLength(23));
    for (final chapter in library.chapters.keys) {
      expect(
        library.story
            .where((level) => level.chapter == chapter)
            .map((level) => level.number),
        chapter == 5
            ? [1, 2, 3, 4]
            : chapter == 2
            ? [1, 2, 3]
            : [1, 2, 3, 4],
      );
    }
    final prism = library.byId('prism-observatory');
    final chime = library.byId('chime-relay');
    expect(prism.title, '2-2 · Prism Observatory');
    expect(prism.document.title, '2-3 · Prism Observatory');
    expect(chime.title, '2-3 · Chime Relay');
    expect(chime.document.title, '2-4 · Chime Relay');
    expect(retiredGarden.title, '2-2 · Garden Steps');
    expect(
      retiredGarden.contentHash,
      'b8d735b0fb3c77568de2a6de11f0e10571f59b2fd747c957e85202362281aa33',
    );
    expect(() => library.byId(retiredGarden.id), throwsStateError);
    expect(library.byId('firstlight-quay').document.channels, isEmpty);
    expect(
      library.byId('sway-channel').document.channels.single.source,
      ChannelSource.tiltX,
    );
    for (final change in [
      {'contentHash': '0' * 64},
      {'asset': '../../private.json'},
      {'title': 'Wrong title'},
    ]) {
      final manifest = jsonDecode(
        await File('assets/levels/campaign.json').readAsString(),
      ) as Map;
      (manifest['levels'][0] as Map).addAll(change);
      await expectLater(
        CampaignLibrary.bundled(
          bundle: CampaignFileBundle(
            overrides: {'assets/levels/campaign.json': jsonEncode(manifest)},
          ),
        ),
        throwsFormatException,
      );
    }
  });
  for (final retiredCleared in [false, true]) {
    test(
      'a save last played in retired Garden Steps resumes Prism with its records intact (cleared: $retiredCleared)',
      () async {
        var previous = CampaignProgress();
        for (final level in library.story.take(5)) {
          previous = previous.completed(level, campaignRun(time: 12000));
        }
        previous = previous.entered(retiredGarden.id);
        if (retiredCleared) {
          previous = previous.completed(
            retiredGarden,
            campaignRun(time: 14000, attempts: 2),
          );
        }
        final original = previous.encode();
        final store = MemoryCampaignStorage()
          ..value = CampaignProgress.decode(original);
        final controller = CampaignController(
          library: () async => library,
          storage: () async => store,
        );
        addTearDown(controller.dispose);
        await controller.load();
        final prism = library.byId('prism-observatory');
        expect(controller.progress.suggested(library).id, prism.id);
        expect(controller.canPlay(prism), true);
        expect(controller.canPlay(library.byId('chime-relay')), false);
        expect(library.next(library.byId('north-garden'))?.id, prism.id);
        expect(controller.progress.encode(), original);
        expect(store.writes, 0);
        expect(store.preserved, 0);
        controller.enter(prism);
        await controller.retrySave();
        final restored = CampaignProgress.decode(store.value.encode());
        expect(restored.lastStage, prism.id);
        expect(restored.cleared.length, previous.cleared.length);
        for (final record in previous.cleared.values) {
          expect(restored.cleared[record.id]!.toJson(), record.toJson());
        }
      },
    );
  }
  test('a saved three-stage journey continues into the added chapter without losing bests', () {
    var progress = CampaignProgress();
    for (final level in library.story.take(3)) {
      progress = progress.completed(level, campaignRun(time: 12000));
    }
    final restored = CampaignProgress.decode(progress.encode());
    final crossing = library.byId('prism-crossing');
    final north = library.byId('north-garden');
    expect(restored.suggested(library).id, crossing.id);
    expect(restored.unlocked(library, crossing), true);
    expect(restored.unlocked(library, north), false);
    expect(library.next(crossing)?.id, north.id);
    final chapterTwo = restored.completed(crossing, campaignRun(time: 18000));
    expect(chapterTwo.suggested(library).id, north.id);
    expect(chapterTwo.unlocked(library, north), true);
    for (final level in library.story.take(3)) {
      expect(chapterTwo.cleared[level.id]!.contentHash, level.contentHash);
      expect(chapterTwo.cleared[level.id]!.bestDurationMs, 12000);
      expect(chapterTwo.cleared[level.id]!.clears, 1);
    }
  });
  test('an eight-stage save resumes chapter three and keeps every earlier completion', () async {
    final originalOrder =
        library.story.where((level) => level.chapter <= 2).toList()
          ..insert(5, retiredGarden);
    expect(originalOrder, hasLength(8));
    var previous = CampaignProgress();
    for (final level in originalOrder) {
      previous = previous.completed(
        level,
        campaignRun(time: 12000, attempts: 2),
      );
    }
    final store = MemoryCampaignStorage()
      ..value = CampaignProgress.decode(previous.encode());
    final controller = CampaignController(
      library: () async => library,
      storage: () async => store,
    );
    addTearDown(controller.dispose);
    await controller.load();
    final echo = library.byId('echo-workshop');
    expect(controller.progress.suggested(library).id, echo.id);
    expect(controller.canPlay(echo), true);
    expect(controller.canPlay(library.byId('quiet-gallery')), false);
    expect(library.next(library.byId('chime-relay'))?.id, echo.id);
    controller.enter(echo);
    await controller.retrySave();
    final restored = CampaignProgress.decode(store.value.encode());
    expect(restored.lastStage, echo.id);
    expect(restored.cleared, hasLength(8));
    for (final level in originalOrder) {
      final record = restored.cleared[level.id]!;
      expect(record.contentHash, level.contentHash);
      expect(record.bestDurationMs, 12000);
      expect(record.fewestAttempts, 2);
      expect(record.clears, 1);
    }
  });
  test('all real laboratories are available before story progress and cannot unlock a story stage', () {
    final labs = library.levels.where((level) => level.laboratory).toList();
    var progress = CampaignProgress();
    for (final lab in labs) {
      expect(progress.unlocked(library, lab), true);
      expect(library.next(lab), isNull);
      progress = progress.entered(lab.id).completed(lab, campaignRun());
      expect(progress.suggested(library).id, 'firstlight-quay');
      expect(progress.unlocked(library, library.byId('sway-channel')), false);
    }
    final restored = CampaignProgress.decode(progress.encode());
    expect(
      restored.cleared.keys.toSet(),
      labs.map((level) => level.id).toSet(),
    );
    expect(
      library.story.where((level) => restored.cleared.containsKey(level.id)),
      isEmpty,
    );
    for (final lab in labs) {
      expect(restored.unlocked(library, lab), true);
    }
  });
  test('story progression crosses all five chapters and ends without requiring any laboratory', () {
    var progress = CampaignProgress();
    for (var index = 0; index < library.story.length; index++) {
      final level = library.story[index];
      expect(progress.suggested(library).id, level.id);
      expect(progress.unlocked(library, level), true);
      final next = library.next(level);
      if (next != null) {
        expect(next.id, library.story[index + 1].id);
        expect(progress.unlocked(library, next), false);
      }
      progress = progress.completed(level, campaignRun());
      if (next != null) expect(progress.unlocked(library, next), true);
    }
    expect(progress.cleared, hasLength(19));
    expect(library.next(library.byId('homeward-light'))!.id, 'glowworm-cavern');
    expect(library.next(library.byId('glowworm-cavern'))!.id, 'alpine-ascent');
    expect(
      library.next(library.byId('alpine-ascent'))!.id,
      'nz-scenic-journey',
    );
    expect(library.next(library.byId('round-door-journey')), isNull);
    expect(progress.suggested(library).id, 'round-door-journey');
    for (final lab in library.levels.where((level) => level.laboratory)) {
      expect(progress.cleared.containsKey(lab.id), false);
      expect(progress.unlocked(library, lab), true);
    }
  });
  test('story unlocks ignore input origin, optional laboratories never gate the story', () {
    final first = library.story.first, second = library.byId('sway-channel');
    final lab = OfficialLevel(
      id: 'lab',
      chapter: 1,
      number: 1,
      laboratory: true,
      summary: 'Lab',
      briefing: [],
      document: second.document,
    );
    final withLab = CampaignLibrary(
      chapters: library.chapters,
      levels: [first, lab, second],
    );
    for (final origin in WorldInputOrigin.values) {
      final progress = CampaignProgress();
      expect(progress.unlocked(withLab, first), true);
      expect(progress.unlocked(withLab, second), false);
      expect(progress.unlocked(withLab, lab), true);
      final cleared = progress.completed(first, campaignRun(origin: origin));
      expect(cleared.unlocked(withLab, second), true);
      expect(cleared.suggested(withLab).id, second.id);
    }
  });
  test(
    'best statistics follow map identity and old completion retains the unlock',
    () {
      final first = library.story.first;
      final progress = CampaignProgress()
          .completed(first, campaignRun(time: 20000, attempts: 3))
          .completed(first, campaignRun(time: 25000, attempts: 1));
      expect(progress.cleared[first.id]!.bestDurationMs, 20000);
      expect(progress.cleared[first.id]!.fewestAttempts, 1);
      final json = jsonDecode(
        jsonEncode(first.document.toJson()),
      ) as Map<String, dynamic>;
      json['title'] = 'Updated quay';
      final updated = OfficialLevel(
        id: first.id,
        chapter: 1,
        number: 1,
        laboratory: false,
        summary: first.summary,
        briefing: first.briefing,
        document: LevelDocumentV2.parse(json),
      );
      expect(progress.unlocked(library, library.byId('sway-channel')), true);
      final fresh = progress.completed(
        updated,
        campaignRun(time: 30000, attempts: 4),
      );
      expect(fresh.cleared[first.id]!.bestDurationMs, 30000);
      expect(fresh.cleared[first.id]!.fewestAttempts, 4);
      expect(fresh.cleared[first.id]!.clears, 1);
      expect(CampaignProgress.decode(fresh.encode()).encode(), fresh.encode());
      final damaged = jsonDecode(fresh.encode()) as Map;
      damaged['generation'] = 123;
      expect(
        () => CampaignProgress.decode(jsonEncode(damaged)),
        throwsFormatException,
      );
      expect(
        () => CampaignProgress.decode(' ' * 131073),
        throwsFormatException,
      );
    },
  );
  test('real alternating files recover a corrupt latest copy and preserve future saves on explicit reset', () async {
    final dir = await Directory.systemTemp.createTemp(
      'swaybound-campaign-test.',
    );
    addTearDown(() => dir.delete(recursive: true));
    final store = FileCampaignStorage(Directory('${dir.path}/progress'));
    var p = CampaignProgress().completed(library.story.first, campaignRun());
    await store.write(p);
    p = p.completed(library.byId('sway-channel'), campaignRun());
    await store.write(p);
    // The second successful write uses slot 1, regardless of generation parity.
    final latest = File('${store.directory.path}/progress-1.json');
    expect(
      CampaignProgress.decode(await latest.readAsString()).generation,
      p.generation,
    );
    await latest.writeAsString('interrupted file');
    final recovered = await store.read();
    expect(recovered.recovered, true);
    expect(recovered.progress.cleared.keys, [library.story.first.id]);
    // Torn UTF-8 and malformed JSON objects are recoverable corruption too.
    for (final damaged in [
      <int>[0xff, 0xfe],
      utf8.encode('{"missing":"version"}'),
    ]) {
      await latest.writeAsBytes(damaged);
      final fallback = await store.read();
      expect(fallback.recovered, true);
      expect(fallback.progress.cleared.keys, [library.story.first.id]);
    }
    await latest.writeAsString('{"schemaVersion":999,"keep":"original"}');
    final bytes = await latest.readAsBytes();
    await expectLater(store.read(), throwsFormatException);
    final controller = CampaignController(
      library: () async => library,
      storage: () async => store,
    );
    addTearDown(controller.dispose);
    await controller.load();
    controller.complete(library.story.first, campaignRun());
    await controller.retrySave();
    expect(await latest.readAsBytes(), bytes);
    await controller.reset();
    expect((await store.read()).progress.cleared, isEmpty);
    final archive = (await dir.list().toList())
        .whereType<Directory>()
        .singleWhere((d) => d.path.contains('.preserved-'));
    expect(
      await File('${archive.path}/${latest.uri.pathSegments.last}')
          .readAsBytes(),
      bytes,
    );
  });
  test('serialized writes retain a late completion and failed writes retry the latest progress', () async {
    final store = MemoryCampaignStorage()..gate = Completer<void>();
    final controller = CampaignController(
      library: () async => library,
      storage: () async => store,
    );
    addTearDown(controller.dispose);
    await controller.load();
    controller.enter(library.story.first);
    await Future<void>.delayed(Duration.zero);
    controller.complete(library.story.first, campaignRun());
    store.gate!.complete();
    await controller.retrySave();
    expect(store.peak, 1);
    expect(store.writes, 2);
    expect(controller.dirty, false);
    store.failWrite = true;
    controller.complete(library.byId('sway-channel'), campaignRun());
    await controller.retrySave();
    expect(controller.dirty, true);
    expect(controller.error, contains('could not be saved'));
    store.failWrite = false;
    await controller.retrySave();
    expect(store.value.cleared.length, 2);
    expect(controller.dirty, false);
    final reopened = CampaignController(
      library: () async => library,
      storage: () async => store,
    );
    addTearDown(reopened.dispose);
    await reopened.load();
    expect(reopened.progress.cleared.length, 2);
  });
  test('retry loading merges session completions without silently overwriting unreadable storage', () async {
    final store = MemoryCampaignStorage()..failRead = true;
    store.value = CampaignProgress().completed(
      library.story.first,
      campaignRun(time: 3000),
    );
    final controller = CampaignController(
      library: () async => library,
      storage: () async => store,
    );
    addTearDown(controller.dispose);
    await controller.load();
    controller.complete(library.story.first, campaignRun());
    await controller.retrySave();
    expect(store.writes, 0);
    expect(controller.canPlay(library.byId('sway-channel')), true);
    store.failRead = false;
    await controller.load();
    expect(store.value.cleared.containsKey(library.story.first.id), true);
    expect(store.value.cleared[library.story.first.id]!.bestDurationMs, 3000);
    expect(store.value.cleared[library.story.first.id]!.clears, 2);
    expect(controller.dirty, false);
  });
  test(
    'locked stages and mismatched official hashes cannot be recorded',
    () async {
      final controller = CampaignController(
        library: () async => library,
        storage: () async => MemoryCampaignStorage(),
      );
      addTearDown(controller.dispose);
      await controller.load();
      expect(
        () => controller.complete(library.byId('sway-channel'), campaignRun()),
        throwsStateError,
      );
      final wrong = OfficialLevel(
        id: library.story.first.id,
        chapter: 1,
        number: 1,
        laboratory: false,
        summary: '',
        briefing: [],
        document: library.byId('sway-channel').document,
      );
      expect(() => controller.complete(wrong, campaignRun()), throwsStateError);
    },
  );
}
