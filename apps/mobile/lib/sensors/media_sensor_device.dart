import 'dart:async';
import 'dart:math' as math;

import 'dart:typed_data';

import 'package:flutter/foundation.dart'
    show TargetPlatform, defaultTargetPlatform, kIsWeb;
import 'package:flutter/widgets.dart';
import 'package:record/record.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import 'media_features.dart';

/// Foreground owner of motion and in-memory media capture. Permission requests
/// never start capture. Plugin callbacks lack acquisition timestamps: media uses
/// callback receipt time, conservatively backdated by clock-mapping uncertainty.
/// Gameplay must stop/restart media at station/respawn boundaries, not merely
/// clear the channel processor, because a platform can retain queued buffers.
class MediaSensorDevice with WidgetsBindingObserver implements SensorDevice {
  MediaSensorDevice({
    this.experimentalEchoCancellation = false,
    this.extractPitch = true,
    SensorDevice? native,
    AudioRecorder Function()? recorderFactory,
    int Function()? clockUs,
  }) : _native = native ?? NativeSensorDevice(),
       _recorderFactory = recorderFactory ?? AudioRecorder.new,
       _clock = clockUs ?? _clockFunction() {
    _nativeSubscription = _native.events.listen(
      (event) {
        final id = switch (event) {
          SensorReading r => r.session,
          SensorFault f => f.session,
          _ => 0,
        };
        if (!_closed && _session != 0 && id == _session) {
          if (event is SensorReading) _orientation = event.quarterTurns;
          _events.add(event);
        }
      },
      onError: (Object error) {
        if (!_closed) {
          _events.addError(error);
          unawaited(stop());
        }
      },
    );
    WidgetsBinding.instance.addObserver(this);
  }
  final SensorDevice _native;

  /// Opt-in P2 capture experiment; existing campaign capture remains unchanged.
  final bool experimentalEchoCancellation;
  final bool extractPitch;
  final AudioRecorder Function() _recorderFactory;
  final int Function() _clock;
  final _events = StreamController<Object>.broadcast(sync: true);
  late final StreamSubscription<Object> _nativeSubscription;
  AudioRecorder? _recorder;
  StreamSubscription<Uint8List>? _audioSubscription;
  StreamSubscription<RecordState>? _recordState;
  Future<void> _cleanup = Future.value();
  int _generation = 0, _session = 0, _offset = 0, _uncertainty = 0;
  bool _closed = false;

  @override
  Stream<Object> get events => _events.stream;
  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async => {
    ...await _native.probe(),
    SensorFamily.camera: const SensorCapability(
      SensorFamily.camera,
      SensorSupport.unimplemented,
      SensorPermission.notRequired,
      'Gameplay camera mechanisms are retired. QR scanning has its own capture.',
    ),
  };
  @override
  Future<void> requestAccess(SensorFamily family) =>
      family == SensorFamily.camera
      ? Future.error(UnsupportedError('Gameplay camera capture is retired'))
      : _native.requestAccess(family);
  @override
  Future<int> readClock() => _native.readClock();

  @override
  Future<void> start(Set<SensorFamily> families, int session) async {
    if (_closed) throw StateError('Media device is closed');
    if (families.contains(SensorFamily.camera)) {
      throw UnsupportedError('Gameplay camera capture is retired');
    }
    final stopping = stop();
    final generation = _generation;
    await stopping;
    if (!_current(generation)) return;
    final table = await probe();
    if (!_current(generation)) return;
    _session = session;
    await _native.start(families, session);
    if (!_current(generation)) return;
    final before = _clock();
    final boot = await _native.readClock();
    final after = _clock();
    if (!_current(generation)) return;
    if (after < before || after - before > 500000 || boot < 0) {
      await stop();
      throw StateError('Media receipt clock could not be mapped');
    }
    _offset = boot - (before + after) ~/ 2;
    _uncertainty = (after - before) ~/ 2;
    for (final family in [SensorFamily.microphone]) {
      if (!families.contains(family)) continue;
      final capability = table[family];
      if (capability?.support != SensorSupport.available ||
          capability?.permission != SensorPermission.granted) {
        _fault(
          family,
          'Grant access explicitly, then start this source.',
          denied:
              capability?.permission == SensorPermission.denied ||
              capability?.permission == SensorPermission.restricted,
        );
        continue;
      }
      await _startAudio(generation);
      if (!_current(generation)) return;
    }
  }

  bool _current(int generation) => !_closed && generation == _generation;
  int _receivedTime(int time) => math.max(0, time + _offset - _uncertainty);
  void _emit(SensorReadingKind kind, List<double> values, int receivedAt) {
    if (_closed || _session == 0) return;
    _events.add(
      SensorReading(
        session: _session,
        kind: kind,
        timestampUs: _receivedTime(receivedAt),
        values: values,
        // Audio features are independent of grip orientation.
        // Keep media separate from native orientation reset semantics.
        quarterTurns: _orientation,
      ),
    );
  }

