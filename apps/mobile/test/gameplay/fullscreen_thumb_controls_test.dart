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
    'idle stick fades, summons immediately and fades at the released touch',
    (tester) async {
      final input = TouchInputAdapter();
      await tester.pumpWidget(
        MaterialApp(
          home: ThumbControls(
            input: input,
            onChanged: () {},
            onToggle: (_) {},
            tapToHold: false,
            mirrored: false,
          ),
        ),
      );
      await tester.pump(const Duration(milliseconds: 600));
      await tester.pump(const Duration(milliseconds: 550));
      expect(
        tester
            .widget<AnimatedOpacity>(
              find.byKey(const ValueKey('movement-stick-visibility')),
            )
            .opacity,
        0,
      );
      expect(find.byIcon(Icons.arrow_upward), findsOneWidget);
      final finger = await tester.startGesture(const Offset(210, 250));
      await tester.pump();
      expect(
        tester.getCenter(find.byKey(const ValueKey('movement-stick'))),
        const Offset(210, 250),
      );
      final visible = tester.widget<AnimatedOpacity>(
        find.byKey(const ValueKey('movement-stick-visibility')),
      );
      expect(visible.opacity, 1);
      expect(visible.duration, Duration.zero);
      await finger.moveBy(const Offset(-30, 0));
      await finger.up();
      await tester.pump(const Duration(milliseconds: 180));
      expect(
        tester.getCenter(find.byKey(const ValueKey('movement-stick'))),
        const Offset(210, 250),
      );
      expect(
        tester
            .widget<AnimatedOpacity>(
              find.byKey(const ValueKey('movement-stick-visibility')),
            )
            .opacity,
        0,
      );
      expect(input.takeFrame().horizontal, 0);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );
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
      final jump = tester.getRect(find.byKey(const ValueKey('action-circle')));
      final stick = tester.getRect(
        find.byKey(const ValueKey('movement-stick')),
      );
      expect(jump.width, greaterThanOrEqualTo(48));
      expect(jump.right, lessThanOrEqualTo(stick.left));
      final heldJump = await tester.startGesture(jump.center, pointer: 1);
      expect(input.takeFrame().jumpHeld, isTrue);
      final moving = await tester.startGesture(stick.center, pointer: 2);
      await moving.moveBy(const Offset(-20, 0));
      expect(input.takeFrame().horizontal, -1);
      await moving.moveTo(stick.center + const Offset(20, 0));
      expect(input.takeFrame().horizontal, 1);
      await heldJump.up();
      expect(input.takeFrame().jumpReleased, isTrue);
      await moving.up();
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
      final stick = tester.getRect(
        find.byKey(const ValueKey('movement-stick')),
      );
      final jump = tester.getRect(find.byKey(const ValueKey('action-circle')));
      for (final rect in [stick, jump]) {
        expect(rect.width, inInclusiveRange(48, 144));
        expect(rect.left, greaterThanOrEqualTo(40));
        expect(rect.right, lessThanOrEqualTo(size.width - 40));
        expect(rect.bottom, lessThanOrEqualTo(size.height - 20));
      }
      expect(stick.right, lessThan(jump.left));
      final gap = Offset(size.width / 2 + 8, jump.center.dy);
      final blank = await tester.startGesture(gap, pointer: 3);
      expect(game.inputProvider().horizontal, 0);
      expect(game.inputProvider().jumpHeld, isFalse);
      await blank.up();
      final moving = await tester.startGesture(stick.center, pointer: 1);
      await moving.moveBy(const Offset(24, 0));
      final jumping = await tester.startGesture(jump.center, pointer: 2);
      final both = game.inputProvider();
      expect(both.horizontal, 1);
      expect(both.jumpPressed, isTrue);
      await moving.moveTo(stick.center - const Offset(24, 0));
      expect(game.inputProvider().horizontal, -1);
      await moving.moveTo(gap);
      final crossed = game.inputProvider();
      expect(crossed.horizontal, 1);
      expect(crossed.jumpHeld, isTrue);
      expect(crossed.jumpPressed, isFalse);
      await jumping.up();
      expect(game.inputProvider().jumpReleased, isTrue);
      await moving.up();
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    });
  }
}
