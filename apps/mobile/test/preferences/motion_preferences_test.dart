import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_replay.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/station_controller.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/sensor_session.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/v2_room.dart';

void main() {
  test('motion gain scales only ready tilt/rotation and recordings keep normalized values', () async {
    final frames = <int, WorldInputFrame>{};
    for (final gain in [50, 100, 200]) {
      final device = FakeDevice();
      final session = SensorSession(
        device: device,
        origin: WorldInputOrigin.synthetic,
        motionSensitivity: gain,
        clockUs: () => device.time,
      );
      addTearDown(session.close);
      await session.start([
        ChannelSource.tiltX,
        ChannelSource.tiltY,
        ChannelSource.relativeRotation,
        ChannelSource.regionSeed,
      ]);
      for (var i = 0; i < 41; i++) {
        device.time = i * 20000;
        device.emit(SensorReadingKind.gravity, [0, 0, -1]);
      }
      final angle = 9 * math.pi / 180;
      device.time += 20000;
      device.emit(SensorReadingKind.gravity, [
        0,
        math.sin(angle),
        -math.cos(angle),
      ], quality: 800);
      expect(session.signal(ChannelSource.tiltX).value, 500 * gain ~/ 100);
      expect(session.signal(ChannelSource.tiltX).quality, 800);
      device.time += 20000;
      device.emit(SensorReadingKind.gravity, [
        -math.sin(angle),
        0,
        -math.cos(angle),
      ], quality: 800);
      device.emit(SensorReadingKind.rotationRate, [0, 0, 0]);
      device.emit(SensorReadingKind.attitude, [0, 0, 0, 1]);
      device.time += 20000;
      device.emit(SensorReadingKind.rotationRate, [0, 0, .1]);
      final half = 7 * math.pi / 180;
      device.emit(SensorReadingKind.attitude, [
        0,
        0,
        math.sin(half),
        math.cos(half),
      ]);
      device.emit(SensorReadingKind.regionSeed, [734]);
      frames[gain] = session.takeFrame(100);
      expect(
        frames[gain]!.samples[ChannelSource.tiltY]!.value,
        500 * gain ~/ 100,
      );
      expect(
        frames[gain]!.samples[ChannelSource.relativeRotation]!.value,
        500 * gain ~/ 100,
      );
      expect(frames[gain]!.samples[ChannelSource.regionSeed]!.value, 734);
      // Lower sensitivity needs more motion, but must still reach both ends
      // of the channel range instead of making some targets unreachable.
      device.time += 20000;
      final fullTilt = (3 + 12 * 100 / gain) * math.pi / 180;
      device.emit(SensorReadingKind.gravity, [
        0,
        math.sin(fullTilt),
        -math.cos(fullTilt),
      ]);
      device.emit(SensorReadingKind.rotationRate, [0, 0, .1]);
      final fullHalfTurn = (3 + 22 * 100 / gain) * math.pi / 360;
      device.emit(SensorReadingKind.attitude, [
        0,
        0,
        math.sin(fullHalfTurn),
        math.cos(fullHalfTurn),
      ]);
      expect(session.signal(ChannelSource.tiltX).value, 1000);
      expect(session.signal(ChannelSource.relativeRotation).value, 1000);
      device.time += 20000;
      device.emit(SensorReadingKind.gravity, [
        0,
        -math.sin(fullTilt),
        -math.cos(fullTilt),
      ]);
      device.emit(SensorReadingKind.rotationRate, [0, 0, -.1]);
      device.emit(SensorReadingKind.attitude, [
        0,
        0,
        -math.sin(fullHalfTurn),
        math.cos(fullHalfTurn),
      ]);
      expect(session.signal(ChannelSource.tiltX).value, -1000);
      expect(session.signal(ChannelSource.relativeRotation).value, -1000);
      session.clearInput();
      expect(session.takeFrame(101).samples, isEmpty);
    }
    final recorder = WorldReplayRecorder(
      mapHash: 'a' * 64,
      entityId: 'rail',
      rulesVersion: 'swaybound-1.station-1',
      sources: frames[200]!.samples.keys,
      startTick: 100,
    );
    recorder.add(100, frames[200]!);
    final encoded = recorder.finish().encode();
    final replay = WorldInputReplay.decode(
      encoded,
      mapHash: 'a' * 64,
      entityId: 'rail',
      rulesVersion: 'swaybound-1.station-1',
    ).play(startTick: 200);
    final replayed = replay.takeFrame(200);
    expect(replayed.samples[ChannelSource.relativeRotation]!.value, 1000);
    expect(replayed.samples[ChannelSource.tiltY]!.value, 1000);
    expect(
      replayed.samples[ChannelSource.relativeRotation]!.origin,
      WorldInputOrigin.replay,
    );
    expect(frames[50]!.samples[ChannelSource.relativeRotation]!.value, 250);
    expect(
      frames[50]!.samples[ChannelSource.relativeRotation]!.tick,
      frames[200]!.samples[ChannelSource.relativeRotation]!.tick,
    );
  });

  test(
    'station preferences reach the native session without starting acquisition',
    () async {
      final room = V2Room()..add(ComponentKind.railPlatform, 'rail', 5, 10);
      final level = LevelSimulation.fromV2(room.level);
      for (var i = 0; i < 10; i++) {
        level.step(const PlayerInputFrame());
      }
      level.setPaused(true);
      final device = FakeDevice();
      final station = StationController(
        level,
        'rail',
        motionSensitivity: 175,
        nativeDevice: () => device,
      );
      addTearDown(station.dispose);
      await station.choose(StationInputMode.native);
      expect(station.sensor!.motionSensitivity, 175);
      expect(device.starts, 0);
      expect(device.accessRequests, 0);
      expect(station.running, isFalse);
    },
  );
}
