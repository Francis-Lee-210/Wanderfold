import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_replay.dart';
import 'package:journalocracy_mobile/gameplay/pressure_station.dart';
import 'package:journalocracy_mobile/gameplay/station_controller.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/sensors/sensor_signal.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../campaign/device_laboratories_test.dart' show finishPressure, walk;
import '../sensors/sensor_session_test.dart' show FakeDevice;

LevelSimulation pressureLevel() {
  final sim = LevelSimulation.fromV2(
    LevelDocumentV2.parse(
      jsonDecode(
        File('test/fixtures/device_experiments/pressure-lab.v2.json')
            .readAsStringSync(),
      ),
    ),
  );
  walk(sim, 208);
  sim.setPaused(true);
  return sim;
}

StationController controllerFor(LevelSimulation level, FakeDevice device) =>
    StationController(
      level,
      'pressure-island',
      nativeDevice: () => device,
      syntheticDevice: () => device,
      sensorClockUs: () => device.time,
    );

void ticks(StationController controller, int count) {
  for (var tick = 0; tick < count; tick++) {
    controller.advance(1 / 120);
  }
}

void acquirePressure(
  StationController controller,
  FakeDevice device, {
  double hPa = 1013.25,
}) {
  for (var sample = 0; sample < 5; sample++) {
    device.time = sample * 500000;
    device.emit(SensorReadingKind.pressure, [hPa]);
    ticks(controller, 1);
  }
}

class DelayedStopDevice extends FakeDevice {
  Completer<void>? stopping;
  @override
  Future<void> stop() async {
    await super.stop();
    await stopping?.future;
  }
}

