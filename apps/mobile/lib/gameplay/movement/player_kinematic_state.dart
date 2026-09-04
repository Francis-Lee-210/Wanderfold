import 'game_tuning.dart';
import 'solid_collision_world.dart';

class PlayerKinematicState {
  const PlayerKinematicState({
    required this.x,
    required this.y,
    this.velocityX = 0,
    this.velocityY = 0,
    this.grounded = false,
    this.coyoteTimeRemaining = 0,
    this.jumpBufferTimeRemaining = 0,
    this.stepCount = 0,
  });

  final double x;
  final double y;
  final double velocityX;
  final double velocityY;
  final bool grounded;
  final double coyoteTimeRemaining;
  final double jumpBufferTimeRemaining;
  final int stepCount;

  Aabb hitbox(GameTuning tuning) => Aabb(
    left: x - tuning.playerHalfWidth,
    top: y - tuning.playerHalfHeight,
    right: x + tuning.playerHalfWidth,
    bottom: y + tuning.playerHalfHeight,
  );

  PlayerKinematicState copyWith({
    double? x,
    double? y,
    double? velocityX,
    double? velocityY,
    bool? grounded,
    double? coyoteTimeRemaining,
    double? jumpBufferTimeRemaining,
    int? stepCount,
  }) => PlayerKinematicState(
    x: x ?? this.x,
    y: y ?? this.y,
    velocityX: velocityX ?? this.velocityX,
    velocityY: velocityY ?? this.velocityY,
    grounded: grounded ?? this.grounded,
    coyoteTimeRemaining: coyoteTimeRemaining ?? this.coyoteTimeRemaining,
    jumpBufferTimeRemaining:
        jumpBufferTimeRemaining ?? this.jumpBufferTimeRemaining,
    stepCount: stepCount ?? this.stepCount,
  );
}
