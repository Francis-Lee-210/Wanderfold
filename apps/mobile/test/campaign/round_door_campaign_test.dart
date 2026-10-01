import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_run.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';

import 'campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;

void main() {
  test('5-3 unlocks after Alpine, restores campaign gifts and clears only at the last door', () async {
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
    expect(level.title, '5-3 · Beyond the Round Door');
    expect(library.next(library.byId('alpine-ascent')), same(level));
    expect(campaign.canPlay(level), false);
    // Only this in-memory fixture is unlocked; production saves stay untouched.
    for (final prior in library.story.takeWhile(
      (e) => e.id != 'alpine-ascent',
    )) {
      campaign.complete(prior, campaignRun());
    }
    expect(campaign.canPlay(level), false);
    campaign.complete(library.byId('alpine-ascent'), campaignRun());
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
