import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/movement_test_layout.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_movement_controller.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';

void main() {
  test('test room retains its accepted dimensions and floor height', () {
    expect(MovementTestLayout.width, 1024);
    expect(MovementTestLayout.height, 576);
    expect(MovementTestLayout.floorRow, 13);
    expect(MovementTestLayout.floorY, 416);
  });

  test(
    'five ground rows lift the course without changing obstacle clearances',
    () {
      final tiles = MovementTestLayout.createCollisionWorld().solidTiles;
      for (var y = 13; y < 18; y++) {
        expect(tiles.contains(TileCoordinate(4, y)), isTrue);
      }
      expect(tiles.contains(const TileCoordinate(12, 13)), isFalse);
      expect(tiles.contains(const TileCoordinate(12, 14)), isTrue);
      expect(tiles.contains(const TileCoordinate(7, 12)), isTrue);
      expect(tiles.contains(const TileCoordinate(17, 11)), isTrue);
      expect(tiles.contains(const TileCoordinate(23, 11)), isTrue);
      expect(MovementTestLayout.spawn.y + 14, 416);
    },
  );
  test('the controller can traverse the course from spawn to the wall', () {
    final world = MovementTestLayout.createCollisionWorld();
    const controller = PlayerMovementController(
      tuning: MovementTestLayout.tuning,
    );
    var state = MovementTestLayout.spawn;
    var previousJump = false;
    var visitedLandingPlatform = false;
    for (var frame = 0; frame < 1200; frame++) {
      final prepareJump =
          state.grounded &&
          ((state.x > 190 && state.x < 254) ||
              (state.x > 340 && state.x < 447) ||
              (state.x > 507 && state.x < 600));
      state = controller.step(
        state: state,
        input: PlayerInputFrame(
          horizontal: 1,
          jumpPressed: prepareJump && !previousJump,
          jumpHeld: true,
        ),
        world: world,
      );
      previousJump = prepareJump;
      visitedLandingPlatform |=
          state.grounded &&
          state.x > 544 &&
          state.x < 640 &&
          (state.y - 338).abs() < 0.01;
      expect(world.overlaps(state.hitbox(MovementTestLayout.tuning)), isFalse);
    }
    expect(visitedLandingPlatform, isTrue);
    expect(state.x, closeTo(950, 0.01));
    expect(state.grounded, isTrue);
  });
}
