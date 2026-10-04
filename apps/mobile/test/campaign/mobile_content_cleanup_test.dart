import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import 'approved_campaign_routes.dart';
import 'campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;

const retiredExperiments = {
  'uncover-lab',
  'ambient-lab',
  'pressure-lab',
  'region-lab',
};
final cleanupBaseline = jsonDecode(
  File('test/fixtures/mobile_cleanup/campaign.before.json').readAsStringSync(),
) as Map<String, dynamic>;
final tutorialBaseline = {
  for (final row in cleanupBaseline['stages'] as List)
    if (row['document'] != null) row['metadata']['id'] as String: row,
};

LevelDocumentV2 beforeTutorial(String id) =>
    LevelDocumentV2.parse(tutorialBaseline[id]['document']);

// Persistence fixture construction, not a traversal or completion shortcut.
// Capture a real mechanism checkpoint at the document's first safe lantern.
LevelCheckpoint savedAtFirstLantern(LevelDocumentV2 document) {
  final marker = document.entities.firstWhere(
    (e) => e.kind == ComponentKind.checkpoint,
  );
  final sim = LevelSimulation.fromV2(document);
  sim.placeAtSafeSupport(
    x: (marker.x + marker.width / 2) * 32,
    feet: (marker.y + marker.height) * 32.0,
  );
  sim.step(PlayerInputFrame.idle);
  expect(sim.captureScenicCheckpoint(), true, reason: document.title);
  return sim.exportCheckpoint()!;
}

