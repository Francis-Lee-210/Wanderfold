import 'dart:convert';
import 'dart:io';

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/input/touch_input_adapter.dart';
import 'package:journalocracy_mobile/gameplay/thumb_controls.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';

import '../support/game_audio.dart';

void main() {
  testWidgets(
    'large mirrored keys fit a narrow host and keep their pointer roles',
    (tester) async {
      final input = TouchInputAdapter();
      await tester.pumpWidget(
        MaterialApp(
          home: Center(
            child: SizedBox(
              width: 224,
              height: 88,
              child: ThumbControls(
                input: input,
                mirrored: true,
                tapToHold: false,
                onChanged: () {},
                onToggle: (_) {},
              ),
            ),
          ),
        ),
      );
      final jump = tester.getRect(find.widgetWithText(GestureDetector, 'JUMP'));
      final left = tester.getRect(find.widgetWithText(GestureDetector, 'LEFT'));
      final right = tester.getRect(
        find.widgetWithText(GestureDetector, 'RIGHT'),
      );
      expect(jump.width, greaterThanOrEqualTo(48));
      expect(left.left - jump.right, greaterThanOrEqualTo(32));
      expect(right.right - jump.left, closeTo(224, .01));
      final heldJump = await tester.startGesture(jump.center, pointer: 1);
      expect(input.takeFrame().jumpHeld, isTrue);
      final heldLeft = await tester.startGesture(left.center, pointer: 2);
      expect(input.takeFrame().horizontal, -1);
      await heldLeft.moveTo(right.center);
      expect(input.takeFrame().horizontal, 1);
      await heldJump.up();
      expect(input.takeFrame().jumpReleased, isTrue);
      await heldLeft.up();
      expect(tester.takeException(), isNull);
    },
  );
  for (final size in [const Size(844, 390), const Size(568, 320)]) {
    testWidgets('full canvas and separated thumb controls at $size', (
      tester,
    ) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(
        MaterialApp(
          home: MediaQuery(
            data: MediaQueryData(
              size: size,
              padding: const EdgeInsets.fromLTRB(40, 0, 40, 20),
              viewPadding: const EdgeInsets.fromLTRB(40, 0, 40, 20),
            ),
            child: LevelScreen(
              document: LevelDocumentV1.parse(
                jsonDecode(
                  File('assets/levels/first-fold.v1.json').readAsStringSync(),
                ),
              ),
              title: 'Thumb controls',
              audio: AudioProbe(),
            ),
          ),
        ),
      );
      await tester.pump();
      final game = tester
          .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
          .game!;
      expect(
        game.camera.viewport.size.x,
        closeTo(size.width, .01),
        reason: 'The game must render into both former side strips.',
      );
      expect(game.camera.viewport.size.y, closeTo(size.height, .01));
      Rect control(String label) => tester.getRect(
        find.byWidgetPredicate(
          (w) => w is Semantics && w.properties.label == label,
        ),
      );
      final left = control('LEFT'),
          right = control('RIGHT'),
          jump = control('JUMP');
      for (final rect in [left, right, jump]) {
        expect(rect.width, inInclusiveRange(48, 96));
        expect(rect.height, inInclusiveRange(48, 96));
        expect(rect.left, greaterThanOrEqualTo(40));
        expect(rect.right, lessThanOrEqualTo(size.width - 40));
        expect(rect.bottom, lessThanOrEqualTo(size.height - 20));
      }
      expect(left.right, lessThan(right.left));
      expect(jump.left - right.right, greaterThan(120));
      final gap = Offset((right.right + jump.left) / 2, jump.center.dy);
      final blank = await tester.startGesture(gap, pointer: 3);
      expect(game.inputProvider().horizontal, 0);
      expect(
        game.inputProvider().jumpHeld,
        isFalse,
        reason: 'The clear middle is not an invisible jump button.',
      );
      await blank.up();
      final moving = await tester.startGesture(right.center, pointer: 1);
      final jumping = await tester.startGesture(jump.center, pointer: 2);
      final both = game.inputProvider();
      expect(both.horizontal, 1);
      expect(both.jumpPressed, isTrue);
      await moving.moveTo(left.center);
      expect(game.inputProvider().horizontal, -1);
      await moving.moveTo(gap);
      final releasedDirection = game.inputProvider();
      expect(releasedDirection.horizontal, 0);
      expect(releasedDirection.jumpHeld, isTrue);
      await jumping.up();
      expect(game.inputProvider().jumpReleased, isTrue);
      await moving.up();
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    });
  }
}
