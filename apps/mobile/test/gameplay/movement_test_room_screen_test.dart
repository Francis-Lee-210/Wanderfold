import 'dart:ui' show ViewFocusDirection, ViewFocusEvent, ViewFocusState;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/movement_test_game.dart';
import 'package:journalocracy_mobile/gameplay/movement_test_room_screen.dart';

Future<MovementTestGame> openRoom(WidgetTester tester) async {
  await tester.pumpWidget(const MaterialApp(home: MovementTestRoomScreen()));
  await tester.pump();
  return tester
          .widget<GameWidget>(find.byType(GameWidget<MovementTestGame>))
          .game
      as MovementTestGame;
}

void main() {
  for (final interruption in ['focus', 'background']) {
    testWidgets(
      '$interruption clearing cuts a held jump once with no stale adapter release',
      (tester) async {
        final game = await openRoom(tester);
        await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
        final touch = await tester.startGesture(const Offset(600, 400));
        game.update(1 / 120);
        expect(game.playerState.velocityY, closeTo(-531.2, 0.001));
        if (interruption == 'focus') {
          tester.binding.handleViewFocusChanged(
            ViewFocusEvent(
              viewId: tester.view.viewId,
              state: ViewFocusState.unfocused,
              direction: ViewFocusDirection.undefined,
            ),
          );
        } else {
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.inactive,
          );
        }
        expect(game.playerState.velocityY, closeTo(-239.04, 0.001));
        if (interruption == 'focus') {
          tester.binding.handleViewFocusChanged(
            ViewFocusEvent(
              viewId: tester.view.viewId,
              state: ViewFocusState.focused,
              direction: ViewFocusDirection.undefined,
            ),
          );
        } else {
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.resumed,
          );
        }
        // One release cut (0.45), then one step of gravity (12.8 px/s).
        game.update(1 / 120);
        expect(game.playerState.velocityY, closeTo(-226.24, 0.001));
        expect(game.lastInput.jumpReleased, isFalse);
        await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
        await touch.up();
      },
    );
  }

  testWidgets(
    'Space alone jumps and R resets the room and both input sources',
    (tester) async {
      final game = await openRoom(tester);
      for (final key in [
        LogicalKeyboardKey.keyW,
        LogicalKeyboardKey.arrowUp,
        LogicalKeyboardKey.keyS,
        LogicalKeyboardKey.arrowDown,
      ]) {
        await tester.sendKeyDownEvent(key);
        final intent = game.inputProvider();
        expect(intent.horizontal, 0);
        expect(intent.jumpPressed, isFalse);
        expect(intent.jumpHeld, isFalse);
        await tester.sendKeyUpEvent(key);
      }
      await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
      game.update(1 / 120);
      expect(game.playerState.velocityY, lessThan(0));

      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
      final touch = await tester.startGesture(const Offset(600, 400));
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyR);
      expect(game.playerState.x, game.initialPlayerState.x);
      expect(game.playerState.y, game.initialPlayerState.y);
      expect(game.playerState.velocityX, 0);
      expect(game.playerState.velocityY, 0);
      final reset = game.inputProvider();
      expect(reset.horizontal, 0);
      expect(reset.jumpHeld, isFalse);
      expect(reset.jumpPressed, isFalse);
      await tester.pump();
      expect(
        tester.widget<Icon>(find.byIcon(Icons.keyboard_arrow_up)).color,
        Colors.white70,
      );
      await touch.moveBy(const Offset(-20, 0));
      expect(game.inputProvider().jumpHeld, isFalse);
      await touch.up();
      await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyR);
    },
  );

  testWidgets('background clears touch highlights and requires a new pointer', (
    tester,
  ) async {
    final game = await openRoom(tester);
    final touch = await tester.startGesture(const Offset(80, 400));
    expect(game.inputProvider().horizontal, -1);
    await tester.pump();
    expect(
      tester.widget<Icon>(find.byIcon(Icons.arrow_left)).color,
      Colors.white,
    );
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    expect(
      tester.widget<Icon>(find.byIcon(Icons.arrow_left)).color,
      Colors.white70,
    );
    await touch.moveBy(const Offset(10, 0));
    expect(game.inputProvider().horizontal, 0);
    await touch.up();
    final freshTouch = await tester.startGesture(const Offset(80, 400));
    expect(game.inputProvider().horizontal, -1);
    await freshTouch.up();
  });

  testWidgets('native window focus loss clears intent immediately', (
    tester,
  ) async {
    final game = await openRoom(tester);
    final touch = await tester.startGesture(const Offset(600, 400));
    expect(game.inputProvider().jumpHeld, isTrue);
    tester.binding.handleViewFocusChanged(
      ViewFocusEvent(
        viewId: tester.view.viewId,
        state: ViewFocusState.unfocused,
        direction: ViewFocusDirection.undefined,
      ),
    );
    expect(game.inputProvider().jumpHeld, isFalse);
    await touch.up();
  });

  testWidgets('a movement pointer outside SafeArea is neutral until reentry', (
    tester,
  ) async {
    final game = await openRoom(tester);
    final move = await tester.startGesture(const Offset(80, 400));
    expect(game.inputProvider().horizontal, -1);
    await move.moveTo(const Offset(80, -10));
    expect(game.inputProvider().horizontal, 0);
    await move.moveTo(const Offset(80, 610));
    expect(game.inputProvider().horizontal, 0);
    await move.moveTo(const Offset(240, 400));
    expect(game.inputProvider().horizontal, 1);
    await move.up();
  });

  testWidgets('losing focus discards a jump waiting for the next fixed step', (
    tester,
  ) async {
    final game = await openRoom(tester);
    await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
    game.update(1 / 240);
    expect(game.playerState.stepCount, 0);

    Focus.of(tester.element(find.byType(GameWidget<MovementTestGame>)))
        .unfocus();
    await tester.pump();
    game.update(1 / 120);
    expect(game.playerState.grounded, isTrue);
    expect(game.playerState.velocityY, 0);
    expect(game.playerState.jumpBufferTimeRemaining, 0);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
  });

  testWidgets('background clearing requires a fresh key down, not key repeat', (
    tester,
  ) async {
    final game = await openRoom(tester);
    await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
    await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
    expect(game.inputProvider().jumpHeld, isTrue);

    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.sendKeyRepeatEvent(LogicalKeyboardKey.keyD);
    await tester.sendKeyRepeatEvent(LogicalKeyboardKey.space);
    final cleared = game.inputProvider();
    expect(cleared.horizontal, 0);
    expect(cleared.jumpHeld, isFalse);
    expect(cleared.jumpPressed, isFalse);

    await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
    await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
    expect(game.inputProvider().jumpPressed, isTrue);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
  });

  testWidgets('HUD and exit controls do not generate movement intent', (
    tester,
  ) async {
    final game = await openRoom(tester);
    for (final tooltip in ['Toggle debug HUD', 'Exit test room']) {
      final gesture = await tester.startGesture(
        tester.getCenter(find.byTooltip(tooltip)),
      );
      final intent = game.inputProvider();
      expect(intent.horizontal, 0, reason: tooltip);
      expect(intent.jumpPressed, isFalse, reason: tooltip);
      expect(intent.jumpHeld, isFalse, reason: tooltip);
      await gesture.cancel();
    }
  });

  testWidgets('multi-touch moves and jumps with active control highlights', (
    tester,
  ) async {
    final game = await openRoom(tester);
    final leftIcon = find.byIcon(Icons.arrow_left);
    final jumpIcon = find.byIcon(Icons.keyboard_arrow_up);
    final idleLeft = tester.widget<Icon>(leftIcon).color;
    final idleJump = tester.widget<Icon>(jumpIcon).color;

    final move = await tester.startGesture(const Offset(80, 400), pointer: 1);
    final jump = await tester.startGesture(const Offset(600, 400), pointer: 2);
    await tester.pump();

    final intent = game.inputProvider();
    expect(intent.horizontal, -1);
    expect(intent.jumpPressed, isTrue);
    expect(intent.jumpHeld, isTrue);
    expect(tester.widget<Icon>(leftIcon).color, isNot(idleLeft));
    expect(tester.widget<Icon>(jumpIcon).color, isNot(idleJump));

    await move.up();
    await jump.up();
    await tester.pump();
    expect(tester.widget<Icon>(leftIcon).color, idleLeft);
    expect(tester.widget<Icon>(jumpIcon).color, idleJump);
  });
}
