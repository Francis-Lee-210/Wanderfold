import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_movement_controller.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/world/level_geometry.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';

void main() {
  const tuning = GameTuning();
  const controller = PlayerMovementController(tuning: tuning);
  const remoteGoal = Aabb(left: 900, top: 0, right: 932, bottom: 32);

  LevelGeometry geometry({
    List<Aabb> hazards = const [],
    List<Aabb> checkpoints = const [],
    Aabb goal = remoteGoal,
    PlayerKinematicState spawn = const PlayerKinematicState(x: 80, y: 402),
  }) => LevelGeometry(
    width: 1024,
    height: 576,
    spawn: spawn,
    goal: goal,
    collision: SolidTileCollisionWorld(
      tileSize: 32,
      solidTiles: {for (var x = 0; x < 32; x++) TileCoordinate(x, 13)},
    ),
    hazards: hazards,
    checkpoints: checkpoints,
  );

  for (final velocityY in [-250.0, 250.0]) {
    test(
      'goal contact at vertical speed $velocityY waits for a supported landing',
      () {
        const exit = Aabb(left: 64, top: 352, right: 96, bottom: 416);
        final simulation = LevelSimulation(
          geometry: geometry(
            goal: exit,
            spawn: PlayerKinematicState(
              x: 80,
              y: 370,
              velocityX: 192,
              velocityY: velocityY,
            ),
          ),
        );
        final first = simulation.step(
          const PlayerInputFrame(horizontal: 1, jumpHeld: true),
        );
        expect(simulation.player.hitbox(tuning).overlaps(exit), true);
        expect(simulation.player.grounded, false);
        expect(first, isNot(contains(LevelEvent.completed)));
        expect(simulation.phase, LevelPhase.playing);
        final airborneY = simulation.player.y;
        var completions = 0;
        for (var tick = 0; tick < 180; tick++) {
          final events = simulation.step(
            const PlayerInputFrame(
              horizontal: 1,
              jumpPressed: true,
              jumpHeld: true,
            ),
          );
          if (events.contains(LevelEvent.completed)) {
            completions++;
            expect(simulation.player.grounded, true);
            expect(simulation.player.y, 416 - tuning.playerHalfHeight);
            expect(simulation.player.velocityY, 0);
            expect(simulation.player.hitbox(tuning).overlaps(exit), true);
          }
          if (!simulation.player.grounded) {
            expect(simulation.phase, LevelPhase.playing);
            expect(events, isNot(contains(LevelEvent.completed)));
          }
        }
        expect(simulation.player.y, isNot(airborneY));
        expect(simulation.phase, LevelPhase.completed);
        expect(completions, 1);
      },
    );
  }

  test('a shared contract room runs to a single completion without Flutter presentation', () {
    final fixture = jsonDecode(
      File('../../packages/contracts/fixtures/v1/starter.json')
          .readAsStringSync(),
    ) as Map;
    final level = LevelDocumentV1.parse(fixture['document']);
    List<Object> replay() {
      final simulation = LevelSimulation(geometry: LevelGeometry.fromV1(level));
      var completions = 0;
      for (var tick = 0; tick < 800; tick++) {
        completions += simulation
            .step(const PlayerInputFrame(horizontal: 1))
            .where((event) => event == LevelEvent.completed)
            .length;
      }
      expect(simulation.phase, LevelPhase.completed);
      expect(completions, 1);
      expect(simulation.deaths, 0);
      return [
        simulation.player.x,
        simulation.player.y,
        simulation.ticks,
        simulation.attempts,
      ];
    }

    expect(replay(), replay());
  });

  test(
    'pause suspends a goal landing and Retry cancels the pending arrival',
    () {
      final simulation = LevelSimulation(
        geometry: geometry(
          goal: const Aabb(left: 128, top: 0, right: 160, bottom: 416),
        ),
      );
      simulation.step(PlayerInputFrame.idle);
      for (
        var tick = 0;
        tick < 120 && !simulation.awaitingGoalLanding;
        tick++
      ) {
        simulation.step(
          PlayerInputFrame(
            horizontal: 1,
            jumpPressed: tick == 0,
            jumpHeld: true,
          ),
        );
      }
      expect(simulation.awaitingGoalLanding, true);
      expect(simulation.player.grounded, false);
      final airborneY = simulation.player.y;
      final ticks = simulation.ticks;
      simulation.setPaused(true);
      for (var i = 0; i < 120; i++) {
        expect(simulation.step(PlayerInputFrame.idle), isEmpty);
      }
      expect(simulation.player.y, airborneY);
      expect(simulation.ticks, ticks);
      expect(simulation.phase, LevelPhase.playing);
      simulation.setPaused(false);
      simulation.step(PlayerInputFrame.idle);
      expect(simulation.player.y, isNot(airborneY));
      simulation.restart();
      expect(simulation.awaitingGoalLanding, false);
      expect(
        simulation.step(PlayerInputFrame.idle),
        isNot(contains(LevelEvent.completed)),
      );
      expect(simulation.player.grounded, true);
      expect(simulation.phase, LevelPhase.playing);
    },
  );

  test(
    'a hazard encountered during goal landing still wins over completion',
    () {
      final simulation = LevelSimulation(
        geometry: geometry(
          goal: const Aabb(left: 64, top: 352, right: 96, bottom: 416),
          spawn: const PlayerKinematicState(x: 80, y: 370, velocityY: 250),
          hazards: [const Aabb(left: 64, top: 406, right: 96, bottom: 416)],
        ),
      );
      simulation.step(PlayerInputFrame.idle);
      expect(simulation.awaitingGoalLanding, true);
      for (
        var tick = 0;
        tick < 120 && simulation.phase == LevelPhase.playing;
        tick++
      ) {
        expect(
          simulation.step(PlayerInputFrame.idle),
          isNot(contains(LevelEvent.completed)),
        );
      }
      expect(simulation.phase, LevelPhase.respawning);
      expect(simulation.deaths, 1);
      expect(simulation.awaitingGoalLanding, false);
    },
  );

  test(
    'one-way tiles pass upward and sideways, then support a falling player',
    () {
      final world = LevelTileCollisionWorld(
        tileSize: 32,
        solidTiles: {},
        oneWayTiles: {const TileCoordinate(3, 4)},
      );
      var state = const PlayerKinematicState(x: 112, y: 160, velocityY: -500);
      var roseAbove = false;
      for (var tick = 0; tick < 150; tick++) {
        state = controller.step(
          state: state,
          input: PlayerInputFrame.idle,
          world: world,
        );
        if (state.y + tuning.playerHalfHeight < 128) roseAbove = true;
      }
      expect(roseAbove, isTrue);
      expect(state.y, 128 - tuning.playerHalfHeight);
      expect(state.grounded, isTrue);
      final side = controller.step(
        state: const PlayerKinematicState(x: 80, y: 145, velocityX: 192),
        input: const PlayerInputFrame(horizontal: 1),
        world: world,
        delta: 0.2,
      );
      expect(side.x, greaterThan(112));
    },
  );

  test('swept solid collision prevents crossing a wall during a large displacement', () {
    final world = SolidTileCollisionWorld(
      tileSize: 32,
      solidTiles: {const TileCoordinate(3, 3)},
    );
    final state = controller.step(
      state: const PlayerKinematicState(x: 40, y: 112, velocityX: 192),
      input: const PlayerInputFrame(horizontal: 1),
      world: world,
      delta: 0.6,
    );
    expect(state.x, 96 - tuning.playerHalfWidth);
    expect(state.velocityX, 0);
  });

  test('death wins simultaneous goal and respawns after the fixed delay', () {
    const trigger = Aabb(left: 64, top: 384, right: 96, bottom: 416);
    final simulation = LevelSimulation(
      geometry: geometry(hazards: [trigger], goal: trigger),
    );
    expect(simulation.step(PlayerInputFrame.idle), [LevelEvent.died]);
    expect(simulation.deaths, 1);
    expect(simulation.phase, LevelPhase.respawning);
    for (var tick = 0; tick < 41; tick++) {
      expect(
        simulation.step(const PlayerInputFrame(jumpPressed: true)),
        isEmpty,
      );
    }
    expect(simulation.step(PlayerInputFrame.idle), [LevelEvent.respawned]);
    expect(simulation.attempts, 2);
    expect(simulation.player.jumpBufferTimeRemaining, 0);
  });

  test('checkpoint respawn preserves progress and manual retry restores original spawn', () {
    final simulation = LevelSimulation(
      geometry: geometry(
        checkpoints: [const Aabb(left: 128, top: 384, right: 160, bottom: 416)],
        hazards: [const Aabb(left: 240, top: 384, right: 256, bottom: 416)],
      ),
    );
    var checkpointEvents = 0;
    for (
      var tick = 0;
      tick < 200 && simulation.phase == LevelPhase.playing;
      tick++
    ) {
      checkpointEvents += simulation
          .step(const PlayerInputFrame(horizontal: 1))
          .where((event) => event == LevelEvent.checkpoint)
          .length;
    }
    expect(checkpointEvents, 1);
    expect(simulation.phase, LevelPhase.respawning);
    for (var tick = 0; tick < 42; tick++) {
      simulation.step(PlayerInputFrame.idle);
    }
    expect(simulation.player.x, 144);
    simulation.restart();
    expect(simulation.player.x, 80);
    expect(simulation.attempts, 3);
  });

  test('pause freezes simulation time and clears pending jump state', () {
    final simulation = LevelSimulation(geometry: geometry());
    simulation.step(PlayerInputFrame.idle);
    simulation.step(const PlayerInputFrame(jumpPressed: true, jumpHeld: true));
    final risingVelocity = simulation.player.velocityY;
    simulation.setPaused(true);
    final ticks = simulation.ticks;
    final y = simulation.player.y;
    for (var tick = 0; tick < 120; tick++) {
      simulation.step(const PlayerInputFrame(jumpPressed: true));
    }
    expect(simulation.ticks, ticks);
    expect(simulation.player.y, y);
    expect(
      simulation.player.velocityY,
      closeTo(risingVelocity * tuning.jumpCutMultiplier, 1e-10),
    );
    simulation.setPaused(false);
    simulation.step(PlayerInputFrame.idle);
    expect(simulation.ticks, ticks + 1);
  });
}
