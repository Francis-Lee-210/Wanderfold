import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/gameplay_sensor_input.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

class _MotionDevice implements SensorDevice {
  final eventsController = StreamController<Object>.broadcast(sync: true);
  int time = 0, session = 0;
  bool active = false;
  bool failDispose = false;
  Completer<void>? starting;
  @override
  Stream<Object> get events => eventsController.stream;
  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async => {
    for (final family in SensorFamily.values)
      family: SensorCapability(
        family,
        SensorSupport.available,
        SensorPermission.notRequired,
        'test',
      ),
  };
  @override
  Future<void> requestAccess(SensorFamily family) async {}
  @override
  Future<void> start(Set<SensorFamily> families, int id) async {
    session = id;
    active = true;
    await starting?.future;
  }

  @override
  Future<int> readClock() async => time;
  void gravity() => eventsController.add(
    SensorReading(
      session: session,
      kind: SensorReadingKind.gravity,
      timestampUs: time,
      values: const [0, 0, -1],
      quality: 1000,
      quarterTurns: 1,
    ),
  );
  @override
  Future<void> stop() async {
    active = false;
  }

  @override
  Future<void> dispose() async {
    await stop();
    await eventsController.close();
    if (failDispose) throw StateError('Fixture cleanup failure');
  }
}

void main() {
  test(
    'a failed old device cleanup does not poison future explicit starts',
    () async {
      final old = _MotionDevice()..failDispose = true;
      final fresh = _MotionDevice();
      var count = 0;
      final input = GameplaySensorInput(device: () => count++ == 0 ? old : fresh);
      await input.start('boat', ChannelSource.tiltX);
      await input.stop();
      await input.start('lift', ChannelSource.tiltY);
      expect(input.targetId, 'lift');
      expect(fresh.active, isTrue);
      expect(input.busy, isFalse);
      await input.stop();
    },
  );
  test('native onboard input needs calibration, owns its channel and stops when leaving', () async {
    final device = _MotionDevice();
    final input = GameplaySensorInput(
      device: () => device,
      clockUs: () => device.time,
    );
    addTearDown(input.stop);
    await input.start('boat', ChannelSource.tiltX);
    WorldInputFrame held(int tick) => WorldInputFrame({
      ChannelSource.tiltX: WorldSample(
        value: 700,
        tick: tick,
        origin: WorldInputOrigin.equivalent,
      ),
      ChannelSource.heading: WorldSample(
        value: 250,
        tick: tick,
        origin: WorldInputOrigin.equivalent,
      ),
    });
    expect(input.takeFrame(1, 'boat', held(1)).samples.keys, [
      ChannelSource.heading,
    ]);
    for (var i = 1; i <= 24; i++) {
      device.time = i * 33334;
      device.gravity();
    }
    final frame = input.takeFrame(100, 'boat', held(100));
    expect(frame.samples[ChannelSource.tiltX]?.origin, WorldInputOrigin.native);
    expect(frame.samples[ChannelSource.tiltX]?.value, 0);
    device.time += 1000000;
    expect(
      input.takeFrame(220, 'boat', held(220)).samples[ChannelSource.tiltX],
      isNull,
    );
    input.takeFrame(221, null, WorldInputFrame.empty);
    expect(input.selected, isFalse);
    await input.stop();
    expect(device.active, isFalse);
  });

  test(
    'leaving or pausing during native startup cannot start a late capture',
    () async {
      final device = _MotionDevice()..starting = Completer<void>();
      final input = GameplaySensorInput(
        device: () => device,
        clockUs: () => device.time,
      );
      final start = input.start('lift', ChannelSource.tiltY);
      await Future<void>.delayed(Duration.zero);
      final stop = input.stop();
      expect(input.selected, isFalse);
      expect(
        input.takeFrame(1, 'lift', WorldInputFrame.empty).samples,
        isEmpty,
      );
      device.starting!.complete();
      await Future.wait([start, stop]);
      expect(device.active, isFalse);
      expect(input.busy, isFalse);
      expect(
        input.takeFrame(2, 'lift', WorldInputFrame.empty).samples,
        isEmpty,
      );
    },
  );
}
