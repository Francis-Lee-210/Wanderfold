import 'dart:async';
import 'dart:collection';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../gameplay/input/world_input_frame.dart';
import '../levels/component_catalogue.dart';
import 'sensor_features.dart';

/// Owns a foreground device and clock mapping. Physics sees only takeFrame().
/// Start/stop are serialized; a newer intent invalidates older async work at once.
class SensorSession extends ChangeNotifier {
  SensorSession({
    required this.device,
    required this.origin,
    this.motionSensitivity = 100,
    this.rotationRangeDegrees = 25,
    int Function()? clockUs,
    this.featuresFactory,
  }) : _clock = clockUs ?? _monotonicClock() {
    if (motionSensitivity < 50 || motionSensitivity > 200) {
      throw ArgumentError.value(motionSensitivity, 'motionSensitivity');
    }
    if (!rotationRangeDegrees.isFinite ||
        rotationRangeDegrees <= 3 ||
        rotationRangeDegrees > 180) {
      throw ArgumentError.value(rotationRangeDegrees, 'rotationRangeDegrees');
    }
    if (origin != WorldInputOrigin.native &&
        origin != WorldInputOrigin.synthetic) {
      throw ArgumentError(
        'A hardware-feature session must be native or synthetic.',
      );
    }
    _subscription = device.events.listen(
      _event,
      onError: (Object error) {
        final stopping = stop();
        final generation = _generation;
        _failure('Sensor stream failed. Stop and start again.');
        unawaited(
          stopping.then((_) {
            if (!_closed && generation == _generation) {
              _failure('Sensor stream failed. Stop and start again.');
            }
          }),
        );
      },
    );
  }
  final SensorDevice device;
  final WorldInputOrigin origin;
  final int motionSensitivity;
  final double rotationRangeDegrees;
  final int Function() _clock;

  /// Optional isolated experiments. Defaults preserve campaign feature semantics.
  final SensorFeatures Function(Set<ChannelSource>)? featuresFactory;
  late final StreamSubscription<Object> _subscription;
  Future<void> _operation = Future.value();
  SensorFeatures _features = SensorFeatures([]);
  Map<SensorFamily, SensorCapability> capabilities = const {};
  Set<ChannelSource> get sources => _features.sources;
  final _latest = <ChannelSource, SensorSignal>{};
  final _pulses = <ChannelSource, Queue<SensorSignal>>{};
  final _sequences = <ChannelSource, int>{};
  final _stamped = <ChannelSource, ({int time, int tick})>{};
  final _pending = <Object>[];
  final _denied = <SensorFamily>{};
  int _generation = 0, _minimumTimeUs = 0;
  int _startedAtUs = 0, _clockUncertaintyUs = 0;
  int _lastDataNotice = -1000000;
  Future<void>? _closing;
  int? _offsetUs, _quarterTurns;
  bool _closed = false, _running = false;
  String? _interruption;
  bool get running => _running;
  String message = 'Choose a source and start when ready.';

  Future<void> probe() async {
    try {
      final result = await device.probe();
      if (!_closed) {
        capabilities = result;
        notifyListeners();
      }
    } catch (_) {
      _failure(
        'Native capabilities could not be queried. Synthetic and equivalent inputs remain available.',
      );
    }
  }

  Future<void> requestAccess(SensorFamily family) async {
    if (_closed) return;
    await stop();
    if (_closed) return;
    try {
      await device.requestAccess(family);
      if (_closed) return;
      await probe();
      if (_closed) return;
      message = capabilities[family]?.permission == SensorPermission.granted
          ? 'Access granted. Start explicitly when ready.'
          : 'Access was not granted. Check system settings or use equivalent input.';
      notifyListeners();
    } catch (_) {
      _failure(
        'Access request interrupted. Check system settings or use equivalent input.',
      );
    }
  }

