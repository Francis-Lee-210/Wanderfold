import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_run.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'route_test.dart' show loadStage, drive, zoneIndex;

Future<RoundDoorRun> rescueRun() async {
  final stage = await loadStage();
  return RoundDoorRun(stage)
    ..inspectSection(zoneIndex(stage, 'companions'))
    ..setPaused(false);
}

void tilt(RoundDoorRun r, int value, int count, {int? tick}) {
  for (var i = 0; i < count; i++) {
    r.step(
      PlayerInputFrame.idle,
      WorldInputFrame({
        ChannelSource.tiltX: WorldSample(
          value: value,
          tick: tick ?? r.ticks + 1,
          origin: WorldInputOrigin.synthetic,
        ),
      }),
    );
  }
}

void main() {
  test(
    'counterweights require both friends; finite echo path never teleports',
    () async {
      final r = await rescueRun(), s = r.rescue!;
      r.world.placeAtSafeSupport(x: 500, feet: 480);
      tilt(r, 650, 20);
      expect(s.platesOccupied, false);
      expect(r.world.mechanisms!.view(s.course.coopBridge).active, false);
      drive(r, stopWhen: (r) => s.nearbyEcho(r.world) != null);
      expect(s.platesOccupied, false); // Both have left the locked crossing.
      expect(r.strikeEcho(), true);
      expect(r.strikeEcho(), false);
      final stone = s.course.echoes[s.lastEcho!];
      var reachedShelf = false;
      for (var i = 0; i < 900 && r.pursuit.diverted; i++) {
        final x = r.pursuit.x, feet = r.pursuit.feet;
        // Unit-test the route independently of the player's nearby rockfall.
        r.pursuit.step(const []);
        final dx = r.pursuit.x - x, dy = r.pursuit.feet - feet;
        expect(math.sqrt(dx * dx + dy * dy), lessThanOrEqualTo(1.251));
        reachedShelf |= (r.pursuit.feet - 384).abs() < .01;
      }
      expect(reachedShelf, true);
      expect(r.pursuit.diverted, false);
      expect(r.pursuit.x, closeTo(stone + 48, .01));
      expect(s.usedEchoes, hasLength(1));
      expect(s.strikeEcho(r.world), false);
    },
  );

  test(
    'mid-route and open far-bank checkpoints retain a playable rescue',
    () async {
      for (final far in [false, true]) {
        final r = await rescueRun(), s = r.rescue!;
        drive(
          r,
          stopWhen: (r) => far
              ? s.atFarControl(r.world)
              : r.player.x > s.course.midCheckpoint + 12,
        );
        final saved = r.snapshot()!;
        final restored = RoundDoorRun(r.stage)..restore(saved);
        expect(restored.paused, true);
        expect(restored.rescue!.friends, hasLength(2));
        expect(restored.rescue!.closed, false);
        expect(restored.pursuit.x, lessThan(restored.player.x - 150));
        restored.setPaused(false);
        drive(restored, stopWhen: (r) => r.sceneDone);
        expect(restored.rescue!.closed, true);
        final forged = LevelCheckpoint.decode({
          ...saved.toJson(),
          'scenicMark': 1,
        });
        expect(
          () => RoundDoorRun.validateSaved(r.stage, forged),
          throwsFormatException,
        );
      }
    },
  );

  test(
    'reverse requires fresh neutral after pause; closure protects every actor',
    () async {
      final original = await rescueRun();
      drive(original, stopWhen: (r) => r.rescue!.atFarControl(r.world));
      final r = RoundDoorRun(original.stage)..restore(original.snapshot()!);
      r.setPaused(false);
      final s = r.rescue!;
      tilt(r, 0, 30);
      expect(s.reverseReady, true);
      final beforePause = r.ticks;
      r.setPaused(true);
      tilt(r, -650, 80);
      expect(r.ticks, beforePause);
      r.setPaused(false);
      tilt(r, -650, 1, tick: beforePause);
      expect(s.closing, false);
      tilt(r, -650, 30);
      expect(s.reverseReady, false);
      tilt(r, 0, 22);
      // Each body independently prevents release, including an airborne actor.
      final m = r.world.mechanisms!,
          deck = m.view(s.course.rescueBridge).bounds;
      for (final height in [28.0, 95.0]) {
        expect(
          m.closeFoldingBridge(
            s.course.rescueBridge,
            protectedBodies: [
              Aabb(
                left: deck.left + 50,
                right: deck.left + 70,
                top: deck.top - height - 28,
                bottom: deck.top - height,
              ),
            ],
          ),
          false,
        );
        expect(m.view(s.course.rescueBridge).active, true);
      }
      tilt(r, -650, 30);
      expect(s.closing, true);
      var previous = m.view(s.course.rescueBridge).foldProgress;
      for (var i = 0; i < 80; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
        final progress = m.view(s.course.rescueBridge).foldProgress;
        expect(progress, lessThanOrEqualTo(previous));
        previous = progress;
        expect(r.pursuit.hitbox.right, lessThan(deck.left));
        expect(s.friends.every((f) => f.body.left > deck.right), true);
      }
      expect(r.cinematic, true);
      expect(r.deaths, 0);
      final restored = RoundDoorRun(r.stage)..restore(r.snapshot()!);
      expect(restored.rescue!.closed, true);
      expect(restored.sceneStarted, false);
      restored.setPaused(false);
      restored.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      expect(restored.cinematic, true);
      for (var i = 0; i < 361; i++) {
        restored.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      restored.skipScene();
      expect(restored.sceneDone, true);
      expect(restored.deaths, 0);
    },
  );

  test(
    'story gate refuses overlap and ordinary bridge latches stay permanent',
    () async {
      final r = await rescueRun(), m = r.world.mechanisms!;
      final gate = m.view('winch-grate').bounds;
      expect(
        m.setGateOpen('winch-grate', false, protectedBodies: [gate]),
        false,
      );
      expect(m.view('winch-grate').active, true);
      drive(r, stopWhen: (r) => m.view('cooperative-crossing').active);
      // Shared bridge default: input release never reverses the latched deck.
      for (var i = 0; i < 120; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(m.view('cooperative-crossing').active, true);
      expect(m.view('cooperative-crossing').foldProgress, 1);
    },
  );
}
