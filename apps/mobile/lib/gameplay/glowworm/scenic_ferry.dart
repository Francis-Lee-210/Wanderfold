/// Deterministic choreography on the existing 0–120 scenic story clock.
/// The authored total duration and checkpoint anchors retain their meaning.
class ScenicFerry {
  static const stopStart = 56.0, stopEnd = 61.0;

  static double travelFraction(double story) {
    final t = story.clamp(0.0, 120.0);
    double distance;
    if (t < 53) {
      distance = t;
    } else if (t < stopStart) {
      final u = (t - 53) / 3;
      distance = 53 + 3 * (u - u * u * u + .5 * u * u * u * u);
    } else if (t < stopEnd) {
      distance = 54.5;
    } else if (t < 64) {
      final u = (t - stopEnd) / 3;
      distance = 54.5 + 3 * (u * u * u - .5 * u * u * u * u);
    } else {
      distance = t - 8;
    }
    return distance / 112;
  }

  static bool stopped(double story) => story >= stopStart && story < stopEnd;
  static bool rowing(double story) => story < 55.5 || story >= 61.4;

  static String guidePose(double story) => story < 55.5 || story >= 60.5
      ? 'npc-row-0'
      : story >= 56.2 && story < 59.8
      ? 'npc-6'
      : 'npc-5';

  // Hold each direction long enough to read at phone size, rather than making
  // a constant metronomic head wag. The midpoint gesture gets an upward gaze.
  static int heroLook(double story) => story >= 55.5 && story < 61.4
      ? 2
      : (story >= 12 && story < 17) ||
            (story >= 36 && story < 41) ||
            (story >= 79 && story < 85)
      ? 1
      : (story >= 25 && story < 31) || (story >= 95 && story < 101)
      ? 2
      : 0;
}
