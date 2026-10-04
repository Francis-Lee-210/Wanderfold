import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/input/live_world_mechanisms.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/level_geometry.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';

import '../support/v2_room.dart';

V2Room roomWithSlide({String direction = 'both', int version = 2}) {
  final room = V2Room();
  room.entity('start')['x'] = 16;
  room.add(ComponentKind.slideZone, 'slide', 0, 0)
    ..['width'] = 32
    ..['height'] = 18
    ..['definitionVersion'] = version
    ..['parameters'] = {
      ...componentDefaults(ComponentKind.slideZone, version),
      if (version == 2) 'direction': direction,
    };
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

class Tunnel extends SolidCollisionWorld {
  @override
  Iterable<Aabb> query(Aabb bounds) => const [
    Aabb(left: 550, top: 0, right: 1000, bottom: 524),
    Aabb(left: 0, top: 544, right: 1024, bottom: 576),
  ].where(bounds.overlaps);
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
  for (final direction in [-1, 1]) {
    test(
      'crouched slide $direction retains blizzard contact and sound priority',
      () {
        final room = roomWithSlide();
        room.entity('start')['y'] = 10;
        room.entity('exit')['y'] = 10;
        room.add(ComponentKind.slope, 'slope', 0, 14)
          ..['width'] = 32
          ..['height'] = 3;
        room.add(
            ComponentKind.blizzard,
            'storm',
            0,
            0,
            parameters: {'blowsLeft': false, 'force': 1200, 'graceMs': 200},
          )
          ..['width'] = 32
          ..['height'] = 18;
        room.add(ComponentKind.headlamp, 'lamp', 0, 0)
          ..['width'] = 32
          ..['height'] = 18;
        final simulation = LevelSimulation.fromV2(room.level);
        void step(int tiltValue, {int audio = 1000, bool pulse = false}) {
          final tick = simulation.ticks + 1;
          simulation.step(
            PlayerInputFrame.idle,
            worldInput: WorldInputFrame(
              {
                ChannelSource.tiltX: WorldSample(
                  value: tiltValue,
                  tick: tick,
                  origin: WorldInputOrigin.synthetic,
                ),
                ChannelSource.audioLevel: WorldSample(
                  value: audio,
                  tick: tick,
                  origin: WorldInputOrigin.synthetic,
                ),
                if (pulse)
                  ChannelSource.audioPulse: WorldSample(
                    value: 1,
                    sequence: 1,
                    tick: tick,
                    origin: WorldInputOrigin.synthetic,
                  ),
              },
              targets: {ChannelSource.tiltX: 'slide'},
            ),
          );
        }

        for (var i = 0; i < 120; i++) {
          step(0);
        }
        expect(simulation.player.grounded, isTrue);
        expect(simulation.alpine!.storm?.id, 'storm');
        expect(simulation.alpine!.resisting, isTrue);
        for (var i = 0; i < 15; i++) {
          step(direction * 700);
        }
        expect(simulation.playerTuning.playerHalfHeight, 8);
        expect(simulation.cavern!.slideDriveDirection, direction);
        expect(
          simulation.alpine!
              .slopeUnder(simulation.player, simulation.playerTuning)
              ?.id,
          'slope',
        );
        expect(simulation.alpine!.storm?.id, 'storm');
        expect(simulation.alpine!.resisting, isTrue);
        expect(
          eligibleWorldMechanisms(simulation).map((view) => view.entity.id),
          ['storm', 'slide', 'lamp'],
        );
        step(direction * 700, pulse: true);
        expect(
          simulation.cavern!.lampSeconds,
          0,
          reason: 'The blizzard retains microphone priority while crouched.',
        );
        for (var i = 0; i < 60; i++) {
          step(direction * 700, audio: 0);
        }
        expect(simulation.alpine!.storm?.id, 'storm');
        expect(simulation.alpine!.resisting, isFalse);
        expect(simulation.cavern!.slideDriveDirection, direction);
        expect(
          simulation.player.velocityX,
          greaterThan(0),
          reason: 'Without voice resistance, the authored rightward storm still wins ground movement.',
        );
        expect(simulation.deaths, 0);
      },
    );
  }
  test('a crouched fall is fatal only once its actual body overlaps the fall reach', () {
    final room = roomWithSlide();
    room.entity('start')['y'] = 2;
    room.data['terrain'] = List.generate(
      32 * 18,
      (i) => i ~/ 32 >= 17 || (i % 32 >= 8 && i % 32 < 20 && i ~/ 32 >= 3)
          ? 'solid'
          : 'empty',
    );
    room.add(
        ComponentKind.fallZone,
        'fall',
        0,
        10,
        parameters: {'distance': 128},
      )
      ..['width'] = 32
      ..['height'] = 1;
    final simulation = LevelSimulation.fromV2(room.level);
    var died = false;
    for (var i = 0; i < 250; i++) {
      final events = simulation.step(
        PlayerInputFrame.idle,
        worldInput: tilt(i < 20 ? 0 : 700, simulation.ticks + 1),
      );
      if (events.contains(LevelEvent.died)) {
        died = true;
        final body = simulation.player.hitbox(simulation.playerTuning);
        expect(simulation.playerTuning.playerHalfHeight, 8);
        expect(
          body.overlaps(
            const Aabb(left: 0, top: 320, right: 1024, bottom: 352),
          ),
          isTrue,
        );
        break;
      }
    }
    expect(died, isTrue);
  });
  for (final risesRight in [false, true]) {
    for (final sign in [-1, 1]) {
      test(
        'slide crosses a complete slope route: risesRight=$risesRight direction=$sign',
        () {
          final room = roomWithSlide();
          int floor(int x) => x < 8
              ? (risesRight ? 17 : 14)
              : x >= 16
              ? (risesRight ? 14 : 17)
              : 17;
          room.data['terrain'] = List.generate(
            32 * 18,
            (i) => i ~/ 32 >= floor(i % 32) ? 'solid' : 'empty',
          );
          room.entity('start')
            ..['x'] = sign == 1 ? 4 : 26
            ..['y'] = floor(sign == 1 ? 4 : 26) - 1;
          room.entity('exit')
            ..['x'] = sign == 1 ? 26 : 4
            ..['y'] = floor(sign == 1 ? 26 : 4) - 1;
          room.add(
              ComponentKind.slope,
              'slope',
              8,
              14,
              parameters: {'risesRight': risesRight},
            )
            ..['width'] = 8
            ..['height'] = 3;
          final simulation = LevelSimulation.fromV2(room.level);
          advance(simulation, 0, 20);
          advance(simulation, sign * 700, 480);
          expect(simulation.phase, LevelPhase.completed);
          expect(simulation.deaths, 0);
        },
      );
    }
  }

  test(
    'neutral decelerates to rest inside a low tunnel without forcing right',
    () {
      final level = roomWithSlide().level;
      final simulation = LevelSimulation(
        geometry: LevelGeometry.fromV2(level).withCollision(Tunnel()),
        cavern: CavernMechanics(level),
      );
      advance(simulation, null, 10);
      advance(simulation, 0, 1);
      advance(simulation, 700, 40);
      expect(simulation.player.x, greaterThan(550));
      expect(simulation.cavern!.sliding, isTrue);
      final feet = simulation.player.y + 8;
      advance(simulation, 0, 100);
      expect(simulation.cavern!.sliding, isTrue);
      expect(simulation.cavern!.slideDriveDirection, 0);
      expect(simulation.player.velocityX.abs(), lessThan(.01));
      expect(simulation.player.y + 8, closeTo(feet, .01));
      final stopped = simulation.player.x;
      advance(simulation, null, 30);
      expect(simulation.player.x, closeTo(stopped, .001));
    },
  );
  test(
    'checkpoint export contains no gesture and restore requires fresh neutral',
    () {
      final room = roomWithSlide()
        ..add(ComponentKind.checkpoint, 'rest', 17, 16);
      final level = room.level;
      final simulation = LevelSimulation.fromV2(level);
      advance(simulation, null, 10);
      advance(simulation, 0, 1);
      advance(simulation, 700, 45);
      expect(simulation.hasCheckpoint, isTrue);
      final saved = simulation.exportCheckpoint()!;
      expect(
        jsonEncode(saved.toJson()),
        isNot(contains('slideDriveDirection')),
      );
      expect(jsonEncode(saved.toJson()), isNot(contains('slideOwnerId')));
      final restored = LevelSimulation.fromV2(level)
        ..restoreSavedCheckpoint(saved);
      expect(restored.paused, isTrue);
      expect(restored.cavern!.sliding, isFalse);
      expect(restored.cavern!.slideDriveDirection, 0);
      expect(restored.cavern!.slideOwnerId, isNull);
      restored.setPaused(false);
      advance(restored, 700, 20);
      expect(restored.cavern!.slideDriveDirection, 0);
      advance(restored, 0, 1);
      advance(restored, 700, 15);
      expect(restored.cavern!.slideDriveDirection, 1);
      expect(simulation.returnToCheckpoint(), isTrue);
      advance(simulation, 700, 20);
      expect(simulation.cavern!.slideDriveDirection, 0);
    },
  );
  test(
    'changing slide owners does not invalidate independently fresh lamp input',
    () {
      final room = roomWithSlide();
      room.add(ComponentKind.slideZone, 'other', 0, 0)
        ..['width'] = 32
        ..['height'] = 18
        ..['definitionVersion'] = 2
        ..['parameters'] = componentDefaults(ComponentKind.slideZone);
      room.add(ComponentKind.headlamp, 'lamp', 0, 0)
        ..['width'] = 32
        ..['height'] = 18;
      final g = Gesture(room);
      g.step(0);
      g.hold(700, 15);
      g.tick++;
      g.player = g.cavern.prepare(
        g.player,
        PlayerInputFrame.idle,
        WorldInputFrame(
          {
            ChannelSource.tiltX: WorldSample(
              value: 0,
              tick: g.tick,
              origin: WorldInputOrigin.synthetic,
            ),
            ChannelSource.audioPulse: WorldSample(
              value: 1,
              tick: g.tick - 1,
              sequence: 1,
              origin: WorldInputOrigin.synthetic,
            ),
          },
          targets: {
            ChannelSource.tiltX: 'other',
            ChannelSource.audioPulse: 'lamp',
          },
        ),
        g.tick,
        const GameTuning(),
        g.collision,
        transport: false,
      );
      expect(g.cavern.slideOwnerId, 'other');
      expect(g.cavern.lampSeconds, greaterThan(0));
    },
  );
  test('Dart versioned parameters match canonical fixtures and reject mismatched keys', () {
    final rows = jsonDecode(
      File('../../packages/contracts/fixtures/v2/slide-controls.json')
          .readAsStringSync(),
    ) as List;
    for (final row in rows) {
      final level = LevelDocumentV2.parse(row['document']);
      expect(level.canonical, row['canonical']);
      expect(level.contentHash, row['sha256']);
      for (final pack in localPlaytestComponentsByPack.keys) {
        final document = jsonDecode(level.canonical) as Map<String, dynamic>;
        document['assetPackId'] = pack;
        document['entities'] = (document['entities'] as List)
            .where(
              (e) => ['playerSpawn', 'goal', 'slideZone'].contains(e['kind']),
            )
            .toList();
        document['channels'] = (document['channels'] as List)
            .where((c) => c['source'] == 'tiltX')
            .toList();
        validateLocalPlaytestRuntime(LevelDocumentV2.parse(document));
      }
    }
    final badLegacy = roomWithSlide(version: 1)
      ..entity('slide')['parameters'] = {'speed': 360, 'direction': 'right'};
    final badNew = roomWithSlide()
      ..entity('slide')['parameters'] = {'speed': 360};
    expect(() => badLegacy.level, throwsA(isA<LevelFormatException>()));
    expect(() => badNew.level, throwsA(isA<LevelFormatException>()));
  });
  for (final direction in ['left', 'right', 'both']) {
    test(
      '$direction slide accepts only allowed signs after exactly 15 held ticks',
      () {
        for (final sign in [-1, 1]) {
          final g = Gesture(roomWithSlide(direction: direction));
          g.hold(700 * sign, 20);
          expect(g.cavern.slideDriveDirection, 0);
          g.step(119);
          g.hold(420 * sign, 20);
          expect(g.cavern.slideDriveDirection, 0);
          g.hold(700 * sign, 14);
          expect(g.cavern.slideDriveDirection, 0);
          g.step(700 * sign);
          final allowed =
              direction == 'both' || direction == (sign < 0 ? 'left' : 'right');
          expect(g.cavern.slideDriveDirection, allowed ? sign : 0);
          if (allowed) {
            g.step(221 * sign);
            expect(g.cavern.slideDriveDirection, sign);
            g.step(220 * sign);
            expect(g.cavern.slideDriveDirection, 0);
          }
        }
      },
    );
  }
  test('opposite tilt stops; a fresh usable neutral and new dwell are required to reverse', () {
    final g = Gesture(roomWithSlide());
    g.step(0);
    g.hold(-700, 15);
    expect(g.cavern.slideDriveDirection, -1);
    expect(g.cavern.facing, -1);
    g.hold(700, 30);
    expect(g.cavern.slideDriveDirection, 0);
    g.step(0, readiness: InputReadiness.unreliable);
    g.hold(700, 20);
    expect(g.cavern.slideDriveDirection, 0);
    g.step(null);
    g.hold(700, 20);
    expect(g.cavern.slideDriveDirection, 0);
    g.step(0, sampleTick: 1);
    g.hold(700, 20);
    expect(g.cavern.slideDriveDirection, 0);
    g.step(0);
    g.hold(700, 14);
    expect(g.cavern.slideDriveDirection, 0);
    g.step(700);
    expect(g.cavern.slideDriveDirection, 1);
  });
  test('overlap owner is retained, explicit target wins, exit and owner change clear the gesture', () {
    final room = roomWithSlide();
    room.entity('slide')['width'] = 16;
    room.add(ComponentKind.slideZone, 'other', 8, 0)
      ..['width'] = 16
      ..['height'] = 18
      ..['definitionVersion'] = 2
      ..['parameters'] = componentDefaults(ComponentKind.slideZone);
    final g = Gesture(room);
    g.step(0);
    g.hold(700, 15);
    expect(g.cavern.slideOwnerId, 'slide');
    g.step(700, target: 'other');
    expect(g.cavern.slideDriveDirection, 0);
    expect(g.cavern.slideOwnerId, 'other');
    g.step(0, sampleTick: g.tick - 1);
    g.hold(-700, 20);
    expect(g.cavern.slideDriveDirection, 0);
    g.step(0);
    g.hold(-700, 15);
    expect(g.cavern.slideDriveDirection, -1);
    expect(g.cavern.slideOwnerId, 'other');
    g.player = g.player.copyWith(x: 100);
    g.step(-700);
    expect(g.cavern.slideOwnerId, 'slide');
    expect(g.cavern.slideDriveDirection, 0);
    g.step(0, target: 'unrelated');
    g.hold(700, 20);
    expect(g.cavern.slideDriveDirection, 0);
    g.step(0);
    g.hold(700, 15);
    expect(g.cavern.slideDriveDirection, 1);
    g.step(700, transport: true);
    expect(g.cavern.slideDriveDirection, 0);
    expect(g.cavern.slideOwnerId, isNull);
  });
  test('neutral under a roof keeps feet and crouch while drive stops and jump flags survive', () {
    final g = Gesture(roomWithSlide());
    g.step(0);
    g.hold(-700, 15);
    final feet = g.player.y + 8;
    g.collision = Roof();
    g.step(0);
    expect(g.cavern.sliding, isTrue);
    expect(g.cavern.slideDriveDirection, 0);
    expect(g.player.y + 8, feet);
    final input = g.cavern.movementInput(
      const PlayerInputFrame(
        horizontal: 1,
        jumpPressed: true,
        jumpHeld: true,
        jumpReleased: true,
      ),
    );
    expect(input.horizontal, 0);
    expect(input.jumpPressed && input.jumpHeld && input.jumpReleased, isTrue);
    g.collision = SolidTileCollisionWorld.empty();
    g.step(0);
    expect(g.cavern.sliding, isFalse);
    expect(g.player.y + 14, feet);
  });
  test('legacy V1 preserves its rightward gesture and blocked-stand drive', () {
    final g = Gesture(roomWithSlide(version: 1));
    g.step(null);
    g.hold(700, 15);
    expect(g.cavern.slideDriveDirection, 1);
    g.collision = Roof();
    g.step(-700);
    expect(g.cavern.sliding, isTrue);
    expect(g.cavern.movementInput(PlayerInputFrame.idle).horizontal, 1);
  });
  test('actual motion follows both signs and lifecycle boundaries require new neutral input', () {
    for (final sign in [-1, 1]) {
      final simulation = LevelSimulation.fromV2(roomWithSlide().level);
      advance(simulation, null, 10);
      final origin = simulation.player.x;
      expect(simulation.nearbyStations, isEmpty);
      advance(simulation, 0, 1);
      advance(simulation, sign * 700, 35);
      expect(simulation.cavern!.slideDriveDirection, sign);
      expect((simulation.player.x - origin) * sign, greaterThan(0));
      advance(simulation, 0, 45);
      expect(simulation.player.velocityX.abs(), lessThan(.01));
      advance(simulation, sign * 700, 15);
      expect(simulation.cavern!.slideDriveDirection, sign);
      simulation.setPaused(true);
      expect(simulation.cavern!.slideDriveDirection, 0);
      expect(simulation.cavern!.slideOwnerId, isNull);
      simulation.setPaused(false);
      advance(simulation, sign * 700, 20);
      expect(simulation.cavern!.slideDriveDirection, 0);
      advance(simulation, 0, 1);
      advance(simulation, sign * 700, 15);
      expect(simulation.cavern!.slideDriveDirection, sign);
      simulation.restart();
      advance(simulation, sign * 700, 25);
      expect(simulation.cavern!.slideDriveDirection, 0);
    }
  });
  test('automatic mobile candidates prefer the retained slide owner', () {
    final room = roomWithSlide();
    room.add(ComponentKind.slideZone, 'other', 8, 0)
      ..['width'] = 24
      ..['height'] = 18
      ..['definitionVersion'] = 2
      ..['parameters'] = componentDefaults(ComponentKind.slideZone);
    final simulation = LevelSimulation.fromV2(room.level);
    advance(simulation, null, 10);
    simulation.step(
      PlayerInputFrame.idle,
      worldInput: tilt(0, simulation.ticks + 1, target: 'other'),
    );
    expect(eligibleWorldMechanisms(simulation).first.entity.id, 'other');
  });
}
