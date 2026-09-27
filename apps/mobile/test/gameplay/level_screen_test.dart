import 'dart:convert';
import 'dart:io';

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';

import '../support/game_audio.dart';
import '../support/level_recovery.dart';

void main() {
  final document = LevelDocumentV1.parse(
    jsonDecode(File('assets/levels/first-fold.v1.json').readAsStringSync()),
  );
  Future<LevelGame> open(WidgetTester tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: LevelScreen(
          document: document,
          title: 'The first fold',
          audio: AudioProbe(),
        ),
      ),
    );
    await tester.pump();
    return tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
        as LevelGame;
  }

  testWidgets(
    'actual movement completes the room and Play again starts a fresh attempt',
    (tester) async {
      final game = await open(tester);
      expect(find.text('Light restored'), findsNothing);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
      for (var frame = 0; frame < 350; frame++) {
        game.update(1 / 60);
      }
      await tester.pump();
      expect(game.simulation.phase, LevelPhase.completed);
      expect(game.camera.viewfinder.position.x, greaterThan(200));
      expect(find.text('Light restored'), findsOneWidget);
      expect(game.contentHash, document.contentHash);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
      await tester.tap(find.text('Play again'));
      await tester.pump();
      expect(game.simulation.phase, LevelPhase.playing);
      expect(game.simulation.attempts, 2);
      expect(find.text('Light restored'), findsNothing);
      expect(game.inputProvider().horizontal, 0);
    },
  );

  testWidgets(
    'pause stops time, releases touch, and background requires deliberate resume',
    (tester) async {
      final game = await open(tester);
      final touch = await tester.startGesture(
        tester.getCenter(find.widgetWithText(GestureDetector, 'RIGHT')),
      );
      game.update(1 / 60);
      expect(game.simulation.player.velocityX, greaterThan(0));
      await tester.tap(find.byTooltip('Pause level'));
      await tester.pump();
      final ticks = game.simulation.ticks;
      game.update(1);
      expect(game.simulation.ticks, ticks);
      expect(game.inputProvider().horizontal, 0);
      await touch.up();
      await tester.tap(find.text('Continue'));
      await tester.pump();
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      expect(game.simulation.paused, isTrue);
      await tester.pump();
      expect(find.text('Continue'), findsOneWidget);
    },
  );

  testWidgets(
    'HUD taps never produce jump and only Space requests a keyboard jump',
    (tester) async {
      final game = await open(tester);
      game.update(1 / 60);
      await tester.tap(find.byTooltip('Restart options'));
      await confirmFullRestart(tester);
      expect(game.inputProvider().jumpPressed, isFalse);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.arrowUp);
      game.update(1 / 60);
      expect(game.simulation.player.velocityY, 0);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowUp);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
      game.update(1 / 60);
      expect(game.simulation.player.velocityY, isNegative);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
    },
  );

  test(
    'render frame cap, pending input and bounded camera stay outside physics',
    () {
      var input = const PlayerInputFrame(jumpPressed: true, jumpHeld: true);
      final game = LevelGame(
        document: document,
        inputProvider: () => input,
        onInputClear: () => input = PlayerInputFrame.idle,
      );
      expect(game.camera.viewfinder.position.y, 144);
      game.update(1 / 240);
      expect(game.simulation.ticks, 0);
      input = const PlayerInputFrame(jumpHeld: true);
      game.update(1 / 240);
      expect(game.simulation.ticks, 1);
      game.update(1 / 120);
      expect(game.simulation.player.velocityY, isNegative);
      final ticks = game.simulation.ticks;
      game.update(1);
      expect(game.simulation.ticks, ticks + 8);
      game.update(0);
      expect(game.simulation.ticks, ticks + 8);
      expect(game.camera.viewfinder.position.x, inInclusiveRange(0, 256));
      expect(game.camera.viewfinder.position.y, inInclusiveRange(0, 144));
    },
  );
}
