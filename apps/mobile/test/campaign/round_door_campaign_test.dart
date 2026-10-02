import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/campaign/campaign_storage.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_run.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';

import '../scenic/scenic_run_test.dart' show legacy;

import 'campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;

void main() {
  test(
    'renumbering preserves old 5-3 access, saved gifts and completion identity',
    () async {
      final manifest = jsonDecode(
        await File('assets/levels/campaign.json').readAsString(),
      ) as Map<String, dynamic>;
      final oldRow = (manifest['levels'] as List)
          .cast<Map<String, dynamic>>()
          .singleWhere((row) => row['id'] == 'round-door-journey');
      oldRow['number'] = 3;
      (manifest['levels'] as List).removeWhere(
        (row) => row['id'] == 'nz-scenic-journey',
      );
      final oldLibrary = await CampaignLibrary.bundled(
        bundle: CampaignFileBundle(
          overrides: {'assets/levels/campaign.json': jsonEncode(manifest)},
        ),
      );
      final library = await CampaignLibrary.bundled(
        bundle: CampaignFileBundle(),
      );
      final oldLevel = oldLibrary.byId('round-door-journey');
      final level = library.byId(oldLevel.id);
      expect(oldLevel.title, '5-3 · Beyond the Round Door');
      expect(level.title, '5-4 · Beyond the Round Door');
      expect(level.contentHash, oldLevel.contentHash);
      // Freeze the pre-renumbering production identity, not a rewritten map.
      expect(
        level.contentHash,
        '06bc3db71ea3d8376f62b0a2f2925996d2d819f104489893ffb124fea2fdc1f0',
      );
      expect(library.story, hasLength(19));
      expect(library.levels.where((entry) => entry.laboratory), hasLength(4));
      expect(
        library.story.any((entry) => entry.id == 'nz-scenic-journey'),
        true,
      );

      final oldProgress = legacy(
        CampaignProgress()
            .completed(oldLibrary.byId('alpine-ascent'), campaignRun())
            .entered(oldLevel.id),
      );
      expect(oldProgress.unlocked(library, level), true);
      final run = RoundDoorRun(oldLevel.roundDoor!)
        ..inspectSection(1)
        ..setPaused(false);
      run.world.placeAtSafeSupport(x: run.sceneAnchor, feet: 480);
      for (var tick = 0; tick < 2200; tick++) {
        run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      final checkpoint = run.snapshot()!;
      final storage = MemoryCampaignStorage()
        ..value = CampaignProgress.decode(
          oldProgress.checkpointSaved(oldLevel.id, checkpoint).encode(),
        );
      final owner = CampaignController(
        library: () async => library,
        storage: () async => storage,
      );
      addTearDown(owner.dispose);
      await owner.load();
      expect(owner.canPlay(level), true);
      expect(owner.progress.lastStage, level.id);
      expect(owner.progress.suggested(library), same(level));
      expect(owner.resumeWarnings, isEmpty);
      expect(owner.resumeFor(level)!.toJson(), checkpoint.toJson());
      final restored = RoundDoorRun(level.roundDoor!)
        ..restore(owner.resumeFor(level)!);
      expect(restored.section.zone, 'threshold');
      expect(restored.hasCloak, true);
      expect(restored.paused, true);

      final completed = CampaignProgress.decode(
        oldProgress.completed(oldLevel, campaignRun()).encode(),
      );
      expect(completed.unlocked(library, level), true);
      expect(completed.cleared[level.id]!.contentHash, level.contentHash);
      expect(completed.cleared[level.id]!.clears, 1);
      expect(completed.cleared.containsKey('nz-scenic-journey'), false);
    },
  );

  test('resume-only legacy migration validates identity and survives a damaged slot', () async {
    final library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    final round = library.byId('round-door-journey');
    final run = RoundDoorRun(round.roundDoor!)
      ..inspectSection(1)
      ..setPaused(false);
    run.world.placeAtSafeSupport(x: run.sceneAnchor, feet: 480);
    for (var tick = 0; tick < 2200; tick++) {
      run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
    }
    final saved = run.snapshot()!;
    final bad = LevelCheckpoint.decode({
      ...saved.toJson(),
      'contentHash': '0' * 64,
    });
    for (final valid in [true, false]) {
      final old = legacy(
        CampaignProgress(
          resumes: {
            'missing-stage':
                bad, // Removed first; must not lose migration evidence.
            round.id: valid ? saved : bad,
          },
        ),
      );
      final storage = MemoryCampaignStorage()..value = old;
      final owner = CampaignController(
        library: () async => library,
        storage: () async => storage,
      );
      addTearDown(owner.dispose);
      await owner.load();
      expect(owner.canPlay(round), valid);
      expect(owner.progress.legacyRoundDoorAccess, valid);
      expect(owner.progress.cleared, isEmpty);
      final directory = await Directory.systemTemp.createTemp(
        'scenic-migration-',
      );
      try {
        final files = FileCampaignStorage(directory);
        await files.write(owner.progress);
        await files.write(owner.progress.entered('glowworm-cavern'));
        await File('${directory.path}/progress-1.json')
            .writeAsString('{interrupted');
        final recovered = await FileCampaignStorage(directory).read();
        expect(recovered.recovered, true);
        expect(recovered.progress.legacyRoundDoorAccess, valid);
        expect(recovered.progress.cleared, isEmpty);
      } finally {
        await directory.delete(recursive: true);
      }
    }
  });

  test('5-4 unlocks after the scenic journey, restores gifts and clears only at the last door', () async {
    final library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    final storage = MemoryCampaignStorage();
    CampaignController owner() => CampaignController(
      library: () async => library,
      storage: () async => storage,
    );
    final campaign = owner();
    addTearDown(campaign.dispose);
    await campaign.load();
    final level = library.byId('round-door-journey');
    expect(level.title, '5-4 · Beyond the Round Door');
    expect(library.next(library.byId('nz-scenic-journey')), same(level));
    expect(campaign.canPlay(level), false);
    // Only this in-memory fixture is unlocked; production saves stay untouched.
    for (final prior in library.story.takeWhile(
      (e) => e.id != 'alpine-ascent',
    )) {
      campaign.complete(prior, campaignRun());
    }
    expect(campaign.canPlay(level), false);
    campaign.complete(library.byId('alpine-ascent'), campaignRun());
    expect(campaign.canPlay(level), false);
    campaign.complete(library.byId('nz-scenic-journey'), campaignRun());
    expect(campaign.canPlay(level), true);
    campaign.enter(level);
    final run = RoundDoorRun(level.roundDoor!)
      ..inspectSection(1)
      ..setPaused(false);
    run.world.placeAtSafeSupport(x: run.sceneAnchor, feet: 480);
    for (var tick = 0; tick < 2200; tick++) {
      run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
    }
    expect(run.hasCloak, true);
    expect(run.sceneDone, true);
    expect(run.completed, false);
    expect(await campaign.saveCheckpoint(level, run.snapshot()), true);
    final reopened = owner();
    addTearDown(reopened.dispose);
    await reopened.load();
    final saved = reopened.resumeFor(level)!;
    expect(saved.contentHash, level.contentHash);
    final restored = RoundDoorRun(level.roundDoor!)..restore(saved);
    expect(restored.paused, true);
    expect(restored.section.zone, 'threshold');
    expect(restored.hasCloak, true);
    expect(restored.sceneDone, true);
    expect(reopened.progress.cleared.containsKey(level.id), false);
    final wrong = LevelCheckpoint.decode({
      ...saved.toJson(),
      'contentHash': '0' * 64,
    });
    expect(await reopened.saveCheckpoint(level, wrong), false);
    restored.inspectSection(level.roundDoor!.sections.length - 1);
    restored.setPaused(false);
    restored.world.placeAtSafeSupport(x: restored.sceneAnchor, feet: 480);
    for (var tick = 0; tick < 4000; tick++) {
      restored.step(PlayerInputFrame.idle, WorldInputFrame.empty);
    }
    expect(restored.hasBrush, true);
    expect(restored.sceneDone, true);
    expect(restored.completed, false);
    expect(await reopened.saveCheckpoint(level, restored.snapshot()), true);
    expect(storage.value.cleared.containsKey(level.id), false);
    final finale = RoundDoorRun(level.roundDoor!)
      ..restore(reopened.resumeFor(level)!)
      ..setPaused(false);
    expect(finale.hasBrush, true);
    for (var tick = 0; tick < 500 && !finale.completed; tick++) {
      finale.step(const PlayerInputFrame(horizontal: 1), WorldInputFrame.empty);
    }
    expect(finale.completed, true);
    reopened.complete(level, finale.completion);
    await reopened.retrySave();
    expect(storage.value.resumes.containsKey(level.id), false);
    expect(storage.value.cleared[level.id]!.contentHash, level.contentHash);
    final freshOwner = owner();
    addTearDown(freshOwner.dispose);
    await freshOwner.load();
    expect(freshOwner.progress.cleared.containsKey(level.id), true);
    expect(freshOwner.progress.cleared.containsKey('alpine-ascent'), true);
    expect(freshOwner.resumeFor(level), isNull);
  });
}
