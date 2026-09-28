import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:audioplayers/audioplayers.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_capture.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../../sensors/sensor_session_test.dart' show FakeDevice;

class WaterPlayer extends Fake implements AudioPlayer {
  WaterPlayer(this.device);
  final FakeDevice device;
  final started = Completer<void>();
  Completer<void>? gate;
  int stops = 0;
  @override
  Future<void> setReleaseMode(ReleaseMode mode) async {}
  @override
  Future<void> play(
    Source source, {
    double? volume,
    double? balance,
    AudioContext? ctx,
    Duration? position,
    PlayerMode? mode,
  }) async {
    expect(
      device.starts,
      0,
      reason: 'Water must be audible before microphone calibration starts',
    );
    expect((source as AssetSource).path, 'audio/glowworm-cave-water.wav');
    started.complete();
    await gate?.future;
  }

  @override
  Future<void> stop() async {
    stops++;
  }

  @override
  Future<void> dispose() async {}
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'one session owns tilt and mic, stop clears both, scenic requests neither',
    () async {
      final d = FakeDevice();
      final c = PrototypeCapture(device: d)..audible = false;
      await c.start(microphone: true, tilt: true);
      expect(d.starts, 1);
      expect(d.requested, {
        SensorFamily.accelerometer,
        SensorFamily.microphone,
      });
      expect(c.session.running, true);
      await c.stop();
      expect(d.active, false);
      await c.start(microphone: false, tilt: false);
      expect(d.starts, 1);
      expect(d.active, false);
      await c.close();
    },
  );
  test('stop during pending startup prevents late capture', () async {
    final d = FakeDevice()..gate = Completer<void>();
    final c = PrototypeCapture(device: d)..audible = false;
    final starting = c.start(microphone: true, tilt: true);
    await Future<void>.delayed(Duration.zero);
    final stopping = c.stop();
    d.gate!.complete();
    await starting;
    await stopping;
    expect(d.active, false);
    expect(c.session.running, false);
    await c.close();
  });
  test(
    'water starts before microphone and stop cancels a pending playback start',
    () async {
      final d = FakeDevice();
      final player = WaterPlayer(d)..gate = Completer<void>();
      final c = PrototypeCapture(device: d, ambienceFactory: () => player);
      final starting = c.start(
        microphone: true,
        tilt: true,
        caveAmbience: true,
      );
      await player.started.future;
      final stopping = c.stop();
      player.gate!.complete();
      await starting;
      await stopping;
      expect(d.starts, 0);
      expect(player.stops, greaterThan(0));
      await c.close();
    },
  );
  test(
    'permission failure stops water after attempted capture startup',
    () async {
      final d = FakeDevice()..denied.add(SensorFamily.microphone);
      final player = WaterPlayer(d);
      final c = PrototypeCapture(device: d, ambienceFactory: () => player);
      await c.start(microphone: true, tilt: true, caveAmbience: true);
      expect(c.error, isNotNull);
      expect(d.active, false);
      expect(player.stops, greaterThan(0));
      await c.close();
    },
  );
  test('denied microphone never silently prompts for access', () async {
    final d = FakeDevice()..denied.add(SensorFamily.microphone);
    final c = PrototypeCapture(device: d)..audible = false;
    await c.start(microphone: true, tilt: true);
    expect(d.accessRequests, 0);
    expect(d.requested.contains(SensorFamily.microphone), false);
    await c.close();
  });
}
