import '../movement/player_input_frame.dart';

enum _PointerRole { movement, jump, ignoredJump }

class TouchInputAdapter {
  final Map<int, _PointerRole> _roles = {};
  final Map<int, double> _movement = {};
  int? _jumpPointer;
  var _jumpPressed = false;
  var _jumpReleased = false;
  int? _stickPointer;
  double _stickHorizontal = 0, _stickClimb = 0;
  int? get stickPointer => _stickPointer;
  double get climbIntent => _stickClimb;

  bool get leftHeld =>
      _stickHorizontal < 0 || _movement.values.any((value) => value < 0);
  bool get rightHeld =>
      _stickHorizontal > 0 || _movement.values.any((value) => value > 0);
  bool get jumpHeld => _jumpPointer != null;

  bool stickDown(int pointer) {
    if (_stickPointer != null) return false;
    _stickPointer = pointer;
    return true;
  }

  /// In screen coordinates, negative y is up. Boundary ties go horizontally.
  /// Ordinary movement uses semicircles; vertical displacement has no effect.
  void stickMove(
    int pointer,
    double dx,
    double dy, {
    required double radius,
    bool climbing = false,
    bool latched = false,
  }) {
    if (_stickPointer != pointer) return;
    final outside = dx * dx + dy * dy > radius * radius * .12 * .12;
    var horizontal = 0.0, climb = 0.0;
    if (outside) {
      if (climbing && dy.abs() > dx.abs()) {
        climb = dy.sign;
      } else {
        horizontal = dx.sign;
      }
    }
    if (latched && horizontal == 0 && climb == 0) return;
    _stickHorizontal = horizontal;
    _stickClimb = climb;
  }

  void stickUp(int pointer, {bool latched = false}) {
    if (_stickPointer != pointer) return;
    _stickPointer = null;
    if (!latched) _stickHorizontal = _stickClimb = 0;
  }

  void toggleDirection(double horizontal, double climb) {
    final held = _stickHorizontal == horizontal && _stickClimb == climb;
    _stickHorizontal = held ? 0 : horizontal;
    _stickClimb = held ? 0 : climb;
  }

  bool actionDown(int pointer) {
    if (_jumpPointer != null) return false;
    _roles[pointer] = _PointerRole.jump;
    _jumpPointer = pointer;
    _jumpPressed = true;
    return true;
  }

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
    _stickPointer = null;
    _stickHorizontal = _stickClimb = 0;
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
