import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/sensor_features.dart';
import 'package:journalocracy_mobile/sensors/sensor_session.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

class FakeDevice implements SensorDevice {
  final controller = StreamController<Object>.broadcast(sync: true);
  int session = 0, time = 0, starts = 0, stops = 0;
  bool active = false;
  int handshakeDelay = 0;
  Completer<void>? gate;
  final denied = <SensorFamily>{};
  final required = <SensorFamily>{};
  int accessRequests = 0;
  Set<SensorFamily> requested = {};
  @override
  Stream<Object> get events => controller.stream;
  @override
  Future<void> requestAccess(SensorFamily family) async {
    accessRequests++;
    required.remove(family);
  }

  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async => {
    for (final f in SensorFamily.values)
      f: SensorCapability(
        f,
        SensorSupport.available,
        denied.contains(f)
            ? SensorPermission.denied
            : required.contains(f)
            ? SensorPermission.required
            : SensorPermission.notRequired,
        'fixture',
      ),
  };
  @override
  Future<void> start(Set<SensorFamily> families, int id) async {
    requested = families;
    starts++;
    session = id;
    active = true;
    await gate?.future;
  }

  @override
  Future<int> readClock() async {
    time += handshakeDelay;
    return 1000000 + time;
  }

  void emit(
    SensorReadingKind kind,
    List<double> values, {
    int? at,
    int? epoch,
    int quality = 1000,
  }) => controller.add(
    SensorReading(
      session: epoch ?? session,
      kind: kind,
      timestampUs: 1000000 + (at ?? time),
      values: values,
      quality: quality,
      quarterTurns: 1,
    ),
  );
  @override
  Future<void> stop() async {
    stops++;
    active = false;
  }

  @override
  Future<void> dispose() async {
    await stop();
    await controller.close();
  }
}

