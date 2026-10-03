import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter_test/flutter_test.dart';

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

/// Explicit native-player substitute for the preloaded capture-safe melody.
class CaptureCueProbe extends Fake implements AudioPlayer {
  String? asset;
  AudioContext? context;
  @override
  double volume = 0;
  int resumes = 0, stops = 0;
  bool disposed = false;
  @override
  Future<void> setSource(Source source) async {
    asset = (source as AssetSource).path;
  }

  @override
  Future<void> setAudioContext(AudioContext value) async {
    context = value;
  }

  @override
  Future<void> setReleaseMode(ReleaseMode mode) async {}
  @override
  Future<void> setVolume(double value) async {
    volume = value;
  }

  @override
  Future<void> seek(Duration position) async {}
  @override
  Future<void> resume() async {
    resumes++;
  }

  @override
  Future<void> stop() async {
    stops++;
  }

  @override
  Future<void> dispose() async {
    disposed = true;
  }
}
