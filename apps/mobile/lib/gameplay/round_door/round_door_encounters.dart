import '../../levels/round_door_course.dart';
import '../movement/solid_collision_world.dart';
import '../world/level_simulation.dart';

class DeliveryView {
  const DeliveryView(this.route, this.bounds, this.rolling);
  final RoundDoorDelivery route;
  final Aabb bounds;
  final double rolling;
}

/// Official encounter clocks stop with the run and restart safely on recovery.
/// Contact still goes through LevelSimulation, before checkpoint/completion.
class RoundDoorEncounters {
  RoundDoorEncounters(this.course);
  final RoundDoorCourse course;
  int ticks = 0;
  void step() => ticks++;
  bool _onPressurePlate = false;
  void reset() {
    ticks = 0;
    _onPressurePlate = false;
  }

  void preparePressure(LevelSimulation world) {
    final pressure = course.pressure;
    if (pressure == null) return;
    final on =
        world.player.grounded &&
        pressure.plate.overlaps(world.player.hitbox(world.tuning));
    if (on && !_onPressurePlate) {
      world.flames!.sealAndRedirect(pressure.sealed, pressure.redirected);
    }
    _onPressurePlate = on;
  }

  double get tideCycle => course.tide == null
      ? 0
      : ((ticks * 1000 / 120) % course.tide!.periodMs) / course.tide!.periodMs;
  bool get tideWarning => tideCycle >= .35 && tideCycle < .48;
  bool get tideHigh => tideCycle >= .48 && tideCycle < .88;
  double get tideTop {
    final tide = course.tide!;
    final t = tideCycle;
    final rise = t < .48
        ? 0.0
        : t < .65
        ? (t - .48) / .17
        : t < .8
        ? 1.0
        : t < .95
        ? 1 - (t - .8) / .15
        : 0.0;
    return tide.low + (tide.high - tide.low) * rise;
  }

  Aabb? get tideBounds {
    final tide = course.tide;
    return tide == null
        ? null
        : Aabb(
            left: tide.bounds.left,
            right: tide.bounds.right,
            // Standing exactly on a flooded shelf is contact, not safe overlap.
            top: tideTop - .01,
            bottom: tide.bounds.bottom,
          );
  }

  List<DeliveryView> get deliveries {
    if (ticks < 180) return const [];
    return [for (final r in course.deliveries) _delivery(r)];
  }

  DeliveryView _delivery(RoundDoorDelivery r) {
    final ms = (ticks - 180) * 1000 / 120;
    final progress = ((ms + r.phaseMs) % r.periodMs) / r.periodMs;
    final x = r.right - (r.right - r.left) * progress;
    return DeliveryView(
      r,
      Aabb(
        left: x - r.width / 2,
        right: x + r.width / 2,
        top: r.feet - r.height,
        bottom: r.feet,
      ),
      -(r.right - x) / (r.width / 2),
    );
  }

  Iterable<Aabb> get hazards => [
    ...deliveries.map((d) => d.bounds),
    ?tideBounds,
  ];
}
