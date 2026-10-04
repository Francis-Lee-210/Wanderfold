import 'dart:math' as math;

import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../../levels/component_catalogue.dart';
import '../../sensors/sensor_features.dart';

/// Chapter 5 energy-envelope onset detector, evolved from the P2 trial.
/// It performs no speech recognition. Older chapters retain their detector.
class CavernSoundFeatures extends SensorFeatures {
  CavernSoundFeatures(
    super.sources, {
    bool calibratePlayback = false,
    super.motionSensitivity,
    super.rotationRangeDegrees = 180,
    super.asynchronousDependencies,
  }) : sound = CavernSoundDetector(calibratePlayback: calibratePlayback);
  final tilt = CavernTiltDetector();
  final CavernSoundDetector sound;

  @override
  List<SensorSignal> ingest(SensorReading reading) {
    if (reading.kind == SensorReadingKind.audioFeatures) {
      return sound
          .ingest(reading)
          .where((s) => sources.contains(s.source))
          .toList();
    }
    final signals = super.ingest(reading);
    if (signals.isEmpty) return signals;
    if (reading.kind != SensorReadingKind.gravity ||
        !sources.contains(ChannelSource.tiltX)) {
      return signals;
    }
    return [
      for (final s in signals)
        if (s.source != ChannelSource.tiltX) s,
      tilt.ingest(reading, motionSensitivity),
    ];
  }

  @override
  void reset() {
    super.reset();
    sound.reset();
    tilt.reset();
  }
}

/// Lateral gravity stays well-conditioned when the phone is nearly upright.
/// atan2(x, -z) cannot define roll there: both arguments approach zero.
class CavernTiltDetector {
  int? _orientation, _first, _last;
  double? _neutral, _candidate;
  double _sum = 0;
  int _count = 0;
  void reset() {
    _orientation = _first = _last = null;
    _neutral = _candidate = null;
    _sum = 0;
    _count = 0;
  }

  SensorSignal ingest(SensorReading r, int sensitivity) {
    if (_orientation != r.quarterTurns ||
        (_last != null && r.timestampUs - _last! > 500000)) {
      reset();
    }
    _orientation = r.quarterTurns;
    _last = r.timestampUs;
    final g = r.values;
    final norm = math.sqrt(g.fold<double>(0, (a, b) => a + b * b));
    final valid = norm >= .7 && norm <= 1.3 && r.quality >= 500;
    final lateral = switch (r.quarterTurns) {
      1 => g[1],
      2 => -g[0],
      3 => -g[1],
      _ => g[0],
    };
    final angle = valid ? math.asin((lateral / norm).clamp(-1.0, 1.0)) : 0.0;
    if (!valid) {
      _neutral = _candidate = null;
      _first = null;
      _sum = 0;
      _count = 0;
    }
    if (valid && _neutral == null) {
      if (_candidate == null || (angle - _candidate!).abs() > .035) {
        _first = r.timestampUs;
        _candidate = angle;
        _sum = 0;
        _count = 0;
      }
      _sum += angle;
      _count++;
      if (_count >= 20 && r.timestampUs - _first! >= 600000) {
        _neutral = _sum / _count;
      }
    }
    final degrees = _neutral == null
        ? 0.0
        : (angle - _neutral!) * 180 / math.pi;
    final value =
        (math.max(0, degrees.abs() - 3) *
                sensitivity /
                1200 *
                degrees.sign *
                1000)
            .round()
            .clamp(-1000, 1000);
    return SensorSignal(
      ChannelSource.tiltX,
      value,
      r.timestampUs,
      quality: valid && _neutral != null ? r.quality : 0,
      state: !valid
          ? SensorSignalState.degraded
          : _neutral == null
          ? SensorSignalState.calibrating
          : SensorSignalState.ready,
      reason: !valid
          ? 'Hold the phone still to recenter.'
          : _neutral == null
          ? 'Hold a comfortable pose for 0.6 seconds.'
          : '',
    );
  }
}

