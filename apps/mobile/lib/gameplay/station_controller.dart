import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../levels/component_catalogue.dart';
import '../sensors/media_sensor_device.dart';
import '../sensors/sensor_session.dart';
import '../sensors/synthetic_sensor_device.dart';
import 'input/equivalent_world_input.dart';
import 'input/world_input_frame.dart';
import 'input/world_input_replay.dart';
import 'pressure_station.dart';
import 'run_completion.dart';
import 'world/level_simulation.dart';
import 'world/mechanism_simulation.dart';
import 'world/compass_bridge.dart';

enum StationInputMode { equivalent, native, synthetic, replay }

/// Owns one stationary simulation transaction and its replaceable input source.
/// The parent level is paused. Device ownership never enters the physics layer.
class StationController extends ChangeNotifier {
  StationController(
    this.level,
    this.entityId, {
    WorldInputReplay? replay,
    SensorDevice Function()? nativeDevice,
    SensorDevice Function()? syntheticDevice,
    this.sensorClockUs,
    this.motionSensitivity = 100,
  }) : _nativeDevice = nativeDevice ?? MediaSensorDevice.new,
       _syntheticDevice = syntheticDevice ?? SyntheticSensorDevice.new {
    _station = level.beginStation(entityId);
    equivalent = EquivalentWorldInput([_station.source]);
    _resetEquivalent();
    clip = replay;
  }
  final LevelSimulation level;
  final String entityId;
  final int motionSensitivity;
  final SensorDevice Function() _nativeDevice;
  final SensorDevice Function() _syntheticDevice;
  final int Function()? sensorClockUs;
  late MechanismStation _station;
  late final EquivalentWorldInput equivalent;
  SensorSession? sensor;
  WorldInputReplay? clip;
  WorldReplayRecorder? _recorder;
  WorldReplayPlayer? _player;
  RunInputUsage usage = RunInputUsage();
  StationInputMode mode = StationInputMode.equivalent;
  SyntheticScene scene = SyntheticScene.steady;
  bool _closed = false, busy = false, running = false;
  bool _pulseApplied = false;
  bool _previewValid = true;
  double _accumulator = 0;
  int _generation = 0;
  final _pressureWindow = PressureSettlingWindow();
  WorldSample? _pressureEnvironment;
  PressureBalance? _pressureBalance;
  int? _pressureBallast;
  String message =
      'Choose an input, then start. The traveller and game clock are paused.';
  MechanismView get view => preview.view(entityId);

  /// Presentation reads the same fork that confirmation will apply.
  MechanismSimulation get preview =>
      _previewValid ? _station.preview : level.mechanisms!;
  bool get previewValid => _previewValid;
  bool get pressureSampling =>
      view.entity.kind == ComponentKind.pressureLift &&
      mode != StationInputMode.replay;
  WorldSample? get pressureEnvironment => _pressureEnvironment;
  int? get pressureBallast => _pressureBallast;
  int? get minimumPressureBallast => _pressureBalance?.minimumBallast;
  int? get maximumPressureBallast => _pressureBalance?.maximumBallast;
  bool get canCapturePressure {
    if (_closed ||
        busy ||
        !running ||
        !pressureSampling ||
        _pressureEnvironment != null) {
      return false;
    }
    if (mode == StationInputMode.equivalent) {
      return equivalent.enabled(ChannelSource.pressure);
    }
    return sensor?.running == true &&
        _pressureWindow.accepts(sensor!.signal(ChannelSource.pressure));
  }

  bool get canAdjustPressure =>
      !_closed &&
      !busy &&
      running &&
      pressureSampling &&
      _pressureEnvironment != null;
  bool get canConfirm =>
      !_closed &&
      !busy &&
      _station.canConfirm &&
      (!pressureSampling || _pressureEnvironment != null) &&
      interactionReady;

  /// Positionable objects may be kept anywhere. Discrete puzzles must show
  /// their completed state before the primary action sends the player onward.
  bool get interactionReady => switch (view.entity.kind) {
    ComponentKind.railPlatform ||
    ComponentKind.windField ||
    ComponentKind.pressureLift => true,
    ComponentKind.resonanceSwitch => _pulseApplied,
    _ => view.active,
  };
  int get capturedTicks => _recorder?.durationTicks ?? clip?.durationTicks ?? 0;
  String get mapHash => level.mechanisms!.level.contentHash;

  void _notify() {
    if (!_closed) notifyListeners();
  }

  void _clearPressure() {
    _pressureWindow.clear();
    _pressureEnvironment = null;
    _pressureBalance = null;
    _pressureBallast = null;
  }

  WorldInputFrame _sourceFrame(int tick) => switch (mode) {
    StationInputMode.equivalent => equivalent.takeFrame(tick),
    StationInputMode.replay => _player!.takeFrame(tick),
    _ => sensor!.takeFrame(tick),
  };

