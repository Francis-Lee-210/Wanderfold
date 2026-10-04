import 'package:audioplayers/audioplayers.dart';

import '../../preferences/player_preferences.dart';
import 'game_audio.dart';
import 'background_music.dart';

/// The only platform backend. A fixed pool bounds overlapping feedback.
class AudioplayersGameAudio implements RegionalGameAudio, PerformanceGameAudio {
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
  int _generation = 0, _nextEffect = 0, _musicIndex = 0;
  String _ambience = 'audio/ambient.wav';
  String _playingMusicAsset = 'audio/ambient.wav';
  AudioPlayer? _performance;
  int _performanceGeneration = 0;

  static final context = AudioContext(
    iOS: AudioContextIOS(category: AVAudioSessionCategory.ambient),
    android: const AudioContextAndroid(
      isSpeakerphoneOn: false,
      stayAwake: false,
    ),
  );
  // Effects belong to the already-active game. Requesting permanent Android
  // focus for each pooled player pauses the music owner, which the native
  // backend does not resume when that short effect ends.
  static final _effectContext = context.copy(
    android: context.android.copy(audioFocus: AndroidAudioFocus.none),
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
      await player.setAudioContext(i == 0 ? context : _effectContext);
      await player.setReleaseMode(i == 0 ? ReleaseMode.loop : ReleaseMode.stop);
    }
    _ready = true;
  }

  Future<void> _stopPlayers() async {
    _looping = false;
    // Wait for all stops even if one fails; callers must not start capture on error.
    await Future.wait([
      for (final player in _players) player.stop(),
      if (_performance != null) _performance!.stop(),
    ]);
  }

  Future<void> _syncMusic(int generation) async {
    if (_disposed || generation != _generation) return;
    if (!_active || !_music || !_settings.music || _settings.volume == 0) {
      if (_players.isNotEmpty) await _players[_musicIndex].stop();
      _looping = false;
      return;
    }
    await _prepare(generation);
    if (_disposed || generation != _generation) return;
    if (_looping) {
      await _players[_musicIndex].setVolume(
        backgroundMusicVolume(_playingMusicAsset, _settings.volume),
      );
    } else {
      final asset = _ambience;
      await _players[_musicIndex].play(
        AssetSource(asset),
        volume: backgroundMusicVolume(asset, _settings.volume),
        ctx: context,
      );
      _playingMusicAsset = asset;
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
  Future<void> setAmbience(String asset) {
    if (_disposed || asset == _ambience) return Future.value();
    _ambience = asset;
    final generation = ++_generation;
    return _enqueue(() async {
      if (_disposed || generation != _generation) return;
      if (!_looping) {
        await _syncMusic(generation);
        return;
      }
      // Only regional journeys allocate a fifth player, for two-loop overlap.
      if (_players.length == 4) {
        final next = _createPlayer();
        _players.add(next);
        await next.setAudioContext(context);
        await next.setReleaseMode(ReleaseMode.loop);
      }
      if (_disposed || generation != _generation) return;
      final oldIndex = _musicIndex, nextIndex = _musicIndex == 0 ? 4 : 0;
      final oldVolume = backgroundMusicVolume(
        _playingMusicAsset,
        _settings.volume,
      );
      final nextVolume = backgroundMusicVolume(asset, _settings.volume);
      await _players[nextIndex].play(
        AssetSource(asset),
        volume: 0,
        ctx: context,
      );
      if (_disposed || generation != _generation) return;
      _musicIndex = nextIndex;
      _playingMusicAsset = asset;
      for (var frame = 1; frame <= 20; frame++) {
        if (_disposed || generation != _generation) return;
        await _players[nextIndex].setVolume(nextVolume * frame / 20);
        await _players[oldIndex].setVolume(oldVolume * (1 - frame / 20));
        await Future<void>.delayed(const Duration(milliseconds: 20));
      }
      await _players[oldIndex].stop();
    });
  }

  @override
  Future<void> play(SoundCue cue) => playAmbientCue(
    'audio/${cue == SoundCue.mechanismSuccess ? 'mechanism-success' : cue.name}.wav',
  );

  @override
  Future<void> playAmbientCue(String asset) {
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
      await player.play(
        AssetSource(asset),
        volume: _settings.volume / 100,
        ctx: _effectContext,
      );
    });
  }

  @override
  Future<void> playPerformance(String asset, {required Duration position}) {
    if (_disposed || !_active || !_settings.music || _settings.volume == 0) {
      return Future.value();
    }
    final generation = _generation, performance = ++_performanceGeneration;
    return _enqueue(() async {
      if (_disposed ||
          !_active ||
          generation != _generation ||
          performance != _performanceGeneration) {
        return;
      }
      await _prepare(generation);
      if (_disposed ||
          !_active ||
          generation != _generation ||
          performance != _performanceGeneration) {
        return;
      }
      final player = _performance ??= _createPlayer();
      // The scene loop remains the Android focus owner during an in-world
      // performance, so finishing the performance cannot leave it paused.
      await player.setAudioContext(_effectContext);
      await player.setReleaseMode(ReleaseMode.stop);
      await player.stop();
      if (_disposed ||
          !_active ||
          generation != _generation ||
          performance != _performanceGeneration) {
        return;
      }
      await player.play(
        AssetSource(asset),
        position: position,
        volume: backgroundMusicVolume(asset, _settings.volume),
        ctx: _effectContext,
      );
    });
  }

  @override
  Future<void> stopPerformance() {
    ++_performanceGeneration;
    return _enqueue(() async {
      await _performance?.stop();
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
        await _performance?.dispose();
        _performance = null;
      }
    });
  }
}
