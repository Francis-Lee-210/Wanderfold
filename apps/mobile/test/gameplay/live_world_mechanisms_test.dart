import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/live_world_mechanisms.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../support/v2_room.dart';

void main() {
  test('world light targets remain usable in air while ordinary stations stay grounded', () {
    final room = V2Room()
      ..add(ComponentKind.headlamp, 'lamp', 0, 0)
      ..add(ComponentKind.lightSwarm, 'lights', 8, 8)
      ..add(ComponentKind.prismWheel, 'wheel', 20, 14);
    final simulation = LevelSimulation.fromV2(room.level);
    for (var i = 0; i < 8; i++) {
      simulation.step(PlayerInputFrame.idle);
    }
    expect(simulation.nearbyStations, contains('wheel'));
    simulation.step(const PlayerInputFrame(jumpPressed: true, jumpHeld: true));
    expect(simulation.player.grounded, false);
    expect(simulation.nearbyStations, isEmpty);
    expect(
      eligibleWorldMechanisms(simulation).map((view) => view.entity.id),
      containsAll(['lamp', 'lights']),
    );
    simulation.setPaused(true);
    expect(eligibleWorldMechanisms(simulation), isEmpty);
  });

  test(
    'slides require support and blizzard input requires an authored slope',
    () {
      final room = V2Room();
      room.add(ComponentKind.slideZone, 'slide', 0, 0)
        ..['width'] = 32
        ..['height'] = 18;
      room.add(ComponentKind.blizzard, 'storm', 0, 0)
        ..['width'] = 32
        ..['height'] = 18;
      final simulation = LevelSimulation.fromV2(room.level);
      for (var i = 0; i < 8; i++) {
        simulation.step(PlayerInputFrame.idle);
      }
      expect(
        eligibleWorldMechanisms(simulation).map((view) => view.entity.id),
        ['slide'],
      );
      simulation.step(
        const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
      );
      expect(eligibleWorldMechanisms(simulation), isEmpty);
    },
  );

  test('reachable pitons need active wall contact and secured current anchor stops acquisition', () {
    final room = V2Room();
    room.add(ComponentKind.climbWall, 'wall', 2, 3);
    room.add(ComponentKind.piton, 'anchor', 2, 16);
    final simulation = LevelSimulation.fromV2(room.level);
    expect(eligibleWorldMechanisms(simulation), isEmpty);
    simulation.alpine!.wall = room.level.entities.singleWhere(
      (entity) => entity.id == 'wall',
    );
    expect(eligibleWorldMechanisms(simulation).map((view) => view.entity.id), [
      'anchor',
    ]);
    simulation.alpine!.anchorId = 'anchor';
    expect(eligibleWorldMechanisms(simulation), isEmpty);
  });

  test('scoped microphone pulses cannot also trigger a different nearby light mechanism', () {
    final room = V2Room()
      ..add(ComponentKind.headlamp, 'lamp', 0, 0)
      ..add(ComponentKind.lightSwarm, 'lights', 8, 8);
    final simulation = LevelSimulation.fromV2(room.level);
    simulation.cavern!.lampSeconds = 0;
    simulation.step(
      PlayerInputFrame.idle,
      worldInput: WorldInputFrame(
        {
          ChannelSource.audioPulse: WorldSample(
            value: 1,
            sequence: 1,
            tick: 1,
            origin: WorldInputOrigin.native,
          ),
        },
        targets: const {ChannelSource.audioPulse: 'lights'},
      ),
    );
    expect(simulation.cavern!.lampSeconds, 0);
    expect(simulation.cavern!.swarms.single.remaining, greaterThan(0));
    simulation.step(
      PlayerInputFrame.idle,
      worldInput: WorldInputFrame(
        {
          ChannelSource.audioPulse: WorldSample(
            value: 1,
            sequence: 2,
            tick: 2,
            origin: WorldInputOrigin.native,
          ),
        },
        targets: const {ChannelSource.audioPulse: 'lamp'},
      ),
    );
    expect(simulation.cavern!.lampSeconds, greaterThan(0));
  });

  test('scoped native tilt cannot start a slide while controlling a different mechanism', () {
    final room = V2Room();
    room.add(ComponentKind.slideZone, 'slide', 0, 0)
      ..['width'] = 32
      ..['height'] = 18;
    final simulation = LevelSimulation.fromV2(room.level);
    for (var i = 0; i < 8; i++) {
      simulation.step(PlayerInputFrame.idle);
    }
    void tilt(String target, int value) => simulation.step(
      PlayerInputFrame.idle,
      worldInput: WorldInputFrame(
        {
          ChannelSource.tiltX: WorldSample(
            value: value,
            tick: simulation.ticks + 1,
            origin: WorldInputOrigin.native,
          ),
        },
        targets: {ChannelSource.tiltX: target},
      ),
    );
    tilt('another-bridge', 0);
    for (var i = 0; i < 20; i++) {
      tilt('another-bridge', 600);
    }
    expect(simulation.cavern!.sliding, false);
    tilt('slide', 0);
    for (var i = 0; i < 20; i++) {
      tilt('slide', 600);
    }
    expect(simulation.cavern!.sliding, true);
  });
}
