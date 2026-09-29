import 'dart:math' as math;
import 'dart:ui';

import '../world/mechanism_simulation.dart';
import '../world/prism_bridge.dart';

/// The 5-1 aiming composition, shared by every gouache prism skin.
/// A theme changes only the mirror/receiver/deck pixels supplied by the caller.
void paintGouachePrismBridge(
  Canvas canvas,
  MechanismView state, {
  required void Function(String, Rect) sprite,
  required void Function(String, Offset) label,
}) {
  final e = state.entity;
  final b = Rect.fromLTWH(
    e.x * 32.0,
    e.y * 32.0,
    e.width * 32.0,
    e.height * 32.0,
  );
  sprite('mirror', Rect.fromLTWH(b.left - 38, b.top, 32, 64));
  sprite('receiver', Rect.fromLTWH(b.right + 6, b.top, 24, 64));
  final origin = Offset(b.left - 18, b.top + 22);
  final angle = state.active
      ? 0.0
      : PrismBridge.deflection(e, state.inputValue ?? 0);
  canvas.drawLine(
    origin,
    origin + Offset(math.cos(angle), math.sin(angle)) * (b.width + 35),
    Paint()
      ..color = const Color(0xfff1d9ab)
      ..strokeWidth = 2,
  );
  label(
    state.active
        ? 'CROSS'
        : state.inputValue == null
        ? 'Stand on the gold mark'
        : 'ALIGN · ${(state.progress * 100).round()}%',
    Offset(b.left - 76, b.top - 18),
  );
  if (state.foldProgress > 0) {
    final deck = Rect.fromLTWH(b.left, b.bottom - 32, b.width, 12);
    canvas.save();
    canvas.clipRect(
      Rect.fromLTWH(
        deck.left,
        deck.top - 3,
        deck.width * state.foldProgress,
        deck.height + 6,
      ),
    );
    sprite('bridge', deck);
    canvas.restore();
  }
}
