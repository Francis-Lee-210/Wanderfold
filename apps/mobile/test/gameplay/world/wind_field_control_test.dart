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

Map<String, Object?> addWind(
  V2Room room,
  String id, {
  String axis = 'horizontal',
  ChannelSource? source,
  int version = 2,
}) {
  final channel =
      source ??
      (axis == 'horizontal' ? ChannelSource.tiltX : ChannelSource.tiltY);
  final binding = 'channel-${channel.name}';
  if (!(room.data['channels'] as List).any((c) => c['id'] == binding)) {
    room.data['channels'].add({
      'id': binding,
      'source': channel.name,
      'fallback': ComponentCatalogue.standard.channels[channel]!['fallback'],
    });
  }
  final entity =
      room.add(
          ComponentKind.windField,
          id,
          0,
          10,
          parameters: {'axis': axis, 'force': 1200},
        )
        ..['definitionVersion'] = version
        ..['width'] = 8
        ..['height'] = 7
        ..['binding'] = binding
        ..['activation'] = version == 2
            ? null
            : {'x': 0, 'y': 15, 'width': 4, 'height': 2};
  (room.data['channels'] as List).removeWhere(
    (channel) => !(room.data['entities'] as List).any(
      (entity) => entity['binding'] == channel['id'],
    ),
  );
  return entity;
}

WorldInputFrame sample(
  int tick,
  ChannelSource source,
  int value, {
  String? target,
  InputReadiness readiness = InputReadiness.ready,
}) => WorldInputFrame(
  {
    source: WorldSample(
      value: value,
      tick: tick,
      readiness: readiness,
      origin: WorldInputOrigin.synthetic,
    ),
  },
  targets: {source: ?target},
);

