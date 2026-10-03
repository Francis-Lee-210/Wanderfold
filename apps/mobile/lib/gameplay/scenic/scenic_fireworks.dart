/// Full painted city plates, including their reflected light. The accepted
/// original street painting is an explicit beat before the local tower climax.
class ScenicFireworks {
  static const duration = 12.0;
  static const beats = [
    (0.0, 'view-street-fireworks-launch'),
    (1.6, 'view-street-fireworks-bloom'),
    (3.2, 'view-street'),
    (5.4, 'view-street-fireworks-grand'),
    (8.4, 'view-street-fireworks-afterglow'),
    (10.8, 'view-street-calm'),
  ];
  static const countdown = [
    'view-street-count-3',
    'view-street-count-2',
    'view-street-count-1',
  ];
  static Set<String> get artIds => {
    ...countdown,
    for (final beat in beats) beat.$2,
  };

  static ({String from, String to, double mix}) frame(double seconds) {
    var index = 0;
    for (var i = 1; i < beats.length; i++) {
      if (seconds >= beats[i].$1) index = i;
    }
    return (
      from: index == 0 ? 'view-street-calm' : beats[index - 1].$2,
      to: beats[index].$2,
      mix: ((seconds - beats[index].$1) / .45).clamp(0.0, 1.0),
    );
  }
}
