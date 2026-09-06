import 'package:flame/components.dart';
import 'package:flame/text.dart';
import 'package:flutter/painting.dart';

import 'movement_test_layout.dart';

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
    const floorY = MovementTestLayout.floorY;
    // Keep measurements attached to the course when the ground is thickened.
    canvas.drawLine(
      const Offset(96, floorY - 96),
      const Offset(96, floorY),
      ruler,
    );
    for (var y = floorY - 96; y <= floorY; y += 32) {
      canvas.drawLine(Offset(90, y), Offset(102, y), ruler);
    }
    _text.render(canvas, '3 tiles / full jump', Vector2(104, floorY - 110));
    _text.render(canvas, 'Short hop', Vector2(208, floorY - 58));
    _text.render(canvas, 'Coyote gap', Vector2(364, floorY - 42));
    _text.render(canvas, 'Buffer landing', Vector2(536, floorY - 91));
    _text.render(canvas, 'Low ceiling', Vector2(745, floorY - 91));
    _text.render(canvas, 'Wall', Vector2(960, floorY - 122));
  }
}
