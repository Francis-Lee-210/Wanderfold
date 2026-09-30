import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_run.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';

import 'campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;

void main() {
  test('5-2 unlocks after 5-1, persists a scenic checkpoint and completes only at sunrise', () async {
    final library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    final storage = MemoryCampaignStorage();
    CampaignController owner() => CampaignController(
      library: () async => library,
      storage: () async => storage,
    );
    final c = owner();
    addTearDown(c.dispose);
    await c.load();
    final level = library.byId('alpine-ascent');
    expect(level.title, '5-2 · Alpine Ascent');
    expect(c.canPlay(level), false);
    for (final prior in library.story.takeWhile(
      (e) => e.id != 'glowworm-cavern',
    )) {
      c.complete(prior, campaignRun());
    }
    expect(c.canPlay(level), false);
    c.complete(library.byId('glowworm-cavern'), campaignRun());
    expect(c.canPlay(level), true);
    c.enter(level);
    final run = AlpineRun(level.alpine!)
      ..inspectSection(2)
      ..setPaused(false);
    for (var tick = 0; tick < 800 && !run.cinematic; tick++) {
      run.step(const PlayerInputFrame(horizontal: 1), WorldInputFrame.empty);
    }
    expect(run.cinematic, true);
    expect(run.completed, false);
    expect(await c.saveCheckpoint(level, run.snapshot()), true);
    final reopened = owner();
    addTearDown(reopened.dispose);
    await reopened.load();
    final saved = reopened.resumeFor(level)!;
    expect(saved.section, 2);
    expect(saved.contentHash, level.contentHash);
    final restored = AlpineRun(level.alpine!)..restore(saved);
    expect(restored.paused, true);
    expect(restored.section.zone, 'camp');
    expect(reopened.progress.cleared.containsKey(level.id), false);
    restored.inspectSection(5);
    restored.setPaused(false);
    for (var i = 0; i < 800 && !restored.cinematic; i++) {
      restored.step(
        const PlayerInputFrame(horizontal: 1),
        WorldInputFrame.empty,
      );
    }
    expect(restored.completed, false);
    for (var i = 0; i < 2641; i++) {
      restored.step(PlayerInputFrame.idle, WorldInputFrame.empty);
    }
    expect(restored.completed, true);
    reopened.complete(level, restored.completion);
    await reopened.retrySave();
    expect(storage.value.cleared.containsKey(level.id), true);
    expect(storage.value.resumes.containsKey(level.id), false);
    final changed = LevelCheckpoint.decode({
      ...saved.toJson(),
      'contentHash': '0' * 64,
    });
    expect(await reopened.saveCheckpoint(level, changed), false);
    expect(storage.value.cleared.containsKey('glowworm-cavern'), true);
  });
}
