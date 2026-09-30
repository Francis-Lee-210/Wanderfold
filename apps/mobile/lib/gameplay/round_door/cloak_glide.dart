import 'dart:math' as math;

import '../movement/game_tuning.dart';
import '../movement/player_input_frame.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/solid_collision_world.dart';

/// One jump-button flight, armed only by this course's authored thermals.
/// The ordinary movement controller still owns gravity, jumps and collisions.
class CloakGlide {
  CloakGlide(this.thermals);
  final List<Aabb> thermals;
  bool active = false, inThermal = false, _consumed = false;
  int flightTicks = 0;
  void reset() {
    active = inThermal = _consumed = false;
    flightTicks = 0;
  }

  double prepare(
    PlayerKinematicState player,
    PlayerInputFrame input,
    GameTuning tuning, {
    required bool hasCloak,
  }) {
    if (player.grounded || !hasCloak) {
      reset();
      return 0;
    }
    Aabb? thermal;
    for (final zone in thermals) {
      if (player.x >= zone.left &&
          player.x <= zone.right &&
          zone.overlaps(player.hitbox(tuning))) {
        thermal = zone;
        break;
      }
    }
    inThermal = thermal != null;
    if (active && !input.jumpHeld) {
      active = false;
      _consumed = true;
    }
    if (!active && !_consumed && input.jumpHeld && inThermal) active = true;
    if (!active) return 0;
    flightTicks++;
    final desiredVelocity = thermal != null
        ? (player.y + tuning.playerHalfHeight > thermal.top + 28 ? -165.0 : 0.0)
        : math.min(72.0, player.velocityY + tuning.gravity * tuning.fixedStep);
    return (desiredVelocity - player.velocityY) / tuning.fixedStep -
        tuning.gravity;
  }

  void settle(PlayerKinematicState player) {
    if (player.grounded) reset();
  }
}
