/// A gentle paw-and-yarn loop driven by the room clock, which stops on pause.
int meetingYarnFrame(int ticks, {bool reducedMotion = false}) {
  if (reducedMotion) return 0;
  final phase = ticks % 600;
  return switch (phase) {
    < 84 => 0,
    < 126 => 1,
    < 168 => 2,
    < 222 => 3,
    < 294 => 4,
    < 342 => 5,
    < 384 => 6,
    _ => 7,
  };
}
