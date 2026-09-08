import 'package:flutter/services.dart';

import '../movement/player_input_frame.dart';

class KeyboardInputAdapter {
  final Set<LogicalKeyboardKey> _down = {};
  var _jumpPressed = false;
  var _jumpReleased = false;
  var _resetRequested = false;

  void handleKey(LogicalKeyboardKey key, {required bool isDown}) {
    final changed = isDown ? _down.add(key) : _down.remove(key);
    if (!changed) return;

    if (key == LogicalKeyboardKey.space) {
      if (isDown) {
        _jumpPressed = true;
      } else {
        _jumpReleased = true;
      }
    }
    if (key == LogicalKeyboardKey.keyR && isDown) {
      _resetRequested = true;
    }
  }

  PlayerInputFrame takeFrame() {
    final left =
        _down.contains(LogicalKeyboardKey.keyA) ||
        _down.contains(LogicalKeyboardKey.arrowLeft);
    final right =
        _down.contains(LogicalKeyboardKey.keyD) ||
        _down.contains(LogicalKeyboardKey.arrowRight);
    final frame = PlayerInputFrame(
      horizontal: left == right ? 0 : (left ? -1 : 1),
      jumpPressed: _jumpPressed,
      jumpHeld: _down.contains(LogicalKeyboardKey.space),
      jumpReleased: _jumpReleased,
    );
    _jumpPressed = false;
    _jumpReleased = false;
    return frame;
  }

  bool takeResetRequest() {
    final requested = _resetRequested;
    _resetRequested = false;
    return requested;
  }

  void clear() {
    _down.clear();
    _jumpPressed = false;
    // Lifecycle clearing is fully idle; the game applies any release cut.
    _jumpReleased = false;
    _resetRequested = false;
  }
}
