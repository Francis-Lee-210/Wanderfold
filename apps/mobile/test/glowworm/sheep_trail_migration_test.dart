import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/sectioned_stage.dart';

import '../campaign/campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;
import '../campaign/mobile_content_cleanup_test.dart' show savedAtFirstLantern;
import 'sectioned_run_test.dart' as fixture;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late SectionedStage previous, current;
  late Map<String, dynamic> delta, entranceDelta, depthsDelta;
  late SectionedStage beforeEntranceRemoval, beforeDepthsRemoval;
  setUpAll(() async {
    current = await fixture.load();
    delta = jsonDecode(
      File('test/fixtures/glowworm/sheep-trail-spikes.delta.json')
          .readAsStringSync(),
    ) as Map<String, dynamic>;
    entranceDelta = jsonDecode(
      File('test/fixtures/glowworm/entrance-slide-spike.delta.json')
          .readAsStringSync(),
    ) as Map<String, dynamic>;
    depthsDelta = jsonDecode(
      File('test/fixtures/glowworm/depths-slide-spike.delta.json')
          .readAsStringSync(),
    ) as Map<String, dynamic>;
    final depths = jsonDecode(
      File('assets/levels/glowworm-depths.region.json').readAsStringSync(),
    );
    for (final row in depthsDelta['removedEntities'] as List) {
      (depths['entities'] as List).insert(row['index'] as int, row['entity']);
    }
    final entrance = jsonDecode(
      File('assets/levels/glowworm-entrance.region.json').readAsStringSync(),
    );
    for (final row in entranceDelta['removedEntities'] as List) {
      (entrance['entities'] as List).insert(row['index'] as int, row['entity']);
    }
    final pasture = jsonDecode(
      File('assets/levels/glowworm-outside.region.json').readAsStringSync(),
    ) as Map<String, dynamic>;
    for (final row in delta['removedEntities'] as List) {
      (pasture['entities'] as List).insert(row['index'] as int, row['entity']);
    }
    final manifest = jsonDecode(
      File('assets/levels/glowworm-cavern.stage.json').readAsStringSync(),
    );
    manifest['sections'][2]['hash'] = depthsDelta['depthsHash'];
    beforeDepthsRemoval = await SectionedStage.load(
      jsonEncode(manifest),
      (asset) async => asset == 'glowworm-depths.region.json'
          ? jsonEncode(depths)
          : File('assets/levels/$asset').readAsString(),
    );
    expect(beforeDepthsRemoval.contentHash, depthsDelta['stageHash']);
    manifest['sections'][1]['hash'] = entranceDelta['entranceHash'];
    beforeEntranceRemoval = await SectionedStage.load(
      jsonEncode(manifest),
      (asset) async => asset == 'glowworm-entrance.region.json'
          ? jsonEncode(entrance)
          : asset == 'glowworm-depths.region.json'
          ? jsonEncode(depths)
          : File('assets/levels/$asset').readAsString(),
    );
    expect(beforeEntranceRemoval.contentHash, entranceDelta['stageHash']);
    manifest['sections'][0]['hash'] = delta['pastureHash'];
    previous = await SectionedStage.load(
      jsonEncode(manifest),
      (asset) async => asset == 'glowworm-outside.region.json'
          ? jsonEncode(pasture)
          : asset == 'glowworm-entrance.region.json'
          ? jsonEncode(entrance)
          : asset == 'glowworm-depths.region.json'
          ? jsonEncode(depths)
          : File('assets/levels/$asset').readAsString(),
    );
    expect(previous.contentHash, delta['stageHash']);
    expect(previous.sections.first.document.contentHash, delta['pastureHash']);
  });

  LevelCheckpoint checkpoint(int section, int ordinal, {SectionedStage? from}) {
    final r = SectionedRun(from ?? previous)
      ..inspectSection(section)
      ..setPaused(false);
    final marker = r.section.document.entities
        .where((e) => e.kind == ComponentKind.checkpoint)
        .elementAt(ordinal);
    r.world.placeAtSafeSupport(
      x: (marker.x + .5) * 32,
      feet: (marker.y + marker.height) * 32.0,
    );
    r.step(PlayerInputFrame.idle, fixture.signal(1));
    r.ticks = 9876;
    r.attempts = 7;
    r.deaths = 3;
    return r.snapshot()!;
  }

  void removeDepthsRow(Map<String, Object?> expected) {
    final local = expected['local'] as Map;
    local['contentHash'] = current.sections[2].document.contentHash;
    (local['mechanisms'] as Map).remove('spikeUp-39');
  }

  test('depths sign removal preserves every current rest and rejects damaged saves', () {
    for (var section = 0; section < current.sections.length; section++) {
      final count = current.sections[section].document.entities
          .where((e) => e.kind == ComponentKind.checkpoint)
          .length;
      for (var ordinal = 0; ordinal < count; ordinal++) {
        final saved = checkpoint(section, ordinal, from: beforeDepthsRemoval);
        final expected = saved.toJson()..['contentHash'] = current.contentHash;
        if (section == 2) removeDepthsRow(expected);
        expect(SectionedRun.migrateSaved(current, saved).toJson(), expected);
        final restored = SectionedRun(current)..restore(saved);
        expect(restored.sectionIndex, section);
        expect(restored.attempts, 8);
        expect(restored.deaths, 3);
        expect(restored.ticks, 9876);
      }
    }
    for (final mutation in [
      'missing-hazard',
      'unknown-local',
      'extra-entity',
    ]) {
      final raw = checkpoint(2, 0, from: beforeDepthsRemoval).toJson();
      final local = raw['local'] as Map;
      if (mutation == 'missing-hazard') {
        (local['mechanisms'] as Map).remove('spikeUp-39');
      }
      if (mutation == 'unknown-local') local['contentHash'] = '0' * 64;
      if (mutation == 'extra-entity') {
        (local['mechanisms'] as Map)['unknown'] = {};
      }
      expect(
        () => SectionedRun(current).restore(LevelCheckpoint.decode(raw)),
        throwsFormatException,
        reason: mutation,
      );
    }
    final old = jsonDecode(
      jsonEncode(beforeDepthsRemoval.sections[2].document.toJson()),
    );
    (old['entities'] as List).removeWhere((e) => e['id'] == 'spikeUp-39');
    expect(current.sections[2].document.toJson(), old);
  });

  test('four spike removal preserves all six rests, statistics and mechanism state', () {
    var restNumber = 0;
    for (var section = 0; section < previous.sections.length; section++) {
      final rests = previous.sections[section].document.entities
          .where((e) => e.kind == ComponentKind.checkpoint)
          .length;
      for (var ordinal = 0; ordinal < rests; ordinal++) {
        final saved = checkpoint(section, ordinal);
        final migrated = SectionedRun.migrateSaved(current, saved);
        final expected = saved.toJson()..['contentHash'] = current.contentHash;
        if (section == 0) {
          (expected['local'] as Map)['contentHash'] =
              current.sections.first.document.contentHash;
          for (final row in delta['removedEntities'] as List) {
            ((expected['local'] as Map)['mechanisms'] as Map).remove(
              row['entity']['id'],
            );
          }
        }
        if (section == 1) {
          (expected['local'] as Map)['contentHash'] =
              current.sections[1].document.contentHash;
          ((expected['local'] as Map)['mechanisms'] as Map).remove(
            'spikeUp-27',
          );
        }
        if (section == 2) removeDepthsRow(expected);
        expect(migrated.toJson(), expected);
        expect(saved.contentHash, previous.contentHash);
        expect(SectionedRun.migrateSaved(current, migrated), same(migrated));
        final restored = SectionedRun(current)..restore(saved);
        expect(restored.restNumber, ++restNumber);
        expect(restored.sectionIndex, section);
        expect(restored.attempts, 8);
        expect(restored.deaths, 3);
        expect(restored.ticks, 9876);
        expect(restored.paused, true);
        expect(
          restored.snapshot()!.local!.mechanisms,
          migrated.local!.mechanisms,
        );
      }
    }
    expect(restNumber, 6);
  });

  test(
    'entrance sign hazard removal preserves the six current saved rests',
    () {
      for (var section = 0; section < current.sections.length; section++) {
        final count = current.sections[section].document.entities
            .where((e) => e.kind == ComponentKind.checkpoint)
            .length;
        for (var ordinal = 0; ordinal < count; ordinal++) {
          final saved = checkpoint(
            section,
            ordinal,
            from: beforeEntranceRemoval,
          );
          final expected = saved.toJson()
            ..['contentHash'] = current.contentHash;
          if (section == 1) {
            (expected['local'] as Map)['contentHash'] =
                current.sections[1].document.contentHash;
            ((expected['local'] as Map)['mechanisms'] as Map).remove(
              'spikeUp-27',
            );
          }
          if (section == 2) removeDepthsRow(expected);
          expect(SectionedRun.migrateSaved(current, saved).toJson(), expected);
          final restored = SectionedRun(current)..restore(saved);
          expect(restored.sectionIndex, section);
          expect(restored.attempts, 8);
          expect(restored.deaths, 3);
          expect(restored.ticks, 9876);
        }
      }
      final invalid = checkpoint(1, 0, from: beforeEntranceRemoval).toJson();
      ((invalid['local'] as Map)['mechanisms'] as Map).remove('spikeUp-27');
      expect(
        () => SectionedRun(current).restore(LevelCheckpoint.decode(invalid)),
        throwsFormatException,
      );
    },
  );

  test(
    'unknown hashes, invalid rest and unknown mechanism remain rejected',
    () {
      final saved = checkpoint(0, 0);
      for (final change in [
        'stage',
        'local',
        'rest',
        'mechanism',
        'missing-spike',
      ]) {
        final raw = saved.toJson();
        final local = raw['local'] as Map;
        if (change == 'stage') raw['contentHash'] = '0' * 64;
        if (change == 'local') local['contentHash'] = '0' * 64;
        if (change == 'rest') {
          local['checkpoint'] = 99;
          local['visited'] = [99];
        }
        if (change == 'missing-spike') {
          (local['mechanisms'] as Map).remove('spikeUp-2');
        }
        if (change == 'mechanism') {
          (local['mechanisms'] as Map)['unknown-bridge'] = {};
        }
        expect(
          () => SectionedRun(current).restore(LevelCheckpoint.decode(raw)),
          throwsFormatException,
          reason: change,
        );
      }
    },
  );

  test('all previous ferry anchors survive the depths revision', () async {
    for (final oldStage in [
      previous,
      beforeEntranceRemoval,
      beforeDepthsRemoval,
    ]) {
      for (var mark = 0; mark <= 3; mark++) {
        final saved = await fixture.rest(oldStage, 3, scenic: mark);
        final expected = saved.toJson()..['contentHash'] = current.contentHash;
        expect(SectionedRun.migrateSaved(current, saved).toJson(), expected);
        final run = SectionedRun(current)..restore(saved);
        expect(run.scenicMark, mark);
        expect(run.paused, true);
        expect(run.completed, false);
      }
    }
  });

  test('one cold load retires experiments and migrates Sheep Trail without losing history', () async {
    final library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    final id = CampaignLibrary.retiredExperimentStageIds.first;
    final doc = LevelDocumentV2.parse(
      jsonDecode(
        File('test/fixtures/device_experiments/$id.v2.json').readAsStringSync(),
      ),
    );
    final retired = OfficialLevel(
      id: id,
      chapter: 1,
      number: 1,
      summary: 'Historical experiment fixture',
      briefing: [],
      document: doc,
    );
    final progress = CampaignProgress()
        .completed(retired, campaignRun())
        .checkpointSaved(id, savedAtFirstLantern(doc))
        .checkpointSaved('glowworm-cavern', checkpoint(0, 0));
    final store = MemoryCampaignStorage()..value = progress;
    final controller = CampaignController(
      library: () async => library,
      storage: () async => store,
    );
    addTearDown(controller.dispose);
    await controller.load();
    expect(controller.resumeWarnings.keys, [id]);
    expect(store.value.resumes.keys, ['glowworm-cavern']);
    expect(
      store.value.resumes['glowworm-cavern']!.toJson(),
      SectionedRun.migrateSaved(current, checkpoint(0, 0)).toJson(),
    );
    expect(store.value.cleared[id]!.toJson(), progress.cleared[id]!.toJson());
    expect(store.value.lastStage, progress.lastStage);
    expect(store.writes, 1);
    expect(store.preserved, 0);
  });

  test(
    'campaign cold load persists the exact safe revision without reset warning',
    () async {
      final library = await CampaignLibrary.bundled(
        bundle: CampaignFileBundle(),
      );
      final store = MemoryCampaignStorage()
        ..value = CampaignProgress().checkpointSaved(
          'glowworm-cavern',
          checkpoint(0, 0),
        );
      final c = CampaignController(
        library: () async => library,
        storage: () async => store,
      );
      addTearDown(c.dispose);
      await c.load();
      expect(c.resumeWarnings, isEmpty);
      expect(
        c.resumeFor(library.byId('glowworm-cavern'))!.contentHash,
        current.contentHash,
      );
      expect(
        store.value.resumes['glowworm-cavern']!.local!.mechanisms,
        SectionedRun.migrateSaved(current, checkpoint(0, 0)).local!.mechanisms,
      );
      expect(store.writes, 1);
      expect(store.preserved, 0);
    },
  );
}
