import 'package:audioplayers/audioplayers.dart';

import '../../preferences/player_preferences.dart';
import 'game_audio.dart';

/// The only platform backend. A fixed pool bounds overlapping feedback.
class AudioplayersGameAudio implements GameAudio {
  AudioplayersGameAudio({
    AudioPlayer Function()? createPlayer,
    Future<void> Function(AudioContext)? preparePlatform,
  }) : _createPlayer = createPlayer ?? AudioPlayer.new,
       _preparePlatform = preparePlatform ?? AudioPlayer.global.setAudioContext;

  final AudioPlayer Function() _createPlayer;
  final Future<void> Function(AudioContext) _preparePlatform;
  final _players = <AudioPlayer>[];
  Future<void> _tail = Future.value();
  PlayerPreferences _settings = const PlayerPreferences();
  bool _active = false, _music = false, _looping = false, _disposed = false;
  bool _ready = false;
  int _generation = 0, _nextEffect = 0;

  static final context = AudioContext(
    iOS: AudioContextIOS(category: AVAudioSessionCategory.ambient),
    android: const AudioContextAndroid(
      isSpeakerphoneOn: false,
      stayAwake: false,
    ),
  );

  Future<void> _enqueue(Future<void> Function() work) {
    final result = _tail.then((_) => work());
    _tail = result.catchError((Object _) {});
    return result;
  }

  Future<void> _prepare(int generation) async {
    if (_ready) return;
    // Global preparation can change the native audio session before any player
    // exists. It remains part of the serialized stop/disposal barrier.
    await _preparePlatform(context);
    if (_disposed || generation != _generation) return;
    for (var i = 0; i < 4; i++) {
      if (_players.length <= i) _players.add(_createPlayer());
      final player = _players[i];
      await player.setAudioContext(context);
      await player.setReleaseMode(i == 0 ? ReleaseMode.loop : ReleaseMode.stop);
    }
    _ready = true;
  }

  Future<void> _stopPlayers() async {
    _looping = false;
    // Wait for all stops even if one fails; callers must not start capture on error.
    await Future.wait(_players.map((player) => player.stop()));
  }

  Future<void> _syncMusic(int generation) async {
    if (_disposed || generation != _generation) return;
    if (!_active || !_music || !_settings.music || _settings.volume == 0) {
      if (_players.isNotEmpty) await _players.first.stop();
      _looping = false;
      return;
    }
    await _prepare(generation);
    if (_disposed || generation != _generation) return;
    if (_looping) {
      await _players.first.setVolume(_settings.volume / 100);
    } else {
      await _players.first.play(
        AssetSource('audio/ambient.wav'),
        volume: _settings.volume / 100,
        ctx: context,
      );
      _looping = true;
    }
  }

  @override
  Future<void> configure(PlayerPreferences preferences) {
    if (_disposed) return Future.value();
    if (_settings.volume == preferences.volume &&
        _settings.music == preferences.music &&
        _settings.soundEffects == preferences.soundEffects) {
      return Future.value();
    }
    _settings = preferences;
    final generation = ++_generation;
    return _enqueue(() async {
      await _stopPlayers();
      await _syncMusic(generation);
    });
  }

  @override
  Future<void> setScene({required bool active, required bool music}) {
    if (_disposed) return Future.value();
    if (!active) return _active ? stop() : _tail;
    if (_active && _music == music) return Future.value();
    _active = active;
    _music = music;
    final generation = _generation;
    return _enqueue(() => _syncMusic(generation));
  }

  @override
  Future<void> play(SoundCue cue) {
    if (_disposed ||
        !_active ||
        !_settings.soundEffects ||
        _settings.volume == 0) {
      return Future.value();
    }
    final generation = _generation;
    return _enqueue(() async {
      if (_disposed || !_active || generation != _generation) return;
      await _prepare(generation);
      if (_disposed || !_active || generation != _generation) return;
      final player = _players[1 + _nextEffect++ % 3];
      await player.stop();
      if (_disposed || !_active || generation != _generation) return;
      final name = cue == SoundCue.mechanismSuccess
          ? 'mechanism-success'
          : cue.name;
      await player.play(
        AssetSource('audio/$name.wav'),
        volume: _settings.volume / 100,
        ctx: context,
      );
    });
  }

  @override
  Future<void> stop() {
    _active = false;
    _music = false;
    ++_generation; // Invalidate queued/preparing plays synchronously.
    return _enqueue(_stopPlayers);
  }

  @override
  Future<void> dispose() {
    if (_disposed) return _tail;
    _disposed = true;
    _active = false;
    ++_generation;
    return _enqueue(() async {
      try {
        await _stopPlayers();
      } finally {
        await Future.wait(_players.map((player) => player.dispose()));
        _players.clear();
      }
    });
  }
}
