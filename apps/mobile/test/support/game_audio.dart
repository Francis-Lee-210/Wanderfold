import 'dart:async';

import 'package:journalocracy_mobile/gameplay/audio/game_audio.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

/// Explicit device-audio substitute for widget tests; production uses audioplayers.
class AudioProbe implements GameAudio {
  bool active = false, music = false, disposed = false, failStop = false;
  int stops = 0;
  Completer<void>? stopGate;
  final cues = <SoundCue>[];
  PlayerPreferences settings = const PlayerPreferences();

  @override
  Future<void> configure(PlayerPreferences preferences) async {
    settings = preferences;
  }

  @override
  Future<void> setScene({required bool active, required bool music}) async {
    this.active = active;
    this.music = active && music;
  }

  @override
  Future<void> play(SoundCue cue) async {
    if (active) cues.add(cue);
  }

  @override
  Future<void> stop() async {
    active = music = false;
    stops++;
    await stopGate?.future;
    if (failStop) throw StateError('fixture stop failed');
  }

  @override
  Future<void> dispose() async {
    active = music = false;
    disposed = true;
  }
}
