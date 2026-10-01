import 'dart:math' as math;
import 'dart:ui';

/// Fine gust trails shared by Alpine weather and the upward cloak lift.
/// Alpine defaults preserve its existing particle density, phases and shapes.
void paintWindParticles(
  Canvas c,
  Rect view, {
  required double time,
  required bool reducedMotion,
  double strength = 1,
  double direction = -1,
  bool upward = false,
}) {
  final t = reducedMotion ? 0.0 : time;
  final gust = .78 + .22 * math.sin(t * 1.7);
  for (
    var i = 0;
    i < (reducedMotion ? (upward ? 12 : 35) : (upward ? 58 : 185));
    i++
  ) {
    final depth = i % 3, speed = 170.0 + depth * 120;
    final x =
        view.left +
        (i * 89.73 +
                (upward
                    ? math.sin(t + i) * 7 + t * 12
                    : direction * t * speed)) %
            view.width;
    final y = upward
        ? view.bottom - (i * 53.19 + t * speed * .55) % view.height
        : view.top +
              (i * 53.19 + t * (75 + depth * 38) + math.sin(t + i) * 9) %
                  view.height;
    final length =
        (10.0 + depth * 15 + i % 5) * strength * gust * (upward ? .24 : 1);
    final fade = upward
        ? math
              .min(1.0, math.min(y - view.top, view.bottom - y) / 24)
              .clamp(0.0, 1.0)
        : 1.0;
    final curve = Path()
      ..moveTo(x, y)
      ..quadraticBezierTo(
        x + (upward ? length * .13 : direction * length * .55),
        y + (upward ? -length * .55 : length * .13),
        x + (upward ? length * .22 : direction * length),
        y + (upward ? -length : length * .43),
      );
    c.drawPath(
      curve,
      Paint()
        ..color = Color.fromRGBO(
          245,
          248,
          245,
          strength * (.22 + depth * .15) * fade,
        )
        ..strokeWidth = upward ? .6 + depth * .25 : .7 + depth * .6
        ..strokeCap = StrokeCap.round
        ..style = PaintingStyle.stroke,
    );
    if (!upward && i % 4 == 0) {
      c.drawOval(
        Rect.fromCenter(
          center: Offset(x, y),
          width: 3 + depth * 1.5,
          height: 1.5,
        ),
        Paint()..color = Color.fromRGBO(249, 249, 242, strength * .7),
      );
    }
  }
}