void main() {
  late FakeDevice d;
  late SensorSession s;
  setUp(() {
    d = FakeDevice();
    s = SensorSession(
      device: d,
      origin: WorldInputOrigin.native,
      clockUs: () => d.time,
    );
  });
  tearDown(() async => s.close());

  test('single region result survives slow combined media startup without a fresh timestamp', () async {
    d.gate = Completer<void>();
    final starting = s.start([
      ChannelSource.regionSeed,
      ChannelSource.audioLevel,
    ]);
    await Future<void>.delayed(Duration.zero);
    d.emit(SensorReadingKind.regionSeed, [734]);
    d.time = 5000000;
    d.gate!.complete();
    await starting;
    expect(s.takeFrame(600).samples[ChannelSource.regionSeed]?.value, 734);
    expect(s.signal(ChannelSource.regionSeed).timestampUs, 0);
    d.time = 300000001;
    expect(s.takeFrame(36001).samples, isEmpty);
  });

  test(
    'location needs explicit access and allows a bounded single-fix wait',
    () async {
      d.required.add(SensorFamily.location);
      await s.start([ChannelSource.regionSeed]);
      expect(
        s.signal(ChannelSource.regionSeed).state,
        SensorSignalState.permissionRequired,
      );
      expect(d.starts, 0);
      await s.requestAccess(SensorFamily.location);
      expect(d.accessRequests, 1);
      expect(d.starts, 0);
      await s.start([ChannelSource.regionSeed]);
      d.time = 14000000;
      expect(
        s.signal(ChannelSource.regionSeed).state,
        SensorSignalState.calibrating,
      );
      d.time = 15000001;
      expect(s.signal(ChannelSource.regionSeed).state, SensorSignalState.stale);
      expect(s.takeFrame(1800).samples, isEmpty);
    },
  );

  test('one region seed is held for five minutes but a clear or new generation discards it', () async {
    await s.start([ChannelSource.regionSeed]);
    d.emit(SensorReadingKind.regionSeed, [734], quality: 600);
    final initial = s.takeFrame(1).samples[ChannelSource.regionSeed]!;
    expect(initial.value, 734);
    expect(initial.origin, WorldInputOrigin.native);
    expect(initial.quality, 600);
    d.time = 299000000;
    expect(
      s.takeFrame(35880).usable(ChannelSource.regionSeed, 35880)?.value,
      734,
    );
    d.time = 300000001;
    expect(s.signal(ChannelSource.regionSeed).state, SensorSignalState.stale);
    expect(s.takeFrame(36001).samples, isEmpty);
    d.emit(SensorReadingKind.regionSeed, [267]);
    expect(s.takeFrame(36002).samples[ChannelSource.regionSeed]?.value, 267);
    d.time++;
    s.clearInput();
    d.emit(SensorReadingKind.regionSeed, [734], at: d.time - 1);
    expect(s.takeFrame(36003).samples, isEmpty);
    final old = d.session;
    await s.stop();
    await s.start([ChannelSource.regionSeed]);
    d.emit(SensorReadingKind.regionSeed, [734], epoch: old);
    expect(s.takeFrame(36004).samples, isEmpty);
    d.emit(SensorReadingKind.regionSeed, [267]);
    expect(s.takeFrame(36005).samples[ChannelSource.regionSeed]?.value, 267);
  });

  test(
    'location faults never invent a zero seed or preserve a denied seed',
    () async {
      await s.start([ChannelSource.regionSeed]);
      d.controller.add(
        SensorFault(
          d.session,
          SensorFamily.location,
          'Single-fix timeout fixture',
        ),
      );
      expect(
        s.signal(ChannelSource.regionSeed).state,
        SensorSignalState.degraded,
      );
      expect(s.takeFrame(1).samples, isEmpty);
      d.time++;
      d.emit(SensorReadingKind.regionSeed, [734]);
      expect(s.takeFrame(2).samples, isNotEmpty);
      d.controller.add(
        SensorFault(
          d.session,
          SensorFamily.location,
          'Revoked fixture',
          denied: true,
        ),
      );
      expect(
        s.signal(ChannelSource.regionSeed).state,
        SensorSignalState.denied,
      );
      expect(s.takeFrame(3).samples, isEmpty);
    },
  );

  test('coarse seed boundary rejects coordinates, fractions and out-of-range values', () {
    for (final values in <List<double>>[
      [1, 2],
      [-1],
      [1001],
      [12.5],
      [double.nan],
      [double.infinity],
    ]) {
      expect(
        () => SensorReading(
          session: 1,
          kind: SensorReadingKind.regionSeed,
          timestampUs: 0,
          values: values,
        ),
        throwsFormatException,
      );
    }
    for (final value in [0.0, 734.0, 1000.0]) {
      expect(
        SensorFeatures([ChannelSource.regionSeed])
            .ingest(
              SensorReading(
                session: 1,
                kind: SensorReadingKind.regionSeed,
                timestampUs: 0,
                values: [value],
              ),
            )
            .single
            .value,
        value.toInt(),
      );
    }
  });

  test('media access required stays explicit without starting capture or aging into stale', () async {
    d.required.add(SensorFamily.microphone);
    await s.start([ChannelSource.audioLevel]);
    d.time = 5000000;
    expect(
      s.signal(ChannelSource.audioLevel).state,
      SensorSignalState.permissionRequired,
    );
    expect(s.running, false);
    expect(d.starts, 0);
    expect(d.accessRequests, 0);
    await s.requestAccess(SensorFamily.microphone);
    expect(d.accessRequests, 1);
    expect(d.starts, 0);
    await s.start([ChannelSource.audioLevel]);
    expect(d.starts, 1);
  });
  test(
    'terminal capture failure leaves the session stopped and interrupted',
    () async {
      await s.start([ChannelSource.audioLevel]);
      d.controller.add(
        SensorFault(
          d.session,
          SensorFamily.microphone,
          'Audio interrupted fixture',
          terminal: true,
        ),
      );
      await Future<void>.delayed(Duration.zero);
      expect(s.running, false);
      expect(d.active, false);
      expect(
        s.signal(ChannelSource.audioLevel).state,
        SensorSignalState.interrupted,
      );
      expect(s.takeFrame(100).samples, isEmpty);
      expect(s.message, 'Audio interrupted fixture');
      await s.start([ChannelSource.audioLevel]);
      expect(s.running, true);
      expect(
        s.signal(ChannelSource.audioLevel).state,
        SensorSignalState.calibrating,
      );
    },
  );

  test(
    'camera confidence and saturation reach the world frame unchanged',
    () async {
      await s.start([ChannelSource.cameraHue]);
      d.emit(SensorReadingKind.cameraFeatures, [0.5, 0.33, 0.42, 0.72, 0, 0]);
      final sample = s.takeFrame(10).samples[ChannelSource.cameraHue]!;
      expect(sample.value, 330);
      expect(sample.quality, 720);
      expect(sample.confidence, 720);
      expect(sample.saturation, 420);
      d.time = 100000;
      d.emit(SensorReadingKind.cameraFeatures, [0.5, 0.33, 0.42, 0.2, 0, 0]);
      expect(s.takeFrame(22).samples, isEmpty);
    },
  );

  test(
    'probe does not start collection and denied sources never request capture',
    () async {
      d.denied.add(SensorFamily.barometer);
      await s.probe();
      expect(d.starts, 0);
      await s.start([ChannelSource.pressure]);
      expect(d.starts, 0);
      expect(s.running, false);
      expect(s.signal(ChannelSource.pressure).state, SensorSignalState.denied);
      expect(s.takeFrame(0).samples, isEmpty);
    },
  );
  test(
    'selected sources share exactly their required hardware streams',
    () async {
      await s.start([
        ChannelSource.tiltX,
        ChannelSource.stability,
        ChannelSource.relativeRotation,
      ]);
      expect(d.requested, {SensorFamily.accelerometer, SensorFamily.gyroscope});
      expect(d.starts, 1);
    },
  );
  test('pulse survives an idle event before the next frame, is consumed once, and retains provenance', () async {
    await s.start([ChannelSource.motionPulse]);
    d.emit(SensorReadingKind.acceleration, [0, 0, 0]);
    d.time = 20000;
    d.emit(SensorReadingKind.acceleration, [4, 0, 0]);
    d.time = 40000;
    d.emit(SensorReadingKind.acceleration, [0, 0, 0]);
    final pulse = s.takeFrame(100).samples[ChannelSource.motionPulse]!;
    expect(pulse.value, 1);
    expect(pulse.sequence, 1);
    expect(pulse.origin, WorldInputOrigin.native);
    expect(s.takeFrame(101).samples[ChannelSource.motionPulse]!.value, 0);
    expect(s.takeFrame(102).samples[ChannelSource.motionPulse]!.sequence, 1);
  });
  test('clear rejects old callback timestamps and pending pulses without resetting sequence', () async {
    await s.start([ChannelSource.motionPulse]);
    d.emit(SensorReadingKind.acceleration, [0, 0, 0]);
    d.time = 20000;
    d.emit(SensorReadingKind.acceleration, [4, 0, 0]);
    expect(s.takeFrame(100).samples[ChannelSource.motionPulse]!.sequence, 1);
    d.time = 40000;
    s.clearInput();
    d.emit(SensorReadingKind.acceleration, [0, 0, 0], at: 10000);
    d.emit(SensorReadingKind.acceleration, [4, 0, 0], at: 30000);
    expect(s.takeFrame(101).samples, isEmpty);
    d.time = 60000;
    d.emit(SensorReadingKind.acceleration, [0, 0, 0]);
    d.time = 80000;
    d.emit(SensorReadingKind.acceleration, [4, 0, 0]);
    expect(s.takeFrame(102).samples[ChannelSource.motionPulse]!.sequence, 2);
    s.clearInput();
    expect(s.takeFrame(103).samples, isEmpty);
  });
  test('stale native data never gets a fresh tick merely because the game asks again', () async {
    await s.start([ChannelSource.motionPulse]);
    d.emit(SensorReadingKind.acceleration, [0, 0, 0]);
    final initial = s.takeFrame(100).samples[ChannelSource.motionPulse]!;
    d.time = 20000;
    expect(
      s.takeFrame(102).samples[ChannelSource.motionPulse]!.tick,
      initial.tick,
    );
    d.time = 600000;
    expect(s.takeFrame(172).samples, isEmpty);
    expect(s.signal(ChannelSource.motionPulse).state, SensorSignalState.stale);
    d.emit(SensorReadingKind.acceleration, [4, 0, 0], at: 10000);
    expect(s.takeFrame(173).samples, isEmpty);
  });
  test(
    'stop during pending native start wins and leaves no active capture',
    () async {
      d.gate = Completer<void>();
      final starting = s.start([ChannelSource.tiltX]);
      await Future<void>.delayed(Duration.zero);
      expect(d.active, true);
      final stopping = s.stop();
      expect(
        d.active,
        false,
        reason: 'Capture stops before pending start returns',
      );
      d.gate!.complete();
      await starting;
      await stopping;
      expect(d.active, false);
      expect(s.running, false);
      d.emit(SensorReadingKind.gravity, [0, 0, -1]);
      expect(s.takeFrame(20).samples, isEmpty);
    },
  );
  test('slow startup does not pollute the short clock handshake', () async {
    d.gate = Completer<void>();
    final starting = s.start([ChannelSource.motionPulse]);
    await Future<void>.delayed(Duration.zero);
    d.time = 4000000;
    d.gate!.complete();
    await starting;
    expect(s.running, true);
    d.emit(SensorReadingKind.acceleration, [0, 0, 0]);
    expect(s.takeFrame(0).samples, isNotEmpty);
  });
  test(
    'a slow clock query fails closed even after successful startup',
    () async {
      d.handshakeDelay = 500001;
      await s.start([ChannelSource.motionPulse]);
      expect(s.running, false);
      expect(d.active, false);
      expect(s.message, contains('clock handshake'));
      expect(s.takeFrame(1).samples, isEmpty);
    },
  );
  test('old session messages cannot contaminate a restarted source', () async {
    await s.start([ChannelSource.motionPulse]);
    final old = d.session;
    await s.start([ChannelSource.motionPulse]);
    d.emit(SensorReadingKind.acceleration, [0, 0, 0], epoch: old);
    d.time = 20000;
    d.emit(SensorReadingKind.acceleration, [4, 0, 0], epoch: old);
    expect(s.takeFrame(2).samples, isEmpty);
  });
  test(
    'native permission failure removes pending output immediately',
    () async {
      await s.start([ChannelSource.motionPulse]);
      d.emit(SensorReadingKind.acceleration, [0, 0, 0]);
      d.time = 20000;
      d.emit(SensorReadingKind.acceleration, [4, 0, 0]);
      d.controller.add(
        SensorFault(
          d.session,
          SensorFamily.accelerometer,
          'denied fixture',
          denied: true,
        ),
      );
      expect(s.takeFrame(100).samples, isEmpty);
      expect(
        s.signal(ChannelSource.motionPulse).state,
        SensorSignalState.denied,
      );
    },
  );
  test(
    'slow environment sample has a bounded derived hold, then expires',
    () async {
      await s.start([ChannelSource.ambientLux]);
      d.emit(SensorReadingKind.illuminance, [1000]);
      expect(
        s.takeFrame(100).usable(ChannelSource.ambientLux, 100)?.value,
        1000,
      );
      d.time = 2000000;
      expect(
        s.takeFrame(340).usable(ChannelSource.ambientLux, 340)?.value,
        1000,
      );
      d.time = 5000001;
      expect(s.takeFrame(701).samples, isEmpty);
    },
  );
  test(
    'orientation change discards a pending pulse from the old grip',
    () async {
      await s.start([ChannelSource.motionPulse]);
      d.emit(SensorReadingKind.acceleration, [0, 0, 0]);
      d.time = 20000;
      d.emit(SensorReadingKind.acceleration, [4, 0, 0]);
      d.time = 40000;
      d.controller.add(
        SensorReading(
          session: d.session,
          kind: SensorReadingKind.gravity,
          timestampUs: 1040000,
          values: [0, 0, -1],
          quarterTurns: 3,
        ),
      );
      expect(s.takeFrame(20).samples, isEmpty);
    },
  );
  test('missing samples time out instead of claiming zero-valued hardware readiness', () async {
    await s.start([ChannelSource.tiltX]);
    expect(s.signal(ChannelSource.tiltX).state, SensorSignalState.calibrating);
    d.time = 3000001;
    expect(s.signal(ChannelSource.tiltX).state, SensorSignalState.stale);
    expect(s.takeFrame(400).samples, isEmpty);
  });
  test(
    'a broken event stream stops capture and keeps the app usable',
    () async {
      await s.start([ChannelSource.tiltX]);
      d.controller.addError(const FormatException('bad native packet'));
      await Future<void>.delayed(Duration.zero);
      expect(d.active, false);
      expect(s.running, false);
      expect(s.message, contains('stream failed'));
    },
  );
  test('low-quality acceleration invalidates an unconsumed pulse', () async {
    await s.start([ChannelSource.motionPulse]);
    d.emit(SensorReadingKind.acceleration, [0, 0, 0]);
    d.time = 20000;
    d.emit(SensorReadingKind.acceleration, [4, 0, 0]);
    d.time = 40000;
    d.emit(SensorReadingKind.acceleration, [0, 0, 0], quality: 0);
    expect(s.takeFrame(100).samples, isEmpty);
  });
  test('a capability refresh that revokes access also rejects an already queued pulse', () async {
    await s.start([ChannelSource.motionPulse]);
    d.emit(SensorReadingKind.acceleration, [0, 0, 0]);
    d.time = 20000;
    d.emit(SensorReadingKind.acceleration, [4, 0, 0]);
    d.denied.add(SensorFamily.accelerometer);
    await s.probe();
    expect(s.signal(ChannelSource.motionPulse).state, SensorSignalState.denied);
    expect(s.takeFrame(100).samples, isEmpty);
  });
}
