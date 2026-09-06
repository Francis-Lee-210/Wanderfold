import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/movement_test_layout.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_movement_controller.dart';

void main() {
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
          state.grounded && state.x > 544 && state.x < 640 && state.y < 450;
      expect(world.overlaps(state.hitbox(MovementTestLayout.tuning)), isFalse);
    }
    expect(visitedLandingPlatform, isTrue);
    expect(state.x, closeTo(950, 0.01));
    expect(state.grounded, isTrue);
  });
}
