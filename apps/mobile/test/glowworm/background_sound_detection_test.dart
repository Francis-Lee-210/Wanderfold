import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/audio/background_music.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_sound_features.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

// Measure actual shipped PCM in 50 ms windows. This is a digital leakage
// regression, not a claim about a phone's acoustic transfer or microphone gain.
List<double> envelope(String asset) {
  final bytes = File('assets/$asset').readAsBytesSync();
  final data = ByteData.sublistView(bytes);
  int? channels, rate, offset, size;
  for (var i = 12; i + 8 <= bytes.length;) {
    final id = String.fromCharCodes(bytes.sublist(i, i + 4));
    final length = data.getUint32(i + 4, Endian.little);
    if (id == 'fmt ') {
      expect(data.getUint16(i + 8, Endian.little), 1);
      channels = data.getUint16(i + 10, Endian.little);
      rate = data.getUint32(i + 12, Endian.little);
      expect(data.getUint16(i + 22, Endian.little), 16);
    } else if (id == 'data') {
      offset = i + 8;
      size = length;
    }
    i += 8 + length + length % 2;
  }
  final frames = size! ~/ (channels! * 2);
  final windows = frames * 20 ~/ rate!;
  return List.generate(windows, (w) {
    final start = w * rate! ~/ 20, end = (w + 1) * rate ~/ 20;
    var sum = 0.0, squares = 0.0;
    for (var frame = start; frame < end; frame++) {
      var sample = 0.0;
      for (var ch = 0; ch < channels!; ch++) {
        sample +=
            data.getInt16(
              offset! + (frame * channels + ch) * 2,
              Endian.little,
            ) /
            32768 /
            channels;
      }
      sum += sample;
      squares += sample * sample;
    }
    final mean = sum / (end - start);
    return math.sqrt(math.max(0, squares / (end - start) - mean * mean));
  });
}

void main() {
  for (final asset in [
    'audio/glowworm-cave-water.wav',
    'audio/chapter5-depths.wav',
    'audio/alpine-wind.wav',
    'audio/chapter5-storm.wav',
    'audio/chapter5-cliffs.wav',
  ]) {
    test(
      '$asset does not self-trigger after calibration; a clap still does',
      () {
        final samples = envelope(asset);
        for (final leakage in [.1, .5, 1.0]) {
          for (final start in [0, samples.length ~/ 3, samples.length ~/ 2]) {
            final detector = CavernSoundDetector();
            var pulses = 0, time = 0;
            for (var i = 0; i < samples.length + 41; i++) {
              time += 50000;
              final signals = detector.ingest(
                SensorReading(
                  session: 1,
                  kind: SensorReadingKind.audioFeatures,
                  timestampUs: time,
                  values: [
                    samples[(i + start) % samples.length] *
                        backgroundMusicVolume(asset, 100) *
                        leakage,
                    0,
                    0,
                    0,
                  ],
                ),
              );
              pulses += signals
                  .singleWhere((s) => s.source == ChannelSource.audioPulse)
                  .value;
            }
            expect(detector.threshold, isNotNull);
            expect(pulses, 0, reason: 'leakage=$leakage, offset=$start');
            for (var i = 0; i < 10; i++) {
              time += 50000;
              detector.ingest(
                SensorReading(
                  session: 1,
                  kind: SensorReadingKind.audioFeatures,
                  timestampUs: time,
                  values: [0, 0, 0, 0],
                ),
              );
            }
            final clap = detector.ingest(
              SensorReading(
                session: 1,
                kind: SensorReadingKind.audioFeatures,
                timestampUs: time + 50000,
                values: [.08, 0, 0, 0],
              ),
            );
            expect(
              clap
                  .singleWhere((s) => s.source == ChannelSource.audioPulse)
                  .value,
              1,
            );
          }
        }
      },
    );
  }
}
