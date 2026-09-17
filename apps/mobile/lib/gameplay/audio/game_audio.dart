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
