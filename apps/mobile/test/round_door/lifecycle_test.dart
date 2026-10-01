import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_run.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/flame_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';

import 'route_test.dart' show loadStage, zoneIndex, drive;

void advance(RoundDoorRun r, int n) {
  for (var i = 0; i < n; i++) {
    r.step(const PlayerInputFrame(horizontal: 0), WorldInputFrame.empty);
  }
}

void main() {
  test(
    'cloak gift is absent at start, displayed, saved and restored paused',
    () async {
      final stage = await loadStage(),
          r = RoundDoorRun(stage)
            ..inspectSection(zoneIndex(stage, 'threshold'))
            ..setPaused(false);
      expect(r.hasCloak, false);
      r.world.placeAtSafeSupport(x: 350, feet: 480);
      advance(r, 1);
      expect(r.cinematic, true);
      advance(r, 1200);
      expect(r.hasCloak, false);
      advance(r, 150);
      expect(r.hasCloak, true);
      final tick = r.ticks, scene = r.sceneSeconds;
      r.setPaused(true);
      advance(r, 500);
      expect(r.ticks, tick);
      expect(r.sceneSeconds, scene);
      r.setPaused(false);
      advance(r, 1000);
      expect(r.sceneDone, true);
      expect(r.completed, false);
      final restored = RoundDoorRun(stage)..restore(r.snapshot()!);
      expect(restored.hasCloak, true);
      expect(restored.sceneDone, true);
      expect(restored.paused, true);
      expect(restored.player.x, 650);
      expect(restored.attempts, r.attempts + 1);
      expect(restored.deaths, 0);
    },
  );
  test(
    'mid-scene restore restarts safe choreography; early skip never completes',
    () async {
      final stage = await loadStage(),
          r = RoundDoorRun(stage)
            ..inspectSection(zoneIndex(stage, 'threshold'))
            ..setPaused(false);
      r.world.placeAtSafeSupport(x: 350, feet: 480);
      advance(r, 1);
      advance(r, 100);
      r.skipScene();
      expect(r.sceneDone, false);
      final saved = r.snapshot()!,
          restored = RoundDoorRun(stage)..restore(saved);
      expect(restored.sceneStarted, false);
      expect(restored.hasCloak, false);
      advance(r, 300);
      r.skipScene();
      expect(r.sceneDone, true);
      expect(r.hasCloak, true);
      expect(r.completed, false);
      final wrong = LevelCheckpoint.decode({
        ...saved.toJson(),
        'contentHash': '0' * 64,
      });
      expect(
        () => RoundDoorRun.validateSaved(stage, wrong),
        throwsFormatException,
      );
    },
  );
  test(
    'helping saves the closed bridge and restores all friends safely',
    () async {
      final stage = await loadStage();
      final r = RoundDoorRun(stage)
        ..inspectSection(zoneIndex(stage, 'companions'))
        ..setPaused(false);
      drive(r, stopWhen: (r) => r.sceneDone);
      final restored = RoundDoorRun(stage)..restore(r.snapshot()!);
      expect(restored.sceneDone, true);
      expect(restored.world.mechanisms!.view('aid-crossing').active, false);
      expect(restored.world.mechanisms!.view('aid-crossing').foldProgress, 0);
      expect(restored.world.mechanisms!.view('safe-exit').active, true);
      expect(restored.rescue!.allFar(restored.world), true);
      expect(restored.player.x, r.afterSceneAnchor);
      expect(restored.paused, true);
      restored.returnToRest();
      expect(restored.sceneDone, true);
      expect(restored.rescue!.closed, true);
    },
  );
  for (final skip in [false, true]) {
    test(
      'brush gift returns control; only the final door completes (skip=$skip)',
      () async {
        final stage = await loadStage();
        final r = RoundDoorRun(stage)
          ..inspectSection(zoneIndex(stage, 'feast'))
          ..setPaused(false);
        r.world.placeAtSafeSupport(x: 350, feet: 480);
        advance(r, 1);
        advance(r, 25 * 120);
        expect(r.hasBrush, false);
        expect(r.completed, false);
        final beforeGift = r.snapshot()!;
        expect(
          () => RoundDoorRun.validateSaved(
            stage,
            LevelCheckpoint.decode({...beforeGift.toJson(), 'scenicMark': 1}),
          ),
          throwsFormatException,
        );
        if (skip) {
          r.skipScene();
        } else {
          advance(r, 2 * 120);
          expect(r.hasBrush, true);
          expect(r.completed, false);
          advance(r, 6 * 120);
        }
        expect(r.completed, false);
        expect(r.sceneDone, true);
        expect(r.paused, false);
        expect(r.player.x, 656);
        advance(r, 500);
        expect(r.completed, false);
        final restored = RoundDoorRun(stage)..restore(r.snapshot()!);
        expect(restored.hasBrush, true);
        expect(restored.sceneDone, true);
        expect(restored.paused, true);
        restored.setPaused(false);
        drive(restored);
        expect(restored.player.x, greaterThan(820));
        expect(restored.completed, true);
        expect(restored.paused, true);
        final tick = restored.ticks;
        advance(restored, 1000);
        expect(restored.ticks, tick);
        expect(restored.snapshot(), isNull);
      },
    );
  }
  test('flame phases are shared, warning is harmless, pauses freeze and retries clear', () async {
    final stage = await loadStage(),
        w = LevelSimulation.fromV2(
          (await loadStage()).sections
              .firstWhere((s) => s.zone == 'ash')
              .document,
        );
    final f = w.flames!, e = f.entities.first;
    w.placeAtSafeSupport(x: e.x * 32 + 16, feet: 480);
    for (var i = 0; i < 180 + 216 + 140; i++) {
      final events = w.step(const PlayerInputFrame(horizontal: 0));
      expect(events.contains(LevelEvent.died), false);
    }
    expect(f.view(e).phase, FlamePhase.warning);
    final t = f.ticks;
    w.setPaused(true);
    for (var i = 0; i < 500; i++) {
      w.step(const PlayerInputFrame(horizontal: 0));
    }
    expect(f.ticks, t);
    w.setPaused(false);
    for (var i = 0; i < 10 && w.deaths == 0; i++) {
      w.step(const PlayerInputFrame(horizontal: 0));
    }
    expect(w.deaths, 1);
    for (var i = 0; i < 45; i++) {
      w.step(const PlayerInputFrame(horizontal: 0));
    }
    expect(f.views.every((v) => v.phase == FlamePhase.dormant), true);
    expect(
      stage.sections.every(
        (s) =>
            s.document.officialRegion &&
            s.document.width <= 512 &&
            s.document.height <= 48,
      ),
      true,
    );
  });
  test(
    'every fire cycle boundary has a visible nonlethal warning before contact',
    () async {
      final f = FlameMechanics(
            (await loadStage()).sections
                .firstWhere((s) => s.zone == 'ash')
                .document,
          ),
          e = f.entities.first;
      final transitions = <FlamePhase>[];
      FlamePhase? prior;
      for (var i = 0; i < 1500; i++) {
        final now = f.view(e).phase;
        if (now != prior) transitions.add(now);
        prior = now;
        f.step();
      }
      expect(transitions.take(5), [
        FlamePhase.dormant,
        FlamePhase.warning,
        FlamePhase.active,
        FlamePhase.cooling,
        FlamePhase.dormant,
      ]);
    },
  );
}