  void _stepPreview(WorldInputFrame frame) {
    final tick = _station.tick + 1;
    _station.step(frame);
    if (view.entity.kind == ComponentKind.resonanceSwitch && view.active) {
      _pulseApplied = true;
    }
    usage.world(frame, tick);
    _recorder?.add(tick, frame);
  }

  /// Accept one real environment frame before switching to manual ballast.
  /// Its original origin is recorded; subsequent derived controls are equivalent.
  Future<void> capturePressure() async {
    if (!canCapturePressure) {
      throw StateError('A settled pressure sample is needed');
    }
    final tick = _station.tick + 1;
    final frame = _sourceFrame(tick);
    final sample = frame.usable(ChannelSource.pressure, tick);
    if (sample == null) {
      throw StateError('Pressure sample is no longer available');
    }
    final generation = ++_generation;
    busy = true;
    running = false;
    _accumulator = 0;
    _stepPreview(frame);
    _pressureEnvironment = sample;
    _pressureBalance = PressureBalance(
      environment: sample.value,
      authoredBallast: view.entity.integer('ballast'),
    );
    _pressureBallast = sample.value;
    _pressureWindow.clear();
    equivalent.clear();
    await sensor?.stop();
    if (_closed || generation != _generation) return;
    busy = false;
    running = _recorder?.recording == true;
    if (!running) await _stopCapture();
    if (_closed || generation != _generation) return;
    message = running
        ? 'Environment captured. Lower ballast to raise the island, then balance it and keep the result.'
        : 'Input clip is full. Keep the result or sample again.';
    _notify();
  }

  void setPressureBallast(int value) {
    if (!canAdjustPressure) {
      throw StateError('Capture pressure before adjusting ballast');
    }
    _pressureBalance!.inputFor(value);
    _pressureBallast = value;
    _notify();
  }

  void balancePressure() {
    if (!canAdjustPressure) throw StateError('No captured pressure to balance');
    setPressureBallast(_pressureEnvironment!.value);
  }

  Future<void> choose(StationInputMode next) async {
    final generation = ++_generation;
    busy = true;
    _clearPressure();
    _pulseApplied = false;
    await _stopCapture();
    if (_closed || generation != _generation) return;
    await sensor?.close();
    if (_closed || generation != _generation) return;
    sensor = null;
    mode = next;
    _station.cancel();
    _station = level.beginStation(entityId);
    _previewValid = true;
    if (next == StationInputMode.native || next == StationInputMode.synthetic) {
      sensor = SensorSession(
        device: next == StationInputMode.native
            ? _nativeDevice()
            : _syntheticDevice(),
        origin: next == StationInputMode.native
            ? WorldInputOrigin.native
            : WorldInputOrigin.synthetic,
        motionSensitivity: motionSensitivity,
        rotationRangeDegrees:
            view.entity.kind == ComponentKind.prismBridge &&
                view.entity.definitionVersion >= 2
            ? 180
            : 25,
        clockUs: sensorClockUs,
      );
      sensor!.addListener(_notify);
      await sensor!.probe();
    }
    if (_closed || generation != _generation) return;
    busy = false;
    message = 'Start explicitly when ready. Changing input resets the station preview.';
    _notify();
  }

  Future<void> requestAccess(SensorFamily family) async {
    if (busy || _closed) return;
    final generation = ++_generation;
    busy = true;
    _clearPressure();
    await _stopCapture();
    if (_closed || generation != _generation) return;
    await sensor?.requestAccess(family);
    if (_closed || generation != _generation) return;
    busy = false;
    _notify();
  }

  Future<void> start() async {
    if (busy || _closed) return;
    final generation = ++_generation;
    busy = true;
    _clearPressure();
    _pulseApplied = false;
    await _stopCapture();
    if (_closed || generation != _generation) return;
    _station.cancel();
    _station = level.beginStation(entityId);
    _previewValid = true;
    usage = RunInputUsage();
    _player = null;
    _recorder = null;
    try {
      if (mode == StationInputMode.replay) {
        if (clip == null) {
          throw StateError('Record or import an input replay first.');
        }
        final verified = WorldInputReplay.decode(
          clip!.encode(),
          mapHash: mapHash,
          entityId: entityId,
          rulesVersion: MechanismStation.rulesVersion,
        );
        if (verified.sources.length != 1 ||
            verified.sources.single != _station.source) {
          throw const FormatException(
            'Replay uses a different mechanism channel.',
          );
        }
        _player = verified.play(startTick: _station.tick + 1);
      } else {
        if (mode == StationInputMode.equivalent) {
          equivalent.setEnabled(_station.source, true);
        } else {
          if (sensor!.device case final SyntheticSensorDevice device) {
            device.scene = scene;
          }
          await sensor!.start([_station.source]);
          if (_closed || generation != _generation) return;
          if (!sensor!.running) {
            message = sensor!.message;
            busy = false;
            _notify();
            return;
          }
        }
        _recorder = WorldReplayRecorder(
          mapHash: mapHash,
          entityId: entityId,
          rulesVersion: MechanismStation.rulesVersion,
          sources: [_station.source],
          startTick: _station.tick + 1,
        );
      }
      _accumulator = 0;
      running = true;
      message = mode == StationInputMode.replay
          ? 'Replay input · recorded origins: ${clip!.recordedOrigins.map((o) => o.name).join(', ')}'
          : pressureSampling
          ? 'Choose a manual environment value or wait for steady pressure, then use this sample.'
          : 'Previewing ${mode.name} input. Keep result to apply it to this room.';
    } catch (_) {
      message =
          'Input could not start. Check the selected source or replay context.';
    }
    busy = false;
    _notify();
  }

