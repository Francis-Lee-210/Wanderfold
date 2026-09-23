import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/world/level_geometry.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../../support/v2_room.dart';

class Rig {
  Rig(
    ComponentKind kind, {
    List<Map<String, int>>? track,
    bool ceiling = false,
  }) {
    final room = V2Room();
    final entity = room.add(
      kind,
      'ride',
      4,
      10,
      track:
          track ??
          (ceiling
              ? [
                  {'x': 4, 'y': 10},
                  {'x': 4, 'y': 9},
                ]
              : null),
    );
    entity['activation'] = {'x': 4, 'y': 8, 'width': 3, 'height': 2};
    if (ceiling) (room.data['terrain'] as List)[8 * 32 + 5] = 'solid';
    final level = room.level;
    world = MechanismSimulation(level, LevelGeometry.fromV2(level).collision);
    source = kind == ComponentKind.ferryPlatform
        ? ChannelSource.tiltX
        : ChannelSource.tiltY;
  }
  static const tuning = GameTuning();
  late MechanismSimulation world;
  late ChannelSource source;
  int tick = 0;
  PlayerKinematicState player = const PlayerKinematicState(
    x: 176,
    y: 306,
    grounded: true,
  );
  MechanismView get view => world.view('ride');
  void step(int? input, {int count = 1, int? sampleTick}) {
    for (var i = 0; i < count; i++) {
      tick++;
      player = world
          .step(
            player: player,
            tick: tick,
            tuning: tuning,
            input: input == null
                ? WorldInputFrame.empty
                : WorldInputFrame({
                    source: WorldSample(
                      value: input,
                      tick: sampleTick ?? tick,
                      origin: WorldInputOrigin.equivalent,
                    ),
                  }),
          )
          .player;
    }
  }
}