  int _orientation = 0;

  void _fault(
    SensorFamily family,
    String reason, {
    bool denied = false,
    bool terminal = false,
  }) {
    if (!_closed && _session != 0) {
      _events.add(
        SensorFault(
          _session,
          family,
          reason,
          denied: denied,
          terminal: terminal,
        ),
      );
    }
  }

  Future<void> _startAudio(int generation) async {
    final recorder = _recorder = _recorderFactory();
    try {
      if (!await recorder.hasPermission(request: false)) {
        if (_current(generation)) {
          _fault(
            SensorFamily.microphone,
            'Microphone access was revoked.',
            denied: true,
          );
        }
        return;
      }
      if (!_current(generation)) return;
      final stream = await recorder.startStream(
        RecordConfig(
          encoder: AudioEncoder.pcm16bits,
          sampleRate: PcmFeatureExtractor.sampleRate,
          numChannels: 1,
          autoGain: false,
          echoCancel: experimentalEchoCancellation,
          noiseSuppress: experimentalEchoCancellation,
          streamBufferSize: 1600,
          // iOS otherwise suppresses jump/landing feedback while listening.
          // Keep every other platform's recording configuration unchanged.
          iosConfig: IosRecordConfig(
            allowHapticsAndSystemSoundsDuringRecording:
                !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS,
          ),
        ),
      );
      if (!_current(generation)) return;
      final pcm = PcmFeatureExtractor(extractPitch: extractPitch);
      var bytesReceived = 0;
      int? lastReceipt;
      _audioSubscription = stream.listen(
        (bytes) {
          if (!_current(generation)) return;
          final received = _clock();
          if (lastReceipt != null && received - lastReceipt! > 500000) {
            pcm.reset();
            bytesReceived = 0;
          }
          lastReceipt = received;
          bytesReceived += bytes.length;
          try {
            for (final f in pcm.pushPcm16(bytes)) {
              final time =
                  received -
                  ((bytesReceived ~/ 2 - f.endSample) *
                      1000000 ~/
                      PcmFeatureExtractor.sampleRate);
              _emit(SensorReadingKind.audioFeatures, [
                f.rms,
                f.clippedFraction,
                f.pitchHz,
                f.pitchConfidence,
              ], time);
            }
          } catch (_) {
            _fault(
              SensorFamily.microphone,
              'Audio buffer exceeded the supported format or processing budget. Restart to retry.',
              terminal: true,
            );
            unawaited(stop());
          }
        },
        onError: (Object error) {
          if (_current(generation)) {
            _fault(
              SensorFamily.microphone,
              'Microphone stream interrupted. Start again when ready.',
              terminal: true,
            );
            unawaited(stop());
          }
        },
        onDone: () {
          if (_current(generation)) {
            _fault(
              SensorFamily.microphone,
              'Microphone stream ended. Start again when ready.',
              terminal: true,
            );
            unawaited(stop());
          }
        },
      );
      _recordState = recorder.onStateChanged().listen(
        (state) {
          if (_current(generation) && state != RecordState.record) {
            _fault(
              SensorFamily.microphone,
              'Audio route or capture interrupted. Start again when ready.',
              terminal: true,
            );
            unawaited(stop());
          }
        },
        onError: (Object error) {
          if (_current(generation)) {
            _fault(
              SensorFamily.microphone,
              'Audio state stream interrupted. Restart to retry.',
              terminal: true,
            );
            unawaited(stop());
          }
        },
      );
    } catch (_) {
      if (_current(generation)) {
        _fault(
          SensorFamily.microphone,
          'Microphone could not start. Check access or use equivalent input.',
        );
        _recorder = null;
        await recorder.dispose();
      }
    }
  }

  @override
  Future<void> stop() {
    ++_generation;
    _session = 0;
    _orientation = 0;
    final recorder = _recorder;
    final audio = _audioSubscription, state = _recordState;
    _recorder = null;
    _audioSubscription = null;
    _recordState = null;
    final cleanup = Future.wait<void>([
      _cleanup,
      Future<void>.sync(_native.stop),
      if (audio != null) audio.cancel(),
      if (state != null) state.cancel(),
      if (recorder != null) Future<void>.sync(recorder.dispose),
    ]).then((_) {});
    _cleanup = cleanup.catchError((Object _) {});
    return cleanup;
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) {
      _fault(
        SensorFamily.microphone,
        'App inactive. Start explicitly to collect again.',
        terminal: true,
      );
      unawaited(stop());
    }
  }

  @override
  Future<void> dispose() async {
    if (_closed) return;
    _closed = true;
    WidgetsBinding.instance.removeObserver(this);
    try {
      await Future.wait<void>([
        stop(),
        _nativeSubscription.cancel(),
        _native.dispose(),
      ]);
    } finally {
      await _events.close();
    }
  }
}

int Function() _clockFunction() {
  final watch = Stopwatch()..start();
  return () => watch.elapsedMicroseconds;
}
