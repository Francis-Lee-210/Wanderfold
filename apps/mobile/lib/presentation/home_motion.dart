import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

/// Decorative, permission-free motion. This owner releases the native bridge
/// before navigation hands it to a level. No media or location families start.
class HomeMotionController extends ChangeNotifier {
  HomeMotionController({SensorDevice? device})
    : _device = device ?? NativeSensorDevice();
  final SensorDevice _device;
  StreamSubscription<Object>? _subscription;
  Timer? _stale;
  Future<void>? _starting;
  Future<void>? _stopping;
  final _clock = Stopwatch();
  int _epoch = 0, _nativeClock = 0, _last = 0;
  int? _orientation;
  Offset? _neutral;
  Offset offset = Offset.zero;
  bool _active = false, _closed = false;
  bool _ownsDevice = false;
  bool _navigationPending = false;
  Future<void> prepareNavigation() async {
    _navigationPending = true;
    await stop();
  }

  Future<void> setActive(bool active) async {
    if (!active) _navigationPending = false;
    if (_closed || active == _active || (active && _navigationPending)) return;
    if (!active) {
      await stop();
      return;
    }
    _active = true;
    final epoch = ++_epoch;
    _starting = _start(epoch);
    await _starting;
  }

  Future<void> _start(int epoch) async {
    try {
      await _stopping;
      if (_closed || epoch != _epoch || !_active) return;
      final capabilities = await _device.probe();
      if (_closed || epoch != _epoch || !_active) return;
      final motion = capabilities[SensorFamily.accelerometer];
      if (motion?.support != SensorSupport.available ||
          ![
            SensorPermission.notRequired,
            SensorPermission.granted,
          ].contains(motion?.permission)) {
        return;
      }
      _nativeClock = await _device.readClock();
      if (_closed || epoch != _epoch || !_active) return;
      _clock
        ..reset()
        ..start();
      _last = 0;
      _subscription = _device.events.listen(
        (event) => _reading(event, epoch),
        onError: (Object _) {
          if (epoch == _epoch) unawaited(stop());
        },
      );
      _stale = Timer.periodic(const Duration(milliseconds: 250), (_) {
        if (_clock.elapsedMilliseconds - _last > 500) {
          _neutral = null;
          _set(Offset.zero);
        }
      });
      _ownsDevice = true;
      await _device.start({SensorFamily.accelerometer}, epoch);
    } catch (_) {
      if (epoch == _epoch) {
        _active = false;
        _stale?.cancel();
        _stale = null;
        await _subscription?.cancel();
        _subscription = null;
        _set(Offset.zero);
        try {
          if (_ownsDevice) await _device.stop();
        } catch (_) {
          /* Static fallback. */
        }
        _ownsDevice = false;
      }
    }
  }

  void _reading(Object event, int epoch) {
    if (_closed || !_active || epoch != _epoch) return;
    if (event is SensorFault && event.session == epoch) {
      unawaited(stop());
      return;
    }
    if (event is! SensorReading ||
        event.session != epoch ||
        event.kind != SensorReadingKind.gravity ||
        event.quality < 600) {
      return;
    }
    final age = _nativeClock + _clock.elapsedMicroseconds - event.timestampUs;
    if (age > 500000 || age < -50000) return;
    final x = event.values[0], y = event.values[1];
    final point = switch (event.quarterTurns) {
      1 => Offset(y, -x),
      2 => Offset(-x, -y),
      3 => Offset(-y, x),
      _ => Offset(x, y),
    };
    if (_orientation != event.quarterTurns) {
      _orientation = event.quarterTurns;
      _neutral = null;
      _set(Offset.zero);
    }
    _last = _clock.elapsedMilliseconds;
    _neutral ??= point;
    final delta = point - _neutral!;
    final target = Offset(
      (delta.dx / .32).clamp(-1.0, 1.0),
      (delta.dy / .32).clamp(-1.0, 1.0),
    );
    _set(Offset.lerp(offset, target, .16)!);
  }

  void _set(Offset value) {
    if (_closed || offset == value) return;
    offset = value;
    notifyListeners();
  }

  Future<void> stop() {
    _active = false;
    ++_epoch;
    _stale?.cancel();
    _stale = null;
    final subscription = _subscription;
    _subscription = null;
    final ownsDevice = _ownsDevice;
    _ownsDevice = false;
    final starting = _starting;
    _neutral = null;
    _orientation = null;
    _set(Offset.zero);
    return _stopping ??= _release(
      subscription,
      ownsDevice,
      starting,
    ).whenComplete(() => _stopping = null);
  }

  Future<void> _release(
    StreamSubscription<Object>? subscription,
    bool owns,
    Future<void>? starting,
  ) async {
    await subscription?.cancel();
    if (owns) {
      try {
        await _device.stop();
      } catch (_) {
        /* Static fallback. */
      }
      await starting;
    }
    _clock.stop();
  }

  @override
  void dispose() {
    _closed = true;
    _active = false;
    ++_epoch;
    _stale?.cancel();
    _subscription?.cancel();
    unawaited(_device.dispose().catchError((Object _) {}));
    super.dispose();
  }
}
