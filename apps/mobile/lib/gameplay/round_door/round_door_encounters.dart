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
  int? _tideStart;
  bool get tideStarted => _tideStart != null;
  void reset() {
    ticks = 0;
    _tideStart = null;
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

  /// Arm only on a grounded landing on the first island, not on approach or
  /// while flying above it. Arrival time elsewhere cannot consume the window.
  void prepareTide(LevelSimulation world) {
    final tide = course.tide, p = world.player;
    if (tide == null ||
        tideStarted ||
        !p.grounded ||
        world.phase != LevelPhase.playing) {
      return;
    }
    final body = p.hitbox(world.tuning);
    if ((body.bottom - tide.trigger.top).abs() < 1 &&
        body.right > tide.trigger.left &&
        body.left < tide.trigger.right) {
      _tideStart = ticks - 1;
    }
  }

  double get tideCycle => !tideStarted || course.tide == null
      ? 0
      : (((ticks - _tideStart!) * 1000 / 120) % course.tide!.periodMs) /
            course.tide!.periodMs;
  bool get tideWarning => tideStarted && tideCycle < .292;
  bool get tideHigh => tideStarted && tideCycle >= .292 && tideCycle < .8;
  double get tideTop {
    final tide = course.tide!;
    final t = tideCycle;
    final rise = !tideStarted
        ? 0.0
        : t < .292
        ? t / .292
        : t < .55
        ? 1.0
        : t < .8
        ? 1 - (t - .55) / .25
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
