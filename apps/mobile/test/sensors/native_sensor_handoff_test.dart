import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/sensors/media_sensor_device.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

void main() {
  final messenger =
      TestWidgetsFlutterBinding.ensureInitialized().defaultBinaryMessenger;
  const methods = MethodChannel('swaybound/sensors/methods');
  const events = MethodChannel('swaybound/sensors/events');
  var listening = false, active = 0, listens = 0, cancels = 0, stops = 0;
  final starts = <int>[];

  setUp(() {
    debugDefaultTargetPlatformOverride = TargetPlatform.android;
    listening = false;
    active = listens = cancels = stops = 0;
    starts.clear();
    messenger.setMockMethodCallHandler(events, (call) async {
      if (call.method == 'listen') {
        listening = true;
        listens++;
      } else if (call.method == 'cancel') {
        listening = false;
        active = 0;
        cancels++;
      }
      return null;
    });
    messenger.setMockMethodCallHandler(methods, (call) async {
      switch (call.method) {
        case 'probe':
          return {
            for (final family in SensorFamily.values)
              family.name: {
                'support': 'available',
                'permission': 'notRequired',
                'reason': '',
              },
          };
        case 'readClock':
          return 1000000;
        case 'start':
          if (!listening) {
            throw PlatformException(code: 'INVALID_SENSOR_START');
          }
          active = (call.arguments as Map)['session'] as int;
          starts.add(active);
          return 1000000;
        case 'stop':
          stops++;
          active = 0;
          return null;
      }
      return null;
    });
  });
  tearDown(() {
    messenger.setMockMethodCallHandler(methods, null);
    messenger.setMockMethodCallHandler(events, null);
    debugDefaultTargetPlatformOverride = null;
  });

  CavernCapture capture() => CavernCapture(
    device: MediaSensorDevice(clockUs: () => 0),
    clockUs: () => 0,
  )..audible = false;

  test('Android next stage can start after the old route disposes', () async {
    final cave = capture();
    await cave.start(microphone: false, tilt: true);
    expect(cave.error, isNull);
    // pushReplacement builds the mountain before disposing the cave route.
    final mountain = capture();
    addTearDown(mountain.close);
    await cave.close();
    await mountain.start(microphone: false, tilt: true);
    expect(mountain.error, isNull);
    expect(mountain.session.running, true);
    expect(active, greaterThan(0));
    expect(listens, 1);
    expect(cancels, 0);
  });

  test(
    'Android late old cleanup cannot stop or detach an active new stage',
    () async {
      final cave = capture();
      await cave.start(microphone: false, tilt: true);
      final mountain = capture();
      addTearDown(mountain.close);
      await mountain.start(microphone: false, tilt: true);
      final mountainSession = active;
      await cave.close();
      expect(active, mountainSession);
      expect(listening, true);
      expect(listens, 1);
      expect(cancels, 0);
      expect(mountain.error, isNull);
    },
  );

  Future<void> emit(int session) async {
    await messenger.handlePlatformMessage(
      events.name,
      const StandardMethodCodec().encodeSuccessEnvelope({
        'session': session,
        'kind': 'gravity',
        'timestampUs': 1000000,
        'values': [0.0, 0.0, -1.0],
        'quality': 1000,
        'quarterTurns': 1,
      }),
      (_) {},
    );
    await Future<void>.delayed(Duration.zero);
  }

  test(
    'Android delayed readings cannot cross stage-local session IDs',
    () async {
      final old = NativeSensorDevice(), next = NativeSensorDevice();
      final oldReadings = <Object>[], nextReadings = <Object>[];
      final oldSub = old.events.listen(oldReadings.add);
      final nextSub = next.events.listen(nextReadings.add);
      try {
        await old.start({SensorFamily.accelerometer}, 1);
        final oldId = active;
        await next.start({SensorFamily.accelerometer}, 1);
        final nextId = active;
        expect(nextId, isNot(oldId));
        await emit(oldId);
        expect(nextReadings, isEmpty);
        await emit(nextId);
        expect(oldReadings, isEmpty);
        expect((nextReadings.single as SensorReading).session, 1);
        await old.stop();
        expect(active, nextId);
        await next.stop();
        expect(active, 0);
      } finally {
        await oldSub.cancel();
        await nextSub.cancel();
        await old.dispose();
        await next.dispose();
      }
    },
  );

  test('iOS keeps its original session IDs and native stop calls', () async {
    debugDefaultTargetPlatformOverride = TargetPlatform.iOS;
    final device = NativeSensorDevice();
    final received = <Object>[];
    final sub = device.events.listen(received.add);
    try {
      await device.stop();
      expect(stops, 1);
      await device.start({SensorFamily.accelerometer}, 7);
      expect(starts, [7]);
      await emit(7);
      expect((received.single as SensorReading).session, 7);
      await device.stop();
      expect(stops, 2);
    } finally {
      await sub.cancel();
      await device.dispose();
    }
  });

  test(
    'Android final release cancels native input and a fresh route can reopen',
    () async {
      for (var visit = 1; visit <= 2; visit++) {
        final route = capture();
        await route.start(microphone: false, tilt: true);
        expect(route.error, isNull);
        expect(listens, visit);
        await route.close();
        expect(active, 0);
        expect(listening, false);
        expect(cancels, visit);
      }
    },
  );
}
