import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/easter_eggs/banquet_motion.dart';

void main() {
  test('cat visibly lifts, holds and lowers the paw before resting', () {
    expect(
      [
        for (final t in [0.0, .8, 1.1, 1.5, 2.2, 3.0, 3.4, 5.0])
          banquetPawFrame(t),
      ],
      [0, 1, 2, 3, 4, 5, 6, 7],
    );
    expect(banquetPawFrame(6), 0);
  });
  test(
    'gull takes off, flaps above the table and returns to the exact perch',
    () {
      final frames = <int>{};
      var highest = 0.0;
      for (var tick = 0; tick <= 14 * 120; tick++) {
        final now = banquetFlight(tick / 120);
        if (now.frame != null) frames.add(now.frame!);
        if (now.rise > highest) highest = now.rise;
        expect(now.dx.abs(), lessThanOrEqualTo(84));
        expect(now.rise, inInclusiveRange(0, 107));
        if (tick > 0) {
          final previous = banquetFlight((tick - 1) / 120);
          expect((now.dx - previous.dx).abs(), lessThan(2));
          expect((now.rise - previous.rise).abs(), lessThan(2));
        }
      }
      expect(frames, containsAll([1, 2, 3, 4, 5, 6, 7]));
      expect(highest, greaterThan(100));
      for (final t in [0.0, 10.0, 13.9, 14.0, 28.0]) {
        final rest = banquetFlight(t);
        expect(rest.frame, isNull);
        expect(rest.dx, 0);
        expect(rest.rise, 0);
        expect(rest.faceLeft, false);
      }
    },
  );
  test('reduced motion holds both animals at rest for any run time', () {
    for (final t in [0.0, 2.0, 5.0, 7.0, 9.7, 500.0]) {
      expect(banquetPawFrame(t, reducedMotion: true), 0);
      final bird = banquetFlight(t, reducedMotion: true);
      expect(bird.frame, isNull);
      expect(bird.dx, 0);
      expect(bird.rise, 0);
    }
  });
}
