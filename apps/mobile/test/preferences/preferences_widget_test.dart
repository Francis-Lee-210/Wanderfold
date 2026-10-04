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
import 'package:journalocracy_mobile/main.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_page.dart';
import 'package:journalocracy_mobile/preferences/controls_page.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';

import 'preferences_test.dart' show MemoryPreferencesStorage;

LevelDocumentV1 room() => LevelDocumentV1.parse(
  jsonDecode(File('assets/levels/first-fold.v1.json').readAsStringSync()),
);

Future<PreferencesController> preferences(PlayerPreferences value) async {
  final store = MemoryPreferencesStorage()..value = value;
  final controller = PreferencesController(storage: () async => store);
  await controller.load();
  addTearDown(controller.dispose);
  return controller;
}

Future<LevelGame> openLevel(
  WidgetTester tester,
  PreferencesController controller, {
  bool systemReduceMotion = false,
  Size size = const Size(844, 390),
  EdgeInsets safe = EdgeInsets.zero,
}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
  await tester.pumpWidget(
    PreferencesScope(
      controller: controller,
      child: MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(
            size: size,
            padding: safe,
            viewPadding: safe,
            disableAnimations: systemReduceMotion,
          ),
          child: LevelScreen(document: room(), title: 'Control test'),
        ),
      ),
    ),
  );
  await tester.pump();
  final game =
      tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
          as LevelGame;
  for (var i = 0; i < 60; i++) {
    game.update(1 / 60);
  }
  await tester.pump();
  return game;
}

