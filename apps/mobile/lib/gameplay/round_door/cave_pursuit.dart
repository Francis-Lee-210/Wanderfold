import 'dart:math' as math;

import '../movement/solid_collision_world.dart';
import '../world/flame_mechanics.dart';

/// One visible, bounded ground route. Echo detours use continuous motion;
/// gates and flame mouths stop the animal at their actual authored positions.
class CavePursuit {
  CavePursuit({this.hops = const []});
  final List<(double, double, double)> hops;
  bool active = false;
  double seconds = 0, x = 144, feet = 480, facing = 1;
  bool leaping = false, waiting = false;
  static const speed = 208.0;
  final _detour = <(double, double)>[];
  int _listenTicks = 0;
  bool get diverted => _detour.isNotEmpty;
  void reset({double startX = 144}) {
    active = false;
    seconds = 0;
    x = startX;
    feet = routeFeet(x);
    facing = 1;
    leaping = waiting = false;
    _detour.clear();
    _listenTicks = 0;
  }

  void start() {
    active = true;
  }

  bool divert(double stoneX) {
    if (!active || diverted || (x - stoneX).abs() > 360 || x > stoneX + 20) {
      return false;
    }
    _detour.addAll([
      (stoneX - 130, routeFeet(stoneX - 130)),
      (stoneX - 70, 384),
      (stoneX, 384),
      (stoneX + 48, routeFeet(stoneX + 48)),
    ]);
    return true;
  }

  double routeFeet(double at) {
    for (final hop in hops) {
      if (at >= hop.$1 && at <= hop.$2) {
        return 480 -
            math.sin((at - hop.$1) / (hop.$2 - hop.$1) * math.pi) * hop.$3;
      }
    }
    return 480;
  }

  void step(List<FlameView> vents, {double? barrierX}) {
    if (!active) return;
    seconds += 1 / 120;
    if (seconds < 1.2) return;
    if (diverted) {
      if (_listenTicks > 0) {
        _listenTicks--;
        waiting = true;
        leaping = false;
        return;
      }
      final target = _detour.first, dx = target.$1 - x, dy = target.$2 - feet;
      final length = math.sqrt(dx * dx + dy * dy), distance = 150 / 120;
      if (dx != 0) facing = dx.sign;
      if (length <= distance) {
        x = target.$1;
        feet = target.$2;
        _detour.removeAt(0);
        // One short, visible investigation of the hollow rock; never an
        // indefinitely refreshed stun. The stone is already consumed.
        if (_detour.length == 1) _listenTicks = 90;
      } else {
        x += dx / length * distance;
        feet += dy / length * distance;
      }
      waiting = false;
      leaping = feet < 477;
      return;
    }
    facing = 1;
    waiting =
        (barrierX != null && x + 13 >= barrierX) ||
        vents.any(
          (v) =>
              v.phase == FlamePhase.active &&
              v.bounds.left > x &&
              v.bounds.left - x < 42,
        );
    if (!waiting) {
      x += speed / 120;
      if (barrierX != null) x = math.min(x, barrierX - 13);
    }
    feet = routeFeet(x);
    leaping = feet < 477;
  }

  Aabb get hitbox =>
      Aabb(left: x - 11, right: x + 11, top: feet - 26, bottom: feet);
}