  Future<void> start(Iterable<ChannelSource> requested) {
    if (_closed) return Future.error(StateError('Sensor session is closed'));
    final selected = Set<ChannelSource>.unmodifiable(requested);
    final generation = ++_generation;
    _interruption = null;
    _running = false;
    _offsetUs = null;
    _pending.clear();
    _denied.clear();
    _features =
        featuresFactory?.call(selected) ??
        SensorFeatures(
          selected,
          motionSensitivity: motionSensitivity,
          rotationRangeDegrees: rotationRangeDegrees,
          asynchronousDependencies:
              !kIsWeb && defaultTargetPlatform == TargetPlatform.android,
        );
    clearInput();
    message = 'Starting selected sources…';
    notifyListeners();
    final cancelling = _cancelDevice();
    return _enqueue(() async {
      await cancelling;
      await device.stop();
      if (_closed || generation != _generation) return;
      capabilities = await device.probe();
      if (_closed || generation != _generation) return;
      final families = familiesFor(selected);
      final allowed = families.where((family) {
        final c = capabilities[family];
        return c != null &&
            c.support != SensorSupport.unavailable &&
            c.support != SensorSupport.unimplemented &&
            c.permission != SensorPermission.denied &&
            c.permission != SensorPermission.restricted &&
            !_needsExplicitAccess(c);
      }).toSet();
      if (allowed.isEmpty) {
        message =
            families.any(
              (f) =>
                  capabilities[f] != null &&
                  _needsExplicitAccess(capabilities[f]!),
            )
            ? 'Request access explicitly, then start when ready.'
            : 'No selected source is available. Choose synthetic or equivalent input.';
        notifyListeners();
        return;
      }
      await device.start(allowed, generation);
      if (_closed || generation != _generation) return;
      final before = _clock();
      final nativeClock = await device.readClock();
      final after = _clock();
      if (_closed || generation != _generation) return;
      if (nativeClock < 0 || after < before || after - before > 500000) {
        await device.stop();
        _failure('Sensor clock handshake was too slow. Start again.');
        return;
      }
      _offsetUs = ((before + after) ~/ 2) - nativeClock;
      _clockUncertaintyUs = (after - before) ~/ 2;
      _startedAtUs = after;
      _running = true;
      message = origin == WorldInputOrigin.synthetic
          ? 'Synthetic input · no hardware measurements'
          : 'Native API input · physical-device validation still required';
      final pending = List<Object>.of(_pending);
      _pending.clear();
      for (final event in pending) {
        _event(event);
      }
      if (!_closed) notifyListeners();
    });
  }

  Future<void> stop() {
    _interruption = null;
    ++_generation;
    _running = false;
    _offsetUs = null;
    _pending.clear();
    clearInput();
    message = 'Stopped. Start explicitly to collect again.';
    if (!_closed) notifyListeners();
    // Invalidate an adapter's in-flight initialization now, not after it returns.
    final cancelling = _cancelDevice();
    return _enqueue(() async {
      await cancelling;
      await device.stop();
    });
  }

  Future<void> _cancelDevice() {
    final cancelling = Future<void>.sync(device.stop);
    // Attach an error handler now while cleanup waits for the ownership queue.
    // The queued await still reports a failure through _enqueue.
    unawaited(cancelling.catchError((Object _) {}));
    return cancelling;
  }

  Future<void> _enqueue(Future<void> Function() operation) {
    final generation = _generation;
    final next = _operation.then((_) => operation()).catchError((
      Object error,
    ) async {
      try {
        await device.stop();
      } catch (_) {
        /* A platform stop failure must not restart capture. */
      }
      if (generation == _generation) {
        _failure('Sensor operation failed. Stop and start again.');
      }
    });
    _operation = next;
    return next;
  }

  void _failure(String reason) {
    if (_closed) return;
    _running = false;
    _interruption = reason;
    _pending.clear();
    clearInput();
    message = reason;
    notifyListeners();
  }

  /// Discard all volatile readings/pulses at pause, death and respawn boundaries.
  /// Pulse sequence counters remain monotonic for the life of this session.
  void clearInput() => _discardInput();

  void _discardInput({bool reorient = false}) {
    _minimumTimeUs = _clock() + _clockUncertaintyUs;
    if (reorient) {
      _features.reorient();
    } else {
      _features.reset();
    }
    _quarterTurns = null;
    _latest.clear();
    _pulses.clear();
    _stamped.clear();
  }

