import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../input/world_input_frame.dart';
import '../../levels/component_catalogue.dart';
import '../../sensors/media_sensor_device.dart';
import '../../sensors/sensor_session.dart';
import '../../sensors/sensor_signal.dart';
import 'cavern_sound_features.dart';
import '../audio/feedback_sound_guard.dart';

/// Stage-owned multi-source capture. Cinematic changes can stop sensors while
/// preserving one uninterrupted water loop.
class CavernCapture extends ChangeNotifier {
  CavernCapture({
    SensorDevice? device,
    this.author = false,
    this.soundEnvironment = 'the cave',
    this.playbackWhenListening = true,
    int Function()? clockUs,
    AudioPlayer Function()? ambienceFactory,
    AudioPlayer Function()? feedbackFactory,
  }) : _ambienceFactory = ambienceFactory ?? AudioPlayer.new,
       _feedbackFactory = feedbackFactory ?? AudioPlayer.new {
    session = SensorSession(
      // Gameplay uses an energy envelope, not voice-chat processing: platform
      // speech suppression can remove claps and iOS voice processing ducks
      // our separately played music. Calibrate against the audible background.
      device: device ?? MediaSensorDevice(extractPitch: false),
      origin: WorldInputOrigin.native,
      clockUs: clockUs,
      featuresFactory: (sources) => _features = CavernSoundFeatures(
        sources,
        calibratePlayback: _calibrationPlayback,
        motionSensitivity: motionSensitivity,
        asynchronousDependencies:
            !kIsWeb && defaultTargetPlatform == TargetPlatform.android,
      ),
    )..addListener(_changed);
  }
  final bool author;
  final String soundEnvironment;
  final bool playbackWhenListening;
  late final SensorSession session;
  final AudioPlayer Function() _ambienceFactory;
  final AudioPlayer Function() _feedbackFactory;
  AudioPlayer? _ambience;
  AudioPlayer? _feedback;
  CavernSoundFeatures? _features;
  bool _calibrationPlayback = false, _checkpointPending = false;
  double _ambienceGain = 1;
  int _playbackEpoch = 0;
  int? _restoreRevision;
  Timer? _fadeTimer;
  Completer<void>? _fadeWaiter;
  void _cancelPlaybackRamp() {
    ++_playbackEpoch;
    _fadeTimer?.cancel();
    _fadeTimer = null;
    final waiter = _fadeWaiter;
    _fadeWaiter = null;
    if (waiter != null && !waiter.isCompleted) waiter.complete();
  }

  double get _backgroundGain => (backgroundVolume ?? volume).clamp(0, 1);
  bool _checkpointReady = false;
  final _feedbackGuard = FeedbackSoundGuard();
  bool feedbackEnabled = true;
  void guardSound([int ticks = 30]) => _feedbackGuard.suppress(ticks);
  String? _playingAsset;
  Future<void> _tail = Future.value();
  int _generation = 0;
  bool _closed = false;
  String? error;
  String? audioDiagnostic;
  bool audible = true;
  double volume = .25;
  // Separate background calibration from checkpoint/effect output.
  double? backgroundVolume;
  int motionSensitivity = 100;
  String ambienceAsset = 'audio/ambient.wav';
  void _changed() {
    if (_closed) return;
    _syncCalibrationPlayback();
    if (_checkpointPending && session.running && !calibratingSound) {
      _checkpointPending = false;
      unawaited(checkpointMusic());
    }
    notifyListeners();
  }

  void _syncCalibrationPlayback() {
    final sound = _features?.sound;
    final player = _ambience;
    if (!_calibrationPlayback ||
        !session.running ||
        sound == null ||
        player == null) {
      return;
    }
    final generation = _generation;
    final revision = sound.revision;
    if (sound.needsQuietPlayback &&
        (_ambienceGain != .25 || _restoreRevision != null)) {
      _cancelPlaybackRamp();
      final epoch = _playbackEpoch;
      _restoreRevision = null;
      _ambienceGain = .25;
      final op = _tail.then((_) async {
        if (_closed || generation != _generation || epoch != _playbackEpoch) {
          return;
        }
        await player.setVolume(_backgroundGain * .25);
      });
      _tail = op.catchError((Object e) {
        if (!_closed && generation == _generation) audioDiagnostic = '$e';
      });
    } else if (sound.awaitingPlayback && _restoreRevision != revision) {
      final epoch = ++_playbackEpoch;
      _restoreRevision = revision;
      bool current() =>
          !_closed &&
          generation == _generation &&
          epoch == _playbackEpoch &&
          sound.revision == revision;
      final op = _tail.then((_) async {
        for (var step = 1; step <= 5; step++) {
          if (!current()) return;
          final waiter = _fadeWaiter = Completer<void>();
          _fadeTimer = Timer(const Duration(milliseconds: 80), waiter.complete);
          await waiter.future;
          if (!current()) return;
          _ambienceGain = .25 + .75 * step / 5;
          await player.setVolume(_backgroundGain * _ambienceGain);
        }
        if (current()) sound.playbackRestored();
      });
      _tail = op.catchError((Object e) {
        if (!current()) return;
        audioDiagnostic = '$e';
        error = 'Music could not resume. Tap Continue to retry.';
        notifyListeners();
      });
    }
  }

