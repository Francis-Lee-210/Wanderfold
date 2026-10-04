import 'dart:async';
import 'dart:ui' show ViewFocusEvent, ViewFocusState, ViewFocusDirection;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../support/level_recovery.dart';

import 'package:journalocracy_mobile/gameplay/audio/game_audio.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/campus/campus_appearance.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_page.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';

import '../../support/v2_room.dart';
import '../../support/game_audio.dart';
import '../../preferences/preferences_test.dart' show MemoryPreferencesStorage;

Future<LevelGame> open(
  WidgetTester tester,
  AudioProbe audio, {
  V2Room? room,
  PreferencesController? preferences,
  GlobalKey<NavigatorState>? navigator,
  CampusAppearance? campus,
}) async {
  final screen = LevelScreen.v2(
    document: (room ?? V2Room()).level,
    audio: audio,
    campusAppearance: campus,
  );
  Widget app = MaterialApp(navigatorKey: navigator, home: screen);
  if (preferences != null) {
    app = PreferencesScope(controller: preferences, child: app);
  }
  await tester.pumpWidget(app);
  await tester.pump();
  final game =
      tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
          as LevelGame;
  for (var i = 0; i < 10; i++) {
    game.update(1 / 60);
  }
  await tester.pump();
  return game;
}

Future<void> transition(WidgetTester tester) async {
  await tester.pump();
  for (var i = 0; i < 5; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

void main() {
  testWidgets('official campus jump and landing are silent', (tester) async {
    final audio = AudioProbe();
    final game = await open(
      tester,
      audio,
      campus: CampusAppearance.forStage('firstlight-quay'),
    );
    await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
    game.update(1 / 60);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
    for (var i = 0; i < 120; i++) {
      game.update(1 / 60);
    }
    expect(game.simulation.player.grounded, true);
    expect(audio.cues, isEmpty);
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump();
  });
  // Native capture shutdown and failed-stop recovery are exercised through
  // raw microphone input in live_microphone_gameplay_test.dart. The phone no
  // longer opens a paused author station.
  testWidgets(
    'real movement sounds with haptics off; pause, route, background and retry control audio',
    (tester) async {
      final store = MemoryPreferencesStorage()
        ..value = const PlayerPreferences(haptics: false);
      final preferences = PreferencesController(storage: () async => store);
      await preferences.load();
      addTearDown(preferences.dispose);
      final audio = AudioProbe();
      final navigator = GlobalKey<NavigatorState>();
      final game = await open(
        tester,
        audio,
        preferences: preferences,
        navigator: navigator,
      );
      expect(audio.settings.haptics, isFalse);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
      game.update(1 / 60);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
      for (var i = 0; i < 120; i++) {
        game.update(1 / 60);
      }
      expect(audio.cues, [SoundCue.jump, SoundCue.landing]);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
      for (var i = 0; i < 350; i++) {
        game.update(1 / 60);
      }
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
      await tester.pump();
      expect(game.simulation.phase, LevelPhase.completed);
      expect(audio.cues.last, SoundCue.completion);
      expect(audio.music, isFalse);
      audio.stopGate = Completer<void>();
      await tester.tap(find.text('Play again'));
      await tester.pump();
      expect(game.simulation.phase, LevelPhase.completed);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      audio.stopGate!.complete();
      await tester.pump();
      expect(game.simulation.phase, LevelPhase.playing);
      expect(game.simulation.paused, isTrue);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();
      expect(audio.active, isFalse);
      await tester.tap(find.text('Continue'));
      await tester.pump();
      expect(audio.music, isTrue);
      for (final state in [ViewFocusState.unfocused, ViewFocusState.focused]) {
        tester.binding.handleViewFocusChanged(
          ViewFocusEvent(
            viewId: tester.view.viewId,
            state: state,
            direction: ViewFocusDirection.forward,
          ),
        );
        await tester.pump();
        expect(game.simulation.paused, isTrue);
        expect(audio.active, isFalse);
      }
      await tester.tap(find.text('Continue'));
      await tester.pump();
      unawaited(
        navigator.currentState!.push<void>(
          MaterialPageRoute(
            builder: (_) => const Scaffold(body: Text('Covered route')),
          ),
        ),
      );
      await transition(tester);
      expect(audio.active, isFalse);
      navigator.currentState!.pop();
      await transition(tester);
      expect(audio.active, isTrue);
      await tester.tap(find.byTooltip('Pause level'));
      await tester.pump();
      expect(audio.active, isFalse);
      await tester.pumpWidget(const SizedBox.shrink());
      expect(audio.disposed, isTrue);
    },
  );

  testWidgets(
    'exit waits for stop before removing the game route and disposing audio',
    (tester) async {
      final audio = AudioProbe();
      final navigator = GlobalKey<NavigatorState>();
      await tester.pumpWidget(
        MaterialApp(
          navigatorKey: navigator,
          home: const Scaffold(body: Text('Home fixture')),
        ),
      );
      unawaited(
        navigator.currentState!.push<void>(
          MaterialPageRoute(
            builder: (_) =>
                LevelScreen.v2(document: V2Room().level, audio: audio),
          ),
        ),
      );
      await transition(tester);
      expect(audio.active, isTrue);
      audio.stopGate = Completer<void>();
      await tester.tap(find.byTooltip('Exit level'));
      await confirmLeaveLevel(tester);
      await transition(tester);
      expect(find.byType(LevelScreen), findsOneWidget);
      expect(audio.active, isFalse);
      expect(audio.disposed, isFalse);
      await tester.tap(find.text('Keep playing'));
      await tester.pump();
      expect(find.text('Leave this level?'), findsOneWidget);
      expect(audio.active, isFalse);
      audio.stopGate!.complete();
      await transition(tester);
      expect(find.byType(LevelScreen), findsNothing);
      expect(find.text('Home fixture'), findsOneWidget);
      expect(audio.disposed, isTrue);
    },
  );

  testWidgets(
    'settings waits for stop before calibration access and persists independent audio controls',
    (tester) async {
      final store = MemoryPreferencesStorage();
      final preferences = PreferencesController(storage: () async => store);
      await preferences.load();
      addTearDown(preferences.dispose);
      final audio = AudioProbe();
      final game = await open(tester, audio, preferences: preferences);
      await tester.tap(find.byTooltip('Pause level'));
      await tester.pump();
      audio.stopGate = Completer<void>();
      await tester.tap(find.text('Settings'));
      await transition(tester);
      expect(find.byType(PreferencesPage), findsNothing);
      expect(game.simulation.paused, isTrue);
      audio.stopGate!.complete();
      await transition(tester);
      expect(find.byType(PreferencesPage), findsOneWidget);
      await tester.tap(find.text('Audio and haptics'));
      await transition(tester);
      await tester.ensureVisible(find.byKey(const ValueKey('game-volume')));
      final volume = tester.getRect(find.byKey(const ValueKey('game-volume')));
      await tester.tapAt(Offset(volume.left + 8, volume.center.dy));
      await tester.pump();
      expect(preferences.value.volume, 0);
      for (final setting in ['Music', 'Sound effects']) {
        await tester.ensureVisible(find.text(setting));
        await tester.tap(find.text(setting));
        await tester.pump();
      }
      await preferences.retrySave();
      expect(store.value.music, isFalse);
      expect(store.value.soundEffects, isFalse);
      expect(store.value.haptics, isTrue);
      expect(audio.settings.volume, 0);
      expect(audio.active, isFalse);
      await tester.pageBack();
      await transition(tester);
      expect(find.text('Motion and sensors'), findsOneWidget);
      await tester.pageBack();
      await transition(tester);
      expect(game.simulation.paused, isTrue);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );
}
