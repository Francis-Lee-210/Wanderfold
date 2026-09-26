import 'dart:math' as math;

import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../levels/component_catalogue.dart';
import 'sensor_signal.dart';

/// Pure, session-local calibration of derived media features. It stores scalar
/// windows only; it has no permission, recorder, camera, file or network access.
class MediaChannelProcessor {
  // Reject rapid duplicate onsets while allowing the catalogue's shortest
  // 200 ms rhythm interval (including its minimum 50 ms timing tolerance).
  static const _audioPulseCooldownUs = 150000;

  final _noise = <({int time, double value})>[];
  final _light = <({int time, double value})>[];
  final _hum = <({int time, double value})>[];
  int? _lastAudio, _lastCamera;
  int _lastPulse = -1000000;
  double? _noiseFloor, _pitchReference, _lightReference;
  bool _armed = false;

  void reset() {
    _resetAudio();
    _light.clear();
    _lightReference = null;
    _lastCamera = null;
  }

  void _resetAudio() {
    _noise.clear();
    _hum.clear();
    _noiseFloor = null;
    _pitchReference = null;
    _lastAudio = null;
    _armed = false;
    _lastPulse = -1000000;
  }

  List<SensorSignal> ingest(SensorReading reading) => switch (reading.kind) {
    SensorReadingKind.audioFeatures => _audio(reading),
    SensorReadingKind.cameraFeatures => _camera(reading),
    _ => const [],
  };

  List<SensorSignal> _audio(SensorReading r) {
    if (_lastAudio != null && r.timestampUs <= _lastAudio!) return const [];
    if (_lastAudio != null && r.timestampUs - _lastAudio! > 500000) {
      _resetAudio();
    }
    _lastAudio = r.timestampUs;
    final rms = r.values[0],
        clipped = r.values[1],
        pitch = r.values[2],
        confidence = r.values[3];
    List<SensorSignal> waiting(
      SensorSignalState state,
      String reason, {
      SensorSignalIssue? issue,
      int? remainingMs,
    }) => [
      for (final source in [
        ChannelSource.audioLevel,
        ChannelSource.audioPulse,
        ChannelSource.pitch,
      ])
        SensorSignal(
          source,
          0,
          r.timestampUs,
          quality: 0,
          state: state,
          reason: reason,
          issue: issue,
          calibrationPhase: state == SensorSignalState.calibrating
              ? SensorCalibrationPhase.audioNoiseFloor
              : null,
          calibrationRemainingMs: remainingMs,
        ),
    ];
    if (r.quality < 500 || rms < 1 / 32768 || clipped >= 0.02) {
      _resetAudio();
      _lastAudio = r.timestampUs;
      return waiting(
        SensorSignalState.degraded,
        'Audio is missing, constant or clipped. Check access and recenter in a quiet place.',
        issue: clipped >= 0.02
            ? SensorSignalIssue.audioClipped
            : SensorSignalIssue.audioMissing,
      );
    }
    if (_noiseFloor == null) {
      // Quiet calibration must not count a noisy window towards its countdown.
      if (rms > 0.1) {
        _noise.clear();
        return waiting(
          SensorSignalState.degraded,
          'Background audio is too loud. Move somewhere quieter.',
          issue: SensorSignalIssue.audioTooNoisy,
        );
      }
      _noise.add((time: r.timestampUs, value: rms));
      if (_noise.length > 64) _noise.removeAt(0);
      final remainingUs = 2000000 - (r.timestampUs - _noise.first.time);
      if (_noise.length < 30 || remainingUs > 0) {
        return waiting(
          SensorSignalState.calibrating,
          'Stay quiet for two seconds to measure the local noise floor.',
          remainingMs: remainingUs > 0 ? (remainingUs / 1000).ceil() : null,
        );
      }
      final sorted = _noise.map((v) => v.value).toList()..sort();
      final floor = sorted[sorted.length ~/ 2];
      _noiseFloor = math.max(floor, 0.0001);
      _noise.clear();
      _armed = true;
    }
    final db = 20 * math.log(rms / _noiseFloor!) / math.ln10;
    if (db <= 6) _armed = true;
    final onset = _armed && db >= 12;
    final pulse = onset && r.timestampUs - _lastPulse >= _audioPulseCooldownUs;
    // Consume even a suppressed onset. A held sound must return below the
    // rearm threshold before it can become another beat after the cooldown.
    if (onset) _armed = false;
    if (pulse) {
      _lastPulse = r.timestampUs;
    }
    final result = [
      SensorSignal(
        ChannelSource.audioLevel,
        (db / 24 * 1000).round().clamp(0, 1000),
        r.timestampUs,
        quality: r.quality,
      ),
      SensorSignal(
        ChannelSource.audioPulse,
        pulse ? 1 : 0,
        r.timestampUs,
        quality: r.quality,
      ),
    ];
    final validPitch =
        pitch >= 70 && pitch <= 700 && confidence >= 0.85 && db >= 6;
    if (!validPitch) {
      _hum.clear();
      result.add(
        SensorSignal(
          ChannelSource.pitch,
          0,
          r.timestampUs,
          quality: 0,
          confidence: (confidence * 1000).round(),
          state: SensorSignalState.degraded,
          reason: 'Hum a steady comfortable note above the background noise.',
          issue: SensorSignalIssue.pitchUnclear,
        ),
      );
      return result;
    }
    if (_pitchReference == null) {
      if (_hum.isNotEmpty && (pitch / _hum.first.value - 1).abs() > 0.04) {
        _hum.clear();
      }
      _hum.add((time: r.timestampUs, value: pitch));
      if (_hum.length > 32) _hum.removeAt(0);
      if (_hum.length >= 8 && r.timestampUs - _hum.first.time >= 500000) {
        _pitchReference =
            _hum.map((v) => v.value).reduce((a, b) => a + b) / _hum.length;
        _hum.clear();
      }
    }
    result.add(
      SensorSignal(
        ChannelSource.pitch,
        _pitchReference == null
            ? 0
            : (500 + 500 * math.log(pitch / _pitchReference!) / math.ln2)
                  .round()
                  .clamp(0, 1000),
        r.timestampUs,
        quality: _pitchReference == null ? 0 : r.quality,
        confidence: (confidence * 1000).round(),
        state: _pitchReference == null
            ? SensorSignalState.calibrating
            : SensorSignalState.ready,
        reason: _pitchReference == null
            ? 'Hold this note for half a second to set your pitch centre.'
            : 'Relative to your calibrated note.',
        calibrationPhase: _pitchReference == null
            ? SensorCalibrationPhase.pitchReference
            : null,
        calibrationRemainingMs:
            _pitchReference == null && r.timestampUs - _hum.first.time < 500000
            ? ((500000 - (r.timestampUs - _hum.first.time)) / 1000).ceil()
            : null,
      ),
    );
    return result;
  }

