import '../../levels/round_door_course.dart';
import '../movement/solid_collision_world.dart';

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
  void reset() => ticks = 0;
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

  Iterable<Aabb> get hazards => deliveries.map((d) => d.bounds);
}