  String get status =>
      error ??
      (author ? 'AUTHOR INPUT · not hardware evidence' : session.message);

  bool get calibratingSound {
    if (author) return false;
    final s = session.signal(ChannelSource.audioPulse);
    return s.state == SensorSignalState.calibrating ||
        s.calibrationPhase == SensorCalibrationPhase.audioNoiseFloor;
  }

  String? get soundPreparationHint {
    if (author) return null;
    final s = session.signal(ChannelSource.audioPulse);
    if (calibratingSound) {
      if (_features?.sound.preparingPlayback ?? false) {
        return s.state == SensorSignalState.degraded
            ? s.reason
            : 'Stay quiet while music returns.';
      }
      if (s.state == SensorSignalState.degraded) {
        return 'Stay quiet for 2 s. ${s.reason}';
      }
      final seconds = ((s.calibrationRemainingMs ?? 2000) / 1000).ceil().clamp(
        1,
        2,
      );
      return 'Stay quiet for $seconds s. Listening to $soundEnvironment.';
    }
    return s.state == SensorSignalState.degraded ? s.reason : null;
  }

  Future<void> permission(SensorFamily family) async {
    await stop();
    if (!_closed && !author) await session.requestAccess(family);
  }

  Future<void> start({
    required bool microphone,
    required bool tilt,
    bool verticalTilt = false,
    bool caveAmbience = false,
    bool heading = false,
    bool rotation = false,
    bool preserveRecordingRoute = false,
    String? ambienceAssetOverride,
    String? checkpointSound,
  }) {
    final generation = ++_generation;
    _cancelPlaybackRamp();
    _calibrationPlayback = false;
    _checkpointPending = false;
    _restoreRevision = null;
    final recordingPlayback =
        microphone || caveAmbience || preserveRecordingRoute;
    final op = _tail.then((_) async {
      if (_closed || generation != _generation) return;
      error = null;
      audioDiagnostic = null;
      ambienceAsset =
          ambienceAssetOverride ??
          (caveAmbience
              ? 'audio/glowworm-cave-water.wav'
              : 'audio/ambient.wav');
      try {
        // Capture shares AVAudioSession with playback. Finish its teardown
        // before applying another playback configuration.
        await session.stop();
        if (_closed || generation != _generation) return;
        _calibrationPlayback =
            !author &&
            microphone &&
            audible &&
            playbackWhenListening &&
            _backgroundGain > 0;
        _ambienceGain = _calibrationPlayback ? .25 : 1;
        _feedbackGuard.reset();
        _checkpointReady = false;
        if (checkpointSound != null && feedbackEnabled && volume > 0) {
          try {
            final player = _feedback ??= _feedbackFactory();
            await player.stop();
            await player.setAudioContext(
              AudioContext(
                // The recorder owns Android focus while listening. A short
                // checkpoint cue must not pause capture or the background loop.
                android: const AudioContextAndroid(
                  audioFocus: AndroidAudioFocus.none,
                ),
                iOS: AudioContextIOS(
                  category: recordingPlayback
                      ? AVAudioSessionCategory.playAndRecord
                      : AVAudioSessionCategory.ambient,
                  options: recordingPlayback
                      ? {
                          AVAudioSessionOptions.defaultToSpeaker,
                          AVAudioSessionOptions.allowBluetooth,
                        }
                      : {},
                ),
              ),
            );
            await player.setReleaseMode(ReleaseMode.stop);
            await player.setVolume(volume.clamp(0, 1));
            await player.setSource(AssetSource(checkpointSound));
            _checkpointReady = generation == _generation && !_closed;
          } catch (_) {
            /* Optional checkpoint music cannot block capture. */
          }
        }
        if (_closed || generation != _generation) return;
        if (audible && (!microphone || playbackWhenListening)) {
          final player = _ambience ??= _ambienceFactory();
          await player.setReleaseMode(ReleaseMode.loop);
          if (_closed || generation != _generation) return;
          if (_playingAsset != ambienceAsset ||
              player.state != PlayerState.playing) {
            await player.play(
              AssetSource(ambienceAsset),
              volume: _backgroundGain * _ambienceGain,
              ctx: AudioContext(
                // Keep the loop on one mixing route through microphone starts,
                // detours and respawns. Focus changes between two players in
                // this process otherwise permanently pause one another.
                android: const AudioContextAndroid(
                  audioFocus: AndroidAudioFocus.none,
                ),
                iOS: AudioContextIOS(
                  // Keep one recording-compatible speaker route through the
                  // cave and mountain, including rests without microphone input.
                  category: recordingPlayback
                      ? AVAudioSessionCategory.playAndRecord
                      : AVAudioSessionCategory.ambient,
                  options: recordingPlayback
                      ? {
                          AVAudioSessionOptions.defaultToSpeaker,
                          AVAudioSessionOptions.allowBluetooth,
                        }
                      : {},
                ),
              ),
            );
            _playingAsset = ambienceAsset;
          } else {
            await player.setVolume(_backgroundGain * _ambienceGain);
          }
          if (_closed || generation != _generation) {
            _playingAsset = null;
            await player.stop();
          }
        }
        if (!audible || (microphone && !playbackWhenListening)) {
          await _ambience?.stop();
          _playingAsset = null;
        }
        if (_closed || generation != _generation) return;
        if (!author && (tilt || verticalTilt || microphone)) {
          await session.start([
            if (tilt) ChannelSource.tiltX,
            if (verticalTilt) ChannelSource.tiltY,
            if (heading) ChannelSource.heading,
            if (rotation) ChannelSource.relativeRotation,
            if (microphone) ChannelSource.audioPulse,
            if (microphone) ChannelSource.audioLevel,
          ]);
        }
        if (_closed || generation != _generation) return;
        if (!author && (microphone || tilt || verticalTilt)) {
          final problem = blockedReason(
            microphone: microphone,
            tilt: tilt,
            verticalTilt: verticalTilt,
          );
          if (!session.running || problem != null) {
            error = problem ?? session.message;
            await session.stop();
            await _ambience?.stop();
            return;
          }
        }
      } catch (e) {
        audioDiagnostic = e.toString();
        error = 'Audio could not start. Tap Continue to retry.';
        await session.stop();
        await _ambience?.stop();
      }
      _changed();
    });
    _tail = op.catchError((Object _) {});
    return op;
  }

