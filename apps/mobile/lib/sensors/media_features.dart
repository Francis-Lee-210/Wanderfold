import 'dart:math' as math;
import 'dart:typed_data';

/// Derived measurements only. endSample is relative to the current PCM stream.
/// RMS is digital full scale, not calibrated sound pressure.
class AudioFeatures {
  const AudioFeatures({
    required this.endSample,
    required this.rms,
    required this.clippedFraction,
    required this.pitchHz,
    required this.pitchConfidence,
  });
  final int endSample;
  final double rms, clippedFraction, pitchHz, pitchConfidence;
  bool get usable => rms >= 1 / 32768 && clippedFraction < 0.02;
}

/// Fixed 16 kHz mono signed little-endian PCM. Retains at most 50 ms and one
/// byte between calls; outputs never retain raw audio. Malformed bursts reset
/// the partial window so later input cannot be joined to stale samples.
class PcmFeatureExtractor {
  static const sampleRate = 16000;
  static const windowSamples = 800;
  static const maxChunkBytes = 8192;
  final _window = Float64List(windowSamples);
  int _filled = 0, _samples = 0;
  int? _lowByte;

  void reset() {
    _window.fillRange(0, windowSamples, 0);
    _filled = 0;
    _samples = 0;
    _lowByte = null;
  }

  List<AudioFeatures> pushPcm16(Uint8List bytes) {
    if (bytes.length > maxChunkBytes) {
      reset();
      throw const FormatException('PCM chunk exceeds the processing budget');
    }
    final result = <AudioFeatures>[];
    for (final byte in bytes) {
      final low = _lowByte;
      if (low == null) {
        _lowByte = byte;
        continue;
      }
      _lowByte = null;
      final unsigned = low | (byte << 8);
      _window[_filled++] =
          (unsigned >= 0x8000 ? unsigned - 0x10000 : unsigned) / 32768;
      _samples++;
      if (_filled == windowSamples) {
        result.add(_extract());
        _window.fillRange(0, windowSamples, 0);
        _filled = 0;
      }
    }
    return result;
  }

  AudioFeatures _extract() {
    var mean = 0.0, clipped = 0;
    for (final sample in _window) {
      mean += sample;
      if (sample.abs() >= 0.99) clipped++;
    }
    mean /= windowSamples;
    var energy = 0.0;
    for (var i = 0; i < windowSamples; i++) {
      final centered = _window[i] -= mean;
      energy += centered * centered;
    }
    final rms = math.sqrt(energy / windowSamples);
    var pitch = 0.0, confidence = 0.0;
    if (rms >= 0.001 && clipped < windowSamples * 0.02) {
      // Normalized autocorrelation with a symmetric overlap denominator.
      // The first strong peak after the initial zero crossing avoids choosing
      // a later multiple of a clean tone's period. Search is bounded to 70–700 Hz.
      const maxLag = 229;
      final correlation = Float64List(maxLag + 2);
      var crossedZero = false;
      final peaks = <int>[];
      for (var lag = 1; lag <= maxLag + 1; lag++) {
        var product = 0.0, denominator = 0.0;
        for (var i = 0; i < windowSamples - lag; i++) {
          final a = _window[i], b = _window[i + lag];
          product += a * b;
          denominator += a * a + b * b;
        }
        correlation[lag] = denominator > 0 ? 2 * product / denominator : 0;
        if (correlation[lag] < 0) crossedZero = true;
        if (crossedZero &&
            lag > 2 &&
            correlation[lag - 1] > 0 &&
            correlation[lag - 1] >= correlation[lag - 2] &&
            correlation[lag - 1] > correlation[lag]) {
          peaks.add(lag - 1);
        }
      }
      final best = peaks.fold(0.0, (v, lag) => math.max(v, correlation[lag]));
      for (final lag in peaks) {
        final center = correlation[lag];
        if (center < math.max(0.85, best * 0.9)) continue;
        final left = correlation[lag - 1], right = correlation[lag + 1];
        final curve = left - 2 * center + right;
        final offset = curve.abs() < 1e-9
            ? 0.0
            : (0.5 * (left - right) / curve).clamp(-0.5, 0.5);
        final frequency = sampleRate / (lag + offset);
        if (frequency >= 70 && frequency <= 700) {
          pitch = frequency;
          confidence = center.clamp(0, 1);
        }
        break;
      }
    }
    return AudioFeatures(
      endSample: _samples,
      rms: rms,
      clippedFraction: clipped / windowSamples,
      pitchHz: pitch,
      pitchConfidence: confidence,
    );
  }
}

enum CameraRasterFormat { bgra8888, yuv420, nv21 }

/// A borrowed, synchronous frame plane. Callers must not retain camera buffers.
class CameraPlane {
  const CameraPlane(
    this.bytes, {
    required this.rowStride,
    required this.pixelStride,
  });
  final Uint8List bytes;
  final int rowStride, pixelStride;
}

class CameraFeatures {
  const CameraFeatures({
    required this.luminance,
    required this.hue,
    required this.saturation,
    required this.colourConfidence,
    required this.darkFraction,
    required this.overexposedFraction,
  });
  // Display-coded luminance and HSV, all 0–1; hue wraps at one turn.
  // Camera auto-exposure can change these values; this is not a lux meter.
  final double luminance, hue, saturation, colourConfidence;
  final double darkFraction, overexposedFraction;
}

