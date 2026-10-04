import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';

import '../support/v2_room.dart';

V2Room roomWithSlide({int version = 1}) {
  final room = V2Room();
  room.entity('start')['x'] = 16;
  room.add(ComponentKind.slideZone, 'slide', 0, 0)
    ..['width'] = 32
    ..['height'] = 18
    ..['definitionVersion'] = version
    ..['parameters'] = {...componentDefaults(ComponentKind.slideZone, version)};
  return room;
}

WorldInputFrame tilt(
  int? value,
  int tick, {
  String? target,
  int? sampleTick,
  InputReadiness readiness = InputReadiness.ready,
}) => WorldInputFrame(
  {
    if (value != null)
      ChannelSource.tiltX: WorldSample(
        value: value,
        tick: sampleTick ?? tick,
        origin: WorldInputOrigin.synthetic,
        readiness: readiness,
      ),
  },
  targets: {if (value != null && target != null) ChannelSource.tiltX: target},
);

class Roof extends SolidCollisionWorld {
  @override
  Iterable<Aabb> query(Aabb bounds) => const [
    Aabb(left: 0, top: 0, right: 700, bottom: 524),
  ];
}

class Gesture {
  Gesture(this.room) : cavern = CavernMechanics(room.level);
  final V2Room room;
  final CavernMechanics cavern;
  var player = const PlayerKinematicState(x: 320, y: 530, grounded: true);
  var tick = 0;
  SolidCollisionWorld collision = SolidTileCollisionWorld.empty();
  void step(
    int? value, {
    String? target,
    int? sampleTick,
    bool transport = false,
    InputReadiness readiness = InputReadiness.ready,
  }) {
    tick++;
    player = cavern.prepare(
      player,
      PlayerInputFrame.idle,
      tilt(
        value,
        tick,
        target: target,
        sampleTick: sampleTick,
        readiness: readiness,
      ),
      tick,
      const GameTuning(),
      collision,
      transport: transport,
    );
  }

  void hold(int? value, int steps, {String? target}) {
    for (var i = 0; i < steps; i++) {
      step(value, target: target);
    }
  }
}

void advance(
  LevelSimulation simulation,
  int? value,
  int steps, {
  PlayerInputFrame input = PlayerInputFrame.idle,
}) {
  for (var i = 0; i < steps; i++) {
    simulation.step(input, worldInput: tilt(value, simulation.ticks + 1));
  }
}

void main() {
  test('only fresh neutral followed by 15 positive ticks starts a slide', () {
    final g = Gesture(roomWithSlide());
    g.hold(700, 30);
    expect(g.cavern.sliding, isFalse);
    g.step(0);
    g.hold(-700, 30);
    expect(g.cavern.sliding, isFalse);
    g.hold(700, 14);
    expect(g.cavern.sliding, isFalse);
    g.step(700);
    expect(g.cavern.sliding, isTrue);
    expect(g.cavern.movementInput(PlayerInputFrame.idle).horizontal, 1);
    expect(g.cavern.facing, 1);
    g.step(-700);
    expect(g.cavern.sliding, isFalse);
  });

  test(
    'unready, missing, stale and differently targeted neutral cannot arm',
    () {
      for (final readiness in InputReadiness.values) {
        if (readiness == InputReadiness.ready) continue;
        final g = Gesture(roomWithSlide())..step(0, readiness: readiness);
        g.hold(700, 20);
        expect(g.cavern.sliding, isFalse, reason: readiness.name);
      }
      for (final g in [
        Gesture(roomWithSlide())..step(null),
        Gesture(roomWithSlide())
          ..tick = 100
          ..step(0, sampleTick: 0),
        Gesture(roomWithSlide())..step(0, target: 'another'),
      ]) {
        g.hold(700, 20);
        expect(g.cavern.sliding, isFalse);
      }
    },
  );

  test(
    'low ceiling preserves feet and rightward slide until standing is safe',
    () {
      final g = Gesture(roomWithSlide())..step(0);
      g.hold(700, 15);
      final feet = g.player.y + 8;
      g.collision = Roof();
      g.step(0);
      expect(g.cavern.sliding, isTrue);
      expect(g.player.y + 8, feet);
      expect(g.cavern.movementInput(PlayerInputFrame.idle).horizontal, 1);
      g.collision = SolidTileCollisionWorld.empty();
      g.step(0);
      expect(g.cavern.sliding, isFalse);
      expect(g.player.y + const GameTuning().playerHalfHeight, feet);
    },
  );

  test('transport and input discard require fresh neutral', () {
    final g = Gesture(roomWithSlide())..step(0);
    g.hold(700, 15);
    g.step(700, transport: true);
    expect(g.cavern.sliding, isFalse);
    g.hold(700, 20);
    expect(g.cavern.sliding, isFalse);
    g.step(0);
    g.hold(700, 15);
    expect(g.cavern.sliding, isTrue);
    g.cavern.discardInput(g.tick);
    g.hold(700, 20);
    expect(g.cavern.sliding, isFalse);
    g.step(0);
    g.hold(700, 15);
    expect(g.cavern.sliding, isTrue);
  });

  test(
    'Workshop themes accept only V1 slides; retired V2 is not downgraded',
    () {
      for (final pack in localPlaytestComponentsByPack.keys) {
        final room = roomWithSlide();
        room.data['assetPackId'] = pack;
        validateLocalPlaytestRuntime(room.level);
        for (final direction in ['left', 'right', 'both']) {
          room.entity('slide')
            ..['definitionVersion'] = 2
            ..['parameters'] = {'speed': 360, 'direction': direction};
          expect(
            () => LevelDocumentV2.parse(room.data),
            throwsA(isA<LevelFormatException>()),
          );
          expect(room.entity('slide')['definitionVersion'], 2);
        }
      }
    },
  );

  test(
    'pause and respawn discard gesture state while preserving rightward replay',
    () {
      final simulation = LevelSimulation.fromV2(roomWithSlide().level);
      advance(simulation, null, 10);
      advance(simulation, 0, 1);
      advance(simulation, 700, 20);
      expect(simulation.cavern!.sliding, isTrue);
      simulation.setPaused(true);
      simulation.setPaused(false);
      advance(simulation, 700, 20);
      expect(simulation.cavern!.sliding, isFalse);
      advance(simulation, 0, 1);
      advance(simulation, 700, 15);
      expect(simulation.cavern!.sliding, isTrue);
      simulation.restart();
      advance(simulation, 700, 20);
      expect(simulation.cavern!.sliding, isFalse);
      advance(simulation, 0, 1);
      advance(simulation, 700, 15);
      expect(simulation.cavern!.sliding, isTrue);
    },
  );
}
