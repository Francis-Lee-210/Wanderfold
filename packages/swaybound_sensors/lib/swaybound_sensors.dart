import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Hardware families, kept distinct from derived signals and input provenance.
enum SensorFamily {
  accelerometer,
  gyroscope,
  magnetometer,
  microphone,
  camera,
  proximity,
  ambientLight,
  barometer,
  location,
}

enum SensorSupport { available, unavailable, unknown, unimplemented }

enum SensorPermission { notRequired, required, granted, denied, restricted }

class SensorCapability {
  const SensorCapability(
    this.family,
    this.support,
    this.permission,
    this.reason,
  );
  final SensorFamily family;
  final SensorSupport support;
  final SensorPermission permission;
  final String reason;
  factory SensorCapability.decode(SensorFamily family, Object? value) {
    if (value is! Map) throw const FormatException('Invalid capability');
    final reason = value['reason'];
    if (reason is! String || reason.length > 240) {
      throw const FormatException('Invalid capability reason');
    }
    return SensorCapability(
      family,
      SensorSupport.values.byName(value['support'] as String),
      SensorPermission.values.byName(value['permission'] as String),
      reason,
    );
  }
}

enum SensorReadingKind {
  gravity,
  acceleration,
  rotationRate,
  attitude,
  magneticField,
  pressure,
  illuminance,
  proximity,
  audioFeatures,
  cameraFeatures,
  regionSeed,
}

/// Native boot-clock microseconds, SI vectors, quaternion x/y/z/w, hPa or lux.
/// Values stay in memory; the game records only normalized channel provenance.
class SensorReading {
  SensorReading({
    required this.session,
    required this.kind,
    required this.timestampUs,
    required Iterable<double> values,
    this.quality = 1000,
    this.quarterTurns = 0,
  }) : values = List.unmodifiable(values) {
    final length = switch (kind) {
      SensorReadingKind.attitude || SensorReadingKind.audioFeatures => 4,
      SensorReadingKind.cameraFeatures => 6,
      SensorReadingKind.gravity ||
      SensorReadingKind.acceleration ||
      SensorReadingKind.rotationRate ||
      SensorReadingKind.magneticField => 3,
      _ => 1,
    };
    if (session < 1 ||
        timestampUs < 0 ||
        quality < 0 ||
        quality > 1000 ||
        quarterTurns < 0 ||
        quarterTurns > 3 ||
        this.values.length != length ||
        this.values.any((v) => !v.isFinite || v.abs() > 1e7)) {
      throw const FormatException('Invalid sensor reading');
    }
    if (kind == SensorReadingKind.audioFeatures &&
            (this.values[0] < 0 ||
                this.values[0] > 1 ||
                this.values[1] < 0 ||
                this.values[1] > 1 ||
                this.values[2] < 0 ||
                this.values[2] > 20000 ||
                this.values[3] < 0 ||
                this.values[3] > 1) ||
        kind == SensorReadingKind.cameraFeatures &&
            this.values.any((v) => v < 0 || v > 1)) {
      throw const FormatException('Invalid media feature range');
    }
    if (kind == SensorReadingKind.regionSeed &&
        (this.values.single < 0 ||
            this.values.single > 1000 ||
            this.values.single != this.values.single.roundToDouble())) {
      throw const FormatException('Invalid coarse region seed');
    }
  }
  final int session, timestampUs, quality, quarterTurns;
  final SensorReadingKind kind;
  final List<double> values;
  factory SensorReading.decode(Object? value) {
    if (value is! Map) throw const FormatException('Invalid sensor event');
    return SensorReading(
      session: value['session'] as int,
      kind: SensorReadingKind.values.byName(value['kind'] as String),
      timestampUs: value['timestampUs'] as int,
      values: (value['values'] as List).map((v) => (v as num).toDouble()),
      quality: value['quality'] as int,
      quarterTurns: value['quarterTurns'] as int,
    );
  }
}

class SensorFault {
  const SensorFault(
    this.session,
    this.family,
    this.reason, {
    this.denied = false,
    this.terminal = false,
  });
  final int session;
  final SensorFamily family;
  final String reason;
  final bool denied, terminal;
}

