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

enum SensorCalibrationPhase { audioNoiseFloor, pitchReference }

enum SensorSignalIssue {
  audioMissing,
  audioClipped,
  audioTooNoisy,
  pitchUnclear,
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
    this.calibrationPhase,
    this.calibrationRemainingMs,
    this.issue,
  });
  final ChannelSource source;
  final int value, timestampUs, quality, confidence, saturation;
  final SensorSignalState state;
  final String reason;
  final SensorCalibrationPhase? calibrationPhase;

  /// Remaining sampled duration, never elapsed UI time. Null when more valid
  /// samples are needed but a duration cannot yet be given.
  final int? calibrationRemainingMs;
  final SensorSignalIssue? issue;
}