void main() {
  test('ferry carries its activation, docks despite tilt, then requires reboarding', () {
    final r = Rig(ComponentKind.ferryPlatform);
    r.step(1000, count: 60);
    expect(r.view.x, 128);
    r.step(0, count: 24);
    expect(r.view.departureReady, isTrue);
    r.step(1000, count: 250);
    expect(r.view.x, closeTo(320, 1e-8));
    expect(r.player.x, closeTo(368, 1e-8));
    expect(r.view.activationBounds!.left, r.view.x);
    expect(r.view.docked, isTrue);
    expect(r.view.reboardRequired, isTrue);
    r.step(0, count: 24);
    r.step(-1000, count: 80);
    expect(r.view.x, closeTo(320, 1e-8));
    r.player = r.player.copyWith(y: 290, velocityY: -10, grounded: false);
    r.step(0, count: 24);
    r.player = r.player.copyWith(y: 306, velocityY: 0, grounded: true);
    r.step(0, count: 24);
    r.step(-1000, count: 30);
    expect(
      r.view.x,
      closeTo(320, 1e-8),
      reason: 'An in-place hop is not a visit to shore',
    );
    r.player = r.player.copyWith(x: 450, y: 530);
    r.step(-1000);
    r.player = r.player.copyWith(x: 368, y: 306);
    r.step(-1000, count: 24);
    expect(r.view.x, closeTo(320, 1e-8));
    r.step(0, count: 24);
    r.step(-1000, count: 250);
    expect(r.view.x, closeTo(128, 1e-8));
    expect(r.view.docked, isTrue);
  });

  test(
    'leaving the deck and stale input stop travel and require a new centre',
    () {
      final r = Rig(ComponentKind.ferryPlatform);
      r.step(0, count: 24);
      r.step(1000, count: 60);
      final stopped = r.view.x;
      r.step(1000, sampleTick: 1, count: 20);
      expect(r.view.x, stopped);
      r.step(1000, count: 20);
      expect(r.view.x, stopped);
      r.step(0, count: 24);
      r.step(1000);
      expect(r.view.x, greaterThan(stopped));
      final next = r.view.x;
      r.player = r.player.copyWith(y: r.player.y - 5, velocityY: -50);
      r.step(1000, count: 10);
      expect(r.view.x, next);
      expect(r.view.departureReady, isFalse);
    },
  );

  test('elevator catches every floor and upward tilt is independent of route order', () {
    final r = Rig(
      ComponentKind.tiltElevator,
      track: [
        {'x': 4, 'y': 10},
        {'x': 4, 'y': 8},
        {'x': 4, 'y': 6},
      ],
    );
    r.step(0, count: 24);
    r.step(1000, count: 300);
    expect(r.view.y, closeTo(256, 1e-8));
    expect(r.view.docked, isTrue);
    expect(r.view.reboardRequired, isFalse);
    r.step(0, count: 24);
    r.step(1000, count: 300);
    expect(r.view.y, closeTo(192, 1e-8));
    r.step(0, count: 24);
    r.step(-1000, count: 300);
    expect(r.view.y, closeTo(256, 1e-8));
    final down = Rig(
      ComponentKind.tiltElevator,
      track: [
        {'x': 4, 'y': 10},
        {'x': 4, 'y': 12},
      ],
    );
    down.step(0, count: 24);
    down.step(-1000, count: 300);
    expect(down.view.y, closeTo(384, 1e-8));
  });

  test('elevator sweeps rider clearance and stops before a ceiling', () {
    final r = Rig(ComponentKind.tiltElevator, ceiling: true);
    r.step(0, count: 24);
    r.step(1000, count: 120);
    expect(r.view.blocked, isTrue);
    expect(r.player.hitbox(Rig.tuning).top, greaterThanOrEqualTo(288));
    expect(r.view.y, greaterThan(300));
  });

  test('checkpoint restores vehicle location but discards departure input', () {
    final r = Rig(ComponentKind.ferryPlatform);
    r.step(0, count: 24);
    r.step(1000, count: 60);
    final x = r.view.x, player = r.player;
    r.world.captureCheckpoint();
    r.step(1000, count: 60);
    r.world.restoreCheckpoint(throughTick: r.tick);
    r.player = player;
    expect(r.view.x, x);
    expect(r.view.departureReady, isFalse);
    r.step(1000, count: 20);
    expect(r.view.x, x);
    expect(
      () => r.world.beginStation('ride', player, Rig.tuning),
      throwsStateError,
    );
    r.step(0, count: 24);
    r.step(1000);
    expect(r.view.x, greaterThan(x));
  });

  test('prism receiver dwell extends and locks a bottom-row bridge without trapping a player', () {
    final room = V2Room()
      ..add(
        ComponentKind.prismBridge,
        'prism',
        5,
        10,
        parameters: {'target': 400, 'dwellMs': 100},
      );
    final level = room.level;
    final world = MechanismSimulation(
      level,
      LevelGeometry.fromV2(level).collision,
    );
    var tick = 0;
    var player = const PlayerKinematicState(x: 80, y: 530, grounded: true);
    void step(int? value, int count) {
      for (var i = 0; i < count; i++) {
        tick++;
        world.step(
          player: player,
          tick: tick,
          tuning: Rig.tuning,
          input: value == null
              ? WorldInputFrame.empty
              : WorldInputFrame({
                  ChannelSource.relativeRotation: WorldSample(
                    value: value,
                    tick: tick,
                    origin: WorldInputOrigin.synthetic,
                  ),
                }),
        );
      }
    }

    step(-500, 100);
    expect(world.view('prism').locked, isFalse);
    step(400, 12);
    expect(world.view('prism').locked, isTrue);
    expect(world.view('prism').active, isFalse);
    expect(world.view('prism').bounds.top, 384);
    player = player.copyWith(x: 200, y: 386);
    step(null, 60);
    expect(world.view('prism').blocked, isTrue);
    expect(world.view('prism').materialized, isFalse);
    player = player.copyWith(x: 80, y: 530);
    step(null, 1);
    expect(world.view('prism').active, isTrue);
    expect(world.output('prism', 'active'), isTrue);
    expect(world.view('prism').lockedAgeMs, greaterThan(400));
    step(-500, 60);
    expect(world.view('prism').active, isTrue);
  });
}