  void _event(Object event) {
    if (_closed) return;
    final generation = switch (event) {
      SensorReading r => r.session,
      SensorFault f => f.session,
      _ => -1,
    };
    if (generation != _generation) return;
    if (_offsetUs == null) {
      if (_pending.length < 64) _pending.add(event);
      return;
    }
    if (!_running) return;
    if (event is SensorFault) {
      if (event.terminal) {
        final stopping = stop();
        final stoppedGeneration = _generation;
        _interruption = event.reason;
        message = event.reason;
        notifyListeners();
        unawaited(
          stopping.then((_) {
            if (!_closed && stoppedGeneration == _generation) {
              _interruption = event.reason;
              message = event.reason;
              notifyListeners();
            }
          }),
        );
        return;
      }
      if (event.denied) _denied.add(event.family);
      for (final source in sources.where(
        (s) => familiesFor([s]).contains(event.family),
      )) {
        _latest[source] = SensorSignal(
          source,
          0,
          _clock(),
          quality: 0,
          state: event.denied
              ? SensorSignalState.denied
              : SensorSignalState.degraded,
          reason: event.reason,
        );
        _pulses.remove(source);
      }
      notifyListeners();
      return;
    }
    if (event is! SensorReading) return;
    final time = event.timestampUs + _offsetUs!;
    final age = _clock() - time;
    if (time < _minimumTimeUs ||
        age < -(_clockUncertaintyUs + 1000) ||
        age > _readingLifetime(event.kind)) {
      return;
    }
    if (_quarterTurns != null && _quarterTurns != event.quarterTurns) {
      _discardInput(reorient: true);
    }
    _quarterTurns = event.quarterTurns;
    final translated = SensorReading(
      session: event.session,
      kind: event.kind,
      timestampUs: math.min(time, _clock()),
      values: event.values,
      quality: event.quality,
      quarterTurns: event.quarterTurns,
    );
    for (final signal in _features.ingest(translated)) {
      _latest[signal.source] = signal;
      if (signal.state != SensorSignalState.ready || signal.quality < 500) {
        _pulses.remove(signal.source);
      }
      if (_isPulse(signal.source) &&
          signal.state == SensorSignalState.ready &&
          signal.value == 1) {
        final queue = _pulses.putIfAbsent(signal.source, Queue.new);
        if (queue.length < 8) queue.add(signal);
      }
    }
    if (_clock() - _lastDataNotice >= 100000) {
      _lastDataNotice = _clock();
      notifyListeners();
    }
  }

  SensorSignal signal(ChannelSource source) {
    if (familiesFor([source]).any(_denied.contains)) {
      return SensorSignal(
        source,
        0,
        _clock(),
        quality: 0,
        state: SensorSignalState.denied,
        reason: 'Access was denied. Restart only after checking permission.',
      );
    }
    final required = familiesFor([source]);
    for (final family in required) {
      final capability = capabilities[family];
      if (capability == null) continue;
      if (capability.permission == SensorPermission.denied ||
          capability.permission == SensorPermission.restricted) {
        return SensorSignal(
          source,
          0,
          _clock(),
          quality: 0,
          state: SensorSignalState.denied,
          reason: capability.reason,
        );
      }
      if (capability.support == SensorSupport.unavailable ||
          capability.support == SensorSupport.unimplemented) {
        return SensorSignal(
          source,
          0,
          _clock(),
          quality: 0,
          state: SensorSignalState.unsupported,
          reason: capability.reason,
        );
      }
      if (_needsExplicitAccess(capability)) {
        return SensorSignal(
          source,
          0,
          _clock(),
          quality: 0,
          state: SensorSignalState.permissionRequired,
          reason:
              'Request ${family.name} access explicitly, then start. Equivalent input is also available.',
        );
      }
    }
    if (_interruption != null) {
      return SensorSignal(
        source,
        0,
        _clock(),
        quality: 0,
        state: SensorSignalState.interrupted,
        reason: _interruption!,
      );
    }
    final stored = _latest[source];
    if (stored != null) {
      if (_clock() - stored.timestampUs <= _sourceLifetime(source)) {
        return stored;
      }
      return SensorSignal(
        source,
        stored.value,
        stored.timestampUs,
        quality: 0,
        state: SensorSignalState.stale,
        reason: 'No fresh data. Recenter, restart or use equivalent input.',
      );
    }
    return SensorSignal(
      source,
      0,
      _clock(),
      quality: 0,
      state: _running && _clock() - _startedAtUs > _startupLifetime(source)
          ? SensorSignalState.stale
          : _running
          ? SensorSignalState.calibrating
          : SensorSignalState.idle,
      reason: _running && _clock() - _startedAtUs > _startupLifetime(source)
          ? 'No valid sensor events arrived. Use equivalent input or restart.'
          : _running
          ? 'Waiting for valid samples; zero is not a measurement.'
          : 'Source is stopped.',
    );
  }