/// Samples a fixed 16×16 grid in the central half of each image. Complexity is
/// independent of frame resolution. No pixel data is copied into the result.
CameraFeatures extractCameraFeatures({
  required int width,
  required int height,
  required CameraRasterFormat format,
  required List<CameraPlane> planes,
}) {
  const grid = 16, count = grid * grid;
  if (width < 32 ||
      height < 32 ||
      width > 4096 ||
      height > 4096 ||
      width * height > 4 * 1024 * 1024 ||
      planes.isEmpty ||
      planes.length > 3 ||
      planes.any((p) => p.bytes.length > 16 * 1024 * 1024)) {
    throw const FormatException('Unsupported camera frame dimensions');
  }
  void checkPlane(CameraPlane plane, int columns, int rows, int channels) {
    if (plane.pixelStride < channels ||
        plane.pixelStride > 8 ||
        plane.rowStride < (columns - 1) * plane.pixelStride + channels ||
        plane.rowStride > 32768 ||
        plane.bytes.length <
            (rows - 1) * plane.rowStride +
                (columns - 1) * plane.pixelStride +
                channels) {
      throw const FormatException('Invalid camera plane layout');
    }
  }

  switch (format) {
    case CameraRasterFormat.bgra8888:
      if (planes.length != 1 || planes.single.pixelStride != 4) {
        throw const FormatException('BGRA requires one four-byte plane');
      }
      checkPlane(planes.single, width, height, 4);
    case CameraRasterFormat.yuv420:
      if (planes.length != 3 || planes.first.pixelStride != 1) {
        throw const FormatException('YUV420 requires Y, U and V planes');
      }
      checkPlane(planes[0], width, height, 1);
      checkPlane(planes[1], (width + 1) ~/ 2, (height + 1) ~/ 2, 1);
      checkPlane(planes[2], (width + 1) ~/ 2, (height + 1) ~/ 2, 1);
    case CameraRasterFormat.nv21:
      if (planes.length != 1 ||
          width.isOdd ||
          height.isOdd ||
          planes.single.rowStride != width ||
          planes.single.pixelStride != 1 ||
          planes.single.bytes.length != width * height * 3 ~/ 2) {
        throw const FormatException(
          'NV21 requires a tightly packed Y and VU plane',
        );
      }
  }
  var luminance = 0.0, saturation = 0.0, hueX = 0.0, hueY = 0.0;
  var dark = 0, overexposed = 0;
  double at(int plane, int x, int y) {
    final p = planes[plane];
    return p.bytes[y * p.rowStride + x * p.pixelStride].toDouble();
  }

  for (var row = 0; row < grid; row++) {
    final y = (height * (0.25 + (row + 0.5) / (2 * grid))).floor();
    for (var col = 0; col < grid; col++) {
      final x = (width * (0.25 + (col + 0.5) / (2 * grid))).floor();
      double r, g, b;
      if (format == CameraRasterFormat.bgra8888) {
        final p = planes.single;
        final offset = y * p.rowStride + x * 4;
        b = p.bytes[offset] / 255;
        g = p.bytes[offset + 1] / 255;
        r = p.bytes[offset + 2] / 255;
      } else {
        final luma = at(0, x, y);
        double u, v;
        if (format == CameraRasterFormat.nv21) {
          final offset = width * height + (y ~/ 2) * width + (x ~/ 2) * 2;
          v = planes.single.bytes[offset] - 128.0;
          u = planes.single.bytes[offset + 1] - 128.0;
        } else {
          u = at(1, x ~/ 2, y ~/ 2) - 128;
          v = at(2, x ~/ 2, y ~/ 2) - 128;
        }
        // BT.601 video-range YUV conversion, used only for approximate colour.
        final c = 1.164383 * (luma - 16);
        r = ((c + 1.596027 * v) / 255).clamp(0, 1);
        g = ((c - 0.391762 * u - 0.812968 * v) / 255).clamp(0, 1);
        b = ((c + 2.017232 * u) / 255).clamp(0, 1);
      }
      final l = 0.299 * r + 0.587 * g + 0.114 * b;
      luminance += l;
      if (l < 0.04) dark++;
      if (r > 0.97 && g > 0.97 && b > 0.97) overexposed++;
      final maximum = math.max(r, math.max(g, b));
      final minimum = math.min(r, math.min(g, b));
      final difference = maximum - minimum;
      final s = maximum == 0 ? 0.0 : difference / maximum;
      saturation += s;
      if (s < 0.2 || maximum < 0.08 || difference == 0) continue;
      final h =
          (maximum == r
              ? (g - b) / difference
              : maximum == g
              ? (b - r) / difference + 2
              : (r - g) / difference + 4) /
          6;
      hueX += math.cos(h * 2 * math.pi);
      hueY += math.sin(h * 2 * math.pi);
    }
  }
  final hue = (math.atan2(hueY, hueX) / (2 * math.pi) + 1) % 1;
  return CameraFeatures(
    luminance: (luminance / count).clamp(0, 1),
    hue: hue,
    saturation: (saturation / count).clamp(0, 1),
    colourConfidence: (math.sqrt(hueX * hueX + hueY * hueY) / count).clamp(
      0,
      1,
    ),
    darkFraction: dark / count,
    overexposedFraction: overexposed / count,
  );
}
