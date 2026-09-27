import 'dart:math' as math;

import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../../levels/component_catalogue.dart';
import '../../sensors/sensor_features.dart';

/// Water-envelope-v2, validated in the P2 native trial. This is an onset
/// detector, not speech recognition. Older campaign stages keep their detector.
class CavernSoundFeatures extends SensorFeatures {
  CavernSoundFeatures(super.sources, {super.motionSensitivity});
  final sound = CavernSoundDetector();

  @override
  List<SensorSignal> ingest(SensorReading reading) =>
      reading.kind == SensorReadingKind.audioFeatures
      ? sound.ingest(reading).where((s) => sources.contains(s.source)).toList()
      : super.ingest(reading);

  @override
  void reset() {
    super.reset();
    sound.reset();
  }
}

class CavernSoundDetector {
  static const calibrationUs = 3000000;
  static const minimumRms = .004;
  final _calibration = <double>[];
  int? _first, _last, _candidate, _quietSince;
  int _lastPulse = -1000000;
  int _candidateSamples = 0;
  double? _threshold;
  double _rearm = 0;
  bool _armed = false;

  double? get threshold => _threshold;
  void reset() {
    _calibration.clear();
    _first = _last = _candidate = _quietSince = null;
    _lastPulse = -1000000;
    _candidateSamples = 0;
    _threshold = null;
    _rearm = 0;
    _armed = false;
  }

  /// Values are PCM-derived RMS/clipping, never retained audio buffers.
  List<SensorSignal> ingest(SensorReading r) {
    if (_last != null && r.timestampUs <= _last!) return const [];
    final gap = _last == null ? 0 : r.timestampUs - _last!;
    if (gap > 500000) reset();
    if (gap > 100000) {
      _candidate = null;
      _candidateSamples = 0;
      _quietSince = null;
    }
    _last = r.timestampUs;
    final rms = r.values[0], clipped = r.values[1];
    final level = (rms / (_threshold ?? minimumRms) * 500).round().clamp(
      0,
      1000,
    );
    List<SensorSignal> signals({
      bool pulse = false,
      SensorSignalState state = SensorSignalState.ready,
      String reason = '',
      SensorSignalIssue? issue,
      int? remaining,
    }) => [
      SensorSignal(
        ChannelSource.audioLevel,
        level,
        r.timestampUs,
        state: state,
        quality: state == SensorSignalState.ready ? r.quality : 0,
        reason: reason,
        issue: issue,
        calibrationRemainingMs: remaining,
      ),
      SensorSignal(
        ChannelSource.audioPulse,
        pulse ? 1 : 0,
        r.timestampUs,
        state: state,
        quality: state == SensorSignalState.ready ? r.quality : 0,
        reason: reason,
        issue: issue,
        calibrationPhase: state == SensorSignalState.calibrating
            ? SensorCalibrationPhase.audioNoiseFloor
            : null,
        calibrationRemainingMs: remaining,
      ),
    ];
    if (r.quality < 500 || clipped >= .02) {
      // One loud/clipped window must not erase an already measured background.
      _candidate = null;
      _candidateSamples = 0;
      _quietSince = null;
      _armed = false;
      if (_threshold == null) {
        _calibration.clear();
        _first = null;
      }
      return signals(
        state: SensorSignalState.degraded,
        reason: clipped >= .02
            ? 'Clipped input: use a softer short sound.'
            : 'Low-quality input: wait for fresh samples.',
        issue: clipped >= .02
            ? SensorSignalIssue.audioClipped
            : SensorSignalIssue.audioMissing,
      );
    }
    if (_threshold == null) {
      if (rms > .1) {
        _calibration.clear();
        _first = null;
        return signals(
          state: SensorSignalState.degraded,
          reason: 'Background too loud for calibration. Lower playback volume and restart.',
          issue: SensorSignalIssue.audioTooNoisy,
        );
      }
      _first ??= r.timestampUs;
      _calibration.add(rms);
      if (_calibration.length > 256) _calibration.removeAt(0);
      final remaining = math.max(0, calibrationUs - (r.timestampUs - _first!));
      if (remaining > 0 || _calibration.length < 60) {
        return signals(
          state: SensorSignalState.calibrating,
          reason:
              'Listening to water; stay quiet for ${((remaining + 999999) ~/ 1000000)} s.',
          remaining: (remaining / 1000).ceil(),
        );
      }
      final sorted = [..._calibration]..sort();
      final upperBackground = sorted[((sorted.length - 1) * .90).round()];
      // Learn both steady flow and the strongest drip heard during calibration.
      _threshold = math.max(
        minimumRms,
        math.max(upperBackground * 4, sorted.last * 1.8),
      );
      _rearm = _threshold! * .5;
      _calibration.clear();
      _armed = true;
      return signals(reason: 'Calibrated with water; make a short sound.');
    }
    if (rms <= _rearm) {
      _candidate = null;
      _candidateSamples = 0;
      _quietSince ??= r.timestampUs;
      if (r.timestampUs - _quietSince! >= 150000) _armed = true;
      return signals(
        reason: rms < 1 / 32768
            ? 'Silent input buffers; waiting for sound.'
            : 'Ready for a short sound.',
      );
    }
    _quietSince = null;
    if (rms < _threshold! || !_armed) {
      _candidate = null;
      _candidateSamples = 0;
      return signals(
        reason: _armed
            ? 'Below trigger threshold.'
            : 'Let the sound fall before repeating.',
      );
    }
    _candidate ??= r.timestampUs;
    _candidateSamples++;
    // Each derived window is 50 ms. Require two fresh windows (~100 ms of
    // sound), not repeated reads of one sample or a single leaking drip peak.
    final sustained =
        _candidateSamples >= 2 && r.timestampUs - _candidate! >= 45000;
    final pulse = sustained && r.timestampUs - _lastPulse >= 450000;
    if (sustained) {
      _candidate = null;
      _candidateSamples = 0;
      _armed = false;
      if (pulse) _lastPulse = r.timestampUs;
    }
    return signals(
      pulse: pulse,
      reason: pulse ? 'Short sound accepted.' : 'Confirming short sound.',
    );
  }
}
