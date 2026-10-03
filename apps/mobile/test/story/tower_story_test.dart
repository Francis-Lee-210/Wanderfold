import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';
import 'package:journalocracy_mobile/story/story_catalogue.dart';
import 'package:journalocracy_mobile/story/story_progress.dart';

import '../campaign/campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;
import '../scenic/scenic_controller_test.dart' show emptyArt;
import '../support/game_audio.dart';
import 'story_test.dart' show MemoryStoryStorage;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('real tower departure waits for story, crash resumes orchard once, orchard exit alone clears 5-3', () async {
    final library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    final disk = MemoryCampaignStorage(), storyDisk = MemoryStoryStorage();
    Future<CampaignController> reopen() async {
      final c = CampaignController(
        library: () async => library,
        storage: () async => disk,
        storyStorage: () async => storyDisk,
      );
      addTearDown(c.dispose);
      await c.stories.initialize();
      return c;
    }

    final campaign = await reopen();
    for (final prior in library.story.take(16)) {
      campaign.complete(prior, campaignRun());
    }
    await campaign.retrySave();
    final level = library.byId('nz-scenic-journey');
    final next = library.byId('round-door-journey');
    final tower = ScenicRun(level.scenic!)..inspect(9);
    final gate = Completer<bool>();
    var stories = 0, clears = 0;
    final c = ScenicController(
      stage: level.scenic!,
      checkpoint: tower.snapshot(),
      loadArt: (_) => emptyArt(),
      audio: AudioProbe(),
      saveCheckpoint: (checkpoint) =>
          campaign.saveCheckpoint(level, checkpoint),
      onCompleted: (run) {
        clears++;
        campaign.complete(level, run);
      },
      beforeTowerDeparture: () async {
        stories++;
        expect(campaign.resumeFor(level)!.section, 9);
        expect(await campaign.stories.queue(4, towerDeparture: true), isTrue);
        return gate.future;
      },
    );
    addTearDown(c.close);
    await c.initialize();
    await c.resume();
    expect(stories, 0);
    const right = PlayerInputFrame(horizontal: 1);
    for (var tick = 0; tick < 10000 && !c.storyPending; tick++) {
      if (c.run.canInteract) c.interact();
      c.step(right);
      if (tick % 120 == 0) await Future<void>.delayed(Duration.zero);
    }
    await Future<void>.delayed(Duration.zero);
    expect(c.storyPending, isTrue);
    expect(stories, 1);
    expect(c.run.departure, isTrue);
    expect(c.run.sectionIndex, 9);
    expect(campaign.canPlay(next), isFalse);
    final ticks = c.run.ticks;
    for (var i = 0; i < 500; i++) {
      c.step(right);
    }
    expect(c.run.ticks, ticks);
    await campaign.stories.outcome(storyIds[4], StoryOutcome.skipped);
    expect(storyDisk.value!.pending!.handoff, isTrue);
    // Simulate termination after durable outcome but before covered transfer.
    await c.close();
    gate.complete(true);
    await Future<void>.delayed(Duration.zero);
    final restored = await reopen();
    expect(restored.resumeFor(level)!.section, 9);
    var repeated = 0, orchard = 0;
    final resumed = ScenicController(
      stage: level.scenic!,
      checkpoint: restored.resumeFor(level),
      resumeStoryDeparture:
          restored.stories.progress.pending?.id == storyIds[4],
      loadArt: (_) => emptyArt(),
      audio: AudioProbe(),
      saveCheckpoint: (checkpoint) =>
          restored.saveCheckpoint(level, checkpoint),
      beforeTowerDeparture: () async {
        if (!restored.stories.handled(4)) repeated++;
        return true;
      },
      onOrchardCommitted: () async {
        orchard++;
        expect(disk.value.resumes[level.id]!.section, 10);
        await restored.stories.handedOff(storyIds[4]);
      },
      onCompleted: (run) {
        clears++;
        restored.complete(level, run);
      },
    );
    addTearDown(resumed.close);
    await resumed.initialize();
    await resumed.resume();
    for (var tick = 0; tick < 3000 && resumed.run.sectionIndex < 10; tick++) {
      resumed.step(right);
      if (tick % 30 == 0) await Future<void>.delayed(Duration.zero);
    }
    await Future<void>.delayed(Duration.zero);
    expect(resumed.run.sectionIndex, 10);
    expect(repeated, 0);
    expect(orchard, 1);
    expect(storyDisk.value!.pending, isNull);
    expect(clears, 0);
    expect(restored.canPlay(next), isFalse);
    for (var tick = 0; tick < 10000 && !resumed.run.completed; tick++) {
      if (resumed.run.canInteract) resumed.interact();
      resumed.step(right);
      if (tick % 120 == 0) await Future<void>.delayed(Duration.zero);
    }
    await restored.retrySave();
    expect(resumed.run.completed, isTrue);
    expect(clears, 1);
    expect(restored.canPlay(next), isTrue);
    expect(orchard, 1);
  });
}
