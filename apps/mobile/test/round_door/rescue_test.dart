import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_run.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/gameplay/world/flame_mechanics.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'route_test.dart' show loadStage, drive, zoneIndex, sound;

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
  for (final skip in [false, true]) {
    test(
      'thanks endpoints persist after ${skip ? 'skip' : 'completion'}, pause and restore',
      () async {
        final r = await rescueRun();
        drive(r, stopWhen: (r) => r.cinematic);
        if (skip) {
          for (var i = 0; i < 361; i++) {
            r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
          }
          r.skipScene();
        } else {
          drive(r, stopWhen: (r) => r.sceneDone);
        }
        void atEndpoints(RoundDoorRun run) {
          expect(run.sceneDone, true);
          for (var i = 0; i < 2; i++) {
            final f = run.rescue!.friends[i];
            expect(f.x, run.rescue!.thanksX(i));
            expect(f.feet, 480);
            expect(f.walking, false);
          }
        }

        atEndpoints(r);
        for (var i = 0; i < 240; i++) {
          r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
        }
        atEndpoints(r);
        r.setPaused(true);
        r.setPaused(false);
        atEndpoints(r);
        final restored = RoundDoorRun(r.stage)..restore(r.snapshot()!);
        atEndpoints(restored);
        restored.setPaused(false);
        for (var i = 0; i < 240; i++) {
          restored.step(PlayerInputFrame.idle, WorldInputFrame.empty);
        }
        atEndpoints(restored);
        restored.returnToRest();
        atEndpoints(restored);
      },
    );
  }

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
      final stale = r.ticks;
      r.setPaused(true);
      r.setPaused(false);
      sound(r, tick: stale);
      expect(s.usedEchoes, isEmpty);
      sound(r);
      expect(s.usedEchoes, hasLength(1));
      sound(r);
      expect(s.usedEchoes, hasLength(1));
      final stone = s.course.echoTargets[s.lastEcho!];
      for (var i = 0; i < 300 && r.pursuit.facing != -1; i++) {
        final before = r.pursuit.x;
        r.pursuit.step(const []);
        expect(
          (r.pursuit.x - before).abs(),
          lessThanOrEqualTo(208 / 120 + .001),
        );
      }
      final initial = r.pursuit.x;
      for (var i = 0; i < 900 && r.pursuit.diverted; i++) {
        final x = r.pursuit.x;
        // Unit-test the route independently of the player's nearby rockfall.
        r.pursuit.step(const []);
        expect((r.pursuit.x - x).abs(), lessThanOrEqualTo(208 / 120 + .001));
        expect(r.pursuit.x, lessThanOrEqualTo(x));
      }
      expect(r.pursuit.x, lessThan(initial));
      expect(r.pursuit.diverted, false);
      expect(r.pursuit.x, closeTo(stone, .01));
      expect(s.usedEchoes, hasLength(1));
      sound(r);
      expect(s.usedEchoes, hasLength(1));
    },
  );

  test(
    'floor fire warns, frightens the lower-route animal and expires',
    () async {
      final r = await rescueRun(), s = r.rescue!, fire = r.world.flames!;
      final vent = fire.entities.firstWhere(
        (e) => e.id == s.course.protectionVent,
      );
      fire.warnAndBurn(vent.id);
      r.pursuit
        ..x = fire.view(vent).bounds.left - 80
        ..seconds = 2
        ..start();
      for (var i = 0; i < 144; i++) {
        expect(fire.view(vent).phase, FlamePhase.warning);
        expect(fire.hits(fire.view(vent).bounds), false);
        r.pursuit.step(fire.views, fearAt: fire.view(vent).bounds.left);
        expect(r.pursuit.feet, 480);
        fire.step();
      }
      expect(r.pursuit.x, inInclusiveRange(vent.x * 32 - 90, vent.x * 32 - 38));
      expect(fire.view(vent).phase, FlamePhase.active);
      expect(fire.hits(fire.view(vent).bounds), true);
      for (
        var x = fire.view(vent).bounds.left - 10;
        x <= fire.view(vent).bounds.right + 10;
        x++
      ) {
        final feet = s.friendFeet(x);
        expect(
          fire.hits(
            Aabb(left: x - 10, right: x + 10, top: feet - 28, bottom: feet),
          ),
          false,
          reason: 'companion must clear the complete flame at x=$x',
        );
      }
      expect(
        s.friendFeet(s.course.fireShelf.left + 40),
        s.course.fireShelf.top,
      );
      expect(
        fire.hits(
          Aabb(
            left: s.course.fireShelf.left + 30,
            right: s.course.fireShelf.left + 50,
            top: s.course.fireShelf.top - 28,
            bottom: s.course.fireShelf.top,
          ),
        ),
        false,
      );
      for (var i = 0; i < 1260; i++) {
        fire.step();
      }
      expect(fire.view(vent).phase, FlamePhase.dormant);
      final before = r.pursuit.x;
      r.pursuit.step(fire.views);
      expect(r.pursuit.x, greaterThan(before));
      fire.reset();
      expect(fire.view(vent).phase, FlamePhase.dormant);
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

  test('echo accepts a fresh onset regardless of animal distance; no duplicate trigger', () async {
    final r = await rescueRun(), s = r.rescue!;
    r.world.placeAtSafeSupport(x: 848, feet: 480);
    r.pursuit
      ..start()
      ..x = 250;
    sound(r, sequence: 7);
    expect(s.usedEchoes, {0});
    expect(s.echoSeconds, greaterThan(0));
    expect(r.pursuit.diverted, true);
    sound(r, sequence: 7);
    expect(s.usedEchoes, {0});
    var reversed = false;
    for (var i = 0; i < 500; i++) {
      final before = r.pursuit.x;
      r.pursuit.step(const []);
      expect((r.pursuit.x - before).abs(), lessThanOrEqualTo(208 / 120 + .001));
      reversed |= r.pursuit.facing == -1;
    }
    expect(reversed, true);
  });
  test(
    'wide far-bank crank accepts noisy neutral and brief sampling gaps',
    () async {
      final r = await rescueRun();
      drive(r, stopWhen: (r) => r.rescue!.atFarControl(r.world));
      final s = r.rescue!;
      r.world.placeAtSafeSupport(x: s.course.farCheckpoint + 50, feet: 480);
      for (var i = 0; i < 30; i++) {
        tilt(r, i.isEven ? 155 : -170, 1);
      }
      expect(s.reverseReady, true);
      expect(r.world.captureScenicCheckpoint(), false);
      expect(r.world.captureScenicCheckpoint(horizontalReach: 64), true);
      expect(
        () => r.world.captureScenicCheckpoint(horizontalReach: 65),
        throwsRangeError,
      );
      tilt(r, -480, 10);
      tilt(r, -380, 8);
      for (var i = 0; i < 8; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(s.reverseReady, true);
      tilt(r, -380, 15);
      expect(s.closing, true);
      expect(r.deaths, 0);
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
      m.setGateOpen('entry-grate', true);
      final gate = m.view('entry-grate').bounds;
      expect(
        m.setGateOpen('entry-grate', false, protectedBodies: [gate]),
        false,
      );
      expect(m.view('entry-grate').active, true);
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
