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
  }) : _ambienceFactory = ambienceFactory ?? AudioPlayer.new {
    session = SensorSession(
      device: device ?? MediaSensorDevice(experimentalEchoCancellation: true),
      origin: WorldInputOrigin.native,
      clockUs: clockUs,
      featuresFactory: (sources) =>
          CavernSoundFeatures(sources, motionSensitivity: motionSensitivity),
    )..addListener(_changed);
  }
  final bool author;
  final String soundEnvironment;
  final bool playbackWhenListening;
  late final SensorSession session;
  final AudioPlayer Function() _ambienceFactory;
  AudioPlayer? _ambience;
  String? _playingAsset;
  Future<void> _tail = Future.value();
  int _generation = 0;
  bool _closed = false;
  String? error;
  String? audioDiagnostic;
  bool audible = true;
  double volume = .25;
  int motionSensitivity = 100;
  String ambienceAsset = 'audio/ambient.wav';
  void _changed() {
    if (!_closed) notifyListeners();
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
    String? ambienceAssetOverride,
  }) {
    final generation = ++_generation;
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
        // Record's voice-processing engine shares AVAudioSession with playback.
        // Finish its teardown before applying another playback configuration.
        await session.stop();
        if (_closed || generation != _generation) return;
        if (audible && (!microphone || playbackWhenListening)) {
          final player = _ambience ??= _ambienceFactory();
          await player.setReleaseMode(ReleaseMode.loop);
          if (_closed || generation != _generation) return;
          if (_playingAsset != ambienceAsset ||
              player.state != PlayerState.playing) {
            await player.play(
              AssetSource(ambienceAsset),
              volume: volume.clamp(0, 1),
              ctx: AudioContext(
                iOS: AudioContextIOS(
                  // Keep the same route throughout the cave, including the
                  // river where capture is off. Switching to ambient after
                  // voice processing can fail while iOS releases that route.
                  category: microphone || caveAmbience
                      ? AVAudioSessionCategory.playAndRecord
                      : AVAudioSessionCategory.ambient,
                  options: microphone || caveAmbience
                      ? {
                          AVAudioSessionOptions.defaultToSpeaker,
                          AVAudioSessionOptions.allowBluetooth,
                        }
                      : {},
                ),
              ),
            );
            _playingAsset = ambienceAsset;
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
    _playingAsset = null;
    // Immediate cancellation invalidates native callbacks during an async start.
    final stopping = session.stop();
    final op = _tail.then((_) async {
      await stopping;
      await _ambience?.stop();
    });
    _tail = op.catchError((Object _) {});
    return op;
  }

  WorldInputFrame frame(int tick) =>
      author ? WorldInputFrame.empty : session.takeFrame(tick);

  Future<void> close() async {
    if (_closed) return;
    _closed = true;
    session.removeListener(_changed);
    await stop();
    await session.close();
    await _ambience?.dispose();
    super.dispose();
  }
}
