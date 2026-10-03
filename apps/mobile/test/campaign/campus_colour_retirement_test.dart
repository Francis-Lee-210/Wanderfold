import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/gameplay/input/gameplay_sensor_input.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';

import 'campaign_test.dart' show CampaignFileBundle, MemoryCampaignStorage;

const _baseline = '../../docs/evidence/2026-10-02-campus-comic-baseline';
const _retired = {
  'wind-and-colour': {'colour-lock', 'colour-door'},
  'homeward-light': {'home-colour', 'colour-door'},
  'shadow-theatre': {
    'first-shade',
    'second-shade',
    'first-curtain',
    'second-curtain',
  },
};
const _camera = {'cameraHue', 'cameraLuminance'};
Map<String, dynamic> _read(String path) =>
    jsonDecode(File(path).readAsStringSync()) as Map<String, dynamic>;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'remove the camera-only room and only camera dependencies from mixed rooms',
    () {
      final stages = _read('$_baseline/stage-baseline.json')['stages'] as List;
      for (final stage in stages) {
        final id = stage['id'] as String, asset = stage['asset'] as String;
        if (id == 'colour-garden') {
          expect(File('assets/levels/$asset').existsSync(), false);
          continue;
        }
        final old = _read('$_baseline/maps/$asset');
        final current = _read('assets/levels/$asset');
        // #114 clears only the disabled decoration layers; the dedicated
        // cleanup baseline test verifies every removed cell and other field.
        final decorations = old['decorations'] as Map;
        for (final layer in ['back', 'front']) {
          decorations[layer] = List.filled(
            (decorations[layer] as List).length,
            'none',
          );
        }
        if (_retired[id] case final removed?) {
          old['title'] = current['title'];
          old['entities'] = (old['entities'] as List)
              .where((e) => !removed.contains(e['id']))
              .toList();
          old['channels'] = (old['channels'] as List)
              .where((c) => !_camera.contains(c['source']))
              .toList();
          old['links'] = (old['links'] as List)
              .where(
                (l) =>
                    !removed.contains(l['from']) && !removed.contains(l['to']),
              )
              .toList();
          expect(
            current,
            old,
            reason: '$id preserves all unrelated geometry and mechanisms',
          );
        } else {
          expect(current, old, reason: id);
        }
        expect(
          (current['channels'] as List).any(
            (c) => _camera.contains(c['source']),
          ),
          false,
          reason: id,
        );
      }
    },
  );

  test(
    'legacy camera maps remain readable but cannot execute or enable capture',
    () {
      for (final id in ['colour-garden', 'shadow-theatre']) {
        final level = LevelDocumentV2.parse(
          _read('$_baseline/maps/$id.v2.json'),
        );
        expect(
          level.validateForSimulation().map((i) => i.code),
          contains('RETIRED_MECHANISM'),
        );
        expect(
          () => LevelSimulation.fromV2(level),
          throwsA(isA<LevelFormatException>()),
        );
      }
      expect(
        localPlaytestComponents,
        isNot(contains(ComponentKind.colourLens)),
      );
      expect(
        localPlaytestComponents,
        isNot(contains(ComponentKind.shadowGate)),
      );
      for (final source in [
        ChannelSource.cameraHue,
        ChannelSource.cameraLuminance,
      ]) {
        expect(GameplaySensorInput.supports(source), false);
      }
    },
  );

  test('retired stage disappears, numbering closes, previous clears and Chapter 5 unlock survive', () async {
    final library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    expect(library.story.where((s) => s.chapter <= 4), hasLength(14));
    expect(() => library.byId('colour-garden'), throwsStateError);
    expect(library.byId('shadow-theatre').title, '3-3 · Rhythm Theatre');
    expect(library.next(library.byId('quiet-gallery'))!.id, 'shadow-theatre');
    final old = _read('$_baseline/maps/campaign.json');
    final current = _read('assets/levels/campaign.json');
    final expectedIds = (old['levels'] as List)
        .where((e) => !CampaignLibrary.retiredStageIds.contains(e['id']))
        .map((e) => e['id'])
        .toList();
    // Main added scenic 5-3 after this immutable campus baseline was captured.
    expectedIds.add('nz-scenic-journey');
    expect(
      (current['levels'] as List).map((e) => e['id']).toList(),
      expectedIds,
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
    expect(controller.progress.cleared, contains('colour-garden'));
    expect(controller.canPlay(library.byId('glowworm-cavern')), true);
    expect(
      controller.progress.entered('colour-garden').suggested(library).id,
      isNot('colour-garden'),
    );
  });

  test('removed and changed rooms discard incompatible resumes without losing other progress', () async {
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
    // A syntactically valid continuation under a removed stage ID must be
    // discarded before its map is consulted. This fixture never runs on a phone.
    progress = progress.checkpointSaved(
      'colour-garden',
      progress.resumes['windridge-walk'],
    );
    // Exercise the hash barrier for the newly changed theatre independently of
    // camera simulation, which can no longer construct the historical room.
    final oldTheatre = LevelDocumentV2.parse(
      _read('$_baseline/maps/shadow-theatre.v2.json'),
    );
    final oldResume = progress.resumes['windridge-walk']!.toJson()
      ..['contentHash'] = oldTheatre.contentHash;
    progress = progress.checkpointSaved(
      'shadow-theatre',
      LevelCheckpoint.decode(oldResume),
    );
    final storage = MemoryCampaignStorage()..value = progress;
    final controller = CampaignController(
      library: () async => library,
      storage: () async => storage,
    );
    addTearDown(controller.dispose);
    await controller.load();
    expect(controller.resumeWarnings.keys.toSet(), {
      'colour-garden',
      'wind-and-colour',
      'homeward-light',
      'shadow-theatre',
    });
    expect(controller.progress.resumes.keys, ['windridge-walk']);
    expect(controller.progress.cleared.length, 15);
  });
}
