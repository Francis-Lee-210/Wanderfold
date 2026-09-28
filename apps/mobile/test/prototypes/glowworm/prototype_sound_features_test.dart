import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_sound_features.dart';
import 'package:journalocracy_mobile/sensors/sensor_signal.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

class SoundTrial {
  final detector = PrototypeSoundDetector();
  var time = 0, pulses = 0;
  SensorSignal sample(
    double rms, {
    double clipped = 0,
    int quality = 1000,
    int advance = 50000,
  }) {
    time += advance;
    final signals = detector.ingest(
      SensorReading(
        session: 1,
        timestampUs: time,
        kind: SensorReadingKind.audioFeatures,
        values: [rms, clipped, 220, 1],
        quality: quality,
      ),
    );
    final pulse = signals.singleWhere(
      (s) => s.source == ChannelSource.audioPulse,
    );
    pulses += pulse.value;
    return pulse;
  }

  void calibrate({double water = .001, bool drip = false}) {
    for (var i = 0; i <= 40; i++) {
      sample(drip && i == 35 ? water * 5 : water);
    }
    expect(detector.threshold, isNotNull);
    expect(pulses, 0);
  }
}

void main() {
  test('two seconds of fresh samples prepare sound, with no warmup pulse', () {
    final t = SoundTrial();
    expect(t.sample(.001).calibrationRemainingMs, 2000);
    for (var i = 0; i < 39; i++) {
      expect(t.sample(.001).state, SensorSignalState.calibrating);
    }
    expect(t.detector.threshold, isNull);
    expect(t.sample(.001).state, SensorSignalState.ready);
    expect(t.pulses, 0);
    t.sample(.02);
    t.sample(.02);
    expect(t.pulses, 1);
  });
  test('clipped calibration restarts the quiet countdown', () {
    final t = SoundTrial();
    for (var i = 0; i < 30; i++) {
      t.sample(.001);
    }
    final invalid = t.sample(.9, clipped: .03);
    expect(invalid.calibrationPhase, SensorCalibrationPhase.audioNoiseFloor);
    expect(t.sample(.001).calibrationRemainingMs, 2000);
    expect(t.pulses, 0);
    expect(t.detector.threshold, isNull);
  });
  test(
    'steady water and calibrated drip peaks do not trigger, near sound does',
    () {
      final t = SoundTrial()..calibrate(drip: true);
      for (var i = 0; i < 400; i++) {
        t.sample(i % 60 < 3 ? .005 : .001);
      }
      expect(t.pulses, 0);
      t.sample(.025);
      t.sample(.025);
      expect(t.pulses, 1);
    },
  );
  test('one-window transients never trigger; two fresh windows do', () {
    final t = SoundTrial()..calibrate();
    for (var i = 0; i < 20; i++) {
      t.sample(.03);
      for (var j = 0; j < 5; j++) {
        t.sample(.001);
      }
    }
    expect(t.pulses, 0);
    t.sample(.03);
    t.sample(.03);
    expect(t.pulses, 1);
  });
  test('silence is sampled without calibration resets or light activation', () {
    final t = SoundTrial()..calibrate(water: 0);
    final threshold = t.detector.threshold;
    for (var i = 0; i < 400; i++) {
      expect(t.sample(0).state, SensorSignalState.ready);
    }
    expect(t.detector.threshold, threshold);
    // AEC residual at tiny absolute amplitude cannot cross the minimum floor.
    t.sample(.0009);
    t.sample(.0009);
    expect(t.pulses, 0);
    t.sample(.015);
    t.sample(.015);
    expect(t.pulses, 1);
  });
  test('held sound does not repeat and a new sound needs a quiet interval', () {
    final t = SoundTrial()..calibrate();
    for (var i = 0; i < 30; i++) {
      t.sample(.03);
    }
    expect(t.pulses, 1);
    t.sample(.001);
    t.sample(.03);
    t.sample(.03);
    expect(t.pulses, 1);
    for (var i = 0; i < 5; i++) {
      t.sample(.001);
    }
    t.sample(.03);
    t.sample(.03);
    expect(t.pulses, 2);
  });
  test(
    'clipping suppresses events without erasing measured water background',
    () {
      final t = SoundTrial()..calibrate();
      final threshold = t.detector.threshold;
      expect(t.sample(.8, clipped: .03).issue, SensorSignalIssue.audioClipped);
      expect(t.detector.threshold, threshold);
      t.sample(.03);
      t.sample(.03);
      expect(t.pulses, 0);
      for (var i = 0; i < 5; i++) {
        t.sample(.001);
      }
      t.sample(.03);
      t.sample(.03);
      expect(t.pulses, 1);
    },
  );
  test('missing stream resets calibration and cannot pair stale peaks', () {
    final t = SoundTrial()..calibrate();
    t.sample(.03);
    final next = t.sample(.03, advance: 600000);
    expect(next.state, SensorSignalState.calibrating);
    expect(t.pulses, 0);
    expect(t.detector.threshold, isNull);
  });
  test(
    'non-consecutive windows and duplicate timestamps cannot complete onset',
    () {
      final t = SoundTrial()..calibrate();
      t.sample(.03);
      t.sample(.03, advance: 150000);
      expect(t.pulses, 0);
      final duplicate = t.detector.ingest(
        SensorReading(
          session: 1,
          timestampUs: t.time,
          kind: SensorReadingKind.audioFeatures,
          values: [.03, 0, 220, 1],
        ),
      );
      expect(duplicate, isEmpty);
    },
  );
  test('reset clears detector ownership between capture sessions', () {
    final t = SoundTrial()..calibrate();
    t.sample(.03);
    t.sample(.03);
    t.detector.reset();
    expect(t.sample(.03).state, SensorSignalState.calibrating);
    expect(t.pulses, 1);
  });
  test(
    'feature adapter emits only selected channels and resets on rotation',
    () {
      final f = PrototypeSoundFeatures({
        ChannelSource.audioPulse,
        ChannelSource.tiltX,
      });
      for (var i = 0; i <= 60; i++) {
        f.ingest(
          SensorReading(
            session: 1,
            timestampUs: i * 50000,
            kind: SensorReadingKind.audioFeatures,
            values: [.001, 0, 220, 1],
          ),
        );
      }
      expect(f.sound.threshold, isNotNull);
      f.reorient();
      expect(f.sound.threshold, isNull);
      final signals = f.ingest(
        SensorReading(
          session: 1,
          timestampUs: 4000000,
          kind: SensorReadingKind.audioFeatures,
          values: [.001, 0, 220, 1],
        ),
      );
      expect(signals.map((s) => s.source), [ChannelSource.audioPulse]);
    },
  );
}
