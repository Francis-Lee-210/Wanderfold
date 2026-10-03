import 'dart:math' as math;

/// Quiet repeats use the run clock, so pause and reduced motion stay stationary.
int banquetPawFrame(double seconds, {bool reducedMotion = false}) {
  if (reducedMotion) return 0;
  final phase = seconds % 6;
  return switch (phase) {
    < .6 => 0,
    < .95 => 1,
    < 1.3 => 2,
    < 1.7 => 3,
    < 2.8 => 4,
    < 3.2 => 5,
    < 3.5 => 6,
    _ => 7,
  };
}

class BanquetFlight {
  const BanquetFlight({
    this.frame,
    this.dx = 0,
    this.rise = 0,
    this.faceLeft = false,
  });

  /// Null selects Pebble's unchanged creator-uploaded resting image.
  final int? frame;
  final double dx, rise;
  final bool faceLeft;
}

BanquetFlight banquetFlight(double seconds, {bool reducedMotion = false}) {
  final phase = seconds % 14;
  if (reducedMotion || phase < 3 || phase >= 10) return const BanquetFlight();
  if (phase < 3.4) return const BanquetFlight(frame: 1);
  if (phase >= 9.4) return BanquetFlight(frame: phase < 9.75 ? 6 : 7);
  final u = (phase - 3.4) / 6;
  final edge = math.min(u / .18, (1 - u) / .18).clamp(0.0, 1.0);
  final envelope = edge * edge * (3 - 2 * edge);
  return BanquetFlight(
    frame: 2 + ((phase - 3.4) * 7).floor() % 4,
    dx: 84 * math.sin(u * math.pi * 2) * envelope,
    rise: (102 + 5 * math.sin(u * math.pi * 6)) * envelope,
    faceLeft: u > .25 && u < .75,
  );
}