Object behaviorFrame(LevelSimulation sim) => [
  sim.ticks,
  sim.phase.name,
  sim.paused,
  sim.attempts,
  sim.deaths,
  sim.player.x,
  sim.player.y,
  sim.player.velocityX,
  sim.player.velocityY,
  sim.player.grounded,
  sim.player.coyoteTimeRemaining,
  sim.player.jumpBufferTimeRemaining,
  sim.player.stepCount,
  sim.mechanisms!.exportCheckpoint(),
  for (final v in sim.mechanisms!.views)
    [
      v.entity.id,
      v.x,
      v.y,
      v.active,
      v.enabled,
      v.progress,
      v.blocked,
      v.seed,
      v.windStrength,
      v.inputValue,
      v.remainingMs,
      v.beats,
      v.beatAgeMs,
      v.rhythmFeedback.name,
      v.materialized,
      v.foldProgress,
      v.locked,
      v.bridgeAngle,
      v.docked,
      v.departureReady,
      v.lockedAgeMs,
      v.reboardRequired,
      if (v.activationBounds case final area?)
        [area.left, area.top, area.right, area.bottom],
    ],
];

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late CampaignLibrary library;
  setUpAll(() async {
    library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
  });

  test(
    'packaged assets exclude retired experiments and the workshop sample',
    () async {
      final assets = (await AssetManifest.loadFromAssetBundle(rootBundle))
          .listAssets();
      for (final id in {...retiredExperiments, 'workshop-trial'}) {
        final asset = 'assets/levels/$id.v2.json';
        expect(assets, isNot(contains(asset)));
        expect(File(asset).existsSync(), false);
      }
      expect(assets, contains('assets/levels/first-fold.v1.json'));
      final manifest = jsonDecode(
        await rootBundle.loadString('assets/levels/campaign.json'),
      );
      for (final level in manifest['levels'] as List) {
        expect(assets, contains('assets/levels/${level['asset']}'));
      }
    },
  );

  test('retirement preserves story identity and Chapter 5 except the approved hazard removals', () {
    expect(library.levels, hasLength(18));
    final manifest = jsonDecode(
      File('assets/levels/campaign.json').readAsStringSync(),
    );
    expect(manifest['chapters'], cleanupBaseline['chapters']);
    final rows = manifest['levels'] as List;
    expect(
      rows.map((e) => e['id']),
      (cleanupBaseline['stages'] as List).map((e) => e['metadata']['id']),
    );
    for (final old in cleanupBaseline['stages'] as List) {
      final metadata = Map<String, dynamic>.from(old['metadata'] as Map);
      final now = Map<String, dynamic>.from(
        rows.singleWhere((e) => e['id'] == metadata['id']) as Map,
      );
      var expectedAssetHash = old['assetSha256'];
      if (metadata['id'] == 'glowworm-cavern') {
        // Owner reviews remove four Sheep Trail spikes and two cave sign spikes. The migration
        // suite checks that delta and all six saved rests; every other Chapter
        // 5 asset and metadata field still uses the original cleanup baseline.
        final delta = jsonDecode(
          File('test/fixtures/glowworm/sheep-trail-spikes.delta.json')
              .readAsStringSync(),
        );
        expect(metadata['contentHash'], delta['stageHash']);
        metadata['contentHash'] =
            '00d77cef69b1757f721dbd786091b08520045b734e876920280d5acdae324305';
        expectedAssetHash =
            '54aaeeb3567ffd442c35b1e89a4553e5d6d52afd3db309d8474e92d5495d9828';
      }
      if (metadata['chapter'] <= 4) {
        // Hash alone changes; numbering, guide text and asset identity do not.
        metadata.remove('contentHash');
        now.remove('contentHash');
      } else {
        expect(
          sha256
              .convert(
                File('assets/levels/${metadata['asset']}').readAsBytesSync(),
              )
              .toString(),
          expectedAssetHash,
        );
      }
      expect(now, metadata);
    }
    for (final id in retiredExperiments) {
      expect(CampaignLibrary.retiredStageIds, contains(id));
      expect(File('assets/levels/$id.v2.json').existsSync(), false);
      expect(() => library.byId(id), throwsStateError);
      final fixture = LevelDocumentV2.parse(
        jsonDecode(
          File('test/fixtures/device_experiments/$id.v2.json')
              .readAsStringSync(),
        ),
      );
      expect(() => LevelSimulation.fromV2(fixture), returnsNormally);
    }
  });

  test('new Folding Crossing replay retains input and the historical snapshot pair', () {
    final old = jsonDecode(
      File('assets/replays/prism-crossing-folding-shore.json')
          .readAsStringSync(),
    ) as Map;
    final current = jsonDecode(
      File('assets/replays/prism-crossing-folding-cleanup.json')
          .readAsStringSync(),
    ) as Map;
    expect(old['contentHash'], beforeTutorial('prism-crossing').contentHash);
    expect(current['contentHash'], library.byId('prism-crossing').contentHash);
    expect(current['contentHash'], isNot(old['contentHash']));
    old.remove('contentHash');
    current.remove('contentHash');
    expect(current, old);
  });

  for (final id in tutorialBaseline.keys) {
    test('$id changes only dormant decoration cells and canonical identity', () {
      final row = tutorialBaseline[id];
      final expected = jsonDecode(jsonEncode(row['document'])) as Map;
      final size = expected['dimensions'];
      expected['decorations'] = {
        'back': List.filled(size['width'] * size['height'], 'none'),
        'front': List.filled(size['width'] * size['height'], 'none'),
      };
      final current = jsonDecode(
        File('assets/levels/${row['metadata']['asset']}').readAsStringSync(),
      );
      expect(
        current,
        expected,
        reason:
            'Geometry, cues, entities, thresholds, tracks and links stay exact',
      );
      expect(
        LevelDocumentV2.parse(current).contentHash,
        library.byId(id).contentHash,
      );
    });

    test(
      '$id retains per-tick feedback across input loss, pause and restart',
      () {
        final before = LevelSimulation.fromV2(beforeTutorial(id));
        final after = LevelSimulation.fromV2(library.byId(id).document);
        for (var tick = 0; tick < 900; tick++) {
          if (tick == 250 || tick == 270) {
            before.setPaused(tick == 250);
            after.setPaused(tick == 250);
          }
          if (tick == 600) {
            expect(after.returnToCheckpoint(), before.returnToCheckpoint());
          }
          if (tick == 750) {
            before.restart();
            after.restart();
          }
          final input = PlayerInputFrame(
            horizontal: tick % 360 < 240 ? 1 : -1,
            jumpPressed: tick % 90 == 0,
            jumpHeld: tick % 90 < 30,
            jumpReleased: tick % 90 == 30,
          );
          final signals = WorldInputFrame({
            if (tick % 100 < 70)
              for (final source in before.mechanisms!.level.channels.map(
                (c) => c.source,
              ))
                source: WorldSample(
                  value: tick % 80 < 40
                      ? 0
                      : ComponentCatalogue.standard.channels[source]!['max']!
                            as int,
                  tick: before.ticks + 1,
                  sequence: tick + 1,
                  origin: WorldInputOrigin.equivalent,
                ),
          });
          expect(
            after.step(input, worldInput: signals),
            before.step(input, worldInput: signals),
          );
          expect(
            behaviorFrame(after),
            behaviorFrame(before),
            reason: '$id tick $tick',
          );
        }
      },
    );

    test(
      '$id old checkpoint uses restart warning only when its map changed',
      () async {
        final old = beforeTutorial(id), current = library.byId(id);
        final cleared = CampaignProgress().completed(current, campaignRun());
        final store = MemoryCampaignStorage()
          ..value = cleared.checkpointSaved(id, savedAtFirstLantern(old));
        final controller = CampaignController(
          library: () async => library,
          storage: () async => store,
        );
        addTearDown(controller.dispose);
        await controller.load();
        expect(
          controller.progress.cleared[id]!.toJson(),
          cleared.cleared[id]!.toJson(),
        );
        expect(controller.canPlay(current), true);
        if (old.contentHash == current.contentHash) {
          expect(controller.resumeFor(current), isNotNull);
          expect(controller.resumeWarnings, isEmpty);
          expect(store.writes, 0);
        } else {
          expect(controller.resumeFor(current), isNull);
          expect(controller.resumeWarnings[id], contains('Start again'));
          expect(store.value.resumes, isEmpty);
          expect(store.preserved, 0);
        }
      },
    );
  }

  for (final id in approvedCampaignIds) {
    test('$id complete route has identical tick-by-tick cues and feedback', () {
      List<String> trace(LevelDocumentV2 document) {
        final frames = <String>[];
        final route = ApprovedCampaignRoute(
          id,
          document: document,
          onStep: (r) {
            frames.add(
              sha256
                  .convert(utf8.encode(jsonEncode(behaviorFrame(r.sim))))
                  .toString(),
            );
          },
        )..complete();
        expect(route.sim.phase, LevelPhase.completed);
        expect(route.sim.deaths, 0);
        return frames;
      }

      expect(trace(library.byId(id).document), trace(beforeTutorial(id)));
    });
  }

  test(
    'retired experiment resumes are pruned without resetting other records',
    () async {
      final current = library.byId('sway-channel');
      var progress = CampaignProgress().completed(current, campaignRun());
      progress = progress.checkpointSaved(
        current.id,
        savedAtFirstLantern(current.document),
      );
      for (final id in retiredExperiments) {
        final doc = LevelDocumentV2.parse(
          jsonDecode(
            File('test/fixtures/device_experiments/$id.v2.json')
                .readAsStringSync(),
          ),
        );
        final lab = OfficialLevel(
          id: id,
          chapter: 1,
          number: 1,
          summary: 'Historical experiment fixture',
          briefing: [],
          document: doc,
        );
        progress = progress
            .completed(lab, campaignRun())
            .checkpointSaved(id, savedAtFirstLantern(doc))
            .entered(id);
      }
      // Absent content branches still keep their checkpoints; retirement is explicit.
      progress = progress.checkpointSaved(
        'future-stage',
        savedAtFirstLantern(current.document),
      );
      final original = CampaignProgress.decode(progress.encode());
      final store = MemoryCampaignStorage()..value = original;
      final controller = CampaignController(
        library: () async => library,
        storage: () async => store,
      );
      addTearDown(controller.dispose);
      await controller.load();
      expect(
        controller.progress.resumes.keys,
        unorderedEquals([current.id, 'future-stage']),
      );
      expect(controller.progress.lastStage, original.lastStage);
      expect(
        library.story.map((stage) => stage.id),
        contains(controller.progress.suggested(library).id),
      );
      for (final id in retiredExperiments) {
        final retired = OfficialLevel(
          id: id,
          chapter: 1,
          number: 1,
          summary: 'Historical experiment',
          briefing: [],
          document: current.document,
        );
        expect(controller.canPlay(retired), false);
        expect(() => controller.enter(retired), throwsStateError);
        expect(
          () => CampaignLibrary(chapters: library.chapters, levels: [retired]),
          throwsFormatException,
        );
      }
      expect(
        controller.resumeWarnings.keys,
        unorderedEquals(retiredExperiments),
      );
      expect(
        controller.progress.cleared.map((k, v) => MapEntry(k, v.toJson())),
        original.cleared.map((k, v) => MapEntry(k, v.toJson())),
      );
      expect(
        store.value.resumes[current.id]!.toJson(),
        original.resumes[current.id]!.toJson(),
      );
      expect(
        store.value.resumes['future-stage']!.toJson(),
        original.resumes['future-stage']!.toJson(),
      );
      expect(store.preserved, 0);
      final reloaded = CampaignController(
        library: () async => library,
        storage: () async => store,
      );
      addTearDown(reloaded.dispose);
      await reloaded.load();
      expect(reloaded.progress.encode(), store.value.encode());
      expect(store.writes, 1);
    },
  );
}
