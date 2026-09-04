import 'package:flame/components.dart';
import 'package:flutter/foundation.dart';

import '../movement/game_tuning.dart';
import '../movement/player_kinematic_state.dart';

class FlamePlayerComponent extends SpriteComponent {
  FlamePlayerComponent({
    required super.sprite,
    required this.tuning,
    required this.onPlayerRemoved,
  }) : super(
         size: Vector2.all(tuning.playerSpriteSize),
         anchor: Anchor.bottomCenter,
         priority: 10,
       );

  final GameTuning tuning;
  final VoidCallback onPlayerRemoved;

  void sync(PlayerKinematicState state) {
    position.setValues(state.x, state.y + tuning.playerHalfHeight);
    if (state.velocityX != 0) {
      scale.x = state.velocityX < 0 ? -1 : 1;
    }
  }

  @override
  void onRemove() {
    onPlayerRemoved();
    super.onRemove();
  }
}
