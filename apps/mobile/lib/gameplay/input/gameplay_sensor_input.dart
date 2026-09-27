import 'dart:async';

import 'package:camera/camera.dart';
import 'package:flutter/foundation.dart';

import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../../levels/component_catalogue.dart';
import '../../sensors/media_sensor_device.dart';
import '../../sensors/sensor_features.dart';
import '../../sensors/sensor_session.dart';
import 'world_input_frame.dart';

/// Foreground sensor ownership for one selected eligible mechanism.
/// A caller supplies the currently boarded transport or marked-shore target.
/// Leaving that target or pausing invalidates input synchronously, including an
/// unfinished permission/start request. Physics only receives processed frames.
class GameplaySensorInput {
  GameplaySensorInput({SensorDevice Function()? device, this.clockUs})
    : _device = device ?? MediaSensorDevice.new;
  final SensorDevice Function() _device;
  final int Function()? clockUs;
  SensorSession? _session;
  String? targetId;
  ChannelSource? source;
  bool busy = false;
  String? _failure;
  SensorSignalState? _blockedState;
  bool _captureOwned = false;
  int _generation = 0;
  Future<void> _closing = Future.value();

  static bool supports(ChannelSource channel) =>
      familiesFor([channel]).isNotEmpty;

  bool get selected => targetId != null;
  bool get failed => _failure != null;
  bool get running => _session?.running ?? false;

  /// Read-only presentation of the camera already owned by this session.
  ValueListenable<CameraController?>? get cameraPreview =>
      switch (_session?.device) {
        MediaSensorDevice device => device.preview,
        _ => null,
      };
  SensorSignal? get signal => source == null ? null : _session?.signal(source!);
  SensorSignalState get signalState =>
      _blockedState ?? signal?.state ?? SensorSignalState.idle;
  bool get permissionRequired =>
      signalState == SensorSignalState.permissionRequired;
  bool get denied => signalState == SensorSignalState.denied;
  bool get unsupported => signalState == SensorSignalState.unsupported;
  static bool isMicrophone(ChannelSource? channel) => const {
    ChannelSource.audioLevel,
    ChannelSource.audioPulse,
    ChannelSource.pitch,
  }.contains(channel);
  // Merely checking permission must not silence game audio. Ownership starts
  // before beforeCapture and ends only when the capture has fully closed.
  bool get usesMicrophone => isMicrophone(source) && _captureOwned;
  String get inputName => switch (source) {
    ChannelSource.heading => 'Phone compass',
    ChannelSource.relativeRotation => 'Phone rotation',
    ChannelSource.stability => 'Phone balance',
    ChannelSource.motionPulse => 'Phone movement',
    ChannelSource.audioLevel ||
    ChannelSource.audioPulse ||
    ChannelSource.pitch => 'Microphone',
    ChannelSource.cameraHue || ChannelSource.cameraLuminance => 'Camera',
    ChannelSource.proximityRelease => 'Proximity sensor',
    ChannelSource.ambientLux => 'Ambient light',
    ChannelSource.pressure => 'Air pressure',
    ChannelSource.regionSeed => 'Device region',
    _ => 'Phone tilt',
  };
  String get status {
    if (_failure != null) return _failure!;
    if (busy) return 'Starting ${inputName.toLowerCase()}…';
    return switch (signalState) {
      SensorSignalState.ready => '$inputName active',
      SensorSignalState.permissionRequired =>
        'Tap to allow ${inputName.toLowerCase()}',
      SensorSignalState.denied => '$inputName access is disabled in Settings',
      SensorSignalState.unsupported =>
        '$inputName is unavailable on this device',
      SensorSignalState.interrupted => '$inputName interrupted — tap to retry',
      SensorSignalState.stale =>
        'No fresh ${inputName.toLowerCase()} input — tap to retry',
      SensorSignalState.idle => '$inputName stopped',
      SensorSignalState.calibrating => switch (source) {
        ChannelSource.audioLevel ||
        ChannelSource.audioPulse ||
        ChannelSource.pitch =>
          signal?.reason.isNotEmpty == true
              ? signal!.reason
              : 'Stay quiet briefly to calibrate the microphone',
        ChannelSource.cameraHue => 'Aim the camera at a bright colour',
        ChannelSource.cameraLuminance =>
          'Aim at a lit surface briefly to calibrate',
        ChannelSource.proximityRelease => 'Cover and uncover the phone sensor',
        ChannelSource.ambientLux => 'Waiting for ambient light',
        ChannelSource.pressure => 'Sampling the surrounding air pressure',
        ChannelSource.regionSeed => 'Reading the device region',
        _ => 'Hold your normal playing pose briefly to centre',
      },
      SensorSignalState.degraded => switch (source) {
        ChannelSource.heading =>
          'Move away from magnets; hold the screen at a gentle angle',
        ChannelSource.cameraHue => 'Aim at one bright, saturated colour',
        ChannelSource.cameraLuminance => 'Aim the camera at a lit surface',
        ChannelSource.audioLevel ||
        ChannelSource.audioPulse => 'Try a clear sound in a quieter place',
        ChannelSource.pitch => 'Hum a steady comfortable note',
        _ => 'Waiting for a clear ${inputName.toLowerCase()} reading',
      },
    };
  }

