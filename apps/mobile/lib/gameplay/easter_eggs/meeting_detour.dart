import '../movement/game_tuning.dart';
import '../movement/player_input_frame.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/player_movement_controller.dart';
import '../movement/solid_collision_world.dart';

/// Optional room movement reuses the same deterministic collision controller.
/// The parent cavern simulation and its checkpoint stay parked during a visit.
class MeetingDetour {
  static const width = 960.0, floor = 480.0, arrivalX = 840.0, exitX = 916.0;
  static const tuning = GameTuning();
  static const movement = PlayerMovementController(tuning: tuning);
  final _geometry = _MeetingGeometry();
  PlayerKinematicState player = PlayerKinematicState(
    x: arrivalX,
    y: floor - tuning.playerHalfHeight,
    grounded: true,
  );
  double distance = 0, facing = -1;
  int ticks = 0;

  bool step(PlayerInputFrame input) {
    ticks++;
    final before = player;
    player = movement.step(state: player, input: input, world: _geometry);
    if (input.horizontal != 0) facing = input.horizontal.sign;
    if (before.grounded && player.grounded) {
      distance += (player.x - before.x).abs();
    }
    return input.horizontal > 0 && player.x >= exitX;
  }

  void clearInput() {
    player = player.copyWith(velocityX: 0, jumpBufferTimeRemaining: 0);
  }
}

class _MeetingGeometry extends SolidCollisionWorld {
  static const surfaces = [
    Aabb(
      left: 0,
      top: MeetingDetour.floor,
      right: MeetingDetour.width,
      bottom: 600,
    ),
    Aabb(left: -32, top: -1024, right: 0, bottom: 600),
    Aabb(left: MeetingDetour.width, top: -1024, right: 992, bottom: 600),
  ];
  @override
  Iterable<Aabb> query(Aabb bounds) => surfaces.where(bounds.overlaps);
}