class CavernSoundDetector {
  CavernSoundDetector({this.calibratePlayback = false});
  final bool calibratePlayback;
  bool _awaitingPlayback = false, _measuringPlayback = false;
  final _playbackSamples = <double>[];
  int? _playbackFirst;
  int revision = 0;
  bool get awaitingPlayback => _awaitingPlayback;
  bool get preparingPlayback => _awaitingPlayback || _measuringPlayback;
  bool get needsQuietPlayback => calibratePlayback && _threshold == null;

  /// Called only after the player's volume ramp has actually completed.
  void playbackRestored() {
    if (!_awaitingPlayback) return;
    _awaitingPlayback = false;
    _measuringPlayback = true;
    _playbackFirst = null;
    _playbackSamples.clear();
  }

  static const calibrationUs = 2000000;
  static const minimumRms = .004;
  final _calibration = <double>[];
  int? _first, _last, _quietSince, _lastQuiet;
  int _lastPulse = -1000000;
  int _candidateSamples = 0;
  double? _threshold;
  double _rearm = 0;
  bool _armed = false;

  double? get threshold => _threshold;
  void reset() {
    revision++;
    _awaitingPlayback = _measuringPlayback = false;
    _playbackFirst = null;
    _playbackSamples.clear();
    _calibration.clear();
    _first = _last = _quietSince = _lastQuiet = null;
    _lastPulse = -1000000;
    _candidateSamples = 0;
    _threshold = null;
    _rearm = 0;
    _armed = false;
  }

  void _discardOldQuiet(int time) {
    // Ignore a brief knock without throwing away nearly two seconds of quiet.
    // Sustained noise (or a real stream gap handled above) starts over.
    if (_lastQuiet == null || time - _lastQuiet! > 150000) {
      _calibration.clear();
      _first = _lastQuiet = null;
    }
  }