  WorldInputFrame takeFrame(int tick) {
    if (!_running) return WorldInputFrame.empty;
    final result = <ChannelSource, WorldSample>{};
    for (final source in sources) {
      var current = signal(source);
      if (current.state == SensorSignalState.denied ||
          current.state == SensorSignalState.permissionRequired ||
          current.state == SensorSignalState.unsupported) {
        _pulses.remove(source);
        continue;
      }
      final queue = _pulses[source];
      if (queue != null) {
        while (queue.isNotEmpty &&
            _clock() - queue.first.timestampUs > 500000) {
          queue.removeFirst();
        }
        if (queue.isNotEmpty) current = queue.removeFirst();
      }
      if (current.state != SensorSignalState.ready || current.quality < 500) {
        continue;
      }
      final pulse = _isPulse(source);
      final hasPulse =
          pulse &&
          current.value == 1 &&
          (_stamped[source]?.time != current.timestampUs);
      if (hasPulse) _sequences[source] = (_sequences[source] ?? 0) + 1;
      var stamp = _stamped[source];
      if (stamp == null || stamp.time != current.timestampUs) {
        stamp = (
          time: current.timestampUs,
          tick: math.max(
            0,
            tick - ((_clock() - current.timestampUs) * 120 ~/ 1000000),
          ),
        );
        _stamped[source] = stamp;
      }
      // Slow environment readings are held only within their explicit TTL.
      // This is a derived hold, not a claim of a new hardware measurement.
      final hold =
          source == ChannelSource.pressure ||
          source == ChannelSource.ambientLux ||
          source == ChannelSource.regionSeed;
      result[source] = WorldSample(
        value: pulse ? (hasPulse ? 1 : 0) : current.value,
        tick: hold ? tick : stamp.tick,
        sequence: _sequences[source] ?? 0,
        quality: current.quality,
        confidence: current.confidence,
        saturation: current.saturation,
        origin: origin,
      );
    }
    return WorldInputFrame(result);
  }

  Future<void> close() {
    dispose();
    return _closing!;
  }

  Future<void> _release() async {
    await stop();
    await _subscription.cancel();
    await device.dispose();
  }

  @override
  void dispose() {
    if (_closed) return;
    _closed = true;
    super.dispose();
    _closing = _release();
    unawaited(_closing!.catchError((Object _) {}));
  }
}

int Function() _monotonicClock() {
  final watch = Stopwatch()..start();
  return () => watch.elapsedMicroseconds;
}

bool _isPulse(ChannelSource source) =>
    ComponentCatalogue.standard.channels[source]!['signal'] == 'pulse';
int _sourceLifetime(ChannelSource source) => switch (source) {
  ChannelSource.pressure => 3000000,
  ChannelSource.ambientLux => 5000000,
  ChannelSource.regionSeed => 300000000,
  _ => 500000,
};
// A region event is stamped at native seed derivation, after fix-age validation.
// Allow bounded delivery during a combined media startup; keep the derivation
// time and clear barrier so waiting does not make a previous seed fresh.
int _startupLifetime(ChannelSource source) =>
    source == ChannelSource.regionSeed ? 15000000 : 3000000;
int _readingLifetime(SensorReadingKind kind) => switch (kind) {
  SensorReadingKind.regionSeed => 15000000,
  SensorReadingKind.pressure => 3000000,
  SensorReadingKind.illuminance => 5000000,
  _ => 500000,
};

bool _needsExplicitAccess(SensorCapability capability) =>
    (capability.family == SensorFamily.microphone ||
        capability.family == SensorFamily.location) &&
    capability.support == SensorSupport.available &&
    capability.permission == SensorPermission.required;
