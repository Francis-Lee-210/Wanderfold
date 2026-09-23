import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/sensor_features.dart';
import 'package:journalocracy_mobile/sensors/sensor_session.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import 'sensor_features_test.dart' show sample, settle;
import 'sensor_session_test.dart' show FakeDevice;

SensorSignal _rotation(
  SensorFeatures features,
  double degrees,
  int time, {
  int turns = 1,
}) {
  features.ingest(
    sample(SensorReadingKind.gravity, [0, 0, -1], time, turns: turns),
  );
  features.ingest(
    sample(SensorReadingKind.rotationRate, [0, 0, 0], time, turns: turns),
  );
  final radians = degrees * math.pi / 180;
  return features
      .ingest(
        sample(
          SensorReadingKind.attitude,
          [0, 0, math.sin(radians / 2), math.cos(radians / 2)],
          time,
          turns: turns,
        ),
      )
      .single;
}

void main() {
  test(
    'full-circle rotation follows a complete turn without early saturation',
    () {
      final features = SensorFeatures([
        ChannelSource.relativeRotation,
      ], rotationRangeDegrees: 180);
      settle(features);
      var time = 1000000;
      for (final (degrees, expected) in [
        (45.0, 250),
        (90.0, 500),
        (135.0, 750),
        (179.0, 994),
        (181.0, -994),
        (270.0, -500),
        (359.0, -6),
        (360.0, 0),
      ]) {
        time += 20000;
        final signal = _rotation(
          features,
          degrees,
          time,
          turns: degrees > 180 ? 3 : 1,
        );
        expect(
          signal.state,
          SensorSignalState.ready,
          reason: 'rotation $degrees',
        );
        expect(signal.value, closeTo(expected, 1), reason: 'rotation $degrees');
      }
    },
  );

  test(
    'full-circle sensitivity stays continuous across the quaternion seam',
    () {
      for (final sensitivity in [50, 200]) {
        final features = SensorFeatures(
          [ChannelSource.relativeRotation],
          rotationRangeDegrees: 180,
          motionSensitivity: sensitivity,
        );
        settle(features);
        _rotation(features, 90, 1020000);
        final before = _rotation(features, 179, 1040000);
        final after = _rotation(features, 181, 1060000, turns: 3);
        int expected(double angle) =>
            (((angle * sensitivity / 100 + 180) % 360 - 180) / 180 * 1000)
                .round();
        expect(before.value, closeTo(expected(179), 1));
        expect(after.state, SensorSignalState.ready);
        expect(after.value, closeTo(expected(181), 1));
      }
    },
  );

  test(
    'legacy rotation range and orientation recalibration remain unchanged',
    () {
      final legacy = SensorFeatures([ChannelSource.relativeRotation]);
      settle(legacy);
      expect(_rotation(legacy, 20, 1020000).value, closeTo(773, 1));
      expect(_rotation(legacy, 45, 1040000).value, 1000);
      expect(
        _rotation(legacy, 46, 1060000, turns: 3).state,
        SensorSignalState.calibrating,
      );
    },
  );

  test('full-circle reference waits for fresh motion after out-of-order reorientation', () {
    final features = SensorFeatures([
      ChannelSource.relativeRotation,
    ], rotationRangeDegrees: 180);
    settle(features);
    _rotation(features, 90, 1020000);
    final half = 135 * math.pi / 360;
    final waiting = features
        .ingest(
          sample(
            SensorReadingKind.attitude,
            [0, 0, math.sin(half), math.cos(half)],
            1040000,
            turns: 3,
          ),
        )
        .single;
    expect(waiting.state, SensorSignalState.calibrating);
    final ready = _rotation(features, 135, 1060000, turns: 3);
    expect(ready.state, SensorSignalState.ready);
    expect(ready.value, 750);
    features.reset();
    expect(
      _rotation(features, 135, 1080000, turns: 3).state,
      SensorSignalState.calibrating,
    );
  });

  test('session keeps only the full-circle reference across UI rotation and clears it on restart', () async {
    final device = FakeDevice();
    final session = SensorSession(
      device: device,
      origin: WorldInputOrigin.native,
      clockUs: () => device.time,
      rotationRangeDegrees: 180,
    );
    addTearDown(session.close);
    await session.start([ChannelSource.relativeRotation, ChannelSource.tiltX]);
    void motion(double degrees, int turns) {
      device.time += 20000;
      final half = degrees * math.pi / 360;
      for (final (kind, values) in [
        (SensorReadingKind.gravity, [0.0, 0.0, -1.0]),
        (SensorReadingKind.rotationRate, [0.0, 0.0, 0.0]),
        (
          SensorReadingKind.attitude,
          [0.0, 0.0, math.sin(half), math.cos(half)],
        ),
      ]) {
        device.controller.add(
          SensorReading(
            session: device.session,
            kind: kind,
            timestampUs: 1000000 + device.time,
            values: values,
            quarterTurns: turns,
          ),
        );
      }
    }

    for (var i = 0; i < 40; i++) {
      motion(0, 1);
    }
    motion(90, 1);
    motion(135, 3);
    expect(
      session.signal(ChannelSource.relativeRotation).state,
      SensorSignalState.ready,
    );
    expect(session.signal(ChannelSource.relativeRotation).value, 750);
    expect(
      session.signal(ChannelSource.tiltX).state,
      SensorSignalState.calibrating,
    );

    await session.stop();
    await session.start([ChannelSource.relativeRotation]);
    motion(135, 3);
    expect(
      session.signal(ChannelSource.relativeRotation).state,
      SensorSignalState.calibrating,
    );
    for (var i = 0; i < 40; i++) {
      motion(135, 3);
    }
    expect(session.signal(ChannelSource.relativeRotation).value, 0);
  });
}
