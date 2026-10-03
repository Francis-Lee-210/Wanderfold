import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/easter_eggs/meeting_detour.dart';

import '../glowworm/sectioned_run_test.dart' show load, rest;

void walk(SectionedRun run, double direction, int ticks) {
  for (var i = 0; i < ticks; i++) {
    run.step(PlayerInputFrame(horizontal: direction), WorldInputFrame.empty);
  }
}

void main() {
  test('cavern left boundary enters a repeatable room; right returns to the normal start', () async {
    final stage = await load();
    final run = SectionedRun(stage)
      ..inspectSection(1)
      ..setPaused(false);
    walk(run, -1, 100);
    expect(run.inMeeting, true);
    expect(run.sectionIndex, 1);
    final cavernTicks = run.world.ticks, lamp = run.world.cavern!.lampSeconds;
    walk(run, -1, 800);
    expect(run.player.x, greaterThanOrEqualTo(10));
    expect(run.player.y + 14, MeetingDetour.floor);
    walk(run, 0, 12000);
    expect(run.inMeeting, true, reason: 'The meeting has no timeout');
    expect(run.world.ticks, cavernTicks);
    expect(run.world.cavern!.lampSeconds, lamp);
    expect(run.deaths, 0);
    expect(run.completed, false);
    run.setPaused(true);
    final time = run.meeting!.ticks, x = run.player.x;
    walk(run, 1, 240);
    expect(run.meeting!.ticks, time);
    expect(run.player.x, x);
    run.setPaused(false);
    for (var i = 0; i < 1000 && run.inMeeting; i++) {
      walk(run, 1, 1);
    }
    expect(run.inMeeting, false);
    expect(run.player.x, run.world.geometry.spawn.x);
    expect(run.player.velocityX, 0);
    walk(run, -1, 100);
    expect(run.inMeeting, true);
    run.restart();
    expect(run.inMeeting, false);
    expect(run.sectionIndex, 0);
    expect(run.paused, true);
  });

  test(
    'meeting save retains the normal checkpoint and reloads there paused',
    () async {
      final stage = await load();
      final saved = await rest(stage, 1);
      final run = SectionedRun(stage)
        ..restore(saved)
        ..setPaused(false);
      walk(run, -1, 400);
      expect(run.inMeeting, true);
      final snapshot = run.snapshot()!;
      expect(snapshot.local!.toJson(), saved.local!.toJson());
      expect(snapshot.contentHash, saved.contentHash);
      final resumed = SectionedRun(stage)..restore(snapshot);
      expect(resumed.inMeeting, false);
      expect(resumed.sectionIndex, 1);
      expect(resumed.paused, true);
      run.returnToRest();
      expect(run.inMeeting, false);
      expect(run.paused, true);
    },
  );
}