  List<SensorSignal> _camera(SensorReading r) {
    if (_lastCamera != null && r.timestampUs <= _lastCamera!) return const [];
    if (_lastCamera != null && r.timestampUs - _lastCamera! > 500000) {
      _light.clear();
      _lightReference = null;
    }
    _lastCamera = r.timestampUs;
    final luma = r.values[0], hue = r.values[1], saturation = r.values[2];
    final confidence = r.values[3], dark = r.values[4], exposed = r.values[5];
    final colourUsable =
        r.quality >= 500 &&
        saturation >= 0.2 &&
        confidence >= 0.6 &&
        dark < 0.75 &&
        exposed < 0.5;
    final colour = SensorSignal(
      ChannelSource.cameraHue,
      (hue * 1000).round(),
      r.timestampUs,
      quality: colourUsable
          ? math.min(r.quality, (confidence * 1000).round())
          : 0,
      confidence: (confidence * 1000).round(),
      saturation: (saturation * 1000).round(),
      state: colourUsable
          ? SensorSignalState.ready
          : SensorSignalState.degraded,
      reason: colourUsable ? '' : 'Point the centre at one bright, saturated colour. Avoid darkness or mixed colours.',
    );
    if (r.quality < 500 || exposed >= 0.5) {
      _light.clear();
      _lightReference = null;
      return [
        colour,
        SensorSignal(
          ChannelSource.cameraLuminance,
          0,
          r.timestampUs,
          quality: 0,
          state: SensorSignalState.degraded,
          reason: 'Camera frame is unavailable or overexposed.',
        ),
      ];
    }
    if (_lightReference == null) {
      if (luma < 0.08 || luma > 0.9 || dark >= 0.75) {
        _light.clear();
      } else {
        _light.add((time: r.timestampUs, value: luma));
        if (_light.length > 20) _light.removeAt(0);
        if (_light.length >= 8 && r.timestampUs - _light.first.time >= 800000) {
          _lightReference =
              _light.map((v) => v.value).reduce((a, b) => a + b) /
              _light.length;
          _light.clear();
        }
      }
    }
    return [
      colour,
      SensorSignal(
        ChannelSource.cameraLuminance,
        _lightReference == null
            ? 0
            : (luma / _lightReference! * 1000).round().clamp(0, 1000),
        r.timestampUs,
        quality: _lightReference == null ? 0 : r.quality,
        state: _lightReference == null
            ? SensorSignalState.calibrating
            : SensorSignalState.ready,
        reason: _lightReference == null
            ? 'Aim at a lit surface for one second before covering the camera.'
            : 'Relative image brightness; auto-exposure may affect it.',
      ),
    ];
  }
}
