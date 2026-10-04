import 'dart:collection';
import 'dart:math' as math;

import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../levels/component_catalogue.dart';
import 'media_channel_processor.dart';
import 'sensor_signal.dart';
export 'sensor_signal.dart';

Set<SensorFamily> familiesFor(Iterable<ChannelSource> channels) => {
  for (final channel in channels.where(
    (c) => c != ChannelSource.cameraHue && c != ChannelSource.cameraLuminance,
  ))
    for (final name
        in ComponentCatalogue.standard.channels[channel]!['families']! as List)
      SensorFamily.values.byName(name as String),
};

/// Pure feature extraction. Native and synthetic readings use this same path.
/// Thresholds are provisional; physical-device comfort/calibration is not proven.
class SensorFeatures {
  SensorFeatures(
    Iterable<ChannelSource> sources, {
    this.motionSensitivity = 100,
    this.rotationRangeDegrees = 25,
    this.asynchronousDependencies = false,
  }) : sources = Set.unmodifiable(sources) {
    if (motionSensitivity < 50 || motionSensitivity > 200) {
      throw ArgumentError.value(motionSensitivity, 'motionSensitivity');
    }
    if (!rotationRangeDegrees.isFinite ||
        rotationRangeDegrees <= 3 ||
        rotationRangeDegrees > 180) {
      throw ArgumentError.value(rotationRangeDegrees, 'rotationRangeDegrees');
    }
  }
  final Set<ChannelSource> sources;
  final int motionSensitivity;
  final double rotationRangeDegrees;
  final bool asynchronousDependencies;
  // Android's independent sensor callbacks are ordered within each source,
  // not across sources. Keep a short history so a delayed fused attitude can
  // use the preceding gravity/gyro measurement instead of dropping to zero.
  final _readings = <SensorReadingKind, ListQueue<SensorReading>>{};
  final _calibration = Queue<SensorReading>();
  final _stability = Queue<({int time, double energy})>();
  final _pressure = Queue<SensorReading>();
  int? _pressureStartedUs;
  final _media = MediaChannelProcessor();
  List<double>? _neutralGravity, _neutralAttitude;
  double? _lastRotationAngle;
  double _unwrappedRotation = 0;
  int? _orientation, _nearSince;
  int _lastMotionPulse = -1000000, _lastProximityPulse = -1000000;
  bool _motionArmed = false;
  bool get _fullCircleRotation => rotationRangeDegrees == 180;

  void _resetRotation() {
    _neutralAttitude = null;
    _lastRotationAngle = null;
    _unwrappedRotation = 0;
  }

  void reset() {
    _media.reset();
    _readings.clear();
    _calibration.clear();
    _stability.clear();
    _pressure.clear();
    _pressureStartedUs = null;
    _neutralGravity = null;
    _resetRotation();
    _orientation = null;
    _nearSince = null;
    _motionArmed = false;
    _lastMotionPulse = -1000000;
    _lastProximityPulse = -1000000;
  }

  /// Screen-relative tilt must recenter after UI rotation. A full-circle twist
  /// uses device-coordinate quaternions, so its reference survives that change.
  /// An explicit [reset] still clears both references, including after a stop.
  void reorient() {
    final neutral = _fullCircleRotation ? _neutralAttitude : null;
    final angle = _lastRotationAngle;
    final accumulated = _unwrappedRotation;
    reset();
    if (neutral != null) {
      _neutralAttitude = neutral;
      _lastRotationAngle = angle;
      _unwrappedRotation = accumulated;
    }
  }