void main() {
  test('pressure settling counts acquisition timestamps and resets on drift or loss', () {
    final window = PressureSettlingWindow();
    SensorSignal signal(
      int time,
      int value, {
      SensorSignalState state = SensorSignalState.ready,
    }) => SensorSignal(ChannelSource.pressure, value, time, state: state);
    final first = signal(0, 10);
    for (var tick = 0; tick < 720; tick++) {
      window.observe(first);
    }
    expect(window.accepts(first), false);
    window.observe(signal(500000, 20));
    window.observe(signal(1000000, 30));
    expect(window.accepts(signal(1000000, 30)), true);
    expect(window.accepts(signal(1500000, 30)), false);
    window.observe(signal(1500000, 51));
    expect(window.accepts(signal(1500000, 51)), false);
    window.observe(signal(2000000, 50));
    window.observe(signal(2500000, 50));
    expect(window.accepts(signal(2500000, 50)), true);
    window.observe(signal(2500000, 50, state: SensorSignalState.stale));
    expect(window.accepts(signal(2500000, 50)), false);
    window.observe(signal(3000000, 50));
    window.observe(signal(6500000, 50));
    expect(window.accepts(signal(6500000, 50)), false);
  });

  test(
    'ballast compensation preserves authored offsets and normalized bounds',
    () {
      for (final environment in [-1000, 0, 1000]) {
        for (final authored in [-1000, -500, 0, 1000]) {
          final balance = PressureBalance(
            environment: environment,
            authoredBallast: authored,
          );
          expect(balance.inputFor(environment), authored);
          expect(balance.inputFor(balance.minimumBallast), 1000);
          expect(balance.inputFor(balance.maximumBallast), -1000);
          expect(
            () => balance.inputFor(balance.minimumBallast - 1),
            throwsRangeError,
          );
        }
      }
      final lab = PressureBalance(environment: 0, authoredBallast: -500);
      expect(lab.inputFor(-500), 0);
      expect(lab.inputFor(0), -500);
    },
  );

  test('native and synthetic samples freeze once, then record equivalent ballast and replay exactly', () async {
    for (final mode in [StationInputMode.native, StationInputMode.synthetic]) {
      final level = pressureLevel();
      final device = FakeDevice();
      final controller = controllerFor(level, device);
      await controller.choose(mode);
      await controller.start();
      final roomTick = level.ticks;
      acquirePressure(controller, device);
      expect(controller.canCapturePressure, true);
      expect(controller.canConfirm, false);
      expect(controller.view.y, 640);
      expect(device.active, true);
      await controller.capturePressure();
      final expectedOrigin = mode == StationInputMode.native
          ? WorldInputOrigin.native
          : WorldInputOrigin.synthetic;
      expect(controller.pressureEnvironment!.origin, expectedOrigin);
      expect(controller.pressureEnvironment!.value, 0);
      expect(controller.view.y, closeTo(639.6, .001));
      expect(controller.pressureBallast, 0);
      expect(device.active, false);
      expect(controller.sensor!.running, false);
      expect(controller.canCapturePressure, false);
      final oldSession = device.session;
      device.time += 500000;
      device.emit(SensorReadingKind.pressure, [1043.25], epoch: oldSession);
      ticks(controller, 120);
      expect(controller.pressureEnvironment!.value, 0);
      expect(controller.view.y, closeTo(639.6, .001));
      controller.setPressureBallast(-500);
      ticks(controller, 159);
      controller.balancePressure();
      ticks(controller, 1);
      expect(controller.view.y, closeTo(576, .001));
      expect(level.mechanisms!.view('pressure-island').y, 640);
      expect(level.ticks, roomTick);
      await controller.stop();
      expect(controller.canAdjustPressure, false);
      expect(controller.canConfirm, true);
      final clip = WorldInputReplay.decode(
        controller.clip!.encode(),
        mapHash: controller.mapHash,
        entityId: controller.entityId,
        rulesVersion: controller.clip!.rulesVersion,
      );
      expect(clip.recordedOrigins, {
        expectedOrigin,
        WorldInputOrigin.equivalent,
      });
      await controller.confirm();
      expect(controller.pressureEnvironment, isNull);
      expect(
        controller.usage
            .completed(attempts: 1, durationMs: 1)
            .world[ChannelSource.pressure],
        containsAll([expectedOrigin, WorldInputOrigin.equivalent]),
      );
      level.setPaused(false);
      finishPressure(level);
      expect(level.deaths, 0);

      final replayLevel = pressureLevel();
      final replay = StationController(
        replayLevel,
        'pressure-island',
        replay: clip,
      );
      await replay.choose(StationInputMode.replay);
      await replay.start();
      ticks(replay, clip.durationTicks);
      await replay.confirm();
      expect(
        replayLevel.mechanisms!.view('pressure-island').y,
        closeTo(576, .001),
      );
      expect(
        replay.usage
            .completed(attempts: 1, durationMs: 1)
            .world[ChannelSource.pressure],
        [WorldInputOrigin.replay],
      );
      replayLevel.setPaused(false);
      finishPressure(replayLevel);
      expect(replayLevel.deaths, 0);
      controller.dispose();
      replay.dispose();
      await Future<void>.delayed(Duration.zero);
    }
  });

  test(
    'manual environment and ballast use the same official controller route',
    () async {
      final level = pressureLevel();
      final controller = StationController(level, 'pressure-island');
      await controller.start();
      controller.equivalent.setValue(ChannelSource.pressure, 0);
      expect(controller.canCapturePressure, true);
      await controller.capturePressure();
      controller.setPressureBallast(-500);
      ticks(controller, 159);
      controller.balancePressure();
      ticks(controller, 1);
      await controller.confirm();
      expect(controller.clip!.recordedOrigins, {WorldInputOrigin.equivalent});
      level.setPaused(false);
      finishPressure(level);
      expect(level.deaths, 0);
      controller.dispose();
    },
  );

  test('10, 20 and 50 Hz device readings settle through the live SensorSession path', () async {
    for (final frequency in [10, 20, 50]) {
      final device = FakeDevice();
      final controller = controllerFor(pressureLevel(), device);
      await controller.choose(StationInputMode.native);
      await controller.start();
      var acquisition = 0;
      for (var tick = 0; tick <= 240; tick++) {
        final clock = (tick * 1000000 / 120).round();
        while ((acquisition * 1000000 / frequency).round() <= clock) {
          device.time = (acquisition * 1000000 / frequency).round();
          device.emit(SensorReadingKind.pressure, [1013.25]);
          acquisition++;
        }
        device.time = clock;
        ticks(controller, 1);
        if (tick < 120) {
          expect(
            controller.sensor!.signal(ChannelSource.pressure).state,
            SensorSignalState.calibrating,
            reason: '$frequency Hz at $clock',
          );
        } else {
          expect(
            controller.sensor!.signal(ChannelSource.pressure).state,
            SensorSignalState.ready,
            reason: '$frequency Hz at $clock',
          );
        }
        expect(
          controller.canCapturePressure,
          tick == 240,
          reason: '$frequency Hz at $clock',
        );
      }
      expect(controller.view.y, 640);
      await controller.capturePressure();
      expect(controller.pressureEnvironment!.origin, WorldInputOrigin.native);
      expect(device.active, false);
      controller.dispose();
      await Future<void>.delayed(Duration.zero);
    }
  });

  test('unchanged, stale or denied pressure never becomes a capturable environment', () async {
    final level = pressureLevel();
    final device = FakeDevice();
    final controller = controllerFor(level, device);
    await controller.choose(StationInputMode.native);
    await controller.start();
    for (var sample = 0; sample < 3; sample++) {
      device.time = sample * 500000;
      device.emit(SensorReadingKind.pressure, [1013.25]);
      ticks(controller, 1);
    }
    ticks(controller, 720);
    expect(controller.canCapturePressure, false);
    await expectLater(controller.capturePressure(), throwsStateError);
    device.time = 4000001;
    ticks(controller, 1);
    expect(controller.canCapturePressure, false);
    device.denied.add(SensorFamily.barometer);
    await controller.sensor!.probe();
    expect(controller.canCapturePressure, false);
    expect(controller.canConfirm, false);
    expect(controller.view.y, 640);
    controller.dispose();
    await Future<void>.delayed(Duration.zero);
  });

  test('changing source and cancelling discard environment, ballast and unconfirmed motion', () async {
    final level = pressureLevel();
    final controller = StationController(level, 'pressure-island');
    await controller.start();
    await controller.capturePressure();
    controller.setPressureBallast(-500);
    ticks(controller, 100);
    expect(controller.view.y, lessThan(640));
    await controller.choose(StationInputMode.equivalent);
    expect(controller.pressureEnvironment, isNull);
    expect(controller.pressureBallast, isNull);
    expect(controller.view.y, 640);
    expect(controller.canConfirm, false);
    await controller.start();
    await controller.capturePressure();
    controller.setPressureBallast(-500);
    ticks(controller, 100);
    controller.dispose();
    expect(level.mechanisms!.view('pressure-island').y, 640);
  });

  test(
    'backgrounding during capture cleanup cannot revive the frozen sample',
    () async {
      final level = pressureLevel();
      final device = DelayedStopDevice();
      final controller = controllerFor(level, device);
      await controller.choose(StationInputMode.native);
      await controller.start();
      acquirePressure(controller, device);
      device.stopping = Completer<void>();
      final capture = controller.capturePressure();
      expect(controller.busy, true);
      controller.interrupt();
      expect(controller.pressureEnvironment, isNull);
      expect(controller.canConfirm, false);
      device.stopping!.complete();
      await capture;
      await Future<void>.delayed(Duration.zero);
      expect(controller.running, false);
      expect(device.active, false);
      expect(controller.pressureEnvironment, isNull);
      expect(level.mechanisms!.view('pressure-island').y, 640);
      controller.dispose();
      await Future<void>.delayed(Duration.zero);
    },
  );

  test(
    'backgrounding during Keep result rejects the stale station lease',
    () async {
      final level = pressureLevel();
      final controller = StationController(level, 'pressure-island');
      await controller.start();
      await controller.capturePressure();
      final keeping = controller.confirm();
      controller.interrupt();
      await expectLater(keeping, throwsStateError);
      expect(level.mechanisms!.view('pressure-island').y, 640);
      expect(controller.pressureEnvironment, isNull);
      expect(controller.canConfirm, false);
      controller.dispose();
    },
  );
}
