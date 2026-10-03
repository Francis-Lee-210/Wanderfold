import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/campaign/campaign_storage.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_json.dart';

import '../support/v2_room.dart';
import 'approved_campaign_routes.dart';
import 'campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;

V2Room checkpointRoom() => V2Room()
  ..add(ComponentKind.checkpoint, 'checkpoint', 5, 16)
  ..add(
    ComponentKind.resonanceSwitch,
    'switch',
    12,
    15,
    parameters: {'cooldownMs': 100},
  )
  ..add(ComponentKind.gate, 'gate', 20, 14)
  ..link('switch', 'pulse', 'gate', 'toggle');

void pulse(LevelSimulation sim, int sequence) => sim.step(
  PlayerInputFrame.idle,
  worldInput: WorldInputFrame({
    ChannelSource.motionPulse: WorldSample(
      value: 1,
      tick: sim.ticks + 1,
      sequence: sequence,
      origin: WorldInputOrigin.synthetic,
    ),
  }),
);

LevelSimulation reachedCheckpoint(V2Room room) {
  final sim = LevelSimulation.fromV2(room.level);
  pulse(sim, 1000);
  for (var i = 0; i < 180 && sim.player.x < 230; i++) {
    sim.step(const PlayerInputFrame(horizontal: 1));
  }
  for (var i = 0; i < 40; i++) {
    sim.step(PlayerInputFrame.idle);
  }
  expect(sim.hasCheckpoint, true);
  pulse(sim, 1001);
  expect(sim.mechanisms!.view('gate').active, false);
  return sim;
}

OfficialLevel checkpointStage(
  V2Room room, {
  String id = 'checkpoint-room',
  int number = 1,
}) => OfficialLevel(
  id: id,
  chapter: 1,
  number: number,
  laboratory: false,
  summary: 'Checkpoint fixture',
  briefing: const [],
  document: room.level,
);

String resign(Map<String, dynamic> row) {
  row.remove('checksum');
  return jsonEncode({
    ...row,
    'checksum': sha256.convert(utf8.encode(canonicalLevelJson(row))).toString(),
  });
}

