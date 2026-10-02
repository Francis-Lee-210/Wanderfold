/// Timing shared by the scene transaction and its painted presentation.
abstract final class ScenicTransition {
  static const coverSeconds = 1.1;
  static const displaySeconds = 2.6;
  static const revealSeconds = 1.1;

  /// Four readable holds, separated by three short painted crossfades.
  /// A delayed decode stays on the last complete frame, without looping.
  static double displayPhase(double seconds) {
    const hold = .425, blend = .3;
    for (var frame = 0; frame < 3; frame++) {
      final start = hold + frame * (hold + blend);
      if (seconds <= start) return frame.toDouble();
      if (seconds < start + blend) {
        final t = (seconds - start) / blend;
        return frame + t * t * (3 - 2 * t);
      }
    }
    return 3;
  }

  static Set<String> artIds(String kind) => {
    for (var frame = 0; frame < 4; frame++) 'transition-$kind-frame-$frame',
  };
}
