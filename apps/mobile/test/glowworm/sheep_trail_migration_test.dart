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
import 'package:journalocracy_mobile/levels/sectioned_stage.dart';

import '../campaign/campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage;
import 'sectioned_run_test.dart' as fixture;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late SectionedStage previous, current;
  late Map<String, dynamic> delta;
  setUpAll(() async {
    current = await fixture.load();
    delta = jsonDecode(
      File('test/fixtures/glowworm/sheep-trail-spikes.delta.json')
          .readAsStringSync(),
    ) as Map<String, dynamic>;
    final pasture = jsonDecode(
      File('assets/levels/glowworm-outside.region.json').readAsStringSync(),
    ) as Map<String, dynamic>;
    for (final row in delta['removedEntities'] as List) {
      (pasture['entities'] as List).insert(row['index'] as int, row['entity']);
    }
    final manifest = jsonDecode(
      File('assets/levels/glowworm-cavern.stage.json').readAsStringSync(),
    );
    manifest['sections'][0]['hash'] = delta['pastureHash'];
    previous = await SectionedStage.load(
      jsonEncode(manifest),
      (asset) async => asset == 'glowworm-outside.region.json'
          ? jsonEncode(pasture)
          : File('assets/levels/$asset').readAsString(),
    );
    expect(previous.contentHash, delta['stageHash']);
    expect(previous.sections.first.document.contentHash, delta['pastureHash']);
  });

  LevelCheckpoint checkpoint(int section, int ordinal) {
    final r = SectionedRun(previous)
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
