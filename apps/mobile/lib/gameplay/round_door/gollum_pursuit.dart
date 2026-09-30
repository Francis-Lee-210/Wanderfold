import 'dart:math' as math;

import '../movement/solid_collision_world.dart';
import '../world/flame_mechanics.dart';

/// Authored ground route, shared by collision and presentation. Never follows
/// the camera or teleports to the traveller. Jumps span real causeway gaps.
class GollumPursuit {
  bool active = false;
  double seconds = 0, x = 160, feet = 480;
  bool leaping = false, waiting = false;
  static const speed = 148.0;
  void reset() {
    active = false;
    seconds = 0;
    x = 160;
    feet = 480;
    leaping = waiting = false;
  }

  void start() {
    if (!active) {
      reset();
      active = true;
    }
  }

  void step(List<FlameView> vents) {
    if (!active) return;
    seconds += 1 / 120;
    if (seconds < 1.4) return;
    waiting = vents.any(
      (v) =>
          v.phase == FlamePhase.active &&
          v.bounds.left > x &&
          v.bounds.left - x < 42,
    );
    if (!waiting) x += speed / 120;
    feet = 480;
    leaping = false;
    for (final gap in const [(864.0, 1024.0), (1344.0, 1504.0)]) {
      if (x >= gap.$1 && x <= gap.$2) {
        final u = (x - gap.$1) / (gap.$2 - gap.$1);
        feet = 480 - math.sin(u * math.pi) * 105;
        leaping = true;
      }
    }
  }

  Aabb get hitbox =>
      Aabb(left: x - 11, right: x + 11, top: feet - 26, bottom: feet);
}