void main() {
  test('cold restore matches the captured world, preserves statistics and accepts a fresh sensor sequence', () {
    final room = checkpointRoom();
    final original = reachedCheckpoint(room);
    final saved = LevelCheckpoint.decode(
      jsonDecode(
        jsonEncode(
          original
              .exportCheckpoint(
                inputModes: ['movement:touch', 'motionPulse:synthetic'],
              )!
              .toJson(),
        ),
      ),
    );
    final restored = LevelSimulation.fromV2(room.level)
      ..restoreSavedCheckpoint(saved);
    expect(restored.player.x, 176);
    expect(restored.mechanisms!.view('gate').active, true);
    expect(restored.paused, true);
    expect(restored.ticks, original.ticks);
    expect(restored.attempts, original.attempts + 1);
    expect(restored.deaths, original.deaths);
    expect(saved.inputModes, contains('movement:touch'));
    restored.step(PlayerInputFrame.idle);
    expect(restored.ticks, saved.ticks);
    restored.setPaused(false);
    pulse(restored, 1); // Old sequence 1000 must not suppress a new session.
    expect(restored.mechanisms!.view('gate').active, false);
    expect(restored.returnToCheckpoint(), true);
    expect(restored.mechanisms!.view('gate').active, true);
  });

  for (final id in approvedCampaignIds) {
    test(
      '$id remains completable after cold restoration at every checkpoint',
      () {
        var resumes = 0;
        final route = ApprovedCampaignRoute(
          id,
          onCheckpoint: (route) {
            final saved = LevelCheckpoint.decode(
              jsonDecode(jsonEncode(route.sim.exportCheckpoint()!.toJson())),
            );
            route.resumeCheckpoint(saved);
            route.stop(); // Let gravity settle the anchor before the next jump.
            resumes++;
          },
        )..complete();
        expect(resumes, greaterThan(0));
        expect(route.sim.phase, LevelPhase.completed);
        expect(route.sim.deaths, 0);
        expect(route.sim.attempts, resumes + 1);
      },
    );
  }

  test('old v1 progress migrates without losing clears or best statistics', () {
    final level = checkpointStage(checkpointRoom());
    final progress = CampaignProgress().completed(level, campaignRun());
    final old = jsonDecode(progress.encode()) as Map<String, dynamic>;
    old['schemaVersion'] = 1;
    old.remove('resumes');
    old.remove('legacyRoundDoorAccess');
    final decoded = CampaignProgress.decode(resign(old));
    expect(decoded.cleared[level.id]!.bestDurationMs, 10000);
    expect(decoded.resumes, isEmpty);
    expect(jsonDecode(decoded.encode())['schemaVersion'], 3);
  });

  test('invalid resume record is isolated from completed stages', () {
    final level = checkpointStage(checkpointRoom());
    final row = jsonDecode(
      CampaignProgress().completed(level, campaignRun()).encode(),
    ) as Map<String, dynamic>;
    row['resumes'] = {
      level.id: {'version': 999},
    };
    final decoded = CampaignProgress.decode(resign(row));
    expect(decoded.cleared, contains(level.id));
    expect(decoded.resumes, isEmpty);
    expect(decoded.invalidResumes, contains(level.id));
  });

  test('real file reopen, multiple stages, restart tombstone and completion are durable', () async {
    final directory = await Directory.systemTemp.createTemp('official-resume-');
    addTearDown(() => directory.delete(recursive: true));
    final room = checkpointRoom();
    final first = checkpointStage(room),
        second = checkpointStage(room, id: 'second-room', number: 2);
    final library = CampaignLibrary(
      chapters: {1: 'Fixture'},
      levels: [first, second],
    );
    final storage = FileCampaignStorage(directory);
    var controller = CampaignController(
      library: () async => library,
      storage: () async => storage,
    );
    await controller.load();
    controller.complete(first, campaignRun());
    final saved = reachedCheckpoint(room).exportCheckpoint()!;
    expect(await controller.saveCheckpoint(first, saved), true);
    expect(await controller.saveCheckpoint(second, saved), true);
    controller.dispose();
    controller = CampaignController(
      library: () async => library,
      storage: () async => FileCampaignStorage(directory),
    );
    addTearDown(controller.dispose);
    await controller.load();
    expect(
      controller.progress.resumes.keys,
      unorderedEquals([first.id, second.id]),
    );
    expect(await controller.saveCheckpoint(first, null), true);
    controller.complete(second, campaignRun());
    await controller.retrySave();
    final disk = (await FileCampaignStorage(directory).read()).progress;
    expect(disk.resumes, isEmpty);
    expect(disk.cleared.length, 2);
  });

  test(
    'a delayed old write cannot revive a restarted or completed checkpoint',
    () async {
      final room = checkpointRoom(), storage = MemoryCampaignStorage();
      final level = checkpointStage(room);
      final library = CampaignLibrary(
        chapters: {1: 'Fixture'},
        levels: [level],
      );
      final controller = CampaignController(
        library: () async => library,
        storage: () async => storage,
      );
      addTearDown(controller.dispose);
      await controller.load();
      storage.gate = Completer<void>();
      final save = controller.saveCheckpoint(
        level,
        reachedCheckpoint(room).exportCheckpoint(),
      );
      await Future<void>.delayed(Duration.zero);
      final clear = controller.saveCheckpoint(level, null);
      controller.complete(level, campaignRun());
      storage.gate!.complete();
      await Future.wait([save, clear]);
      expect(storage.value.resumes, isEmpty);
      expect(storage.value.cleared, contains(level.id));
      expect(storage.peak, 1);
    },
  );

  test(
    'write failure stays dirty, keeps the previous disk save, and can retry',
    () async {
      final room = checkpointRoom(), storage = MemoryCampaignStorage();
      final level = checkpointStage(room);
      final library = CampaignLibrary(
        chapters: {1: 'Fixture'},
        levels: [level],
      );
      final controller = CampaignController(
        library: () async => library,
        storage: () async => storage,
      );
      addTearDown(controller.dispose);
      await controller.load();
      storage.failWrite = true;
      expect(
        await controller.saveCheckpoint(
          level,
          reachedCheckpoint(room).exportCheckpoint(),
        ),
        false,
      );
      expect(controller.dirty, true);
      expect(storage.value.resumes, isEmpty);
      storage.failWrite = false;
      await controller.retrySave();
      expect(storage.value.resumes, contains(level.id));
    },
  );

  test(
    'map or mechanism mismatch drops only that resume and retains clears',
    () async {
      final room = checkpointRoom(), storage = MemoryCampaignStorage();
      final level = checkpointStage(room);
      final saved = reachedCheckpoint(room).exportCheckpoint()!;
      storage.value = CampaignProgress()
          .completed(level, campaignRun())
          .checkpointSaved(level.id, saved);
      room.data['title'] = 'Updated room';
      final updated = checkpointStage(room);
      final library = CampaignLibrary(
        chapters: {1: 'Fixture'},
        levels: [updated],
      );
      final controller = CampaignController(
        library: () async => library,
        storage: () async => storage,
      );
      addTearDown(controller.dispose);
      await controller.load();
      expect(controller.resumeFor(updated), isNull);
      expect(controller.resumeWarnings, contains(level.id));
      expect(controller.progress.cleared, contains(level.id));
    },
  );

  test('session deletion survives failed-read recovery and keeps unrelated checkpoints', () {
    final room = checkpointRoom();
    final saved = reachedCheckpoint(room).exportCheckpoint()!;
    final disk = CampaignProgress()
        .checkpointSaved('first-room', saved)
        .checkpointSaved('second-room', saved);
    final session = CampaignProgress().checkpointSaved('first-room', null);
    final merged = disk.mergeSession(session);
    expect(merged.resumes.keys, ['second-room']);
  });

  test('invalid numeric data, input modes and unknown mechanism identities fail safely', () {
    final room = checkpointRoom();
    final saved = reachedCheckpoint(room).exportCheckpoint()!;
    for (final edit in <void Function(Map<String, Object?>)>[
      (row) => row['ticks'] = -1,
      (row) => row['checkpoint'] = 255,
      (row) => row['inputModes'] = ['movement:invented'],
      (row) => (row['mechanisms'] as Map).remove('gate'),
      (row) => ((row['mechanisms'] as Map)['gate'] as Map)['x'] = 'broken',
    ]) {
      final row = saved.toJson();
      edit(row);
      expect(
        () =>
            LevelSimulation.fromV2(room.level)
                .restoreSavedCheckpoint(LevelCheckpoint.decode(row)),
        throwsFormatException,
      );
    }
  });

  test('every bundled checkpoint fits the bounded format', () async {
    final library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    for (final level in library.levels) {
      final sim = LevelSimulation.fromV2(level.document);
      expect(
        utf8.encode(jsonEncode(sim.mechanisms!.exportCheckpoint())).length,
        lessThan(LevelCheckpoint.maxBytes),
      );
    }
  });
}