void main() {
  const tuning = GameTuning();
  test('v2 wind uses its entire body field without a platform or grounded identity', () {
    final room = V2Room();
    addWind(room, 'wind');
    final level = room.level;
    final world = MechanismSimulation(
      level,
      LevelGeometry.fromV2(level).collision,
    );
    final area = world.view('wind').activationBounds!;
    expect([area.left, area.top, area.right, area.bottom], [0, 320, 256, 544]);
    const airborne = PlayerKinematicState(x: 80, y: 370, velocityY: -120);
    expect(world.eligibleWindIds(airborne, tuning), {'wind'});
    expect(world.eligibleMovingIds(airborne, tuning), isEmpty);
    expect(world.riddenMovingMechanism(airborne, tuning), isNull);
    expect(world.collision.overlaps(airborne.hitbox(tuning)), isFalse);
    final touching = airborne.copyWith(x: 256 + tuning.playerHalfWidth);
    expect(world.eligibleWindIds(touching, tuning), isEmpty);
    expect(
      world.eligibleWindIds(touching.copyWith(x: touching.x - .01), tuning),
      {'wind'},
    );
    final effects = world.step(
      player: airborne,
      input: sample(1, ChannelSource.tiltX, -600, target: 'wind'),
      tick: 1,
      tuning: tuning,
    );
    expect(effects.player, same(airborne));
    expect(effects.accelerationX, -720);
    expect(effects.accelerationY, 0);
  });

  for (final axis in ['horizontal', 'vertical']) {
    test(
      '$axis v2 wind follows signed input through an actual jump and neutral stops force',
      () {
        final room = V2Room();
        addWind(room, 'wind', axis: axis);
        final source = axis == 'horizontal'
            ? ChannelSource.tiltX
            : ChannelSource.tiltY;
        final assisted = LevelSimulation.fromV2(room.level);
        final normal = LevelSimulation.fromV2(room.level);
        assisted.step(PlayerInputFrame.idle);
        normal.step(PlayerInputFrame.idle);
        for (var tick = 2; tick <= 25; tick++) {
          final movement = PlayerInputFrame(
            jumpPressed: tick == 2,
            jumpHeld: true,
          );
          assisted.step(
            movement,
            worldInput: sample(tick, source, 600, target: 'wind'),
          );
          normal.step(movement);
          expect(assisted.eligibleWindIds, contains('wind'));
          expect(assisted.mechanisms!.view('wind').inputValue, 600);
        }
        expect(assisted.player.grounded, isFalse);
        if (axis == 'horizontal') {
          expect(assisted.player.x, greaterThan(normal.player.x));
        } else {
          expect(assisted.player.y, lessThan(normal.player.y));
        }
        final world = assisted.mechanisms!;
        for (final (tick, value) in [(26, -600), (27, 0)]) {
          final force = world.step(
            player: assisted.player,
            input: sample(tick, source, value, target: 'wind'),
            tick: tick,
            tuning: tuning,
          );
          expect(
            axis == 'horizontal' ? force.accelerationX : force.accelerationY,
            value / 1000 * 1200 * (axis == 'horizontal' ? 1 : -1),
          );
        }
        expect(world.view('wind').windStrength, 0);
        expect(world.view('wind').progress, 0);
      },
    );
  }

  test('directed wind input excludes overlapping winds and another same-source mechanism', () {
    final room = V2Room();
    addWind(room, 'a');
    addWind(room, 'b');
    room.add(ComponentKind.railPlatform, 'rail', 10, 10)['binding'] =
        'channel-tiltX';
    final level = room.level;
    final world = MechanismSimulation(
      level,
      LevelGeometry.fromV2(level).collision,
    );
    const player = PlayerKinematicState(x: 80, y: 520, grounded: true);
    final effects = world.step(
      player: player,
      input: sample(1, ChannelSource.tiltX, 700, target: 'a'),
      tick: 1,
      tuning: tuning,
    );
    expect(effects.accelerationX, 840);
    expect(world.view('a').inputValue, 700);
    expect(world.view('b').inputValue, isNull);
    expect(world.view('rail').x, 320);
    world.releaseWind('a');
    expect(world.view('a').windStrength, 0);
    expect(world.view('a').inputValue, isNull);
    world.step(
      player: player,
      input: sample(2, ChannelSource.tiltX, -300, target: 'b'),
      tick: 2,
      tuning: tuning,
    );
    expect(world.view('a').windStrength, 0);
    expect(world.view('b').windStrength, -.3);
  });

  test('sound is positive right/up and enabled links still gate the field', () {
    for (final axis in ['horizontal', 'vertical']) {
      final room = V2Room();
      addWind(room, 'wind', axis: axis, source: ChannelSource.audioLevel);
      room.add(ComponentKind.regionStar, 'switch', 10, 12);
      room.link('switch', 'active', 'wind', 'enabled');
      final level = room.level;
      final world = MechanismSimulation(
        level,
        LevelGeometry.fromV2(level).collision,
      );
      const player = PlayerKinematicState(x: 80, y: 520, grounded: true);
      final disabled = world.step(
        player: player,
        input: sample(1, ChannelSource.audioLevel, 800, target: 'wind'),
        tick: 1,
        tuning: tuning,
      );
      expect(disabled.accelerationX, 0);
      expect(disabled.accelerationY, 0);
      expect(world.view('wind').enabled, isFalse);
      world.step(
        player: player,
        input: sample(2, ChannelSource.regionSeed, 123),
        tick: 2,
        tuning: tuning,
      );
      final active = world.step(
        player: player,
        input: sample(3, ChannelSource.audioLevel, 800, target: 'wind'),
        tick: 3,
        tuning: tuning,
      );
      expect(
        axis == 'horizontal' ? active.accelerationX : active.accelerationY,
        axis == 'horizontal' ? 960 : -960,
      );
    }
  });

  test('grounded diagnostic wind preview is narrow and never leaves v2 grace force', () {
    final room = V2Room();
    addWind(room, 'wind', axis: 'vertical');
    final level = LevelSimulation.fromV2(room.level);
    expect(level.nearbyStations, isEmpty);
    level.setPaused(true);
    expect(() => level.beginStation('wind'), throwsStateError);
    level.setPaused(false);
    level.step(PlayerInputFrame.idle);
    expect(level.nearbyStations, contains('wind'));
    level.setPaused(true);
    final station = level.beginStation('wind');
    station.step(sample(station.tick + 1, ChannelSource.tiltY, 800));
    expect(station.view.windStrength, .8);
    expect(station.canConfirm, isTrue);
    station.confirm();
    expect(level.mechanisms!.view('wind').windStrength, 0);
    level.setPaused(false);
    level.step(const PlayerInputFrame(jumpPressed: true, jumpHeld: true));
    expect(level.nearbyStations, isEmpty);
    expect(level.eligibleWindIds, contains('wind'));
    expect(level.mechanisms!.view('wind').windStrength, 0);
  });

  test(
    'v1 stationary wind retains tiltY and its confirmed three-second grace',
    () {
      final room = V2Room();
      addWind(room, 'wind', version: 1, source: ChannelSource.tiltY);
      final level = LevelSimulation.fromV2(room.level);
      level.step(PlayerInputFrame.idle);
      expect(level.eligibleWindIds, isEmpty);
      level.setPaused(true);
      final station = level.beginStation('wind');
      station.step(sample(station.tick + 1, ChannelSource.tiltY, 800));
      station.confirm();
      level.setPaused(false);
      level.step(PlayerInputFrame.idle);
      expect(level.mechanisms!.view('wind').windStrength, .8);
    },
  );

  test(
    'pause and checkpoint restore clear v2 force and reject earlier samples',
    () {
      final room = V2Room();
      addWind(room, 'wind');
      final level = LevelSimulation.fromV2(room.level);
      level.step(
        PlayerInputFrame.idle,
        worldInput: sample(1, ChannelSource.tiltX, 600, target: 'wind'),
      );
      final world = level.mechanisms!;
      expect(world.view('wind').windStrength, .6);
      world.captureCheckpoint();
      level.setPaused(true);
      expect(world.view('wind').windStrength, 0);
      level.setPaused(false);
      level.step(
        PlayerInputFrame.idle,
        worldInput: sample(1, ChannelSource.tiltX, 600, target: 'wind'),
      );
      expect(world.view('wind').windStrength, 0);
      world.restoreCheckpoint(throughTick: level.ticks);
      expect(world.view('wind').windStrength, 0);
      level.step(
        PlayerInputFrame.idle,
        worldInput: sample(3, ChannelSource.tiltX, 300, target: 'wind'),
      );
      expect(world.view('wind').windStrength, .3);
    },
  );
}
