import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/world/level_geometry.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../../support/v2_room.dart';

const movingKinds = [
  ComponentKind.railPlatform,
  ComponentKind.pressureLift,
  ComponentKind.ferryPlatform,
  ComponentKind.tiltElevator,
];
const tuning = GameTuning();

V2Room movingRoom(ComponentKind kind, {int x = 4, int y = 10}) {
  final room = V2Room();
  final entity = room.add(kind, 'platform', x, y);
  entity['definitionVersion'] = 2;
  entity['activation'] = null;
  return room;
}

WorldInputFrame sample(
  ChannelSource source,
  int value,
  int tick, {
  Set<String> excluded = const {},
}) => WorldInputFrame({
  source: WorldSample(
    value: value,
    tick: tick,
    origin: WorldInputOrigin.equivalent,
  ),
}, excludedEntityIds: excluded);

void main() {
  for (final kind in movingKinds) {
    test(
      '${kind.name} has full jump coverage above map and follows board position',
      () {
        final room = movingRoom(kind);
        final entity = room.entity('platform');
        entity['y'] = 1;
        entity['track'] = [
          {'x': 4, 'y': 1},
          {
            'x':
                kind == ComponentKind.railPlatform ||
                    kind == ComponentKind.ferryPlatform
                ? 10
                : 4,
            'y':
                kind == ComponentKind.railPlatform ||
                    kind == ComponentKind.ferryPlatform
                ? 1
                : 0,
          },
        ];
        final level = room.level;
        final world = MechanismSimulation(
          level,
          LevelGeometry.fromV2(level).collision,
        );
        final area = world.view('platform').activationBounds!;
        expect(area.left, 128);
        expect(area.top, -96);
        expect(area.right - area.left, 96);
        expect(area.bottom - area.top, 160);
      },
    );

    test(
      '${kind.name} accepts airborne control but only carries supported feet',
      () {
        final level = movingRoom(kind).level;
        final world = MechanismSimulation(
          level,
          LevelGeometry.fromV2(level).collision,
        );
        final source = level.channels.single.source;
        var player = const PlayerKinematicState(
          x: 176,
          y: 260,
          velocityY: -100,
        );
        var tick = 0;
        for (var i = 0; i < 24; i++) {
          tick++;
          player = world
              .step(
                player: player,
                tuning: tuning,
                tick: tick,
                input: sample(source, 0, tick),
              )
              .player;
        }
        expect(world.eligibleMovingIds(player, tuning), contains('platform'));
        expect(world.riddenMovingMechanism(player, tuning), isNull);
        final before = world.view('platform');
        tick++;
        player = world
            .step(
              player: player,
              tuning: tuning,
              tick: tick,
              input: sample(source, 1000, tick),
            )
            .player;
        final after = world.view('platform');
        expect(after.x != before.x || after.y != before.y, isTrue);
        expect(player.x, 176);
        expect(player.y, 260);
        expect(after.activationBounds!.left, after.x);
        expect(after.activationBounds!.top, after.y - 128);
        final stoppedX = after.x, stoppedY = after.y;
        player = player.copyWith(x: 600);
        tick++;
        world.step(
          player: player,
          tuning: tuning,
          tick: tick,
          input: sample(source, 1000, tick),
        );
        expect(world.view('platform').x, stoppedX);
        expect(world.view('platform').y, stoppedY);
        expect(world.eligibleMovingIds(player, tuning), isEmpty);
      },
    );
  }

  test('a full jump keeps the moving area and never attaches the airborne traveller', () {
    final room = movingRoom(ComponentKind.ferryPlatform, x: 2, y: 16);
    room.entity('start')['y'] = 15;
    final simulation = LevelSimulation.fromV2(room.level);
    void step(PlayerInputFrame movement, int value) {
      final tick = simulation.ticks + 1;
      simulation.step(
        movement,
        worldInput: sample(ChannelSource.tiltX, value, tick),
      );
    }

    for (var i = 0; i < 30; i++) {
      step(PlayerInputFrame.idle, 0);
    }
    expect(simulation.riddenTransport?.entity.id, 'platform');
    expect(simulation.mechanisms!.view('platform').departureReady, isTrue);
    step(const PlayerInputFrame(jumpPressed: true, jumpHeld: true), 0);
    final launchedX = simulation.player.x;
    var highestY = simulation.player.y;
    var landed = false;
    for (var i = 0; i < 120; i++) {
      step(const PlayerInputFrame(jumpHeld: true), 0);
      expect(simulation.eligibleMovingIds, contains('platform'));
      expect(simulation.mechanisms!.view('platform').departureReady, isTrue);
      if (simulation.player.y < highestY) highestY = simulation.player.y;
      expect(simulation.player.x, launchedX);
      if (simulation.player.grounded) {
        landed = true;
        break;
      }
    }
    expect(landed, isTrue);
    expect(
      highestY,
      lessThan(405),
      reason: 'The full jump reaches its ordinary maximum height',
    );
    expect(simulation.riddenTransport?.entity.id, 'platform');
    final boardX = simulation.mechanisms!.view('platform').x;
    step(PlayerInputFrame.idle, 1000);
    expect(simulation.mechanisms!.view('platform').x, greaterThan(boardX));
  });

  test(
    'one excluded object does not suppress another consumer of its channel',
    () {
      final room = movingRoom(ComponentKind.railPlatform);
      room.add(ComponentKind.foldingBridge, 'fixed', 20, 8);
      final level = room.level;
      final world = MechanismSimulation(
        level,
        LevelGeometry.fromV2(level).collision,
      );
      final player = const PlayerKinematicState(x: 176, y: 260);
      world.step(
        player: player,
        tuning: tuning,
        tick: 1,
        input: sample(ChannelSource.tiltX, 1000, 1, excluded: {'platform'}),
      );
      expect(world.view('platform').x, 128);
      expect(world.view('platform').inputValue, isNull);
      expect(world.view('fixed').inputValue, 1000);
      expect(world.view('fixed').inputValue, isNotNull);
    },
  );
}
