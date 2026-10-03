import '../../preferences/player_preferences.dart';

enum SoundCue {
  jump,
  landing,
  checkpoint,
  death,
  gate,
  mechanismSuccess,
  completion,
}

/// One route owns this boundary. Inactivation immediately blocks new cues;
/// its Future completes only after already-started player work has stopped.
abstract interface class GameAudio {
  Future<void> configure(PlayerPreferences preferences);
  Future<void> setScene({required bool active, required bool music});
  Future<void> play(SoundCue cue);
  Future<void> stop();
  Future<void> dispose();
}

/// Optional named ambience for bundled scenic stages. Ordinary levels continue
/// using the default soundtrack and the same fixed feedback pool.
abstract interface class RegionalGameAudio implements GameAudio {
  Future<void> setAmbience(String asset);
  Future<void> playAmbientCue(String asset);
}

/// One non-looping musical performance, independent of movement feedback.
abstract interface class PerformanceGameAudio implements GameAudio {
  Future<void> playPerformance(String asset, {required Duration position});
  Future<void> stopPerformance();
}
