import 'package:audioplayers/audioplayers.dart';

/// Optional melodic answer to a successful echo; capture remains running.
abstract interface class EchoChime {
  Future<void> prepare(double volume);
  Future<void> ring();
  Future<void> stop();
  Future<void> dispose();
}

/// Preloads before capture starts, then only seeks/resumes the same player.
/// Never changes the global audio context or restarts the microphone at a stone.
class NativeEchoChime implements EchoChime {
  NativeEchoChime({AudioPlayer Function()? createPlayer})
    : _createPlayer = createPlayer ?? AudioPlayer.new;
  final AudioPlayer Function() _createPlayer;
  AudioPlayer? _player;
  Future<void> _tail = Future.value();
  int _generation = 0;
  bool _enabled = false, _disposed = false;
  Future<void> _enqueue(Future<void> Function() work) {
    final task = _tail.then((_) => work());
    _tail = task.catchError((Object _) {});
    return _tail; // Optional output failure must never block microphone teardown.
  }

  @override
  Future<void> prepare(double volume) {
    final generation = ++_generation;
    _enabled = volume > 0 && !_disposed;
    return _enqueue(() async {
      if (!_enabled || generation != _generation) {
        await _player?.stop();
        return;
      }
      final player = _player ??= _createPlayer();
      await player.setAudioContext(
        AudioContext(
          android: const AudioContextAndroid(
            audioFocus: AndroidAudioFocus.none,
          ),
          iOS: AudioContextIOS(
            category: AVAudioSessionCategory.playAndRecord,
            options: {
              AVAudioSessionOptions.defaultToSpeaker,
              AVAudioSessionOptions.allowBluetooth,
            },
          ),
        ),
      );
      await player.setReleaseMode(ReleaseMode.stop);
      await player.setVolume(volume.clamp(0, 1));
      await player.setSource(AssetSource('audio/round-door-echo-song.wav'));
      if (!_enabled || generation != _generation) await player.stop();
    });
  }

  @override
  Future<void> ring() {
    final generation = _generation;
    return _enqueue(() async {
      final player = _player;
      if (!_enabled ||
          _disposed ||
          player == null ||
          generation != _generation) {
        return;
      }
      await player.seek(Duration.zero);
      if (!_enabled || _disposed || generation != _generation) return;
      await player.resume();
    });
  }

  @override
  Future<void> stop() {
    _enabled = false;
    ++_generation;
    return _enqueue(() async {
      await _player?.stop();
    });
  }

  @override
  Future<void> dispose() async {
    _disposed = true;
    await stop();
    try {
      await _player?.dispose();
    } catch (_) {
      // Audio output is optional; the capture lifecycle still must close.
    } finally {
      _player = null;
    }
  }
}
