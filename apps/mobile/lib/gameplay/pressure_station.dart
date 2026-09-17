import '../sensors/sensor_signal.dart';

/// A bounded settling check over distinct, normalized acquisition results.
/// These provisional tolerances describe game input, not measured device accuracy.
class PressureSettlingWindow {
  static const minimumSpanUs = 1000000;
  static const maximumGapUs = 3000000;
  static const maximumRange = 20;
  SensorSignal? _first, _last;
  int _count = 0, _low = 0, _high = 0;

  void clear() {
    _first = _last = null;
    _count = _low = _high = 0;
  }

  void observe(SensorSignal signal) {
    if (signal.state != SensorSignalState.ready || signal.quality < 500) {
      clear();
      return;
    }
    if (_last != null) {
      final gap = signal.timestampUs - _last!.timestampUs;
      if (gap == 0) return;
      if (gap < 0 || gap > maximumGapUs) clear();
    }
    if (_first != null) {
      if (signal.value < _low) _low = signal.value;
      if (signal.value > _high) _high = signal.value;
      if (_high - _low > maximumRange) clear();
    }
    if (_first == null) {
      _first = signal;
      _low = _high = signal.value;
    }
    _last = signal;
    // Retain elapsed coverage, not a fixed number of high-frequency readings.
    if (_count < 3) _count++;
  }

  bool accepts(SensorSignal signal) =>
      signal.state == SensorSignalState.ready &&
      signal.quality >= 500 &&
      _count >= 3 &&
      signal.timestampUs == _last!.timestampUs &&
      signal.value == _last!.value &&
      _last!.timestampUs - _first!.timestampUs >= minimumSpanUs;
}

/// Converts a temporary player ballast into the existing normalized pressure
/// channel while compensating for the map's immutable authored ballast.
class PressureBalance {
  PressureBalance({required this.environment, required this.authoredBallast}) {
    RangeError.checkValueInInterval(environment, -1000, 1000, 'environment');
    RangeError.checkValueInInterval(
      authoredBallast,
      -1000,
      1000,
      'authoredBallast',
    );
  }

  final int environment, authoredBallast;
  int get minimumBallast => environment + authoredBallast - 1000;
  int get maximumBallast => environment + authoredBallast + 1000;

  int inputFor(int ballast) {
    RangeError.checkValueInInterval(
      ballast,
      minimumBallast,
      maximumBallast,
      'ballast',
    );
    return authoredBallast + environment - ballast;
  }
}
