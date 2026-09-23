import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_movement_controller.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../../support/v2_room.dart';

void main() {
  List<LevelEvent> sample(
    LevelSimulation level,
    ChannelSource source,
    int value, {
    int count = 1,
  }) => [
    for (var i = 0; i < count; i++)
      ...level.step(
        PlayerInputFrame.idle,
        worldInput: WorldInputFrame({
          source: WorldSample(
            value: value,
            tick: level.ticks + 1,
            sequence: level.ticks + 1,
            origin: WorldInputOrigin.equivalent,
          ),
        }),
      ),
  ];

  test('actual accepted jumps and landings emit once; air presses and wind do not fake jumps', () {
    final level = LevelSimulation.fromV2(V2Room().level);
    expect(
      level.step(PlayerInputFrame.idle),
      isEmpty,
    ); // Spawn support is not landing feedback.
    final jump = level.step(
      const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
    );
    expect(jump, contains(LevelEvent.jumped));
    expect(
      level.step(const PlayerInputFrame(jumpPressed: true, jumpHeld: true)),
      isNot(contains(LevelEvent.jumped)),
    );
    var landings = 0, jumps = 0;
    for (var i = 0; i < 180; i++) {
      final events = level.step(PlayerInputFrame.idle);
      landings += events.where((e) => e == LevelEvent.landed).length;
      jumps += events.where((e) => e == LevelEvent.jumped).length;
    }
    expect(landings, 1);
    expect(jumps, 0);
    const controller = PlayerMovementController(tuning: GameTuning());
    final wind = controller.stepWithEvents(
      state: const PlayerKinematicState(
        x: 80,
        y: 80,
        velocityY: -40,
        stepCount: 5,
      ),
      input: PlayerInputFrame.idle,
      world: SolidTileCollisionWorld(tileSize: 32, solidTiles: {}),
      accelerationY: -3000,
    );
    expect(wind.state.velocityY, isNegative);
    expect(wind.jumped, isFalse);
  });

  test('gate cue follows station-confirmed opening once, and retry does not invent an opening', () {
    final room = V2Room()
      ..add(
        ComponentKind.quietCrystal,
        'quiet',
        5,
        10,
        parameters: {'dwellMs': 100},
      )
      ..add(ComponentKind.gate, 'gate', 10, 14)
      ..link('quiet', 'active', 'gate', 'open');
    final level = LevelSimulation.fromV2(room.level);
    level.step(PlayerInputFrame.idle);
    level.setPaused(true);
    final station = level.beginStation('quiet');
    for (var tick = 1; tick <= 16; tick++) {
      station.step(
        WorldInputFrame({
          ChannelSource.audioLevel: WorldSample(
            value: 0,
            tick: station.tick + 1,
            origin: WorldInputOrigin.equivalent,
          ),
        }),
      );
    }
    station.confirm();
    level.setPaused(false);
    expect(level.step(PlayerInputFrame.idle), contains(LevelEvent.gateOpened));
    for (var i = 0; i < 10; i++) {
      expect(
        level.step(PlayerInputFrame.idle),
        isNot(contains(LevelEvent.gateOpened)),
      );
    }
    level.restart();
    expect(
      level.step(PlayerInputFrame.idle),
      isNot(contains(LevelEvent.gateOpened)),
    );
  });

  test('a folding bridge reports one success when usable, never during partial tilt or a held latch', () {
    final room = V2Room()..add(ComponentKind.foldingBridge, 'bridge', 8, 14);
    final level = LevelSimulation.fromV2(room.level);
    expect(sample(level, ChannelSource.tiltX, 200, count: 90), isEmpty);
    final activated = sample(level, ChannelSource.tiltX, 1000, count: 120);
    expect(level.mechanisms!.view('bridge').active, isTrue);
    expect(
      activated.where((event) => event == LevelEvent.mechanismActivated),
      hasLength(1),
    );
    expect(sample(level, ChannelSource.tiltX, -1000, count: 120), isEmpty);
    level.restart();
    expect(level.step(PlayerInputFrame.idle), isEmpty);
    expect(
      sample(
        level,
        ChannelSource.tiltX,
        1000,
        count: 120,
      ).where((event) => event == LevelEvent.mechanismActivated),
      hasLength(1),
    );
  });

  test('timed bridges report a new success only after expiry and recharge', () {
    final room = V2Room()
      ..add(
        ComponentKind.stabilityBridge,
        'bridge',
        8,
        14,
        parameters: {'chargeMs': 100, 'holdMs': 500},
      );
    final level = LevelSimulation.fromV2(room.level);
    expect(sample(level, ChannelSource.stability, 1000, count: 12), [
      LevelEvent.mechanismActivated,
    ]);
    expect(sample(level, ChannelSource.stability, 0, count: 60), isEmpty);
    expect(level.mechanisms!.view('bridge').active, isFalse);
    expect(sample(level, ChannelSource.stability, 1000, count: 12), [
      LevelEvent.mechanismActivated,
    ]);
  });

  for (final kind in [
    ComponentKind.ferryPlatform,
    ComponentKind.tiltElevator,
  ]) {
    test(
      '$kind reports arrival once, with no spawn, departure or held-dock success',
      () {
        final room = V2Room();
        room.entity('start')
          ..['x'] = 5
          ..['y'] = 9;
        room.add(kind, 'ride', 4, 10)['activation'] = {
          'x': 4,
          'y': 8,
          'width': 3,
          'height': 2,
        };
        final level = LevelSimulation.fromV2(room.level);
        final source = kind == ComponentKind.ferryPlatform
            ? ChannelSource.tiltX
            : ChannelSource.tiltY;
        expect(sample(level, source, 0, count: 30), isEmpty);
        expect(sample(level, source, 1000, count: 10), isEmpty);
        expect(level.mechanisms!.view('ride').docked, isFalse);
        final arrival = sample(level, source, 1000, count: 400);
        expect(level.mechanisms!.view('ride').docked, isTrue);
        expect(arrival, [LevelEvent.mechanismActivated]);
        expect(sample(level, source, 1000, count: 120), isEmpty);
        level.restart();
        expect(level.step(PlayerInputFrame.idle), isEmpty);
      },
    );
  }

  test(
    'ordinary wind and rail motion do not count as successful activation',
    () {
      final room = V2Room()
        ..add(ComponentKind.windField, 'wind', 12, 8)
        ..add(ComponentKind.railPlatform, 'rail', 5, 10);
      final level = LevelSimulation.fromV2(room.level);
      expect(sample(level, ChannelSource.tiltY, 1000, count: 60), isEmpty);
      expect(level.mechanisms!.view('wind').active, isTrue);
      expect(sample(level, ChannelSource.tiltX, 1000, count: 60), isEmpty);
      expect(level.mechanisms!.view('rail').active, isTrue);
    },
  );
}
