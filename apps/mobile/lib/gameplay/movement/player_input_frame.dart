/// Device-independent movement intent sampled for one simulation step.
class PlayerInputFrame {
  const PlayerInputFrame({
    this.horizontal = 0,
    this.jumpPressed = false,
    this.jumpHeld = false,
    this.jumpReleased = false,
  }) : assert(horizontal >= -1 && horizontal <= 1);

  static const idle = PlayerInputFrame();

  final double horizontal;
  final bool jumpPressed;
  final bool jumpHeld;
  final bool jumpReleased;
}