  List<SensorSignal> ingest(SensorReading reading) {
    if (_orientation != null && _orientation != reading.quarterTurns) {
      reorient();
    }
    _orientation = reading.quarterTurns;
    final history = _readings.putIfAbsent(reading.kind, ListQueue.new);
    if (history.isNotEmpty && reading.timestampUs <= history.last.timestampUs) {
      return const [];
    }
    history.addLast(reading);
    while (history.length > (asynchronousDependencies ? 16 : 1) ||
        reading.timestampUs - history.first.timestampUs > 100000) {
      history.removeFirst();
    }
    final outputs = <SensorSignal>[];
    void output(
      ChannelSource source,
      int value, {
      int? quality,
      SensorSignalState state = SensorSignalState.ready,
      String reason = '',
    }) {
      if (sources.contains(source)) {
        outputs.add(
          SensorSignal(
            source,
            value,
            reading.timestampUs,
            quality: quality ?? reading.quality,
            state: state,
            reason: reason,
          ),
        );
      }
    }

    switch (reading.kind) {
      case SensorReadingKind.regionSeed:
        output(
          ChannelSource.regionSeed,
          reading.values.single.toInt(),
          state: reading.quality >= 500
              ? SensorSignalState.ready
              : SensorSignalState.degraded,
          reason: 'One coarse region seed; no coordinates or travel objective.',
        );
      case SensorReadingKind.cameraFeatures:
        break; // Ignore retired feature packets retained by legacy recordings.
      case SensorReadingKind.audioFeatures:
        outputs.addAll(
          _media.ingest(reading).where((s) => sources.contains(s.source)),
        );
      case SensorReadingKind.gravity:
        final norm = _length(reading.values);
        if (norm < 0.7 || norm > 1.3 || reading.quality < 500) {
          _calibration.clear();
          _neutralGravity = null;
          for (final source in [ChannelSource.tiltX, ChannelSource.tiltY]) {
            output(
              source,
              0,
              quality: 0,
              state: SensorSignalState.degraded,
              reason: 'Gravity is unstable. Hold still and recenter.',
            );
          }
          break;
        }
        final g = _screen(reading.values, reading.quarterTurns);
        if (_neutralGravity == null) {
          if (_calibration.isNotEmpty &&
              (reading.timestampUs - _calibration.last.timestampUs > 100000 ||
                  _distance(
                        g,
                        _screen(
                          _calibration.first.values,
                          reading.quarterTurns,
                        ),
                      ) >
                      0.05)) {
            _calibration.clear();
          }
          _calibration.add(reading);
          while (_calibration.length > 60) {
            _calibration.removeFirst();
          }
          if (_calibration.length >= 20 &&
              reading.timestampUs - _calibration.first.timestampUs >= 600000) {
            _neutralGravity = List.generate(
              3,
              (axis) =>
                  _calibration
                      .map((v) => _screen(v.values, v.quarterTurns)[axis])
                      .reduce((a, b) => a + b) /
                  _calibration.length,
            );
          }
        }
        for (final entry in [
          (ChannelSource.tiltX, 0),
          (ChannelSource.tiltY, 1),
        ]) {
          final neutral = _neutralGravity;
          final angle = neutral == null
              ? 0.0
              : _wrap(
                  math.atan2(g[entry.$2], -g[2]) -
                      math.atan2(neutral[entry.$2], -neutral[2]),
                );
          output(
            entry.$1,
            _signedAngle(angle, 15, motionSensitivity),
            state: neutral == null
                ? SensorSignalState.calibrating
                : SensorSignalState.ready,
            reason: neutral == null
                ? 'Hold a comfortable pose for 0.6 seconds.'
                : '',
          );
        }
      case SensorReadingKind.acceleration:
        final magnitude = _length(reading.values);
        if (reading.quality < 500) {
          _motionArmed = false;
          output(
            ChannelSource.motionPulse,
            0,
            quality: 0,
            state: SensorSignalState.degraded,
            reason: 'Acceleration quality is too low.',
          );
          break;
        }
        if (magnitude < 0.8) _motionArmed = true;
        final pulse =
            _motionArmed &&
            magnitude > 3.5 &&
            magnitude < 25 &&
            reading.timestampUs - _lastMotionPulse >= 800000;
        if (pulse) {
          _lastMotionPulse = reading.timestampUs;
          _motionArmed = false;
        }
        output(ChannelSource.motionPulse, pulse ? 1 : 0);
      case SensorReadingKind.rotationRate:
        final a = _fresh(SensorReadingKind.acceleration, reading.timestampUs);
        if (a == null || a.quality < 500 || reading.quality < 500) {
          _stability.clear();
          output(
            ChannelSource.stability,
            0,
            quality: 0,
            state: SensorSignalState.degraded,
            reason: 'Fresh acceleration and rotation data are required.',
          );
          break;
        }
        if (_stability.isNotEmpty &&
            reading.timestampUs - _stability.last.time > 100000) {
          _stability.clear();
        }
        final energy = math.max(
          _length(a.values) / 0.8,
          _length(reading.values) / 0.3,
        );
        _stability.add((time: reading.timestampUs, energy: energy));
        while (_stability.length > 1 &&
            reading.timestampUs - _stability.first.time > 1000000) {
          _stability.removeFirst();
        }
        final ready = reading.timestampUs - _stability.first.time >= 800000;
        final rms = math.sqrt(
          _stability.map((v) => v.energy * v.energy).reduce((a, b) => a + b) /
              _stability.length,
        );
        output(
          ChannelSource.stability,
          ((1 - rms).clamp(0, 1) * 1000).round(),
          quality: math.min(a.quality, reading.quality),
          state: ready
              ? SensorSignalState.ready
              : SensorSignalState.calibrating,
          reason: ready ? '' : 'Measuring a one-second stability window.',
        );
      case SensorReadingKind.attitude:
        final q = reading.values;
        final norm = _length(q);
        final gravity = _fresh(SensorReadingKind.gravity, reading.timestampUs);
        final rate = _fresh(
          SensorReadingKind.rotationRate,
          reading.timestampUs,
        );
        final invalidAttitude =
            norm < 0.9 || norm > 1.1 || reading.quality < 500;
        final invalidGravity =
            gravity != null &&
            (_length(gravity.values) < .7 ||
                _length(gravity.values) > 1.3 ||
                gravity.quality < 500);
        final centered =
            _neutralGravity != null ||
            (_fullCircleRotation && _neutralAttitude != null);
        if (!centered ||
            gravity == null ||
            rate == null ||
            invalidAttitude ||
            (_fullCircleRotation && invalidGravity)) {
          // Independent Android sensor callbacks can deliver attitude before
          // fresh gravity after reorientation. Wait without losing the twist
          // reference; corrupt measurements and explicit resets still clear it.
          if (!_fullCircleRotation || invalidAttitude || invalidGravity) {
            _resetRotation();
          }
          output(
            ChannelSource.relativeRotation,
            0,
            state: SensorSignalState.calibrating,
            reason: 'Recenter in a steady pose.',
          );
          break;
        }
        final unit = q.map((v) => v / norm).toList();
        _neutralAttitude ??= unit;
        final n = _neutralAttitude!;
        // z,w of conjugate(neutral) * current: relative rotation around device z.
        final z =
            n[3] * unit[2] - n[0] * unit[1] + n[1] * unit[0] - n[2] * unit[3];
        final w =
            n[3] * unit[3] + n[0] * unit[0] + n[1] * unit[1] + n[2] * unit[2];
        final angle = _wrap(2 * math.atan2(z, w));
        if (_fullCircleRotation) {
          _unwrappedRotation += _wrap(angle - (_lastRotationAngle ?? angle));
          _lastRotationAngle = angle;
          // Apply gain before wrapping. Scaling an already-wrapped angle would
          // jump at +/-180 degrees whenever sensitivity differs from 100%.
          output(
            ChannelSource.relativeRotation,
            (_wrap(_unwrappedRotation * motionSensitivity / 100) /
                    math.pi *
                    1000)
                .round(),
          );
        } else {
          output(
            ChannelSource.relativeRotation,
            _signedAngle(angle, rotationRangeDegrees, motionSensitivity),
          );
        }
      case SensorReadingKind.magneticField:
        final g = _fresh(SensorReadingKind.gravity, reading.timestampUs);
        final strength = _length(reading.values);
        var quality = g == null ? 0 : math.min(g.quality, reading.quality);
        if (g != null && (_length(g.values) < 0.7 || _length(g.values) > 1.3)) {
          quality = 0;
        }
        if (strength < 15 || strength > 100) quality = 0;
        if (quality < 500) {
          output(
            ChannelSource.heading,
            0,
            quality: 0,
            state: SensorSignalState.degraded,
            reason: 'Magnetic interference, missing gravity or low sensor accuracy.',
          );
          break;
        }
        final down = _unit(_screen(g!.values, reading.quarterTurns));
        final magnetic = _screen(reading.values, reading.quarterTurns);
        final forward = _subtract([0, 1, 0], _scale(down, down[1]));
        if (_length(forward) < 0.15 ||
            _length(_subtract(magnetic, _scale(down, _dot(magnetic, down)))) <
                5) {
          output(
            ChannelSource.heading,
            0,
            quality: 0,
            state: SensorSignalState.degraded,
            reason: 'Hold the screen at a gentler angle for a compass reading.',
          );
          break;
        }
        final north = _unit(forward);
        final right = _cross(down, north);
        final angle = math.atan2(_dot(magnetic, right), _dot(magnetic, north));
        output(
          ChannelSource.heading,
          (((angle / (2 * math.pi)) + 1) % 1 * 1000).round().clamp(0, 1000),
          quality: quality,
        );
      case SensorReadingKind.pressure:
        final hPa = reading.values.single;
        if (hPa < 300 || hPa > 1100 || reading.quality < 500) {
          _pressure.clear();
          _pressureStartedUs = null;
          output(
            ChannelSource.pressure,
            0,
            quality: 0,
            state: SensorSignalState.degraded,
            reason: 'Pressure sample outside the supported physical range.',
          );
          break;
        }
        if (_pressure.isNotEmpty &&
            reading.timestampUs - _pressure.last.timestampUs > 3000000) {
          _pressure.clear();
          _pressureStartedUs = null;
        }
        _pressureStartedUs ??= reading.timestampUs;
        _pressure.add(reading);
        while (_pressure.length > 8) {
          _pressure.removeFirst();
        }
        final ready =
            _pressure.length >= 3 &&
            reading.timestampUs - _pressureStartedUs! >= 1000000;
        final average =
            _pressure.map((v) => v.values.single).reduce((a, b) => a + b) /
            _pressure.length;
        // Environmental ballast relative to standard pressure, not centimetre tracking.
        output(
          ChannelSource.pressure,
          ((average - 1013.25) / 60 * 1000).round().clamp(-1000, 1000),
          state: ready
              ? SensorSignalState.ready
              : SensorSignalState.calibrating,
          reason: ready
              ? 'Environment sample; not a height measurement.'
              : 'Collecting stationary air-pressure samples.',
        );
      case SensorReadingKind.illuminance:
        final lux = reading.values.single;
        if (lux < 0 || lux > 200000 || reading.quality < 500) {
          output(
            ChannelSource.ambientLux,
            0,
            quality: 0,
            state: SensorSignalState.degraded,
            reason: 'Invalid ambient-light reading.',
          );
        } else {
          output(
            ChannelSource.ambientLux,
            (math.log(1 + lux) / math.log(1001) * 1000).round().clamp(0, 1000),
          );
        }
      case SensorReadingKind.proximity:
        final near = reading.values.single;
        if (reading.quality < 500 || (near != 0 && near != 1)) {
          _nearSince = null;
          output(
            ChannelSource.proximityRelease,
            0,
            quality: 0,
            state: SensorSignalState.degraded,
            reason: 'Invalid proximity reading.',
          );
          break;
        }
        if (near == 1) {
          _nearSince ??= reading.timestampUs;
          output(ChannelSource.proximityRelease, 0);
        } else {
          final duration = _nearSince == null
              ? 0
              : reading.timestampUs - _nearSince!;
          final pulse =
              duration >= 150000 &&
              duration <= 5000000 &&
              reading.timestampUs - _lastProximityPulse >= 800000;
          _nearSince = null;
          if (pulse) _lastProximityPulse = reading.timestampUs;
          output(ChannelSource.proximityRelease, pulse ? 1 : 0);
        }
    }
    return outputs;
  }