/// One foreground owner. Probe never prompts; start is an explicit user action.
/// readClock is a short handshake in the same monotonic domain as timestamps.
/// stop must invalidate pending startup immediately, before awaiting cleanup.
abstract interface class SensorDevice {
  Stream<Object> get events; // SensorReading or SensorFault only.
  Future<Map<SensorFamily, SensorCapability>> probe();
  Future<void> requestAccess(SensorFamily family);
  Future<void> start(Set<SensorFamily> families, int session);
  Future<int> readClock();
  Future<void> stop();
  Future<void> dispose();
}

class NativeSensorDevice implements SensorDevice {
  NativeSensorDevice({MethodChannel? methods, EventChannel? eventChannel})
    : _methods = methods ?? const MethodChannel('swaybound/sensors/methods') {
    final channel =
        eventChannel ?? const EventChannel('swaybound/sensors/events');
    _android = !kIsWeb && defaultTargetPlatform == TargetPlatform.android
        ? _AndroidSensorChannel.forChannels(_methods, channel)
        : null;
    final stream = _android?.events ?? channel.receiveBroadcastStream();
    events = stream
        .where(
          (value) =>
              _android == null ||
              (identical(_android.owner, this) &&
                  value is Map &&
                  value['session'] == _platformSession),
        )
        .map((value) {
          if (_android != null) {
            value = {...value as Map, 'session': _session};
          }
          if (value is Map && value['fault'] == true) {
            final reason = value['reason'];
            if (reason is! String || reason.length > 240) {
              throw const FormatException('Invalid sensor fault');
            }
            return SensorFault(
              value['session'] as int,
              SensorFamily.values.byName(value['family'] as String),
              reason,
              denied: value['denied'] == true,
              terminal: value['terminal'] == true,
            );
          }
          return SensorReading.decode(value);
        });
  }
  final MethodChannel _methods;
  late final _AndroidSensorChannel? _android;
  int _session = 0, _platformSession = 0;
  bool _disposed = false;
  @override
  Future<void> requestAccess(SensorFamily family) =>
      _methods.invokeMethod<void>('requestAccess', {'family': family.name});
  @override
  late final Stream<Object> events;
  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async {
    final result = await _methods.invokeMapMethod<String, Object?>('probe');
    if (result == null) throw const FormatException('Missing capability table');
    return Map.unmodifiable({
      for (final family in SensorFamily.values)
        family: SensorCapability.decode(family, result[family.name]),
    });
  }

  @override
  Future<void> start(Set<SensorFamily> families, int session) async {
    if (_android case final channel?) {
      if (_disposed) throw StateError('Sensor device is closed');
      _session = session;
      _platformSession = ++channel.sequence;
      channel.owner = this;
    }
    await _methods.invokeMethod<Object?>('start', {
      'families': families.map((v) => v.name).toList(),
      'session': _android == null ? session : _platformSession,
    });
  }

  @override
  Future<int> readClock() async {
    final result = await _methods.invokeMethod<int>('readClock');
    if (result == null || result < 0) {
      throw const FormatException('Invalid native clock');
    }
    return result;
  }

  @override
  Future<void> stop() {
    if (_android case final channel?) {
      _session = _platformSession = 0;
      if (!identical(channel.owner, this)) return Future.value();
      channel.owner = null;
    }
    return _methods.invokeMethod<void>('stop');
  }

  @override
  Future<void> dispose() {
    _disposed = true;
    return stop();
  }
}

/// Android route replacement can mount the new device before the old route's
/// async teardown. Share one broadcast subscription so an old cancel cannot
/// detach the new native sink. Only the current owner may stop the bridge;
/// process-unique wire IDs also reject delayed packets from the previous stage.
/// iOS retains its existing per-device channel and session lifecycle.
class _AndroidSensorChannel {
  _AndroidSensorChannel(EventChannel channel)
    : events = channel.receiveBroadcastStream();
  static final _channels =
      <
        (String, BinaryMessenger, String, BinaryMessenger),
        _AndroidSensorChannel
      >{};
  static _AndroidSensorChannel forChannels(
    MethodChannel methods,
    EventChannel events,
  ) => _channels.putIfAbsent((
    methods.name,
    methods.binaryMessenger,
    events.name,
    events.binaryMessenger,
  ), () => _AndroidSensorChannel(events));
  final Stream<Object?> events;
  NativeSensorDevice? owner;
  int sequence = 0;
}
