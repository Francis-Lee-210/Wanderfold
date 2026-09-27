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
  List<SensorSignal> camera(
    int time, {
    double luma = 0.5,
    double hue = 0.33,
    double saturation = 0.8,
    double confidence = 0.9,
    double dark = 0,
    double exposed = 0,
    int quality = 1000,
  }) => features.ingest(
    SensorReading(
      session: 1,
      kind: SensorReadingKind.cameraFeatures,
      timestampUs: time,
      values: [luma, hue, saturation, confidence, dark, exposed],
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
      value(audio(700000, rms: 0), ChannelSource.audioPulse).issue,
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
  test('constant, clipped, poor-quality and gapped audio require a fresh noise baseline', () {
    for (final defect in ['constant', 'clipped', 'quality', 'gap']) {
      features.reset();
      noiseBaseline();
      final invalid = audio(
        defect == 'gap' ? 3000000 : 2050000,
        rms: defect == 'constant' ? 0 : 0.003,
        clipped: defect == 'clipped' ? 0.5 : 0,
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
  test('bright calibration allows a later covered camera but never calibrates from darkness', () {
    for (var t = 0; t <= 1000000; t += 100000) {
      expect(
        value(camera(t, luma: 0, dark: 1), ChannelSource.cameraLuminance).state,
        SensorSignalState.calibrating,
      );
    }
    List<SensorSignal> current = [];
    for (var t = 1100000; t <= 2000000; t += 100000) {
      current = camera(t);
    }
    expect(value(current, ChannelSource.cameraLuminance).value, 1000);
    final covered = camera(2100000, luma: 0.05, dark: 0.9);
    expect(
      value(covered, ChannelSource.cameraLuminance).state,
      SensorSignalState.ready,
    );
    expect(value(covered, ChannelSource.cameraLuminance).value, 100);
    expect(
      value(covered, ChannelSource.cameraHue).state,
      SensorSignalState.degraded,
    );
  });
  test('colour saturation and confidence survive processing; a mixed colour is unusable', () {
    final colour = value(
      camera(0, saturation: 0.42, confidence: 0.72),
      ChannelSource.cameraHue,
    );
    expect(colour.saturation, 420);
    expect(colour.confidence, 720);
    expect(colour.quality, 720);
    expect(colour.value, 330);
    expect(
      value(camera(100000, confidence: 0.2), ChannelSource.cameraHue).state,
      SensorSignalState.degraded,
    );
    expect(
      value(camera(200000, saturation: 0.1), ChannelSource.cameraHue).state,
      SensorSignalState.degraded,
    );
  });
  test('overexposure and a camera gap discard the old brightness baseline', () {
    for (var t = 0; t <= 1000000; t += 100000) {
      camera(t);
    }
    expect(
      value(
        camera(1100000, luma: 1, exposed: 1),
        ChannelSource.cameraLuminance,
      ).state,
      SensorSignalState.degraded,
    );
    expect(
      value(
        camera(1200000, luma: 0.01, dark: 1),
        ChannelSource.cameraLuminance,
      ).state,
      SensorSignalState.calibrating,
    );
    for (var t = 1300000; t <= 2300000; t += 100000) {
      camera(t);
    }
    expect(
      value(
        camera(3000000, luma: 0.01, dark: 1),
        ChannelSource.cameraLuminance,
      ).state,
      SensorSignalState.calibrating,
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
