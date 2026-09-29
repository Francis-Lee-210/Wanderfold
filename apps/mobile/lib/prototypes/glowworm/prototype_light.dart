import 'dart:math' as math;

import 'prototype_world.dart';

/// Ray-marched prototype visibility; distances are world units, never pixels.
class PrototypeLight {
  static const lampRange = 225.0, swarmRange = 350.0;
  static double ray(double x, double y, double angle, double radius) {
    final terrain = PrototypeTerrain();
    for (var d = 4.0; d <= radius; d += 4) {
      final px = x + math.cos(angle) * d, py = y + math.sin(angle) * d;
      final ground = terrain.surface(px);
      final arch = PrototypeTerrain.arch;
      if ((ground != null && py >= ground) ||
          (px >= arch.left &&
              px <= arch.right &&
              py >= arch.top &&
              py <= arch.bottom)) {
        return d - 4;
      }
    }
    return radius;
  }
}
