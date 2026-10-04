import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/sensor_features.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

SensorReading sample(
  SensorReadingKind kind,
  List<double> values,
  int time, {
  int quality = 1000,
  int turns = 1,
}) => SensorReading(
  session: 1,
  kind: kind,
  timestampUs: time,
  values: values,
  quality: quality,
  quarterTurns: turns,
);

void settle(SensorFeatures f, {int turns = 1}) {
  for (var t = 0; t <= 1000000; t += 20000) {
    f.ingest(sample(SensorReadingKind.gravity, [0, 0, -1], t, turns: turns));
    f.ingest(
      sample(SensorReadingKind.acceleration, [0, 0, 0], t, turns: turns),
    );
    f.ingest(
      sample(SensorReadingKind.rotationRate, [0, 0, 0], t, turns: turns),
    );
    f.ingest(sample(SensorReadingKind.attitude, [0, 0, 0, 1], t, turns: turns));
  }
}

void main() {
  for (final range in [25.0, 180.0]) {
    test(
      'interleaved Android callbacks keep rotation, balance and heading ready ($range)',
      () {
        final f = SensorFeatures(
          [
            ChannelSource.relativeRotation,
            ChannelSource.stability,
            ChannelSource.heading,
          ],
          rotationRangeDegrees: range,
          asynchronousDependencies: true,
        );
        settle(f);
        final halfAngle = 20 * math.pi / 360;
        for (var t = 1020000; t <= 3020000; t += 20000) {
          // Android fusion and physical sensors have independent timestamps.
          // A newer dependency can arrive before this frame's fused quaternion.
          f.ingest(sample(SensorReadingKind.gravity, [0, 0, -1], t + 8000));
          f.ingest(sample(SensorReadingKind.acceleration, [0, 0, 0], t + 8000));
          final balance = f
              .ingest(
                sample(SensorReadingKind.rotationRate, [0, 0, 0], t + 4000),
              )
              .single;
          final rotation = f
              .ingest(
                sample(SensorReadingKind.attitude, [
                  0,
                  0,
                  math.sin(halfAngle),
                  math.cos(halfAngle),
                ], t),
              )
              .single;
          final heading = f
              .ingest(sample(SensorReadingKind.magneticField, [-30, 0, -25], t))
              .single;
          for (final signal in [balance, rotation, heading]) {
            expect(
              signal.state,
              SensorSignalState.ready,
              reason: '${signal.source} at $t',
            );
          }
          expect(balance.value, 1000);
          expect(rotation.value, closeTo(range == 180 ? 111 : 773, 1));
          expect(heading.value, 0);
        }
        // The history must not turn missing hardware into indefinitely fresh data.
        expect(
          f
              .ingest(sample(SensorReadingKind.attitude, [0, 0, 0, 1], 3200000))
              .single
              .state,
          SensorSignalState.calibrating,
        );
        f.reset();
        expect(
          f
              .ingest(
                sample(SensorReadingKind.rotationRate, [0, 0, 0], 3220000),
              )
              .single
              .state,
          SensorSignalState.degraded,
        );
      },
    );
  }
  test('active gameplay channels use eight hardware families and exclude the camera', () {
    expect(
      familiesFor(ChannelSource.values),
      SensorFamily.values.toSet()..remove(SensorFamily.camera),
    );
    expect(familiesFor([ChannelSource.cameraLuminance]), isEmpty);
    expect(familiesFor([ChannelSource.ambientLux]), {
      SensorFamily.ambientLight,
    });
    expect(familiesFor([ChannelSource.heading]), {
      SensorFamily.accelerometer,
      SensorFamily.magnetometer,
    });
  });
  test('tilt requires a steady calibration window and has the same screen sign in both landscapes', () {
    for (final turns in [1, 3]) {
      final f = SensorFeatures([ChannelSource.tiltX]);
      expect(
        f
            .ingest(
              sample(SensorReadingKind.gravity, [0, 0, -1], 0, turns: turns),
            )
            .single
            .state,
        SensorSignalState.calibrating,
      );
      settle(f, turns: turns);
      final a = 12 * math.pi / 180;
      final tilt = f
          .ingest(
            sample(
              SensorReadingKind.gravity,
              [0, (turns == 1 ? 1 : -1) * math.sin(a), -math.cos(a)],
              1020000,
              turns: turns,
            ),
          )
          .single;
      expect(tilt.state, SensorSignalState.ready);
      expect(tilt.value, closeTo(750, 1));
      final deadzone = f
          .ingest(
            sample(
              SensorReadingKind.gravity,
              [0, (turns == 1 ? 1 : -1) * math.sin(a / 6), -math.cos(a / 6)],
              1040000,
              turns: turns,
            ),
          )
          .single;
      expect(deadzone.value, 0);
    }
  });
  test('changing orientation or receiving invalid gravity invalidates neutral pose', () {
    final f = SensorFeatures([ChannelSource.tiltX]);
    settle(f);
    expect(
      f
          .ingest(
            sample(SensorReadingKind.gravity, [0, 0, -1], 1020000, turns: 3),
          )
          .single
          .state,
      SensorSignalState.calibrating,
    );
    expect(
      f
          .ingest(
            sample(SensorReadingKind.gravity, [0, 0, 0], 1040000, turns: 3),
          )
          .single
          .state,
      SensorSignalState.degraded,
    );
  });
  test(
    'motion pulse must be armed by rest and cannot repeat within cooldown',
    () {
      final f = SensorFeatures([ChannelSource.motionPulse]);
      SensorSignal a(double value, int time) => f
          .ingest(sample(SensorReadingKind.acceleration, [value, 0, 0], time))
          .single;
      expect(a(4, 0).value, 0);
      expect(a(0, 20000).value, 0);
      expect(a(4, 40000).value, 1);
      expect(a(4, 60000).value, 0);
      a(0, 80000);
      expect(a(4, 100000).value, 0);
      expect(a(4, 900000).value, 1);
      f.reset();
      expect(a(4, 920000).value, 0);
    },
  );
  test('stability needs fresh acceleration and an actual rotation window', () {
    final f = SensorFeatures([ChannelSource.stability]);
    settle(f);
    f.ingest(sample(SensorReadingKind.acceleration, [0, 0, 0], 1020000));
    final stable = f
        .ingest(sample(SensorReadingKind.rotationRate, [0, 0, 0], 1020000))
        .single;
    expect(stable.state, SensorSignalState.ready);
    expect(stable.value, 1000);
    final missing = f
        .ingest(sample(SensorReadingKind.rotationRate, [0, 0, 0], 1220000))
        .single;
    expect(missing.state, SensorSignalState.degraded);
  });
  test(
    'relative quaternion rotation is bounded and invariant to quaternion sign',
    () {
      for (final sign in [1.0, -1.0]) {
        final f = SensorFeatures([ChannelSource.relativeRotation]);
        settle(f);
        final a = 20 * math.pi / 180;
        final value = f
            .ingest(
              sample(SensorReadingKind.attitude, [
                0,
                0,
                math.sin(a / 2) * sign,
                math.cos(a / 2) * sign,
              ], 1020000),
            )
            .single;
        expect(value.state, SensorSignalState.ready);
        expect(value.value, closeTo(773, 1));
      }
    },
  );
  test(
    'compass rejects low accuracy, strong interference and missing gravity',
    () {
      final f = SensorFeatures([ChannelSource.heading]);
      expect(
        f
            .ingest(sample(SensorReadingKind.magneticField, [-30, 0, -25], 0))
            .single
            .state,
        SensorSignalState.degraded,
      );
      f.ingest(sample(SensorReadingKind.gravity, [0, 0, -1], 20000));
      final good = f
          .ingest(sample(SensorReadingKind.magneticField, [-30, 0, -25], 20000))
          .single;
      expect(good.state, SensorSignalState.ready);
      expect(good.value, 0);
      expect(
        f
            .ingest(
              sample(
                SensorReadingKind.magneticField,
                [-30, 0, -25],
                40000,
                quality: 250,
              ),
            )
            .single
            .state,
        SensorSignalState.degraded,
      );
      expect(
        f
            .ingest(
              sample(SensorReadingKind.magneticField, [-300, 0, -250], 60000),
            )
            .single
            .state,
        SensorSignalState.degraded,
      );
    },
  );
  test('pressure uses a stationary environmental sample, and light uses real lux units', () {
    final f = SensorFeatures([
      ChannelSource.pressure,
      ChannelSource.ambientLux,
    ]);
    expect(
      f.ingest(sample(SensorReadingKind.pressure, [1043.25], 0)).single.state,
      SensorSignalState.calibrating,
    );
    f.ingest(sample(SensorReadingKind.pressure, [1043.25], 500000));
    final pressure = f
        .ingest(sample(SensorReadingKind.pressure, [1043.25], 1000000))
        .single;
    expect(pressure.state, SensorSignalState.ready);
    expect(pressure.value, 500);
    expect(
      f
          .ingest(sample(SensorReadingKind.illuminance, [0], 1000000))
          .single
          .value,
      0,
    );
    expect(
      f
          .ingest(sample(SensorReadingKind.illuminance, [1000], 1020000))
          .single
          .value,
      1000,
    );
    expect(
      f
          .ingest(sample(SensorReadingKind.illuminance, [-1], 1040000))
          .single
          .state,
      SensorSignalState.degraded,
    );
  });
  test('proximity triggers only on a bounded near-then-far release and clears on reset', () {
    final f = SensorFeatures([ChannelSource.proximityRelease]);
    SensorSignal p(double near, int t) =>
        f.ingest(sample(SensorReadingKind.proximity, [near], t)).single;
    expect(p(0, 0).value, 0);
    p(1, 20000);
    expect(p(0, 100000).value, 0);
    p(1, 200000);
    expect(p(0, 400000).value, 1);
    p(1, 1000000);
    f.reset();
    expect(p(0, 1300000).value, 0);
    p(1, 1400000);
    expect(p(0, 7000000).value, 0);
  });
  test(
    'zero gravity and stale attitude dependencies fail closed without NaN',
    () {
      final f = SensorFeatures([
        ChannelSource.heading,
        ChannelSource.relativeRotation,
      ]);
      settle(f);
      f.ingest(sample(SensorReadingKind.gravity, [0, 0, 0], 1020000));
      final heading = f
          .ingest(
            sample(SensorReadingKind.magneticField, [-30, 0, -25], 1020000),
          )
          .single;
      expect(heading.state, SensorSignalState.degraded);
      final attitude = f
          .ingest(sample(SensorReadingKind.attitude, [0, 0, 0, 1], 2000000))
          .single;
      expect(attitude.state, SensorSignalState.calibrating);
    },
  );
  test('raw boundary rejects malformed, nonfinite and unbounded data', () {
    expect(
      () => sample(SensorReadingKind.gravity, [0, 0], 0),
      throwsFormatException,
    );
    expect(
      () => sample(SensorReadingKind.gravity, [0, 0, double.nan], 0),
      throwsFormatException,
    );
    expect(
      () => sample(SensorReadingKind.gravity, [0, 0, 1e9], 0),
      throwsFormatException,
    );
    expect(
      () => sample(SensorReadingKind.gravity, [0, 0, -1], -1),
      throwsFormatException,
    );
  });
}
