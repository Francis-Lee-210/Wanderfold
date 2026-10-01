import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_run.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';

import '../round_door/route_test.dart' show drive;
import '../scenic/scenic_controller_test.dart' show emptyArt;
import '../support/game_audio.dart';
import 'campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('restored Sky Tower route clears 5-3 and persists the playable 5-4 journey', () async {
    final library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    final storage = MemoryCampaignStorage();
    Future<CampaignController> reopen() async {
      final campaign = CampaignController(
        library: () async => library,
        storage: () async => storage,
      );
      addTearDown(campaign.dispose);
      await campaign.load();
      return campaign;
    }

    final initial = await reopen();
    final scenic = library.byId('nz-scenic-journey');
    final round = library.byId('round-door-journey');
    // Unlock prerequisites only in this memory fixture. The two stages under
    // test must complete through their real movement and completion boundaries.
    for (final prior in library.story.takeWhile((e) => e.id != scenic.id)) {
      initial.complete(prior, campaignRun());
    }
    expect(initial.canPlay(round), isFalse);
    initial.enter(scenic);
    final started = ScenicRun(scenic.scenic!)
      ..inspect(9)
      ..setPaused(false);
    const right = PlayerInputFrame(horizontal: 1);
    for (var tick = 0; tick < 900; tick++) {
      started.step(right);
    }
    expect(started.snapshot()!.local, isNotNull);
    expect(await initial.saveCheckpoint(scenic, started.snapshot()), isTrue);

    final campaign = await reopen();
    var completions = 0;
    final c = ScenicController(
      stage: scenic.scenic!,
      checkpoint: campaign.resumeFor(scenic),
      audio: AudioProbe(),
      loadArt: (_) => emptyArt(),
      saveCheckpoint: (value) => campaign.saveCheckpoint(scenic, value),
      onCompleted: (result) {
        completions++;
        campaign.complete(scenic, result);
      },
    );
    addTearDown(c.close);
    await c.initialize();
    expect(c.run.section.zone, 'tower');
    expect(c.run.paused, isTrue);
    expect(c.run.x, greaterThan(300));
    await c.resume();
    final resumedX = c.run.x;
    for (var tick = 0; tick < 120; tick++) {
      c.step(const PlayerInputFrame(horizontal: -1));
    }
    expect(c.run.x, lessThan(resumedX - 100));
    await c.pause();
    final pausedX = c.run.x;
    c.step(right);
    expect(c.run.x, pausedX);
    await c.resume();
    for (var tick = 0; tick < 10000 && !c.run.completed; tick++) {
      if (c.run.canInteract) c.interact();
      c.step(right);
      // Let normal checkpoint writes settle as they do between real frames.
      if (tick % 120 == 0) await c.persist();
    }
    expect(c.run.completed, isTrue);
    expect(completions, 1);
    await c.persist();
    await campaign.retrySave();

    final next = await reopen();
    expect(next.resumeWarnings, isEmpty);
    expect(next.resumeFor(scenic), isNull);
    expect(next.progress.cleared[scenic.id]!.clears, 1);
    expect(next.canPlay(round), isTrue);
    next.enter(round);
    final journey = RoundDoorRun(round.roundDoor!)..setPaused(false);
    drive(journey);
    expect(journey.completed, isTrue);
    expect(journey.hasCloak, isTrue);
    expect(journey.hasBrush, isTrue);
    expect(journey.deaths, 0);
    next.complete(round, journey.completion);
    await next.retrySave();

    final finished = await reopen();
    expect(finished.progress.cleared[round.id]!.clears, 1);
    expect(finished.resumeFor(round), isNull);
  });
}
