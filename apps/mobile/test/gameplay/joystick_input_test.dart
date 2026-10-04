import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/touch_input_adapter.dart';

void main() {
  test(
    'semicircles, dead zone, cardinal sectors and deterministic diagonal ties',
    () {
      final input = TouchInputAdapter();
      input.stickDown(1);
      for (final row in <(double, double, bool, double, double)>[
        (2, 2, false, 0, 0),
        (0, -40, false, 0, 0),
        (-8, -40, false, -1, 0),
        (8, 40, false, 1, 0),
        (0, -40, true, 0, -1),
        (0, 40, true, 0, 1),
        (-40, -39, true, -1, 0),
        (40, 39, true, 1, 0),
        (-40, -40, true, -1, 0),
        (40, 40, true, 1, 0),
      ]) {
        input.stickMove(1, row.$1, row.$2, radius: 48, climbing: row.$3);
        expect(input.takeFrame().horizontal, row.$4);
        expect(input.climbIntent, row.$5);
        expect(
          input.takeFrame().horizontal,
          row.$4,
          reason: 'Held input survives frame consumption.',
        );
      }
    },
  );
  test('separate pointers, crossing, extra fingers, release and lifecycle clearing', () {
    final input = TouchInputAdapter();
    expect(input.stickDown(1), isTrue);
    input.stickMove(1, -20, 0, radius: 48);
    expect(input.actionDown(2), isTrue);
    expect(input.actionDown(3), isFalse);
    expect(input.stickDown(4), isFalse);
    expect(input.takeFrame().jumpPressed, isTrue);
    input.stickMove(1, 500, 0, radius: 48);
    final crossed = input.takeFrame();
    expect(crossed.horizontal, 1);
    expect(crossed.jumpHeld, isTrue);
    expect(crossed.jumpPressed, isFalse);
    input.pointerCancel(2);
    expect(input.takeFrame().jumpReleased, isTrue);
    input.stickUp(1);
    expect(input.takeFrame().horizontal, 0);
    input.toggleDirection(0, -1);
    input.actionDown(5);
    input.clear();
    final idle = input.takeFrame();
    expect(idle.horizontal, 0);
    expect(idle.jumpHeld || idle.jumpPressed || idle.jumpReleased, isFalse);
    expect(input.climbIntent, 0);
  });
  test('accessible latches toggle and interruptions clear them', () {
    final input = TouchInputAdapter();
    input.toggleDirection(-1, 0);
    expect(input.takeFrame().horizontal, -1);
    input.toggleDirection(-1, 0);
    expect(input.takeFrame().horizontal, 0);
    input.toggleDirection(0, 1);
    expect(input.climbIntent, 1);
    input.clear();
    expect(input.climbIntent, 0);
  });
}