  void advance(double seconds) {
    if (!running || busy || _closed) return;
    _accumulator += seconds.isFinite ? seconds.clamp(0, .1) : 0;
    var steps = 0;
    while (_accumulator + 1e-12 >= level.tuning.fixedStep &&
        steps++ < 8 &&
        running) {
      final tick = _station.tick + 1;
      final WorldInputFrame frame;
      if (pressureSampling && _pressureEnvironment == null) {
        if (sensor != null) {
          _pressureWindow.observe(sensor!.signal(ChannelSource.pressure));
        }
        frame = WorldInputFrame.empty;
      } else if (pressureSampling) {
        frame = WorldInputFrame({
          ChannelSource.pressure: WorldSample(
            value: _pressureBalance!.inputFor(_pressureBallast!),
            tick: tick,
            origin: WorldInputOrigin.equivalent,
          ),
        });
      } else {
        frame = _sourceFrame(tick);
      }
      _stepPreview(frame);
      _accumulator -= level.tuning.fixedStep;
      if (_player?.finished == true || _recorder?.recording == false) {
        unawaited(_stopCapture());
        message = mode == StationInputMode.replay
            ? 'Replay finished. Keep the result or start again.'
            : 'The 60-second input clip is full. Keep the result or start again.';
      }
    }
    if (steps >= 8) _accumulator = 0;
    _notify();
  }

  Future<void> stop() async {
    final generation = ++_generation;
    busy = false;
    await _stopCapture();
    if (_closed || generation != _generation) return;
    message = 'Stopped. Keep the previewed result or start again.';
    _notify();
  }

  Future<void> _stopCapture() async {
    running = false;
    _accumulator = 0;
    _pressureWindow.clear();
    _resetEquivalent();
    if (_recorder != null && _recorder!.durationTicks > 0) {
      clip = _recorder!.finish();
    }
    _recorder = null;
    await sensor?.stop();
    _notify();
  }

  void _resetEquivalent() {
    equivalent.clear();
    // Each new touch attempt starts opposite its authored target. The channel's
    // default zero is north, which otherwise solves North Garden on Start alone.
    if (_station.source == ChannelSource.heading) {
      equivalent.setValue(
        ChannelSource.heading,
        (compassTarget(_station.preview.view(entityId).entity) + 500) % 1000,
      );
    }
  }

  void importReplay(String text) {
    if (running || busy) throw StateError('Stop before importing');
    final candidate = WorldInputReplay.decode(
      text,
      mapHash: mapHash,
      entityId: entityId,
      rulesVersion: MechanismStation.rulesVersion,
    );
    if (candidate.sources.length != 1 ||
        candidate.sources.single != _station.source) {
      throw const FormatException('Replay channel differs from this mechanism');
    }
    clip = candidate;
    message = 'Input replay loaded. Select Replay and Start.';
    _notify();
  }

  Future<void> confirm() async {
    if (!canConfirm) throw StateError('No valid station result');
    final generation = ++_generation;
    busy = true;
    try {
      await _stopCapture();
      if (_closed) return;
      if (generation != _generation) {
        throw StateError('Station was interrupted');
      }
      _station.confirm();
      _clearPressure();
    } finally {
      if (!_closed && generation == _generation) {
        busy = false;
        _notify();
      }
    }
  }

  /// Backgrounding cancels unconfirmed state and immediately stops ownership.
  void interrupt() {
    ++_generation;
    busy = false;
    _clearPressure();
    _pulseApplied = false;
    _previewValid = false;
    _station.cancel();
    unawaited(_stopCapture());
    message = 'Sampling stopped while inactive. Start again when ready.';
    _notify();
  }

  @override
  void dispose() {
    if (_closed) return;
    _closed = true;
    ++_generation;
    _clearPressure();
    _station.cancel();
    running = false;
    if (_recorder != null && _recorder!.durationTicks > 0) {
      clip = _recorder!.finish();
    }
    _recorder = null;
    equivalent.clear();
    sensor?.dispose();
    super.dispose();
  }
}