  String? blockedReason({
    required bool microphone,
    required bool tilt,
    bool verticalTilt = false,
  }) {
    for (final source in [
      if (tilt) ChannelSource.tiltX,
      if (verticalTilt) ChannelSource.tiltY,
      if (microphone) ChannelSource.audioPulse,
    ]) {
      final signal = session.signal(source);
      if (![
        SensorSignalState.ready,
        SensorSignalState.calibrating,
        SensorSignalState.degraded,
      ].contains(signal.state)) {
        return '${source.name}: ${signal.reason}';
      }
    }
    return null;
  }

  Future<void> stop() {
    ++_generation;
    _cancelPlaybackRamp();
    _calibrationPlayback = false;
    _checkpointPending = false;
    _restoreRevision = null;
    _playingAsset = null;
    _feedbackGuard.reset();
    // Immediate cancellation invalidates native callbacks during an async start.
    final stopping = session.stop();
    final op = _tail.then((_) async {
      await stopping;
      await _ambience?.stop();
      await _feedback?.stop();
    });
    _tail = op.catchError((Object _) {});
    return op;
  }

  Future<void> checkpointMusic() {
    if (_closed || !_checkpointReady || !feedbackEnabled || volume <= 0) {
      return Future.value();
    }
    if (calibratingSound) {
      _checkpointPending = true;
      return Future.value();
    }
    final generation = _generation;
    final op = _tail.then((_) async {
      if (_closed || generation != _generation || _feedback == null) return;
      // Same preloaded recording route: no global context switch or mic restart.
      guardSound(240); // 1.65 s melody plus acoustic/queued-buffer tail.
      await _feedback!.seek(Duration.zero);
      if (!_closed && generation == _generation) await _feedback!.resume();
    });
    _tail = op.catchError((Object _) {});
    return _tail;
  }

  WorldInputFrame frame(int tick) => author
      ? WorldInputFrame.empty
      : _feedbackGuard.filter(session.takeFrame(tick));

  Future<void> close() async {
    if (_closed) return;
    _closed = true;
    session.removeListener(_changed);
    await stop();
    await session.close();
    await _ambience?.dispose();
    await _feedback?.dispose();
    super.dispose();
  }
}
