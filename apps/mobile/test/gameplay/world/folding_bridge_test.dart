import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import '../../support/v2_room.dart';

void main() {
  test('shared additive folding fixture and swept-area rejections agree with TypeScript', () {
    final fixture = jsonDecode(
      File('../../packages/contracts/fixtures/v2/folding-bridge.json')
          .readAsStringSync(),
    ) as Map;
    final level = LevelDocumentV2.parse(fixture['document']);
    expect(level.contentHash, fixture['sha256']);
    expect(level.canonical, fixture['canonical']);
    for (final kind in ['solid', 'oneWay']) {
      final bad = jsonDecode(jsonEncode(fixture['document'])) as Map;
      bad['terrain'][47 * 96 + 51] = kind;
      expect(
        validateLevelV2(bad).map((i) => i.code),
        contains('TERRAIN_OCCUPANCY'),
      );
    }
    final bad = jsonDecode(jsonEncode(fixture['document'])) as Map;
    (bad['entities'] as List).last['y'] = 2;
    expect(validateLevelV2(bad).map((i) => i.code), contains('SWEEP_BOUNDS'));
  });

  for (final direction in ['right', 'left']) {
    test('$direction bridge locks throughout its lowered input range', () {
      for (final value in [550, 650, 750, 751, 1000]) {
        final room = V2Room()
          ..add(
            ComponentKind.foldingBridge,
            'bridge',
            6,
            10,
            parameters: {'foldDirection': direction},
          );
        final world = LevelSimulation.fromV2(room.level).mechanisms!;
        const player = PlayerKinematicState(x: 80, y: 528);
        const tuning = GameTuning();
        for (var tick = 1; tick <= 180; tick++) {
          world.step(
            player: player,
            input: WorldInputFrame({
              ChannelSource.tiltX: WorldSample(
                value: value * (direction == 'right' ? 1 : -1),
                tick: tick,
                origin: WorldInputOrigin.equivalent,
              ),
            }),
            tick: tick,
            tuning: tuning,
          );
        }
        expect(world.view('bridge').foldProgress, 1);
        expect(world.view('bridge').locked, true, reason: '$direction $value');
        world.step(
          player: player,
          input: WorldInputFrame.empty,
          tick: 181,
          tuning: tuning,
        );
        expect(world.view('bridge').active, true);
      }
    });
    test(
      '$direction folding uses smooth signed input, stable lock and collision only after locking',
      () {
        final room = V2Room()
          ..add(
            ComponentKind.foldingBridge,
            'bridge',
            6,
            10,
            parameters: {'foldDirection': direction},
          );
        final world = LevelSimulation.fromV2(room.level).mechanisms!;
        const tuning = GameTuning();
        const player = PlayerKinematicState(x: 80, y: 528);
        const bounds = Aabb(left: 193, top: 319, right: 319, bottom: 333);
        var tick = 0;
        final sign = direction == 'right' ? 1 : -1;
        void step(
          int? value, {
          InputReadiness readiness = InputReadiness.ready,
        }) {
          tick++;
          world.step(
            player: player,
            input: value == null
                ? WorldInputFrame.empty
                : WorldInputFrame({
                    ChannelSource.tiltX: WorldSample(
                      value: value,
                      tick: tick,
                      origin: WorldInputOrigin.equivalent,
                      readiness: readiness,
                    ),
                  }),
            tick: tick,
            tuning: tuning,
          );
        }

        for (var i = 0; i < 140; i++) {
          step(-650 * sign);
        }
        expect(world.view('bridge').foldProgress, 0);
        expect(world.view('bridge').locked, false);
        step(650 * sign);
        expect(world.view('bridge').inputValue, 650 * sign);
        expect(world.view('bridge').foldProgress, closeTo(1 / 60, 1e-8));
        expect(world.collision.query(bounds), isEmpty);
        for (var i = 0; i < 70; i++) {
          step(650 * sign);
        }
        expect(world.view('bridge').foldProgress, 1);
        expect(world.view('bridge').locked, false);
        step(null);
        expect(world.view('bridge').inputValue, isNull);
        expect(world.view('bridge').progress, 0);
        for (var i = 0; i < 180; i++) {
          step(650 * sign, readiness: InputReadiness.unreliable);
        }
        expect(world.view('bridge').locked, false);
        for (var i = 0; i < 130; i++) {
          step(650 * sign);
        }
        expect(world.view('bridge').locked, true);
        expect(world.view('bridge').materialized, true);
        expect(world.collision.query(bounds), hasLength(1));
        world.captureCheckpoint();
        for (var i = 0; i < 1200; i++) {
          step(null);
        }
        expect(world.view('bridge').foldProgress, 1);
        expect(world.view('bridge').active, true);
        world.restoreCheckpoint(throughTick: tick);
        expect(world.view('bridge').locked, true);
        world.reset();
        expect(world.view('bridge').locked, false);
        expect(world.collision.query(bounds), isEmpty);
      },
    );
  }
}
