import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/movement_test_game.dart';
import 'package:journalocracy_mobile/gameplay/flame/movement_test_layout.dart';
import 'package:journalocracy_mobile/gameplay/movement_test_room_screen.dart';

void main() {
  for (final size in [const Size(844, 390), const Size(812, 375)]) {
    testWidgets('full canvas and controls below the floor on $size', (
      tester,
    ) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = size;
      tester.view.padding = const FakeViewPadding(
        left: 47,
        right: 47,
        bottom: 21,
      );
      addTearDown(tester.view.reset);
      await tester.pumpWidget(
        const MaterialApp(home: MovementTestRoomScreen()),
      );
      await tester.pump();

      final finder = find.byType(GameWidget<MovementTestGame>);
      final canvas = tester.getRect(finder);
      final game = tester.widget<GameWidget<MovementTestGame>>(finder).game!;
      game.camera.viewport.onGameResize(Vector2(canvas.width, canvas.height));
      expect(
        canvas,
        Offset.zero & size,
        reason: 'SafeArea must inset controls, not the canvas',
      );
      expect(game.camera.viewport.size.y, closeTo(size.height, 0.01));
      expect(game.camera.viewport.virtualSize, Vector2(1024, 576));

      // Full-bleed rendering must not move the SafeArea-based input zones.
      final movement = await tester.startGesture(
        Offset(47 + (size.width - 94) * 0.3, size.height - 45),
        pointer: 1,
      );
      final jump = await tester.startGesture(
        Offset(47 + (size.width - 94) * 0.7, size.height - 45),
        pointer: 2,
      );
      final input = game.inputProvider();
      expect(input.horizontal, 1);
      expect(input.jumpPressed, isTrue);
      expect(input.jumpHeld, isTrue);
      await movement.up();
      await jump.up();

      final feet =
          MovementTestLayout.spawn.y +
          MovementTestLayout.tuning.playerHalfHeight;
      final floorY = game.camera.localToGlobal(Vector2(144, feet)).y;
      for (final icon in [
        Icons.arrow_left,
        Icons.arrow_right,
        Icons.keyboard_arrow_up,
      ]) {
        final control = tester.getRect(find.byIcon(icon));
        // Leave room above the glyph for the container and a thumb extending
        // beyond it. Actual physical-hand comfort still needs device testing.
        expect(control.top - floorY, greaterThanOrEqualTo(32));
        expect(control.bottom, lessThanOrEqualTo(size.height - 21));
        expect(control.left, greaterThanOrEqualTo(47));
        expect(control.right, lessThanOrEqualTo(size.width - 47));
      }
    });
  }
}
