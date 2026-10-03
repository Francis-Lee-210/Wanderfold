import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/presentation/home_motion.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

class MotionDevice implements SensorDevice {
  final stream = StreamController<Object>.broadcast(sync: true);
  final starts = <Set<SensorFamily>>[];
  int session = 0, stops = 0, prompts = 0;
  SensorPermission permission = SensorPermission.notRequired;
  Completer<void>? probeGate, stopGate;
  @override
  Stream<Object> get events => stream.stream;
  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async {
    await probeGate?.future;
    return {
      SensorFamily.accelerometer: SensorCapability(
        SensorFamily.accelerometer,
        SensorSupport.available,
        permission,
        '',
      ),
    };
  }

  @override
  Future<void> requestAccess(SensorFamily family) async {
    prompts++;
  }

  @override
  Future<int> readClock() async => 0;
  @override
  Future<void> start(Set<SensorFamily> families, int id) async {
    starts.add(families);
    session = id;
  }

  @override
  Future<void> stop() async {
    stops++;
    await stopGate?.future;
  }

  @override
  Future<void> dispose() async {
    await stop();
    await stream.close();
  }

  void reading(
    double x,
    double y, {
    int turns = 1,
    int? id,
    int timestamp = 0,
  }) => stream.add(
    SensorReading(
      session: id ?? session,
      kind: SensorReadingKind.gravity,
      timestampUs: timestamp,
      values: [x, y, 0],
      quarterTurns: turns,
    ),
  );
}

void main() {
  test('motion starts only accelerometer, recenters orientation and rejects old sessions', () async {
    final device = MotionDevice();
    final home = HomeMotionController(device: device);
    addTearDown(home.dispose);
    await home.setActive(true);
    expect(device.starts.single, {SensorFamily.accelerometer});
    expect(device.prompts, 0);
    device.reading(0, 0);
    device.reading(.2, .2);
    expect(home.offset.dx, greaterThan(0));
    expect(home.offset.dy, lessThan(0));
    device.reading(.2, .2, turns: 3);
    expect(home.offset, Offset.zero);
    device.reading(.4, .3, turns: 3);
    expect(home.offset.dx, lessThan(0));
    await home.prepareNavigation();
    expect(home.offset, Offset.zero);
    device.reading(1, 1);
    expect(home.offset, Offset.zero);
    await home.setActive(true);
    expect(
      device.starts.length,
      1,
      reason: 'Pending navigation cannot restart capture.',
    );
    await home.setActive(false);
    await home.setActive(true);
    device.reading(1, 1, id: 1);
    expect(home.offset, Offset.zero);
    await home.stop();
  });
  test(
    'denied or required access keeps static Home and never prompts',
    () async {
      for (final permission in [
        SensorPermission.required,
        SensorPermission.denied,
      ]) {
        final device = MotionDevice()..permission = permission;
        final home = HomeMotionController(device: device);
        await home.setActive(true);
        expect(device.starts, isEmpty);
        expect(device.prompts, 0);
        expect(home.offset, Offset.zero);
        home.dispose();
      }
    },
  );
  test(
    'covered Home invalidates pending probe without blocking navigation',
    () async {
      final device = MotionDevice()..probeGate = Completer<void>();
      final home = HomeMotionController(device: device);
      addTearDown(home.dispose);
      final start = home.setActive(true);
      await Future<void>.delayed(Duration.zero);
      await home.prepareNavigation();
      device.probeGate!.complete();
      await start;
      expect(device.starts, isEmpty);
    },
  );
  test(
    'returning Home waits for previous native cleanup before starting again',
    () async {
      final device = MotionDevice();
      final home = HomeMotionController(device: device);
      addTearDown(home.dispose);
      await home.setActive(true);
      device.stopGate = Completer<void>();
      final stop = home.setActive(false);
      final restart = home.setActive(true);
      await Future<void>.delayed(Duration.zero);
      expect(device.starts.length, 1);
      device.stopGate!.complete();
      await stop;
      await restart;
      expect(device.starts.length, 2);
      await home.stop();
    },
  );
}
