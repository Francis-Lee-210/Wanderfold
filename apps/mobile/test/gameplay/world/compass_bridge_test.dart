import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/world/compass_bridge.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import '../../support/v2_room.dart';

class _CompassSweep {
  _CompassSweep({int definitionVersion = 2, int dwellMs = 3000}) {
    final room = V2Room()
      ..add(
        ComponentKind.compassBridge,
        'bridge',
        8,
        8,
        parameters: {'dwellMs': dwellMs},
      );
    room.entity('bridge')['definitionVersion'] = definitionVersion;
    world = LevelSimulation.fromV2(room.level).mechanisms!;
  }

  late final MechanismSimulation world;
  var tick = 0;
  MechanismView get view => world.view('bridge');

  void hold(
    int? heading,
    int ticks, {
    int quality = 1000,
    bool stale = false,
    PlayerKinematicState player = const PlayerKinematicState(x: 80, y: 528),
  }) {
    for (var frame = 0; frame < ticks; frame++) {
      tick++;
      world.step(
        player: player,
        tick: tick,
        tuning: const GameTuning(),
        input: heading == null
            ? WorldInputFrame.empty
            : WorldInputFrame({
                ChannelSource.heading: WorldSample(
                  value: (heading % 1000 + 1000) % 1000,
                  tick: stale ? 0 : tick,
                  quality: quality,
                  origin: WorldInputOrigin.equivalent,
                ),
              }),
      );
    }
  }
}