  /// Values are PCM-derived RMS/clipping, never retained audio buffers.
  List<SensorSignal> ingest(SensorReading r) {
    if (_last != null && r.timestampUs <= _last!) return const [];
    final gap = _last == null ? 0 : r.timestampUs - _last!;
    if (gap > 500000) reset();
    if (gap > 100000) {
      _candidateSamples = 0;
      _quietSince = null;
      _playbackFirst = null;
      _playbackSamples.clear();
    }
    _last = r.timestampUs;
    final rms = r.values[0], clipped = r.values[1];
    final level = (rms / (_threshold ?? minimumRms) * 500).round().clamp(
      0,
      1000,
    );
    List<SensorSignal> signals({
      bool pulse = false,
      int? audioLevel,
      SensorSignalState state = SensorSignalState.ready,
      String reason = '',
      SensorSignalIssue? issue,
      int? remaining,
    }) => [
      SensorSignal(
        ChannelSource.audioLevel,
        audioLevel ?? level,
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
        calibrationPhase: _threshold == null || preparingPlayback
            ? SensorCalibrationPhase.audioNoiseFloor
            : null,
        calibrationRemainingMs: remaining,
      ),
    ];
    // The low-volume baseline must never become a gameplay threshold while
    // our music is fading back in. Queued samples remain non-actionable.
    if (_awaitingPlayback) {
      return signals(
        state: SensorSignalState.calibrating,
        reason: 'Stay quiet while music returns.',
      );
    }
    // A clear clap may saturate the mic briefly. Once calibrated, its energy
    // can still be a valid onset; clipping must never train the noise floor.
    final clearOnset =
        !preparingPlayback && _threshold != null && rms >= _threshold! * 3;
    if (r.quality < 500 || (clipped >= .02 && !clearOnset)) {
      // One loud/clipped window must not erase an already measured background.
      _candidateSamples = 0;
      _quietSince = null;
      _armed = false;
      _playbackFirst = null;
      _playbackSamples.clear();
      if (_threshold == null) {
        if (r.quality < 500) {
          _calibration.clear();
          _first = _lastQuiet = null;
        } else {
          _discardOldQuiet(r.timestampUs);
        }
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
    if (_measuringPlayback) {
      _playbackFirst ??= r.timestampUs;
      _playbackSamples.add(rms);
      if (_playbackSamples.length > 20) _playbackSamples.removeAt(0);
      if (_playbackSamples.length < 12 ||
          r.timestampUs - _playbackFirst! < 550000) {
        return signals(
          state: SensorSignalState.calibrating,
          reason: 'Stay quiet while music returns.',
        );
      }
      final sorted = [..._playbackSamples]..sort();
      final background = sorted[((sorted.length - 1) * .90).round()];
      if (background > .15) {
        return signals(
          state: SensorSignalState.degraded,
          reason: 'Lower device volume or use headphones.',
          issue: SensorSignalIssue.audioTooNoisy,
        );
      }
      // Measure the restored speaker bed instead of multiplying the quiet
      // threshold: room noise is not attenuated with the game's player gain.
      _threshold = math.max(_threshold!, background * 4);
      _rearm = _threshold! * .5;
      _measuringPlayback = false;
      _playbackSamples.clear();
      _armed = false;
      _quietSince = null;
      return signals(
        audioLevel: 0,
        reason: 'Music calibrated; make a short sound.',
      );
    }
    if (_threshold == null) {
      if (rms > .1) {
        _discardOldQuiet(r.timestampUs);
        return signals(
          state: SensorSignalState.degraded,
          reason: 'Background too loud for calibration. Lower playback volume and restart.',
          issue: SensorSignalIssue.audioTooNoisy,
        );
      }
      _first ??= r.timestampUs;
      _lastQuiet = r.timestampUs;
      _calibration.add(rms);
      if (_calibration.length > 256) _calibration.removeAt(0);
      final remaining = math.max(0, calibrationUs - (r.timestampUs - _first!));
      if (remaining > 0 || _calibration.length < 40) {
        return signals(
          state: SensorSignalState.calibrating,
          reason:
              'Stay quiet for ${((remaining + 999999) ~/ 1000000)} s. Listening to the cave.',
          remaining: math.max(
            (remaining / 1000).ceil(),
            math.max(0, 40 - _calibration.length) * 50,
          ),
        );
      }
      final sorted = [..._calibration]..sort();
      final upperBackground = sorted[((sorted.length - 1) * .90).round()];
      // Keep ordinary drips below the onset threshold, but cap a single
      // knock's contribution relative to the sustained background. Otherwise
      // one sound during warmup can make every later voice/clap unreachable.
      _threshold = math.max(
        minimumRms,
        math.max(
          upperBackground * 4,
          math.min(sorted.last * 1.8, upperBackground * 8),
        ),
      );
      _rearm = _threshold! * .5;
      _calibration.clear();
      _armed = !calibratePlayback;
      if (calibratePlayback) {
        _awaitingPlayback = true;
        return signals(
          state: SensorSignalState.calibrating,
          reason: 'Stay quiet while music returns.',
        );
      }
      return signals(reason: 'Calibrated with water; make a short sound.');
    }
    if (rms <= _rearm) {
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
      _candidateSamples = 0;
      return signals(
        reason: _armed
            ? 'Below trigger threshold.'
            : 'Let the sound fall before repeating.',
      );
    }
    _candidateSamples++;
    // Each distinct PCM window already represents 50 ms of captured sound.
    // Callback jitter must not turn two real windows into less than 100 ms.
    // A strong single-window clap also counts; weaker drip peaks still need
    // confirmation. Duplicate timestamps were rejected above.
    final sustained = clearOnset || _candidateSamples >= 2;
    final pulse = sustained && r.timestampUs - _lastPulse >= 450000;
    if (sustained) {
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
