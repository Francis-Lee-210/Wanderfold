import 'dart:math' as math;

import '../movement/solid_collision_world.dart';
import '../world/flame_mechanics.dart';

/// An authored lower route. Echoes reverse its continuous travel; it cannot
/// take the travellers' upper fire shelf. Neither response teleports the body.
class CavePursuit {
  CavePursuit({this.hops = const []});
  final List<(double, double, double)> hops;
  bool active = false;
  double seconds = 0, x = 144, feet = 480, facing = 1;
  bool leaping = false, waiting = false;
  static const speed = 208.0;
  double? _echoTarget, _fearTarget;
  int _listenTicks = 0;
  bool _approachingEcho = false;
  bool get diverted => _echoTarget != null;
  void reset({double startX = 144}) {
    active = false;
    seconds = 0;
    x = startX;
    feet = routeFeet(x);
    facing = 1;
    leaping = waiting = false;
    _echoTarget = _fearTarget = null;
    _listenTicks = 0;
    _approachingEcho = false;
  }

  void start() => active = true;

  bool divert(double stoneX) {
    if (!active) return false;
    _echoTarget = stoneX;
    _approachingEcho = x <= stoneX + 24;
    _listenTicks = 0;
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

  void step(List<FlameView> vents, {double? barrierX, double? fearAt}) {
    if (!active) return;
    seconds += 1 / 120;
    if (seconds < 1.2) return;
    if (_approachingEcho && x >= _echoTarget! + 32) _approachingEcho = false;
    if (_echoTarget != null && !_approachingEcho) {
      final target = _echoTarget!;
      facing = -1;
      if (x > target) {
        x = math.max(target, x - speed / 120);
        if (x == target) _listenTicks = 90;
        waiting = false;
      } else {
        waiting = true;
        if (--_listenTicks <= 0) _echoTarget = null;
      }
    } else if (fearAt != null && (x >= fearAt - 28 || _fearTarget != null)) {
      _fearTarget ??= fearAt - 72;
      facing = -1;
      x = math.max(_fearTarget!, x - 130 / 120);
      waiting = x == _fearTarget;
    } else {
      _fearTarget = null;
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
    }
    feet = routeFeet(x);
    leaping = feet < 477;
  }

  Aabb get hitbox =>
      Aabb(left: x - 11, right: x + 11, top: feet - 26, bottom: feet);
}