void main() {
  test(
    'both compass versions hide headings that fail the authored quality gate',
    () {
      for (final version in [1, 2]) {
        final compass = _CompassSweep(definitionVersion: version)..hold(250, 1);
        expect(compass.view.inputValue, 250);
        final angle = compass.view.bridgeAngle;
        compass.hold(700, 1, quality: 499);
        expect(compass.view.inputValue, isNull);
        expect(compass.view.bridgeAngle, angle);
        compass.hold(700, 1, quality: 500);
        expect(compass.view.inputValue, 700);
      }
    },
  );
  test('compass follows a full turn through south and north without reversing', () {
    final compass = _CompassSweep()..hold(125, 120);
    final initial = compass.view.bridgeAngle;
    expect(initial, closeTo(math.pi / 4, 1e-8));
    for (var heading = 150; heading <= 1125; heading += 25) {
      final previous = compass.view.bridgeAngle;
      compass.hold(heading, 20);
      expect(
        compass.view.bridgeAngle,
        closeTo(heading * math.pi / 500, 1e-8),
        reason:
            'The board must reach heading ${(heading % 1000) * .36}° rather than stop at ±70°.',
      );
      expect(compass.view.bridgeAngle, greaterThan(previous));
      expect(compass.view.locked, isFalse);
    }
    expect(compass.view.bridgeAngle - initial, closeTo(math.pi * 2, 1e-8));
    expect(
      compass.world.collision.query(CompassBridge.deck(compass.view.entity)),
      isEmpty,
    );
  });

  test(
    'compass follows a counterclockwise north crossing on the same short arc',
    () {
      final compass = _CompassSweep()..hold(125, 120);
      for (var heading = 100; heading >= -125; heading -= 25) {
        final previous = compass.view.bridgeAngle;
        compass.hold(heading, 20);
        expect(
          compass.view.bridgeAngle,
          closeTo(heading * math.pi / 500, 1e-8),
          reason: 'Crossing north must not snap a still-turning board or reverse it around the circle.',
        );
        expect(compass.view.bridgeAngle, lessThan(previous));
        expect(compass.view.locked, isFalse);
      }
    },
  );

  test('v2 preserves a fast full turn while the spindle catches up', () {
    final compass = _CompassSweep()..hold(125, 120);
    for (var heading = 150; heading <= 1125; heading += 25) {
      final previous = compass.view.bridgeAngle;
      // Input turns faster than the visible spindle's bounded animation.
      compass.hold(heading, 1);
      expect(
        compass.view.bridgeAngle,
        greaterThanOrEqualTo(previous),
        reason: 'A delayed board must keep the input winding rather than reverse when it lags by half a turn.',
      );
      expect(compass.view.locked, isFalse);
    }
    compass.world.captureCheckpoint();
    compass.world.restoreCheckpoint(throughTick: compass.tick);
    compass.hold(1125, 500);
    expect(compass.view.bridgeAngle, closeTo(1125 * math.pi / 500, 1e-8));
  });

  test('v2 holds within tolerance before settling level and locking', () {
    final compass = _CompassSweep(dwellMs: 1000)..hold(125, 120);
    compass.hold(83, 119);
    expect(compass.view.bridgeAngle, closeTo(83 * math.pi / 500, 1e-8));
    expect(compass.view.progress, closeTo(119 / 120, 1e-8));
    expect(compass.view.locked, isFalse);
    final deck = CompassBridge.deck(compass.view.entity);
    compass.hold(83, 1);
    expect(compass.view.progress, 1);
    expect(compass.view.bridgeAngle, greaterThan(0));
    expect(compass.view.locked, isFalse);
    expect(compass.world.collision.query(deck), isEmpty);
    compass.hold(83, 40);
    expect(compass.view.bridgeAngle, closeTo(0, 1e-8));
    expect(compass.view.locked, isTrue);
    expect(compass.world.collision.query(deck), hasLength(1));
    compass.world.captureCheckpoint();
    compass.hold(null, 200);
    compass.hold(500, 200);
    expect(compass.view.active, isTrue);
    compass.world.restoreCheckpoint(throughTick: compass.tick);
    expect(compass.view.locked, isTrue);
    expect(compass.world.collision.query(deck), hasLength(1));
  });

  test(
    'v2 checkpoint preserves winding and settles onto that same revolution',
    () {
      final compass = _CompassSweep()..hold(125, 120);
      for (var heading = 150; heading <= 1125; heading += 25) {
        compass.hold(heading, 20);
      }
      final before = compass.view.bridgeAngle;
      compass.world.captureCheckpoint();
      compass.hold(1375, 120);
      expect(compass.view.bridgeAngle, greaterThan(before));
      compass.world.restoreCheckpoint(throughTick: compass.tick);
      expect(compass.view.bridgeAngle, before);
      compass.hold(1150, 20);
      expect(compass.view.bridgeAngle, closeTo(1150 * math.pi / 500, 1e-8));
      compass.hold(1000, 400);
      expect(compass.view.bridgeAngle, closeTo(2 * math.pi, 1e-8));
      expect(compass.view.locked, isTrue);
      compass.hold(null, 120);
      compass.hold(500, 120);
      expect(compass.view.bridgeAngle, closeTo(2 * math.pi, 1e-8));
      expect(compass.view.active, isTrue);
    },
  );

  test('v2 invalid readings reset a partial hold without moving the board', () {
    final compass = _CompassSweep(dwellMs: 1000)..hold(125, 120);
    for (final failure in ['missing', 'weak', 'stale']) {
      compass.hold(60, 80);
      expect(compass.view.progress, inExclusiveRange(0, 1));
      final angle = compass.view.bridgeAngle;
      compass.hold(
        failure == 'missing' ? null : 500,
        20,
        quality: failure == 'weak' ? 499 : 1000,
        stale: failure == 'stale',
      );
      expect(compass.view.progress, 0);
      expect(compass.view.bridgeAngle, angle);
      expect(compass.view.locked, isFalse);
    }
    compass.hold(60, 160);
    expect(compass.view.active, isTrue);
  });

  test('v1 snapshots retain limited swing and early alignment', () {
    final compass = _CompassSweep(definitionVersion: 1)..hold(250, 180);
    expect(compass.view.bridgeAngle, closeTo(70 * math.pi / 180, 1e-8));
    compass.hold(750, 180);
    expect(compass.view.bridgeAngle, closeTo(-70 * math.pi / 180, 1e-8));
    compass.hold(60, 120);
    expect(compass.view.bridgeAngle, 0);
    expect(compass.view.locked, isFalse);
    final snapshot = LevelDocumentV2.parse(
      jsonDecode(
        File('test/fixtures/north-garden-approved-v1.json').readAsStringSync(),
      ),
    );
    expect(
      snapshot.contentHash,
      '32ebec743bf6eb2526ada491df9a36332ca16143cd177edad9e9c20d69ed0470',
    );
    expect(
      snapshot.entities
          .singleWhere((e) => e.id == 'north-bridge')
          .definitionVersion,
      1,
    );
    final current = LevelDocumentV2.parse(
      jsonDecode(File('assets/levels/north-garden.v2.json').readAsStringSync()),
    );
    expect(
      current.entities
          .singleWhere((e) => e.id == 'north-bridge')
          .definitionVersion,
      2,
    );
  });

  test(
    'v2 waits for an intersecting traveller before adding its locked deck',
    () {
      final compass = _CompassSweep(dwellMs: 1000);
      final deck = CompassBridge.deck(compass.view.entity);
      compass.hold(0, 160, player: PlayerKinematicState(x: 384, y: deck.top));
      expect(compass.view.locked, isTrue);
      expect(compass.view.blocked, isTrue);
      expect(compass.world.collision.query(deck), isEmpty);
      compass.hold(null, 1);
      expect(compass.view.active, isTrue);
      expect(compass.world.collision.query(deck), hasLength(1));
    },
  );

  test('additive compass fixture agrees with TypeScript identity and full footprint', () {
    final fixture = jsonDecode(
      File('../../packages/contracts/fixtures/v2/compass-bridge.json')
          .readAsStringSync(),
    ) as Map;
    final level = LevelDocumentV2.parse(fixture['document']);
    expect(level.contentHash, fixture['sha256']);
    expect(level.canonical, fixture['canonical']);
    final bad = jsonDecode(jsonEncode(fixture['document'])) as Map;
    bad['terrain'][47 * 96 + 51] = 'solid';
    expect(
      validateLevelV2(bad).map((i) => i.code),
      contains('TERRAIN_OCCUPANCY'),
    );
  });

  for (final direction in ['north', 'east', 'south', 'west']) {
    test(
      '$direction locks within 30 degrees for every normalized origin and survives input loss',
      () {
        for (final origin in WorldInputOrigin.values) {
          for (final delta in [-83, 0, 83]) {
            final room = V2Room()
              ..add(
                ComponentKind.compassBridge,
                'bridge',
                8,
                8,
                parameters: {'direction': direction},
              );
            final world = LevelSimulation.fromV2(room.level).mechanisms!;
            final target = CompassBridge.target(world.view('bridge').entity);
            const player = PlayerKinematicState(x: 80, y: 528);
            var tick = 0;
            void step(int? heading) {
              tick++;
              world.step(
                player: player,
                tick: tick,
                tuning: const GameTuning(),
                input: heading == null
                    ? WorldInputFrame.empty
                    : WorldInputFrame({
                        ChannelSource.heading: WorldSample(
                          value: heading,
                          tick: tick,
                          origin: origin,
                        ),
                      }),
              );
            }

            for (var i = 0; i < 190; i++) {
              step((target + delta + 1000) % 1000);
            }
            expect(
              world.view('bridge').locked,
              true,
              reason: '$origin / $delta',
            );
            expect(world.view('bridge').bridgeAngle, 0);
            final deck = CompassBridge.deck(world.view('bridge').entity);
            expect(world.collision.query(deck), hasLength(1));
            world.captureCheckpoint();
            for (var i = 0; i < 400; i++) {
              step(i.isEven ? null : (target + 500) % 1000);
            }
            expect(world.view('bridge').active, true);
            world.restoreCheckpoint(throughTick: tick);
            expect(world.view('bridge').locked, true);
            world.reset();
            expect(world.view('bridge').locked, false);
            expect(world.collision.query(deck), isEmpty);
          }
        }
      },
    );
  }

  test('wrong, interrupted, stale and weak headings never produce a traversable deck', () {
    final room = V2Room()..add(ComponentKind.compassBridge, 'bridge', 8, 8);
    final world = LevelSimulation.fromV2(room.level).mechanisms!;
    var tick = 0;
    void step(int? value, {int quality = 1000, bool stale = false}) {
      tick++;
      world.step(
        player: const PlayerKinematicState(x: 80, y: 528),
        tick: tick,
        tuning: const GameTuning(),
        input: value == null
            ? WorldInputFrame.empty
            : WorldInputFrame({
                ChannelSource.heading: WorldSample(
                  value: value,
                  tick: stale ? 0 : tick,
                  quality: quality,
                  origin: WorldInputOrigin.equivalent,
                ),
              }),
      );
    }

    final deck = CompassBridge.deck(world.view('bridge').entity);
    for (var i = 0; i < 300; i++) {
      step(84);
    }
    expect(world.view('bridge').progress, 0);
    expect(world.collision.query(deck), isEmpty);
    for (var i = 0; i < 100; i++) {
      step(1000);
    }
    expect(world.view('bridge').progress, inExclusiveRange(0, 1));
    step(null);
    expect(world.view('bridge').progress, 0);
    for (var i = 0; i < 150; i++) {
      step(0, quality: 499);
    }
    expect(world.view('bridge').locked, false);
    for (var i = 0; i < 150; i++) {
      step(0, stale: true);
    }
    expect(world.view('bridge').progress, 0);
    for (var i = 0; i < 119; i++) {
      step(0);
    }
    expect(world.view('bridge').locked, false);
    step(0);
    expect(world.view('bridge').active, true);
    expect(world.collision.query(deck), hasLength(1));
  });

  test('locking defers collision while the traveller intersects the deck', () {
    final room = V2Room()..add(ComponentKind.compassBridge, 'bridge', 8, 8);
    final world = LevelSimulation.fromV2(room.level).mechanisms!;
    final deck = CompassBridge.deck(world.view('bridge').entity);
    for (var tick = 1; tick <= 200; tick++) {
      world.step(
        player: PlayerKinematicState(x: 384, y: deck.top),
        tick: tick,
        tuning: const GameTuning(),
        input: WorldInputFrame({
          ChannelSource.heading: WorldSample(
            value: 0,
            tick: tick,
            origin: WorldInputOrigin.equivalent,
          ),
        }),
      );
    }
    expect(world.view('bridge').locked, true);
    expect(world.view('bridge').blocked, true);
    expect(world.collision.query(deck), isEmpty);
    world.step(
      player: const PlayerKinematicState(x: 80, y: 528),
      tick: 201,
      tuning: const GameTuning(),
      input: WorldInputFrame.empty,
    );
    expect(world.view('bridge').active, true);
    expect(world.collision.query(deck), hasLength(1));
  });
}
