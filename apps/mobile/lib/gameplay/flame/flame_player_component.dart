import 'package:flame/components.dart';

import '../movement/player_kinematic_state.dart';

class FlamePlayerComponent extends SpriteComponent {
  FlamePlayerComponent({required super.sprite})
    : super(size: Vector2.all(32), anchor: Anchor.center, priority: 10);

  void sync(PlayerKinematicState state) {
    position.setValues(state.x, state.y);
    if (state.velocityX != 0) {
      scale.x = state.velocityX < 0 ? -1 : 1;
    }
  }
}
