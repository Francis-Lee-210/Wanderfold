import 'package:flame/components.dart';
import 'package:flame/text.dart';
import 'package:flutter/painting.dart';

/// Non-colliding measurement marks for manual movement checks.
class MovementRoomMarkers extends Component {
  MovementRoomMarkers() : super(priority: 2);

  final _text = TextPaint(
    style: const TextStyle(color: Color(0xFF17344F), fontSize: 11),
  );

  @override
  void render(Canvas canvas) {
    super.render(canvas);
    final ruler = Paint()
      ..color = const Color(0xFF315B72)
      ..strokeWidth = 1;
    // The floor is at 512. Three tiles measure the intended full jump.
    canvas.drawLine(const Offset(96, 416), const Offset(96, 512), ruler);
    for (var y = 416.0; y <= 512; y += 32) {
      canvas.drawLine(Offset(90, y), Offset(102, y), ruler);
    }
    _text.render(canvas, '3 tiles / full jump', Vector2(104, 402));
    _text.render(canvas, 'Short hop', Vector2(208, 454));
    _text.render(canvas, 'Coyote gap', Vector2(364, 470));
    _text.render(canvas, 'Buffer landing', Vector2(536, 421));
    _text.render(canvas, 'Low ceiling', Vector2(745, 421));
    _text.render(canvas, 'Wall', Vector2(960, 390));
  }
}
