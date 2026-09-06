import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_movement_controller.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';

void main() {
  const tuning = GameTuning();
  final controller = PlayerMovementController(tuning: tuning);
  final emptyWorld = SolidTileCollisionWorld.empty();

  PlayerKinematicState stepMany(
    PlayerKinematicState state,
    PlayerInputFrame input,
    SolidCollisionWorld world,
    int count,
  ) {
    for (var i = 0; i < count; i += 1) {
      state = controller.step(state: state, input: input, world: world);
    }
    return state;
  }

  group('horizontal movement', () {
    test('accelerates to the speed cap without exceeding it', () {
      var state = const PlayerKinematicState(x: 100, y: 100);

      state = stepMany(
        state,
        const PlayerInputFrame(horizontal: 1),
        emptyWorld,
        120,
      );

      expect(state.velocityX, closeTo(tuning.moveSpeed, 0.0001));
    });

    test('ground deceleration stops the player in about 0.09 seconds', () {
      final floor = SolidTileCollisionWorld(
        tileSize: 32,
        solidTiles: {
          const TileCoordinate(2, 2),
          const TileCoordinate(3, 2),
          const TileCoordinate(4, 2),
        },
      );
      var state = const PlayerKinematicState(
        x: 100,
        y: 50,
        velocityX: 192,
        grounded: true,
      );

      state = stepMany(state, PlayerInputFrame.idle, floor, 11);

      expect(state.velocityX, 0);
    });

    test('neutral opposite intent does not accelerate', () {
      final state = controller.step(
        state: const PlayerKinematicState(x: 100, y: 100, grounded: true),
        input: PlayerInputFrame.idle,
        world: emptyWorld,
      );

      expect(state.velocityX, 0);
    });
  });

  group('gravity and jumping', () {
    test('solid ground stops falling and establishes grounded state', () {
      final world = SolidTileCollisionWorld(
        tileSize: 32,
        solidTiles: {const TileCoordinate(0, 2)},
      );
      var state = const PlayerKinematicState(x: 16, y: 49.9, velocityY: 100);

      state = controller.step(
        state: state,
        input: PlayerInputFrame.idle,
        world: world,
      );

      expect(state.y, closeTo(50, tuning.collisionEpsilon));
      expect(state.velocityY, 0);
      expect(state.grounded, isTrue);
    });

    test('permits one Ground Jump and rejects a second air press', () {
      var state = controller.step(
        state: const PlayerKinematicState(x: 100, y: 100, grounded: true),
        input: const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
        world: emptyWorld,
      );
      final velocityAfterGroundJump = state.velocityY;

      state = controller.step(
        state: state,
        input: const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
        world: emptyWorld,
      );

      expect(velocityAfterGroundJump, isNegative);
      expect(state.velocityY, greaterThan(velocityAfterGroundJump));
      expect(state.grounded, isFalse);
    });

    test('jump release produces a shorter jump than holding', () {
      const initial = PlayerKinematicState(x: 100, y: 300, grounded: true);
      var held = controller.step(
        state: initial,
        input: const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
        world: emptyWorld,
      );
      var released = controller.step(
        state: initial,
        input: const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
        world: emptyWorld,
      );
      var heldApex = held.y;
      var releasedApex = released.y;
      for (var step = 0; step < 120; step++) {
        held = controller.step(
          state: held,
          input: const PlayerInputFrame(jumpHeld: true),
          world: emptyWorld,
        );
        released = controller.step(
          state: released,
          input: step == 0
              ? const PlayerInputFrame(jumpReleased: true)
              : PlayerInputFrame.idle,
          world: emptyWorld,
        );
        heldApex = held.y < heldApex ? held.y : heldApex;
        releasedApex = released.y < releasedApex ? released.y : releasedApex;
      }

      final fullHeight = initial.y - heldApex;
      final shortHeight = initial.y - releasedApex;
      expect(fullHeight, closeTo(96, 4));
      expect(shortHeight, lessThan(fullHeight));
    });
  });

  group('grace windows', () {
    test('default Jump Buffer accepts step fifteen but not step sixteen', () {
      final floor = SolidTileCollisionWorld(
        tileSize: 32,
        solidTiles: {const TileCoordinate(0, 2)},
      );
      PlayerKinematicState fallWithBuffer(double initialY) {
        var state = controller.step(
          state: PlayerKinematicState(x: 16, y: initialY, velocityY: 400),
          input: const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
          world: floor,
        );
        return stepMany(
          state,
          const PlayerInputFrame(jumpHeld: true),
          floor,
          13,
        );
      }

      var lastValid = fallWithBuffer(-8);
      expect(lastValid.grounded, isTrue);
      lastValid = controller.step(
        state: lastValid,
        input: const PlayerInputFrame(jumpHeld: true),
        world: floor,
      );
      expect(lastValid.velocityY, isNegative);

      var tooLate = fallWithBuffer(-12);
      expect(tooLate.grounded, isFalse);
      tooLate = stepMany(
        tooLate,
        const PlayerInputFrame(jumpHeld: true),
        floor,
        2,
      );
      expect(tooLate.grounded, isTrue);
      expect(tooLate.velocityY, 0);
      expect(tooLate.jumpBufferTimeRemaining, 0);
    });

    test('a buffered tap released before landing still makes a short jump', () {
      final floor = SolidTileCollisionWorld(
        tileSize: 32,
        solidTiles: {const TileCoordinate(0, 2)},
      );
      var state = controller.step(
        state: const PlayerKinematicState(x: 16, y: 46, velocityY: 200),
        input: const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
        world: floor,
      );
      state = controller.step(
        state: state,
        input: const PlayerInputFrame(jumpReleased: true),
        world: floor,
      );
      while (!state.grounded) {
        state = controller.step(
          state: state,
          input: PlayerInputFrame.idle,
          world: floor,
        );
      }
      state = controller.step(
        state: state,
        input: PlayerInputFrame.idle,
        world: floor,
      );
      expect(state.velocityY, closeTo(-232, 0.0001));
    });

    test('default Coyote Time expires after twelve fixed steps', () {
      var beforeLast = stepMany(
        const PlayerKinematicState(x: 100, y: 100, grounded: true),
        PlayerInputFrame.idle,
        emptyWorld,
        11,
      );
      final lastValid = controller.step(
        state: beforeLast,
        input: const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
        world: emptyWorld,
      );
      beforeLast = controller.step(
        state: beforeLast,
        input: PlayerInputFrame.idle,
        world: emptyWorld,
      );
      final expired = controller.step(
        state: beforeLast,
        input: const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
        world: emptyWorld,
      );
      expect(lastValid.velocityY, isNegative);
      expect(beforeLast.coyoteTimeRemaining, 0);
      expect(expired.velocityY, isPositive);
    });

    const windowTuning = GameTuning(
      fixedStep: 0.01,
      coyoteTime: 0.02,
      jumpBufferTime: 0.02,
    );
    final windowController = PlayerMovementController(tuning: windowTuning);

    test('Coyote Time accepts the last valid step and rejects the next', () {
      var lastValid = windowController.step(
        state: const PlayerKinematicState(x: 100, y: 100, grounded: true),
        input: PlayerInputFrame.idle,
        world: emptyWorld,
      );
      lastValid = windowController.step(
        state: lastValid,
        input: const PlayerInputFrame(jumpPressed: true),
        world: emptyWorld,
      );

      var expired = windowController.step(
        state: const PlayerKinematicState(x: 100, y: 100, grounded: true),
        input: PlayerInputFrame.idle,
        world: emptyWorld,
      );
      expired = windowController.step(
        state: expired,
        input: PlayerInputFrame.idle,
        world: emptyWorld,
      );
      expired = windowController.step(
        state: expired,
        input: const PlayerInputFrame(jumpPressed: true),
        world: emptyWorld,
      );

      expect(lastValid.velocityY, isNegative);
      expect(expired.velocityY, isNonNegative);
    });

    test(
      'Jump Buffer accepts the last valid step after landing, then expires',
      () {
        final world = SolidTileCollisionWorld(
          tileSize: 32,
          solidTiles: {const TileCoordinate(0, 2)},
        );

        var lastValid = windowController.step(
          state: const PlayerKinematicState(x: 16, y: 48, velocityY: 200),
          input: const PlayerInputFrame(jumpPressed: true),
          world: world,
        );
        lastValid = windowController.step(
          state: lastValid,
          input: PlayerInputFrame.idle,
          world: world,
        );

        var expired = windowController.step(
          state: const PlayerKinematicState(x: 16, y: 20),
          input: const PlayerInputFrame(jumpPressed: true),
          world: emptyWorld,
        );
        expired = windowController.step(
          state: expired,
          input: PlayerInputFrame.idle,
          world: emptyWorld,
        );
        expired = windowController.step(
          state: expired,
          input: PlayerInputFrame.idle,
          world: emptyWorld,
        );
        expired = windowController.step(
          state: expired.copyWith(grounded: true),
          input: PlayerInputFrame.idle,
          world: emptyWorld,
        );

        expect(lastValid.velocityY, isNegative);
        expect(expired.velocityY, isNonNegative);
      },
    );

    test('an active jump cannot reuse Coyote Time', () {
      var state = windowController.step(
        state: const PlayerKinematicState(x: 100, y: 100, grounded: true),
        input: const PlayerInputFrame(jumpPressed: true),
        world: emptyWorld,
      );
      state = windowController.step(
        state: state,
        input: const PlayerInputFrame(jumpPressed: true),
        world: emptyWorld,
      );

      expect(state.coyoteTimeRemaining, 0);
      expect(state.velocityY, greaterThan(-windowTuning.jumpVelocity.abs()));
    });
  });

  group('solid collision', () {
    test('ascending near a platform cannot regain grounded support', () {
      final floor = SolidTileCollisionWorld(
        tileSize: 32,
        solidTiles: {const TileCoordinate(0, 2)},
      );
      final state = controller.step(
        state: const PlayerKinematicState(x: 16, y: 49.9, velocityY: -20),
        input: PlayerInputFrame.idle,
        world: floor,
      );
      expect(state.velocityY, isNegative);
      expect(state.grounded, isFalse);
    });

    final world = SolidTileCollisionWorld(
      tileSize: 32,
      solidTiles: {
        const TileCoordinate(2, 1),
        const TileCoordinate(1, 0),
        const TileCoordinate(1, 2),
      },
    );

    test('wall clears horizontal velocity and preserves vertical velocity', () {
      final state = controller.step(
        state: const PlayerKinematicState(
          x: 53.9,
          y: 48,
          velocityX: 192,
          velocityY: 100,
        ),
        input: const PlayerInputFrame(horizontal: 1),
        world: world,
      );

      expect(state.x, closeTo(54, tuning.collisionEpsilon));
      expect(state.velocityX, 0);
      expect(state.velocityY, greaterThan(100));
    });

    test(
      'ceiling clears upward velocity and preserves horizontal velocity',
      () {
        final state = controller.step(
          state: const PlayerKinematicState(
            x: 48,
            y: 46.1,
            velocityX: 100,
            velocityY: -544,
          ),
          input: const PlayerInputFrame(horizontal: 1),
          world: world,
        );

        expect(state.y, closeTo(46, tuning.collisionEpsilon));
        expect(state.velocityY, 0);
        expect(state.velocityX, greaterThan(100));
      },
    );

    test('resolves X before Y with penetration within epsilon', () {
      final state = controller.step(
        state: const PlayerKinematicState(
          x: 53.8,
          y: 49.8,
          velocityX: 192,
          velocityY: 100,
        ),
        input: const PlayerInputFrame(horizontal: 1),
        world: world,
      );

      expect(state.x, closeTo(54, tuning.collisionEpsilon));
      expect(state.y, closeTo(50, tuning.collisionEpsilon));
      expect(state.grounded, isTrue);
      expect(world.overlaps(state.hitbox(tuning)), isFalse);
    });
  });
}
