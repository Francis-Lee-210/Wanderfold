import '../levels/component_catalogue.dart';
import '../sensors/sensor_signal.dart';
import 'mechanism_lesson.dart';
import 'world/mechanism_simulation.dart';
import 'world/level_simulation.dart';

/// Presentation of sampled calibration and fixed-step mechanism progress.
/// Permission and capture ownership stay with the gameplay screen.
String microphoneGameplayStatus(
  MechanismView view,
  SensorSignal? signal, {
  LevelSimulation? world,
}) {
  if (view.active) {
    return MechanismLesson.forEntity(view.entity).ready;
  }
  if (signal?.state == SensorSignalState.calibrating) {
    final phase = signal?.calibrationPhase;
    if (phase == null) return 'Waiting for microphone…';
    final action = phase == SensorCalibrationPhase.pitchReference
        ? 'Hold this note'
        : 'Keep quiet';
    final remaining = signal?.calibrationRemainingMs;
    return remaining == null
        ? '$action · measuring…'
        : '$action · ${((remaining / 100).ceil() / 10).toStringAsFixed(1)}s';
  }
  if (signal?.state == SensorSignalState.degraded) {
    return switch (signal?.issue) {
      SensorSignalIssue.audioTooNoisy => 'Too noisy · find quiet',
      SensorSignalIssue.audioClipped => 'Sound distorted · try softer',
      SensorSignalIssue.audioMissing => 'No clear audio · check mic',
      SensorSignalIssue.pitchUnclear => 'Hum one clear, steady note',
      null => 'No clear audio · try again',
    };
  }
  final entity = view.entity;
  return switch (entity.kind) {
    ComponentKind.headlamp =>
      (world?.cavern?.lampSeconds ?? 0) > 0
          ? 'Lamp lit · sound again to refresh'
          : 'Make one short sound to light the lamp',
    ComponentKind.lightSwarm => 'Make one short sound to guide the lights',
    ComponentKind.piton =>
      world?.alpine?.confirmed.contains(entity.id) == true
          ? 'Anchor secured'
          : 'Make one short sound to secure the anchor',
    ComponentKind.blizzard =>
      world?.alpine?.resisting == true
          ? 'Keep sounding to resist the wind'
          : 'Make a steady sound on the slope',
    ComponentKind.rhythmLock => switch (view.rhythmFeedback) {
      RhythmFeedback.tooFast => 'Too fast · slow down',
      RhythmFeedback.timedOut => 'Timed out · try again',
      RhythmFeedback.none =>
        view.beats > 0
            ? '${view.beats}/${entity.integer('beats')} beats · keep pace'
            : '${entity.integer('beats')} beats · '
                  '${(entity.integer('intervalMs') / 1000).toStringAsFixed(1)}s apart',
    },
    ComponentKind.echoBellows =>
      view.progress > 0
          ? 'Keep sounding… ${(view.progress * 100).floor()}%'
          : 'Make a steady sound',
    ComponentKind.quietCrystal =>
      view.progress > 0
          ? 'Keep quiet… ${(view.progress * 100).floor()}%'
          : 'Stay quiet to grow the crystal',
    ComponentKind.pitchBloom =>
      view.progress > 0
          ? 'Hold this note… ${(view.progress * 100).floor()}%'
          : (view.inputValue ?? 0) < entity.integer('target')
          ? 'Hum a little higher'
          : 'Hum a little lower',
    _ => MechanismLesson.forEntity(entity).action,
  };
}
