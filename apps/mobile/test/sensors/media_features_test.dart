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

CameraFeatures bgra(
  double Function(int x, int y, int channel) colour, {
  bool padding = false,
}) {
  const width = 64, height = 48;
  final stride = width * 4 + (padding ? 11 : 0);
  final bytes = Uint8List(stride * height);
  for (var y = 0; y < height; y++) {
    for (var x = 0; x < width; x++) {
      for (var c = 0; c < 4; c++) {
        bytes[y * stride + x * 4 + c] = (colour(x, y, c) * 255).round();
      }
    }
  }
  return extractCameraFeatures(
    width: width,
    height: height,
    format: CameraRasterFormat.bgra8888,
    planes: [CameraPlane(bytes, rowStride: stride, pixelStride: 4)],
  );
}

void main() {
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
  test('camera centre ROI ignores the surrounding colour and row padding', () {
    final f = bgra((x, y, c) {
      final centre = x >= 16 && x < 48 && y >= 12 && y < 36;
      return c == 3 || c == (centre ? 1 : 2) ? 1 : 0;
    }, padding: true);
    expect(f.hue, closeTo(1 / 3, 0.001));
    expect(f.saturation, 1);
    expect(f.colourConfidence, closeTo(1, 1e-6));
    expect(f.luminance, closeTo(0.587, 0.001));
  });
  test(
    'circular hue handles the red wrap while mixed opposite colours degrade',
    () {
      final nearRed = bgra(
        (x, y, c) => c == 2 || c == 3
            ? 1
            : c == (x < 32 ? 0 : 1)
            ? 0.04
            : 0,
      );
      expect(math.min(nearRed.hue, 1 - nearRed.hue), lessThan(0.01));
      expect(nearRed.colourConfidence, greaterThan(0.99));
      final mixed = bgra(
        (x, y, c) => c == 3 || (x < 32 ? c == 2 : c < 2) ? 1 : 0,
      );
      expect(mixed.colourConfidence, lessThan(0.01));
    },
  );
  test(
    'camera black, white and grey stay distinct from a confident colour',
    () {
      final black = bgra((x, y, c) => c == 3 ? 1 : 0);
      final white = bgra((x, y, c) => 1);
      final grey = bgra((x, y, c) => c == 3 ? 1 : 0.5);
      expect(black.darkFraction, 1);
      expect(white.overexposedFraction, 1);
      expect(grey.luminance, closeTo(0.5, 0.003));
      for (final f in [black, white, grey]) {
        expect(f.colourConfidence, 0);
        expect(f.saturation, 0);
      }
    },
  );
  test(
    'strided planar YUV and packed NV21 represent the same approximate red',
    () {
      const width = 64, height = 48;
      final y = Uint8List(width * height)..fillRange(0, width * height, 81);
      final u = Uint8List(width * height ~/ 2);
      final v = Uint8List(width * height ~/ 2);
      for (var i = 0; i < u.length; i += 2) {
        u[i] = 90;
        v[i] = 240;
      }
      final planar = extractCameraFeatures(
        width: width,
        height: height,
        format: CameraRasterFormat.yuv420,
        planes: [
          CameraPlane(y, rowStride: width, pixelStride: 1),
          CameraPlane(u, rowStride: width, pixelStride: 2),
          CameraPlane(v, rowStride: width, pixelStride: 2),
        ],
      );
      final nv21 = Uint8List(width * height * 3 ~/ 2)..setRange(0, y.length, y);
      for (var i = y.length; i < nv21.length; i += 2) {
        nv21[i] = 240;
        nv21[i + 1] = 90;
      }
      final packed = extractCameraFeatures(
        width: width,
        height: height,
        format: CameraRasterFormat.nv21,
        planes: [CameraPlane(nv21, rowStride: width, pixelStride: 1)],
      );
      expect(planar.hue, closeTo(0, 0.01));
      expect(packed.hue, closeTo(planar.hue, 1e-6));
      expect(packed.luminance, closeTo(planar.luminance, 1e-6));
      expect(packed.colourConfidence, greaterThan(0.99));
    },
  );
  test('malformed camera layouts fail before any pixel read', () {
    for (final stride in [0, -1, 40, 100000]) {
      expect(
        () => extractCameraFeatures(
          width: 64,
          height: 48,
          format: CameraRasterFormat.bgra8888,
          planes: [
            CameraPlane(
              Uint8List(64 * 48 * 4),
              rowStride: stride,
              pixelStride: 4,
            ),
          ],
        ),
        throwsFormatException,
      );
    }
    expect(
      () => extractCameraFeatures(
        width: 64,
        height: 48,
        format: CameraRasterFormat.yuv420,
        planes: [CameraPlane(Uint8List(1), rowStride: 64, pixelStride: 1)],
      ),
      throwsFormatException,
    );
    expect(
      () => extractCameraFeatures(
        width: 4096,
        height: 4096,
        format: CameraRasterFormat.bgra8888,
        planes: [CameraPlane(Uint8List(1), rowStride: 16384, pixelStride: 4)],
      ),
      throwsFormatException,
    );
  });
}
