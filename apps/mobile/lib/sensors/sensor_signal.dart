import '../levels/component_catalogue.dart';

enum SensorSignalState {
  idle,
  calibrating,
  ready,
  degraded,
  stale,
  interrupted,
  denied,
  permissionRequired,
  unsupported,
}

class SensorSignal {
  const SensorSignal(
    this.source,
    this.value,
    this.timestampUs, {
    this.quality = 1000,
    this.confidence = 1000,
    this.saturation = 1000,
    this.state = SensorSignalState.ready,
    this.reason = '',
  });
  final ChannelSource source;
  final int value, timestampUs, quality, confidence, saturation;
  final SensorSignalState state;
  final String reason;
}
