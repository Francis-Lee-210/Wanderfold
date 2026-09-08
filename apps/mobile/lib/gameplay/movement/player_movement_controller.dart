import 'dart:math' as math;

import 'game_tuning.dart';
import 'player_input_frame.dart';
import 'player_kinematic_state.dart';
import 'solid_collision_world.dart';

class PlayerMovementController {
  const PlayerMovementController({required this.tuning});

  final GameTuning tuning;

  PlayerKinematicState step({
    required PlayerKinematicState state,
    required PlayerInputFrame input,
    required SolidCollisionWorld world,
    double? delta,
  }) {
    final dt = delta ?? tuning.fixedStep;
    assert(dt > 0);

    var x = state.x;
    var y = state.y;
    var velocityX = state.velocityX;
    var velocityY = state.velocityY;
    var grounded = state.grounded;
    var coyote = state.coyoteTimeRemaining;
    var buffer = input.jumpPressed
        ? tuning.jumpBufferTime
        : state.jumpBufferTimeRemaining;

    final targetVelocityX = input.horizontal * tuning.moveSpeed;
    final accelerating = input.horizontal != 0;
    final horizontalRate = accelerating
        ? (grounded ? tuning.groundAcceleration : tuning.airAcceleration)
        : (grounded ? tuning.groundDeceleration : 0.0);
    velocityX = _approach(velocityX, targetVelocityX, horizontalRate * dt);

    var startedJump = false;
    if (buffer > 0 && (grounded || coyote > 0)) {
      velocityY = tuning.jumpVelocity;
      grounded = false;
      coyote = 0;
      buffer = 0;
      startedJump = true;
    }

    if ((input.jumpReleased || (startedJump && !input.jumpHeld)) &&
        velocityY < 0) {
      velocityY *= tuning.jumpCutMultiplier;
    }

    velocityY = math.min(velocityY + tuning.gravity * dt, tuning.maxFallSpeed);

    final horizontal = _moveHorizontal(
      x: x,
      y: y,
      velocity: velocityX,
      dt: dt,
      world: world,
    );
    x = horizontal.position;
    velocityX = horizontal.velocity;

    final vertical = _moveVertical(
      x: x,
      y: y,
      velocity: velocityY,
      dt: dt,
      world: world,
    );
    y = vertical.position;
    velocityY = vertical.velocity;

    final supported =
        vertical.landed || (velocityY >= 0 && _hasSupport(x, y, world));
    if (supported) {
      grounded = true;
      coyote = 0;
    } else if (grounded) {
      grounded = false;
      coyote = tuning.coyoteTime;
    }

    coyote = _remainingAfterStep(coyote, dt);
    buffer = _remainingAfterStep(buffer, dt);

    return PlayerKinematicState(
      x: x,
      y: y,
      velocityX: velocityX,
      velocityY: velocityY,
      grounded: grounded,
      coyoteTimeRemaining: coyote,
      jumpBufferTimeRemaining: buffer,
      stepCount: state.stepCount + 1,
    );
  }

  _AxisMove _moveHorizontal({
    required double x,
    required double y,
    required double velocity,
    required double dt,
    required SolidCollisionWorld world,
  }) {
    final displacement = velocity * dt;
    if (displacement == 0) return _AxisMove(x, velocity);

    var target = x + displacement;
    final targetBox = _hitbox(target, y);
    for (final solid in world.query(targetBox)) {
      if (displacement > 0) {
        target = math.min(target, solid.left - tuning.playerHalfWidth);
      } else {
        target = math.max(target, solid.right + tuning.playerHalfWidth);
      }
    }
    return _AxisMove(target, target == x + displacement ? velocity : 0);
  }

  _VerticalMove _moveVertical({
    required double x,
    required double y,
    required double velocity,
    required double dt,
    required SolidCollisionWorld world,
  }) {
    final displacement = velocity * dt;
    if (displacement == 0) return _VerticalMove(y, velocity, false);

    var target = y + displacement;
    var landed = false;
    final targetBox = _hitbox(x, target);
    for (final solid in world.query(targetBox)) {
      if (displacement > 0) {
        target = math.min(target, solid.top - tuning.playerHalfHeight);
        landed = true;
      } else {
        target = math.max(target, solid.bottom + tuning.playerHalfHeight);
      }
    }
    return _VerticalMove(
      target,
      target == y + displacement ? velocity : 0,
      landed,
    );
  }

  bool _hasSupport(double x, double y, SolidCollisionWorld world) {
    final feetProbe = Aabb(
      left: x - tuning.playerHalfWidth + tuning.collisionEpsilon,
      top: y + tuning.playerHalfHeight,
      right: x + tuning.playerHalfWidth - tuning.collisionEpsilon,
      bottom: y + tuning.playerHalfHeight + tuning.supportProbeDistance,
    );
    return world.overlaps(feetProbe);
  }

  Aabb _hitbox(double x, double y) =>
      Aabb.player(centerX: x, centerY: y, tuning: tuning);

  static double _approach(double value, double target, double amount) {
    if (value < target) return math.min(value + amount, target);
    if (value > target) return math.max(value - amount, target);
    return target;
  }

  static double _remainingAfterStep(double remaining, double dt) {
    final next = remaining - dt;
    // Decimal grace durations can leave a floating-point residue at expiry.
    return next <= 1e-12 ? 0 : next;
  }
}

class _AxisMove {
  const _AxisMove(this.position, this.velocity);

  final double position;
  final double velocity;
}

class _VerticalMove extends _AxisMove {
  const _VerticalMove(super.position, super.velocity, this.landed);

  final bool landed;
}
