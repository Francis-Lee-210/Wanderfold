import 'dart:math' as math;
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/sensors/media_features.dart';

Uint8List pcm(int samples, double Function(int) amplitude) {
  final bytes = ByteData(samples * 2);
  for (var i = 0; i < samples; i++) {
    bytes.setInt16(
      i * 2,
      (amplitude(i) * 32767).round().clamp(-32768, 32767),
      Endian.little,
    );
  }
  return bytes.buffer.asUint8List();
}

Uint8List tone(
  double hz, {
  double amplitude = 0.3,
  double offset = 0,
  int samples = 800,
}) => pcm(
  samples,
  (i) => offset + amplitude * math.sin(2 * math.pi * hz * i / 16000),
);

void main() {
  test(
    'onset-only extraction preserves RMS, clipping and all sample windows',
    () {
      for (final input in [
        tone(220),
        pcm(2400, (i) => i % 40 < 20 ? 1 : -1),
        pcm(800, (_) => 0),
      ]) {
        final full = PcmFeatureExtractor().pushPcm16(input);
        final onset = PcmFeatureExtractor(extractPitch: false).pushPcm16(input);
        expect(onset.length, full.length);
        for (var i = 0; i < full.length; i++) {
          expect(onset[i].endSample, full[i].endSample);
          expect(onset[i].rms, full[i].rms);
          expect(onset[i].clippedFraction, full[i].clippedFraction);
          expect(onset[i].pitchHz, 0);
          expect(onset[i].pitchConfidence, 0);
        }
      }
    },
  );
  test('PCM estimates clean tones across the supported humming range', () {
    for (final hz in [80.0, 110.0, 220.0, 440.0, 650.0]) {
      final f = PcmFeatureExtractor().pushPcm16(tone(hz)).single;
      expect(f.pitchHz, closeTo(hz, 1));
      expect(f.pitchConfidence, greaterThan(0.95));
      expect(f.rms, closeTo(0.3 / math.sqrt(2), 0.003));
      expect(f.usable, true);
      expect(f.endSample, 800);
    }
  });
  test(
    'odd byte boundaries and multi-window packets preserve stream timing',
    () {
      final input = tone(220, samples: 2400);
      final extractor = PcmFeatureExtractor();
      final output = <AudioFeatures>[];
      for (var i = 0; i < input.length; i += 333) {
        output.addAll(
          extractor.pushPcm16(
            Uint8List.sublistView(input, i, math.min(i + 333, input.length)),
          ),
        );
      }
      expect(output.map((f) => f.endSample), [800, 1600, 2400]);
      expect(output.map((f) => f.pitchHz), everyElement(closeTo(220, 1)));
    },
  );
  test('DC offset does not become loudness, silence readiness or a pitch', () {
    for (final offset in [0.0, 0.5, -0.5]) {
      final constant = PcmFeatureExtractor()
          .pushPcm16(pcm(800, (_) => offset))
          .single;
      expect(constant.usable, false);
      expect(constant.rms, 0);
      expect(constant.pitchHz, 0);
    }
    final shifted = PcmFeatureExtractor()
        .pushPcm16(tone(220, offset: 0.4))
        .single;
    expect(shifted.rms, closeTo(0.3 / math.sqrt(2), 0.002));
    expect(shifted.pitchHz, closeTo(220, 1));
  });
  test('clipping, white noise and out-of-range tones do not claim a reliable pitch', () {
    final random = math.Random(734);
    final noisy = PcmFeatureExtractor()
        .pushPcm16(pcm(800, (_) => (random.nextDouble() - 0.5) * 0.5))
        .single;
    expect(noisy.pitchHz, 0);
    expect(noisy.pitchConfidence, 0);
    final clipped = PcmFeatureExtractor()
        .pushPcm16(pcm(800, (i) => i % 40 < 20 ? 1 : -1))
        .single;
    expect(clipped.usable, false);
    expect(clipped.clippedFraction, 1);
    expect(clipped.pitchHz, 0);
    for (final hz in [40.0, 1000.0]) {
      expect(PcmFeatureExtractor().pushPcm16(tone(hz)).single.pitchHz, 0);
    }
  });
  test(
    'reset and rejected oversized PCM chunks discard a partial old window',
    () {
      final extractor = PcmFeatureExtractor();
      extractor.pushPcm16(Uint8List.fromList([127]));
      extractor.reset();
      expect(extractor.pushPcm16(tone(440)).single.pitchHz, closeTo(440, 1));
      extractor.pushPcm16(tone(220, samples: 200));
      expect(() => extractor.pushPcm16(Uint8List(8193)), throwsFormatException);
      final fresh = extractor.pushPcm16(tone(110)).single;
      expect(fresh.endSample, 800);
      expect(fresh.pitchHz, closeTo(110, 1));
    },
  );
}
