import '../movement/player_input_frame.dart';

enum _PointerRole { movement, jump, ignoredJump }

class TouchInputAdapter {
  final Map<int, _PointerRole> _roles = {};
  final Map<int, double> _movement = {};
  int? _jumpPointer;
  var _jumpPressed = false;
  var _jumpReleased = false;

  bool get leftHeld => _movement.values.any((value) => value < 0);
  bool get rightHeld => _movement.values.any((value) => value > 0);
  bool get jumpHeld => _jumpPointer != null;

  void pointerDown(
    int pointer, {
    required double localX,
    required double safeWidth,
  }) {
    if (localX < safeWidth * 0.4) {
      _roles[pointer] = _PointerRole.movement;
      _movement[pointer] = _direction(localX, safeWidth);
    } else if (_jumpPointer == null) {
      _roles[pointer] = _PointerRole.jump;
      _jumpPointer = pointer;
      _jumpPressed = true;
    } else {
      _roles[pointer] = _PointerRole.ignoredJump;
    }
  }

  void pointerMove(
    int pointer, {
    required double localX,
    required double safeWidth,
  }) {
    if (_roles[pointer] == _PointerRole.movement) {
      _movement[pointer] = _direction(localX, safeWidth);
    }
  }

  void pointerUp(int pointer) => _release(pointer);

  void pointerCancel(int pointer) => _release(pointer);

  PlayerInputFrame takeFrame() {
    final frame = PlayerInputFrame(
      horizontal: leftHeld == rightHeld ? 0 : (leftHeld ? -1 : 1),
      jumpPressed: _jumpPressed,
      jumpHeld: jumpHeld,
      jumpReleased: _jumpReleased,
    );
    _jumpPressed = false;
    _jumpReleased = false;
    return frame;
  }

  void clear() {
    _roles.clear();
    _movement.clear();
    _jumpPointer = null;
    _jumpPressed = false;
    // Lifecycle clearing is fully idle; the game applies any release cut.
    _jumpReleased = false;
  }

  double _direction(double localX, double safeWidth) {
    if (localX < 0 || localX >= safeWidth * 0.4) return 0;
    return localX < safeWidth * 0.2 ? -1 : 1;
  }

  void _release(int pointer) {
    final role = _roles.remove(pointer);
    _movement.remove(pointer);
    if (role == _PointerRole.jump && _jumpPointer == pointer) {
      _jumpPointer = null;
      _jumpReleased = true;
    }
  }
}
