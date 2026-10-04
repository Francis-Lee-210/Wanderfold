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
  PcmFeatureExtractor({this.extractPitch = true});

  /// Level/onset-only consumers need no autocorrelation on the UI isolate.
  final bool extractPitch;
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
    if (extractPitch && rms >= 0.001 && clipped < windowSamples * 0.02) {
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
