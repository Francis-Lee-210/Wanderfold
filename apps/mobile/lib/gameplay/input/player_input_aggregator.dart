import '../movement/player_input_frame.dart';

/// Combines device-specific intent without giving either adapter priority.
abstract final class PlayerInputAggregator {
  static PlayerInputFrame merge(Iterable<PlayerInputFrame> frames) {
    var hasLeft = false;
    var hasRight = false;
    var pressed = false;
    var held = false;
    var released = false;

    for (final frame in frames) {
      hasLeft |= frame.horizontal < 0;
      hasRight |= frame.horizontal > 0;
      pressed |= frame.jumpPressed;
      held |= frame.jumpHeld;
      released |= frame.jumpReleased;
    }

    return PlayerInputFrame(
      horizontal: hasLeft == hasRight ? 0 : (hasLeft ? -1 : 1),
      jumpPressed: pressed,
      jumpHeld: held,
      jumpReleased: released && !held,
    );
  }
}