  Future<void> start(
    String id,
    ChannelSource channel, {
    int sensitivity = 100,
    double rotationRangeDegrees = 25,
    bool requestAccess = true,
    Future<void> Function()? beforeCapture,
  }) async {
    if (!supports(channel)) {
      throw ArgumentError('Unsupported live gameplay sensor channel');
    }
    final closing = stop();
    final generation = _generation;
    targetId = id;
    source = channel;
    busy = true;
    await closing;
    if (generation != _generation) return;
    try {
      final session = SensorSession(
        device: _device(),
        origin: WorldInputOrigin.native,
        motionSensitivity: sensitivity,
        rotationRangeDegrees: rotationRangeDegrees,
        clockUs: clockUs,
      );
      _session = session;
      await session.probe();
      if (generation != _generation) return;
      for (final family in familiesFor([channel])) {
        final capability = session.capabilities[family];
        if (capability == null) {
          await _endWithState(
            SensorSignalState.interrupted,
            failure: 'Could not check ${inputName.toLowerCase()} availability',
          );
          return;
        }
        if (capability.support == SensorSupport.unavailable ||
            capability.support == SensorSupport.unimplemented) {
          await _endWithState(SensorSignalState.unsupported);
          return;
        }
        if (capability.permission == SensorPermission.denied ||
            capability.permission == SensorPermission.restricted) {
          await _endWithState(SensorSignalState.denied);
          return;
        }
        if (capability.permission == SensorPermission.required) {
          if (!requestAccess) {
            await _endWithState(SensorSignalState.permissionRequired);
            return;
          }
          // iOS barometer access is requested by its start API, so only an
          // explicit start may pass this point while that grant is undecided.
          if (family == SensorFamily.barometer) continue;
          await session.requestAccess(family);
          if (generation != _generation) return;
          final permission = session.capabilities[family]?.permission;
          if (permission == SensorPermission.required) {
            await _endWithState(SensorSignalState.permissionRequired);
            return;
          }
          if (permission != SensorPermission.granted &&
              permission != SensorPermission.notRequired) {
            await _endWithState(SensorSignalState.denied);
            return;
          }
        }
      }
      _captureOwned = true;
      await beforeCapture?.call();
      if (generation != _generation) return;
      await session.start([channel]);
      if (generation == _generation) {
        busy = false;
        if (!session.running) {
          final state = signalState;
          await _endWithState(
            state == SensorSignalState.idle
                ? SensorSignalState.interrupted
                : state,
            failure: '$inputName could not start — tap to retry',
          );
        }
      }
    } catch (_) {
      if (generation != _generation) return;
      await _endWithState(
        SensorSignalState.interrupted,
        failure: '$inputName could not start — tap to retry',
      );
    }
  }

  Future<void> _endWithState(SensorSignalState state, {String? failure}) async {
    final generation = _generation;
    _blockedState = state;
    _failure = failure;
    busy = false;
    await _releaseSession();
    if (generation == _generation) _captureOwned = false;
    // Keep the attempted target selected until it leaves or explicitly retries.
    // An automatic zone update must not repeat a denied or failed acquisition.
  }

  WorldInputFrame takeFrame(
    int tick,
    String? eligibleTargetId,
    WorldInputFrame equivalent,
  ) {
    if (targetId != null && targetId != eligibleTargetId) unawaited(stop());
    final channel = source;
    if (channel == null) {
      return _gameplayFrame(tick, equivalent.samples, equivalent.targets);
    }
    // Native owns this channel exclusively while selected. A stale native
    // reading must stop driving the mechanism, never revive an old held slider.
    final native = _session?.takeFrame(tick) ?? WorldInputFrame.empty;
    return _gameplayFrame(
      tick,
      {
        for (final entry in equivalent.samples.entries)
          if (entry.key != channel) entry.key: entry.value,
        ...native.samples,
      },
      {
        for (final entry in equivalent.targets.entries)
          if (entry.key != channel) entry.key: entry.value,
        if (native.samples.containsKey(channel)) channel: targetId!,
      },
    );
  }

  WorldInputFrame _gameplayFrame(
    int tick,
    Map<ChannelSource, WorldSample> samples,
    Map<ChannelSource, String> targets,
  ) => WorldInputFrame({
    for (final entry in samples.entries)
      entry.key:
          ComponentCatalogue.standard.channels[entry.key]!['signal'] == 'pulse'
          // One pulse can be delivered per tick. Using the game clock keeps
          // sequence identity monotonic across capture and input-source changes.
          ? WorldSample(
              value: entry.value.value,
              tick: entry.value.tick,
              sequence: tick,
              origin: entry.value.origin,
              quality: entry.value.quality,
              confidence: entry.value.confidence,
              saturation: entry.value.saturation,
              readiness: entry.value.readiness,
            )
          : entry.value,
  }, targets: targets);

  Future<void> stop() {
    ++_generation;
    targetId = null;
    source = null;
    busy = false;
    _failure = null;
    _blockedState = null;
    _captureOwned = false;
    return _releaseSession();
  }

  Future<void> _releaseSession() {
    final session = _session;
    _session = null;
    if (session != null) {
      final release = session.close();
      _closing = Future.wait([_closing, release])
          .then((_) {})
          .catchError((Object _) {
            // The old owner was invalidated synchronously. A platform cleanup
            // failure must not poison every future attempt with a fresh device.
          });
    }
    return _closing;
  }
}
