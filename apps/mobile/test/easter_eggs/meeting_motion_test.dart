import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/easter_eggs/meeting_motion.dart';

void main() {
  test(
    'yarn play loops through every pose and stays still in reduced motion',
    () {
      final poses = <int>{};
      for (var tick = 0; tick < 600; tick++) {
        poses.add(meetingYarnFrame(tick));
        expect(meetingYarnFrame(tick + 1200), meetingYarnFrame(tick));
        expect(meetingYarnFrame(tick, reducedMotion: true), 0);
      }
      expect(poses, {0, 1, 2, 3, 4, 5, 6, 7});
    },
  );
}
