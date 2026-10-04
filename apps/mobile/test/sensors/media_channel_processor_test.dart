import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/sensor_features.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

void main() {
  late SensorFeatures features;
  setUp(() => features = SensorFeatures(ChannelSource.values));
  List<SensorSignal> audio(
    int time, {
    double rms = 0.003,
    double clipped = 0,
    double pitch = 0,
    double confidence = 0,
    int quality = 1000,
  }) => features.ingest(
    SensorReading(
      session: 1,
      kind: SensorReadingKind.audioFeatures,
      timestampUs: time,
      values: [rms, clipped, pitch, confidence],
      quality: quality,
    ),
  );
  SensorSignal value(List<SensorSignal> signals, ChannelSource source) =>
      signals.singleWhere((v) => v.source == source);
  void noiseBaseline() {
    for (var t = 0; t <= 2000000; t += 50000) {
      audio(t);
    }
  }

  test(
    'silent PCM can calibrate and does not erase the baseline between sounds',
    () {
      for (var t = 0; t <= 2000000; t += 50000) {
        audio(t, rms: 0);
      }
      expect(
        value(audio(2050000, rms: .03), ChannelSource.audioPulse).value,
        1,
      );
      for (var t = 2100000; t <= 3000000; t += 50000) {
        expect(
          value(audio(t, rms: 0), ChannelSource.audioPulse).state,
          SensorSignalState.ready,
        );
      }
      expect(
        value(audio(3050000, rms: .03), ChannelSource.audioPulse).value,
        1,
      );
    },
  );
  test('a clipped sound cannot erase an established baseline', () {
    noiseBaseline();
    expect(
      value(
        audio(2050000, rms: .8, clipped: .1),
        ChannelSource.audioPulse,
      ).value,
      1,
    );
    expect(
      value(audio(2100000), ChannelSource.audioPulse).state,
      SensorSignalState.ready,
    );
    expect(value(audio(2200000, rms: .03), ChannelSource.audioPulse).value, 1);
  });
  test('audio first calibrates, then produces a rearmed onset rather than repeated pulses', () {
    expect(
      audio(0).every((s) => s.state == SensorSignalState.calibrating),
      true,
    );
    for (var t = 50000; t <= 2000000; t += 50000) {
      audio(t);
    }
    final loud = audio(2050000, rms: 0.03);
    expect(value(loud, ChannelSource.audioLevel).value, closeTo(833, 1));
    expect(value(loud, ChannelSource.audioPulse).value, 1);
    for (var t = 2100000; t <= 3050000; t += 50000) {
      expect(value(audio(t, rms: 0.03), ChannelSource.audioPulse).value, 0);
    }
    audio(3100000);
    expect(value(audio(3150000, rms: 0.03), ChannelSource.audioPulse).value, 1);
  });
  test('calibration reports sampled progress and restarts after bad audio', () {
    var signal = value(audio(0), ChannelSource.audioPulse);
    expect(signal.calibrationPhase, SensorCalibrationPhase.audioNoiseFloor);
    expect(signal.calibrationRemainingMs, 2000);
    for (var time = 50000; time <= 500000; time += 50000) {
      signal = value(audio(time), ChannelSource.audioPulse);
    }
    expect(signal.calibrationRemainingMs, 1500);
    signal = value(audio(550000, rms: 0.15), ChannelSource.audioPulse);
    expect(signal.issue, SensorSignalIssue.audioTooNoisy);
    expect(signal.state, SensorSignalState.degraded);
    expect(signal.calibrationRemainingMs, isNull);
    expect(
      value(audio(600000), ChannelSource.audioPulse).calibrationRemainingMs,
      2000,
    );
    expect(
      value(audio(650000, clipped: 0.1), ChannelSource.audioPulse).issue,
      SensorSignalIssue.audioClipped,
    );
    expect(
      value(audio(700000, quality: 0), ChannelSource.audioPulse).issue,
      SensorSignalIssue.audioMissing,
    );
    expect(
      value(audio(750000), ChannelSource.audioPulse).calibrationRemainingMs,
      2000,
    );
    expect(
      value(audio(1400000), ChannelSource.audioPulse).calibrationRemainingMs,
      2000,
    );
  });

  test(
    'sparse samples cannot announce calibration complete just by elapsed time',
    () {
      SensorSignal? signal;
      for (var time = 0; time <= 2000000; time += 200000) {
        signal = value(audio(time), ChannelSource.audioPulse);
      }
      expect(signal!.state, SensorSignalState.calibrating);
      expect(signal.calibrationRemainingMs, isNull);
    },
  );

  test(
    'pitch reference reports its own calibration phase and remaining time',
    () {
      noiseBaseline();
      var signal = value(
        audio(2050000, rms: 0.03, pitch: 220, confidence: 0.93),
        ChannelSource.pitch,
      );
      expect(signal.calibrationPhase, SensorCalibrationPhase.pitchReference);
      expect(signal.calibrationRemainingMs, 500);
      for (var time = 2100000; time <= 2550000; time += 50000) {
        signal = value(
          audio(time, rms: 0.03, pitch: 220, confidence: 0.93),
          ChannelSource.pitch,
        );
      }
      expect(signal.state, SensorSignalState.ready);
      expect(signal.calibrationPhase, isNull);
      expect(signal.calibrationRemainingMs, isNull);
    },
  );
  group('audio rhythm onset timing', () {
    for (final intervalMs in [150, 200, 300, 500, 700, 1000, 1200]) {
      test('recognizes separate onsets $intervalMs ms apart', () {
        noiseBaseline();
        const first = 2050000;
        expect(
          value(audio(first, rms: 0.03), ChannelSource.audioPulse).value,
          1,
        );
        for (
          var elapsed = 50000;
          elapsed < intervalMs * 1000;
          elapsed += 50000
        ) {
          expect(
            value(audio(first + elapsed), ChannelSource.audioPulse).value,
            0,
          );
        }
        expect(
          value(
            audio(first + intervalMs * 1000, rms: 0.03),
            ChannelSource.audioPulse,
          ).value,
          1,
        );
      });
    }

    test(
      'a suppressed early onset cannot become a delayed beat while held',
      () {
        noiseBaseline();
        expect(
          value(audio(2050000, rms: 0.03), ChannelSource.audioPulse).value,
          1,
        );
        audio(2100000);
        // This second onset is only 100 ms after the first. Keeping it loud
        // beyond the refractory period must not turn it into a valid new beat.
        for (var time = 2150000; time <= 2400000; time += 50000) {
          expect(
            value(audio(time, rms: 0.03), ChannelSource.audioPulse).value,
            0,
          );
        }
        audio(2450000);
        expect(
          value(audio(2500000, rms: 0.03), ChannelSource.audioPulse).value,
          1,
        );
      },
    );
  });
  test('poor-quality and gapped audio require a fresh noise baseline', () {
    for (final defect in ['quality', 'gap']) {
      features.reset();
      noiseBaseline();
      final invalid = audio(
        defect == 'gap' ? 3000000 : 2050000,
        quality: defect == 'quality' ? 0 : 1000,
      );
      expect(invalid.every((s) => s.state != SensorSignalState.ready), true);
      final next = audio(defect == 'gap' ? 3050000 : 2100000, rms: 0.03);
      expect(
        value(next, ChannelSource.audioPulse).state,
        SensorSignalState.calibrating,
      );
    }
  });
  test(
    'pitch uses a comfortable reference and preserves measured confidence',
    () {
      noiseBaseline();
      List<SensorSignal> current = [];
      for (var t = 2050000; t <= 2550000; t += 50000) {
        current = audio(t, rms: 0.03, pitch: 220, confidence: 0.93);
      }
      expect(
        value(current, ChannelSource.pitch).state,
        SensorSignalState.ready,
      );
      expect(value(current, ChannelSource.pitch).value, 500);
      expect(value(current, ChannelSource.pitch).confidence, 930);
      expect(
        value(
          audio(2600000, rms: 0.03, pitch: 440, confidence: 0.95),
          ChannelSource.pitch,
        ).value,
        1000,
      );
      expect(
        value(
          audio(2650000, rms: 0.03, pitch: 110, confidence: 0.95),
          ChannelSource.pitch,
        ).value,
        0,
      );
      expect(
        value(
          audio(2700000, rms: 0.03, pitch: 220, confidence: 0.4),
          ChannelSource.pitch,
        ).state,
        SensorSignalState.degraded,
      );
      features.reset();
      expect(
        value(
          audio(2750000, rms: 0.03, pitch: 220, confidence: 0.93),
          ChannelSource.pitch,
        ).state,
        SensorSignalState.calibrating,
      );
    },
  );
  test('retired camera packets produce no gameplay channels', () {
    expect(
      features.ingest(
        SensorReading(
          session: 1,
          kind: SensorReadingKind.cameraFeatures,
          timestampUs: 0,
          values: [.5, .3, .9, .9, 0, 0],
        ),
      ),
      isEmpty,
    );
  });
  test('media packets reject wrong arity and non-normalized features', () {
    for (final values in <List<double>>[
      [0.1, 0, 220],
      [0.1, 0, 220, 2],
      [-1, 0, 220, 0.9],
    ]) {
      expect(
        () => SensorReading(
          session: 1,
          kind: SensorReadingKind.audioFeatures,
          timestampUs: 0,
          values: values,
        ),
        throwsFormatException,
      );
    }
    expect(
      () => SensorReading(
        session: 1,
        kind: SensorReadingKind.cameraFeatures,
        timestampUs: 0,
        values: [0.5, 0, 0.7, 1.1, 0, 0],
      ),
      throwsFormatException,
    );
  });
}
