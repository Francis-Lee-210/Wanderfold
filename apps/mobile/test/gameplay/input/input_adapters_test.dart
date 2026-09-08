import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/keyboard_input_adapter.dart';
import 'package:journalocracy_mobile/gameplay/input/player_input_aggregator.dart';
import 'package:journalocracy_mobile/gameplay/input/touch_input_adapter.dart';

void main() {
  group('KeyboardInputAdapter', () {
    test('maps only A/Left, D/Right and Space to movement intent', () {
      final keyboard = KeyboardInputAdapter();

      keyboard.handleKey(LogicalKeyboardKey.keyW, isDown: true);
      keyboard.handleKey(LogicalKeyboardKey.arrowUp, isDown: true);
      expect(keyboard.takeFrame().horizontal, 0);

      keyboard.handleKey(LogicalKeyboardKey.keyA, isDown: true);
      expect(keyboard.takeFrame().horizontal, -1);
      keyboard.handleKey(LogicalKeyboardKey.arrowRight, isDown: true);
      expect(keyboard.takeFrame().horizontal, 0);

      keyboard.handleKey(LogicalKeyboardKey.space, isDown: true);
      final pressed = keyboard.takeFrame();
      expect(pressed.jumpPressed, isTrue);
      expect(pressed.jumpHeld, isTrue);
      expect(keyboard.takeFrame().jumpPressed, isFalse);

      keyboard.handleKey(LogicalKeyboardKey.space, isDown: false);
      expect(keyboard.takeFrame().jumpReleased, isTrue);
    });

    test('R requests one test-room reset without entering movement frame', () {
      final keyboard = KeyboardInputAdapter();
      keyboard.handleKey(LogicalKeyboardKey.keyR, isDown: true);
      expect(keyboard.takeResetRequest(), isTrue);
      expect(keyboard.takeResetRequest(), isFalse);
      expect(keyboard.takeFrame().horizontal, 0);
    });

    test('clear discards held keyboard intent and pending edges', () {
      final keyboard = KeyboardInputAdapter()
        ..handleKey(LogicalKeyboardKey.keyD, isDown: true)
        ..handleKey(LogicalKeyboardKey.space, isDown: true);
      keyboard.takeFrame();

      keyboard.clear();
      final cleared = keyboard.takeFrame();
      expect(cleared.horizontal, 0);
      expect(cleared.jumpHeld, isFalse);
      expect(cleared.jumpPressed, isFalse);
      expect(cleared.jumpReleased, isFalse);
    });
  });

  group('TouchInputAdapter', () {
    test('locks pointer roles while movement can slide between zones', () {
      final touch = TouchInputAdapter();
      touch.pointerDown(1, localX: 10, safeWidth: 100);
      expect(touch.takeFrame().horizontal, -1);

      touch.pointerMove(1, localX: 30, safeWidth: 100);
      expect(touch.takeFrame().horizontal, 1);
      touch.pointerMove(1, localX: 80, safeWidth: 100);
      expect(touch.takeFrame().horizontal, 0);

      touch.pointerMove(1, localX: 10, safeWidth: 100);
      expect(touch.takeFrame().horizontal, -1);
      touch.pointerUp(1);
      expect(touch.takeFrame().horizontal, 0);
    });

    test('supports opposite movement pointers and one jump pointer', () {
      final touch = TouchInputAdapter();
      touch.pointerDown(1, localX: 10, safeWidth: 100);
      touch.pointerDown(2, localX: 30, safeWidth: 100);
      expect(touch.takeFrame().horizontal, 0);

      touch.pointerDown(3, localX: 70, safeWidth: 100);
      final firstJump = touch.takeFrame();
      expect(firstJump.jumpPressed, isTrue);
      expect(firstJump.jumpHeld, isTrue);

      touch.pointerDown(4, localX: 90, safeWidth: 100);
      expect(touch.takeFrame().jumpPressed, isFalse);
      touch.pointerUp(3);
      final release = touch.takeFrame();
      expect(release.jumpReleased, isTrue);
      expect(release.jumpHeld, isFalse);

      touch.pointerUp(1);
      expect(touch.takeFrame().horizontal, 1);
    });

    test('cancel and clear release held intent', () {
      final touch = TouchInputAdapter();
      touch.pointerDown(1, localX: 80, safeWidth: 100);
      touch.takeFrame();
      touch.pointerCancel(1);
      expect(touch.takeFrame().jumpReleased, isTrue);

      touch.pointerDown(2, localX: 10, safeWidth: 100);
      touch.pointerDown(3, localX: 80, safeWidth: 100);
      touch.clear();
      final cleared = touch.takeFrame();
      expect(cleared.horizontal, 0);
      expect(cleared.jumpHeld, isFalse);
      expect(cleared.jumpPressed, isFalse);
      expect(cleared.jumpReleased, isFalse);
    });
  });

  test('keyboard and touch intents merge through the same contract', () {
    final keyboard = KeyboardInputAdapter()
      ..handleKey(LogicalKeyboardKey.keyA, isDown: true);
    final touch = TouchInputAdapter()
      ..pointerDown(1, localX: 30, safeWidth: 100);

    final merged = PlayerInputAggregator.merge([
      keyboard.takeFrame(),
      touch.takeFrame(),
    ]);
    expect(merged.horizontal, 0);
  });

  test('keyboard and touch produce equivalent move-and-jump intent', () {
    final keyboard = KeyboardInputAdapter()
      ..handleKey(LogicalKeyboardKey.keyA, isDown: true)
      ..handleKey(LogicalKeyboardKey.space, isDown: true);
    final touch = TouchInputAdapter()
      ..pointerDown(1, localX: 10, safeWidth: 100)
      ..pointerDown(2, localX: 80, safeWidth: 100);

    final keyboardFrame = keyboard.takeFrame();
    final touchFrame = touch.takeFrame();
    expect(touchFrame.horizontal, keyboardFrame.horizontal);
    expect(touchFrame.jumpPressed, keyboardFrame.jumpPressed);
    expect(touchFrame.jumpHeld, keyboardFrame.jumpHeld);
    expect(touchFrame.jumpReleased, keyboardFrame.jumpReleased);
  });
}