  SensorReading? _fresh(SensorReadingKind kind, int time) {
    final history = _readings[kind];
    if (history == null) return null;
    // Never use a future measurement or refresh an expired sample's timestamp.
    for (var i = history.length - 1; i >= 0; i--) {
      final reading = history.elementAt(i);
      if (reading.timestampUs <= time) {
        return time - reading.timestampUs <= 100000 ? reading : null;
      }
    }
    return null;
  }
}

double _length(List<double> v) => math.sqrt(_dot(v, v));
double _dot(List<double> a, List<double> b) =>
    List.generate(a.length, (i) => a[i] * b[i]).reduce((a, b) => a + b);
double _distance(List<double> a, List<double> b) => _length(_subtract(a, b));
List<double> _unit(List<double> v) => _scale(v, 1 / _length(v));
List<double> _scale(List<double> v, double s) => v.map((v) => v * s).toList();
List<double> _subtract(List<double> a, List<double> b) =>
    List.generate(a.length, (i) => a[i] - b[i]);
List<double> _cross(List<double> a, List<double> b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
List<double> _screen(List<double> v, int turns) => switch (turns) {
  1 => [v[1], -v[0], v[2]],
  2 => [-v[0], -v[1], v[2]],
  3 => [-v[1], v[0], v[2]],
  _ => v,
};
double _wrap(double radians) => (radians + math.pi) % (2 * math.pi) - math.pi;
int _signedAngle(double radians, double maximumDegrees, int sensitivity) {
  final degrees = radians * 180 / math.pi;
  // Apply gain before clamping, so low sensitivity retains the full range.
  return ((math.max(0, degrees.abs() - 3) *
                  sensitivity /
                  (100 * (maximumDegrees - 3)))
              .clamp(0, 1) *
          1000 *
          degrees.sign)
      .round();
}