void main() {
  testWidgets(
    'large raised controls leave the traveller visible on a narrow safe-area screen',
    (tester) async {
      final controller = await preferences(
        const PlayerPreferences(
          controlSize: ControlSize.large,
          controlInset: 32,
          controlLift: 24,
          mirrorControls: true,
          reducedMotion: true,
        ),
      );
      final game = await openLevel(
        tester,
        controller,
        size: const Size(568, 320),
        safe: const EdgeInsets.fromLTRB(44, 0, 44, 20),
      );
      for (var i = 0; i < 180; i++) {
        game.update(1 / 60);
      }
      await tester.pump();
      final left = find.byKey(const ValueKey('movement-stick'));
      final right = find.byKey(const ValueKey('action-circle'));
      expect(tester.getRect(left).width, greaterThanOrEqualTo(44));
      expect(tester.getRect(right).left, greaterThanOrEqualTo(44));
      final scale = game.camera.viewfinder.zoom;
      final feet =
          (game.simulation.player.y +
              game.simulation.tuning.playerHalfHeight -
              game.camera.viewfinder.position.y) *
          scale;
      expect(feet, lessThanOrEqualTo(tester.getRect(left).top + 28));
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'mirrored large controls keep their layout, simultaneous jump and pointer roles',
    (tester) async {
      final controller = await preferences(
        const PlayerPreferences(
          mirrorControls: true,
          controlSize: ControlSize.large,
          controlInset: 32,
          controlLift: 24,
        ),
      );
      final game = await openLevel(tester, controller);
      final stick = tester.getRect(
        find.byKey(const ValueKey('movement-stick')),
      );
      final jump = tester.getRect(find.byKey(const ValueKey('action-circle')));
      expect(jump.center.dx, lessThan(stick.center.dx));
      final moving = await tester.startGesture(stick.center, pointer: 1);
      await moving.moveBy(const Offset(24, 0));
      expect(game.inputProvider().horizontal, 1);
      final jumping = await tester.startGesture(jump.center, pointer: 2);
      final both = game.inputProvider();
      expect(both.horizontal, 1);
      expect(both.jumpPressed, isTrue);
      expect(both.jumpHeld, isTrue);
      await moving.moveTo(jump.center);
      final crossed = game.inputProvider();
      expect(crossed.horizontal, -1);
      expect(crossed.jumpHeld, isTrue);
      await jumping.cancel();
      expect(game.inputProvider().jumpReleased, isTrue);
      await moving.up();
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'changing preferences pauses the same run and clears held input; tap mode stays active',
    (tester) async {
      final controller = await preferences(
        const PlayerPreferences(tapToHold: true),
      );
      final game = await openLevel(tester, controller);
      await tester.tapAt(
        tester.getRect(find.byKey(const ValueKey('movement-stick'))).center,
      );
      final latch = await tester.startGesture(
        tester.getRect(find.byKey(const ValueKey('movement-stick'))).center,
      );
      await latch.moveBy(const Offset(24, 0));
      await latch.up();
      expect(game.inputProvider().horizontal, 1);
      final simulation = game.simulation;
      controller.update(
        controller.value.copyWith(reducedMotion: true, mirrorControls: true),
      );
      await tester.pump();
      expect(game.simulation, same(simulation));
      expect(game.simulation.paused, isTrue);
      expect(game.inputProvider().horizontal, 0);
      expect(game.reducedMotion, isTrue);
      await tester.tap(find.text('Continue'));
      await tester.pump();
      final again = await tester.startGesture(
        tester.getRect(find.byKey(const ValueKey('movement-stick'))).center,
      );
      await again.moveBy(const Offset(-24, 0));
      await again.up();
      expect(game.inputProvider().horizontal, -1);
      await tester.tapAt(
        tester.getRect(find.byKey(const ValueKey('movement-stick'))).center,
      );
      expect(game.inputProvider().horizontal, 0);
      await controller.retrySave();
      expect(controller.value.tapToHold, isTrue);
    },
  );

  testWidgets(
    'system Reduce Motion enables the camera option without changing saved preference',
    (tester) async {
      final controller = await preferences(const PlayerPreferences());
      final game = await openLevel(
        tester,
        controller,
        systemReduceMotion: true,
      );
      expect(game.reducedMotion, isTrue);
      expect(controller.value.reducedMotion, isFalse);
    },
  );

  testWidgets(
    'steadier camera changes following, not the simulated player or clock',
    (tester) async {
      final standard = LevelGame(
        document: room(),
        inputProvider: () => const PlayerInputFrame(horizontal: 1),
        onInputClear: () {},
      );
      final reduced = LevelGame(
        document: room(),
        inputProvider: () => const PlayerInputFrame(horizontal: 1),
        onInputClear: () {},
      )..reducedMotion = true;
      await tester.pumpWidget(
        MaterialApp(
          home: Row(
            children: [
              Expanded(child: GameWidget(game: standard)),
              Expanded(child: GameWidget(game: reduced)),
            ],
          ),
        ),
      );
      await tester.pump();
      for (var i = 0; i < 240; i++) {
        standard.update(1 / 120);
        reduced.update(1 / 120);
      }
      expect(reduced.simulation.player.x, standard.simulation.player.x);
      expect(reduced.simulation.player.y, standard.simulation.player.y);
      expect(
        reduced.simulation.elapsedSeconds,
        standard.simulation.elapsedSeconds,
      );
      expect(
        reduced.camera.viewfinder.position.x,
        lessThan(standard.camera.viewfinder.position.x),
      );
      expect(reduced.camera.viewfinder.position.x, greaterThanOrEqualTo(0));
    },
  );

  for (final enabled in [true, false]) {
    testWidgets('completion haptic follows the stored preference: $enabled', (
      tester,
    ) async {
      final calls = <Object?>[];
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        SystemChannels.platform,
        (call) async {
          if (call.method == 'HapticFeedback.vibrate') {
            calls.add(call.arguments);
          }
          return null;
        },
      );
      addTearDown(
        () => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
          SystemChannels.platform,
          null,
        ),
      );
      final controller = await preferences(PlayerPreferences(haptics: enabled));
      final game = await openLevel(tester, controller);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
      for (var i = 0; i < 350; i++) {
        game.update(1 / 60);
      }
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
      await tester.pump();
      expect(game.simulation.phase, LevelPhase.completed);
      expect(calls, enabled ? ['HapticFeedbackType.heavyImpact'] : isEmpty);
    });
  }

  testWidgets(
    'Home opens functional settings and a new app restores the same preferences',
    (tester) async {
      final store = MemoryPreferencesStorage();
      final first = PreferencesController(storage: () async => store);
      addTearDown(first.dispose);
      await first.load();
      await tester.pumpWidget(SwayboundApp(preferences: first));
      await tester.ensureVisible(find.text('Settings'));
      await tester.tap(find.text('Settings'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Controls'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Tap to hold'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Swap control sides'));
      await tester.pumpAndSettle();
      expect(store.value.tapToHold, isFalse, reason: 'Draft does not write.');
      await tester.tap(find.text('Save'));
      await tester.pumpAndSettle();
      expect(store.value.tapToHold, isTrue);
      expect(store.value.mirrorControls, isTrue);
      await tester.pumpWidget(const SizedBox.shrink());
      final second = PreferencesController(storage: () async => store);
      addTearDown(second.dispose);
      await second.load();
      await tester.pumpWidget(SwayboundApp(preferences: second));
      await tester.ensureVisible(find.text('Settings'));
      await tester.tap(find.text('Settings'));
      await tester.pumpAndSettle();
      expect(find.byType(PreferencesPage), findsOneWidget);
      await tester.tap(find.text('Controls'));
      await tester.pumpAndSettle();
      expect(find.byType(ControlsPage), findsOneWidget);
      expect(
        tester
            .widgetList<FilterChip>(find.byType(FilterChip))
            .every((w) => w.selected),
        isTrue,
      );
      expect(tester.takeException(), isNull);
    },
  );
}
