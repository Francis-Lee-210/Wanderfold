import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_sound_features.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/sensor_features.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

void main() {
  // The native Kotlin test verifies displayRotation -> quarterTurns against
  // these same physical poses. Gravity points down, in natural device axes.
  // Each vector tilts 12 degrees from face-up: lower the right edge for right,
  // or the far/screen-top edge for forward (the lift's upward command).
  final rows = File(
    '../../packages/swaybound_sensors/android/src/test/resources/'
    'screen-orientation-v1.csv',
  ).readAsLinesSync().skip(1).where((row) => row.isNotEmpty);
  for (final row in rows) {
    final fields = row.split(',');
    final turns = int.parse(fields[2]);
    final values = fields.skip(3).map(double.parse).toList();
    for (final chapterFive in [false, true]) {
      test(
        '${fields[0]} ${chapterFive ? 'chapter 5' : 'ordinary'} tilt follows screen directions',
        () {
          final sources = [ChannelSource.tiltX, ChannelSource.tiltY];
          final SensorFeatures features = chapterFive
              ? CavernSoundFeatures(sources)
              : SensorFeatures(sources);
          var time = 0;
          List<SensorSignal> reading(List<double> gravity) => features.ingest(
            SensorReading(
              session: 1,
              kind: SensorReadingKind.gravity,
              timestampUs: time += 20000,
              quarterTurns: turns,
              values: gravity,
            ),
          );
          for (var sample = 0; sample < 40; sample++) {
            reading([0, 0, -1]);
          }
          for (final (source, x, y) in [
            (ChannelSource.tiltX, values[0], values[1]),
            (ChannelSource.tiltY, values[2], values[3]),
          ]) {
            for (final direction in [1, -1]) {
              final signal = reading([x * direction, y * direction, values[4]])
                  .singleWhere((signal) => signal.source == source);
              expect(signal.state, SensorSignalState.ready);
              expect(signal.value, closeTo(750 * direction, 1));
            }
          }
          for (final signal in reading([0, 0, -1])) {
            expect(
              signal.value,
              0,
              reason: 'Returning to neutral stops motion.',
            );
          }
        },
      );
    }
  }
}
