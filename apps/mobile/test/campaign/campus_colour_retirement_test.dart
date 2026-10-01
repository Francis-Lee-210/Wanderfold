import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import 'approved_campaign_routes.dart';
import 'campaign_test.dart' show CampaignFileBundle, MemoryCampaignStorage;

const _baseline = '../../docs/evidence/2026-10-02-campus-comic-baseline';
const _retired = {
  'colour-garden': {'red-lens', 'green-lens', 'red-gate', 'green-gate'},
  'wind-and-colour': {'colour-lock', 'colour-door'},
  'homeward-light': {'home-colour', 'colour-door'},
};

Map<String, dynamic> _read(String path) =>
    jsonDecode(File(path).readAsStringSync()) as Map<String, dynamic>;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('only the three approved colour deltas differ from the frozen maps', () {
    final stages = _read('$_baseline/stage-baseline.json')['stages'] as List;
    for (final stage in stages) {
      final id = stage['id'] as String, asset = stage['asset'] as String;
      final old = _read('$_baseline/maps/$asset');
      final current = _read('assets/levels/$asset');
      if (_retired[id] case final removed?) {
        expect(current['title'], isNotEmpty);
        old['title'] = current['title'];
        old['entities'] = (old['entities'] as List)
            .where((e) => !removed.contains(e['id']))
            .toList();
        old['channels'] = (old['channels'] as List)
            .where((c) => c['source'] != 'cameraHue')
            .toList();
        old['links'] = (old['links'] as List)
            .where(
              (l) => !removed.contains(l['from']) && !removed.contains(l['to']),
            )
            .toList();
        expect(
          current,
          old,
          reason: '$id preserves every other authored field',
        );
      } else {
        expect(
          File('assets/levels/$asset').readAsBytesSync(),
          File('$_baseline/maps/$asset').readAsBytesSync(),
          reason: '$id remains byte-identical',
        );
      }
      expect(
        (current['channels'] as List).any((c) => c['source'] == 'cameraHue'),
        false,
        reason: id,
      );
    }
    final shadow = LevelDocumentV2.parse(
      _read('assets/levels/shadow-theatre.v2.json'),
    );
    expect(
      shadow.channels.any((c) => c.source == ChannelSource.cameraLuminance),
      true,
    );
  });

  test(
    'Campus Walk completes with movement only and visits both checkpoints',
    () {
      final route = ApprovedCampaignRoute('colour-garden')..complete();
      expect(route.document.channels, isEmpty);
      expect(route.sim.isCheckpointVisited(0), true);
      expect(route.sim.isCheckpointVisited(1), true);
    },
  );

  test(
    'stage identities and all fifteen previous clears survive the update',
    () async {
      final library = await CampaignLibrary.bundled(
        bundle: CampaignFileBundle(),
      );
      final old = _read('$_baseline/maps/campaign.json');
      final current = _read('assets/levels/campaign.json');
      expect(
        (current['levels'] as List)
            .map((e) => [e['id'], e['chapter'], e['number'], e['kind']])
            .toList(),
        (old['levels'] as List)
            .map((e) => [e['id'], e['chapter'], e['number'], e['kind']])
            .toList(),
      );
      final storage = MemoryCampaignStorage()
        ..value = CampaignProgress.decode(
          File('$_baseline/capture/saves/all-fifteen-cleared-v2.json')
              .readAsStringSync(),
        );
      final controller = CampaignController(
        library: () async => library,
        storage: () async => storage,
      );
      addTearDown(controller.dispose);
      await controller.load();
      expect(controller.progress.cleared.length, 15);
      expect(controller.canPlay(library.byId('glowworm-cavern')), true);
      for (final id in _retired.keys) {
        expect(controller.progress.cleared, contains(id));
      }
    },
  );

  test('only changed stages lose old resumable checkpoints; clears remain', () async {
    final library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    var progress = CampaignProgress.decode(
      File('$_baseline/capture/saves/all-fifteen-cleared-v2.json')
          .readAsStringSync(),
    );
    for (final id in ['wind-and-colour', 'homeward-light', 'windridge-walk']) {
      final saved = CampaignProgress.decode(
        File('$_baseline/capture/saves/$id-checkpoint-v2.json')
            .readAsStringSync(),
      );
      progress = progress.checkpointSaved(id, saved.resumes[id]);
    }
    // Reach the first checkpoint in the immutable old colour room through
    // ordinary movement and a valid camera sample, then cold-load the new map.
    final old = LevelSimulation.fromV2(
      LevelDocumentV2.parse(_read('$_baseline/maps/colour-garden.v2.json')),
    );
    for (var i = 0; i < 1500 && old.player.x < 416; i++) {
      old.step(
        const PlayerInputFrame(horizontal: 1),
        worldInput: WorldInputFrame({
          ChannelSource.cameraHue: WorldSample(
            value: 0,
            tick: old.ticks + 1,
            sequence: old.ticks + 1,
            origin: WorldInputOrigin.synthetic,
            saturation: 1000,
            quality: 1000,
            confidence: 1000,
          ),
        }),
      );
    }
    for (var i = 0; i < 30; i++) {
      old.step(PlayerInputFrame.idle);
    }
    expect(old.hasCheckpoint, true);
    progress = progress.checkpointSaved(
      'colour-garden',
      old.exportCheckpoint()!,
    );
    final storage = MemoryCampaignStorage()..value = progress;
    final controller = CampaignController(
      library: () async => library,
      storage: () async => storage,
    );
    addTearDown(controller.dispose);
    await controller.load();
    expect(controller.resumeWarnings.keys.toSet(), _retired.keys.toSet());
    expect(controller.progress.resumes.keys, ['windridge-walk']);
    expect(controller.progress.cleared.length, 15);
  });
}
