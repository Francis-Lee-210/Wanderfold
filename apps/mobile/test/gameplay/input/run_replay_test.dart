import 'dart:convert';
import 'dart:io';

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/input/run_replay.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/run_completion.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import '../../support/v2_room.dart';

Map<String, dynamic> clip(LevelDocumentV2 level) => {
  'schemaVersion': 1,
  'contentHash': level.contentHash,
  'rulesVersion': RunReplay.rulesVersion,
  'tickHz': 120,
  'steps': [
    {'ticks': 3, 'horizontal': 0, 'jump': false, 'world': <String, int>{}},
  ],
};

void main() {
  test('jump edges are fixed-tick, repeatable and released at the end; pulse is one tick', () {
    final level =
        (V2Room()..add(ComponentKind.resonanceSwitch, 'switch', 5, 10)).level;
    final source = level.channels.single.source;
    final json = clip(level)
      ..['steps'] = [
        {'ticks': 2, 'horizontal': 1, 'jump': false, 'world': <String, int>{}},
        {
          'ticks': 1,
          'horizontal': 1,
          'jump': true,
          'world': {source.name: 1},
        },
        {'ticks': 2, 'horizontal': -1, 'jump': true, 'world': <String, int>{}},
      ];
    final replay = RunReplay.parse(jsonEncode(json), level: level);
    expect(replay.frame(2).movement.jumpPressed, false);
    for (var read = 0; read < 2; read++) {
      final frame = replay.frame(3);
      expect(frame.movement.jumpPressed, true);
      expect(frame.world.samples[source]!.origin, WorldInputOrigin.replay);
      expect(frame.world.samples[source]!.tick, 3);
      expect(frame.world.samples[source]!.sequence, 3);
    }
    expect(replay.frame(4).movement.jumpPressed, false);
    expect(replay.frame(4).world.samples, isEmpty);
    expect(replay.frame(6).movement.jumpReleased, true);
    expect(replay.frame(6).movement.horizontal, 0);
    expect(replay.frame(7).movement.jumpReleased, false);
    expect(() => replay.frame(0), throwsArgumentError);
  });

  test('parser rejects wrong identity, commands, channel misuse and oversized input', () {
    final level =
        (V2Room()..add(ComponentKind.railPlatform, 'rail', 5, 10)).level;
    for (final mutate in <void Function(Map<String, dynamic>)>[
      (json) => json['contentHash'] = '0' * 64,
      (json) => json['rulesVersion'] = 'old',
      (json) => json['tickHz'] = 60,
      (json) => json['tickHz'] = 120.0,
      (json) => json['schemaVersion'] = 2,
      (json) => json['teleport'] = [5, 5],
      (json) => json.remove('steps'),
      (json) => json['steps'] = [],
      (json) => json['steps'] = List.filled(4097, json['steps'][0]),
      (json) => json['steps'][0]['ticks'] = 0,
      (json) => json['steps'][0]['ticks'] = 1.5,
      (json) => json['steps'][0]['ticks'] = RunReplay.maxTicks + 1,
      (json) => json['steps'][0]['horizontal'] = 2,
      (json) => json['steps'][0]['jump'] = 'true',
      (json) => json['steps'][0]['position'] = {'x': 900, 'y': 10},
      (json) => json['steps'][0]['world'] = {'tiltX': 1001},
      (json) => json['steps'][0]['world'] = {'tiltX': 1.5},
      (json) => json['steps'][0]['world'] = {'soundLevel': 500},
      (json) => json['steps'][0]['world'] = [],
    ]) {
      final json = clip(level);
      mutate(json);
      expect(
        () => RunReplay.parse(jsonEncode(json), level: level),
        throwsFormatException,
        reason: json.toString().substring(
          0,
          json.toString().length.clamp(0, 200),
        ),
      );
    }
    final tooLong = clip(level)
      ..['steps'] = [
        {
          'ticks': RunReplay.maxTicks,
          'horizontal': 0,
          'jump': false,
          'world': <String, int>{},
        },
        {'ticks': 1, 'horizontal': 0, 'jump': false, 'world': <String, int>{}},
      ];
    expect(
      () => RunReplay.parse(jsonEncode(tooLong), level: level),
      throwsFormatException,
    );
    expect(
      () => RunReplay.parse(' ' * (RunReplay.maxBytes + 1), level: level),
      throwsFormatException,
    );
    expect(() => RunReplay.parse('{', level: level), throwsFormatException);
    final pulseLevel =
        (V2Room()..add(ComponentKind.resonanceSwitch, 'pulse', 5, 10)).level;
    final badPulse = clip(pulseLevel);
    badPulse['steps'][0]['world'] = {pulseLevel.channels.single.source.name: 1};
    expect(
      () => RunReplay.parse(jsonEncode(badPulse), level: pulseLevel),
      throwsFormatException,
    );
  });

  for (final (fixture, clip) in [
    ('prism-crossing-approved-v1', 'prism-crossing'),
    ('prism-crossing-approved-v2', 'prism-crossing-v2'),
    ('prism-crossing-folding-before-shore', 'prism-crossing-folding'),
    ('prism-crossing-folding-before-cleanup', 'prism-crossing-folding-shore'),
  ]) {
    test('$fixture still completes with its unchanged historical replay', () {
      final level = LevelDocumentV2.parse(
        jsonDecode(File('test/fixtures/$fixture.json').readAsStringSync()),
      );
      final replay = RunReplay.parse(
        File('assets/replays/$clip.json').readAsStringSync(),
        level: level,
      );
      final sim = LevelSimulation.fromV2(level);
      for (var tick = 1; tick <= replay.totalTicks; tick++) {
        final frame = replay.frame(tick);
        sim.step(frame.movement, worldInput: frame.world);
      }
      expect(sim.phase, LevelPhase.completed);
      expect(sim.deaths, 0);
    });
  }

  for (final (id, replayId) in [
    ('firstlight-quay', 'firstlight-quay'),
    ('sway-channel', 'sway-channel'),
    ('prism-crossing', 'prism-crossing-folding-cleanup'),
  ]) {
    for (final fps in [30, 60, 144]) {
      testWidgets(
        '$id fixed-tick replay reaches the exit at $fps fps with honest provenance',
        (tester) async {
          final level = LevelDocumentV2.parse(
            jsonDecode(File('assets/levels/$id.v2.json').readAsStringSync()),
          );
          final replay = RunReplay.parse(
            File('assets/replays/$replayId.json').readAsStringSync(),
            level: level,
          );
          final completions = <RunCompletion>[];
          await tester.pumpWidget(
            MaterialApp(
              home: LevelScreen.v2(
                document: level,
                runReplay: replay,
                onCompleted: completions.add,
              ),
            ),
          );
          await tester.pump();
          final game =
              tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
                  as LevelGame;
          expect(
            tester
                .widget<IconButton>(
                  find.byWidgetPredicate(
                    (widget) =>
                        widget is IconButton &&
                        widget.tooltip == 'Restart options',
                  ),
                )
                .onPressed,
            isNull,
          );
          expect(find.text('Sensor station'), findsNothing);
          await tester.sendKeyDownEvent(LogicalKeyboardKey.keyA);
          await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
          for (
            var frame = 0;
            frame < fps * 30 && game.simulation.phase != LevelPhase.completed;
            frame++
          ) {
            game.update(1 / fps);
          }
          await tester.sendKeyUpEvent(LogicalKeyboardKey.keyA);
          await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
          await tester.pump();
          expect(game.simulation.phase, LevelPhase.completed);
          expect(game.simulation.ticks, replay.totalTicks);
          expect(game.simulation.deaths, 0);
          expect(completions, hasLength(1));
          expect(completions.single.movement, [MovementInputMode.replay]);
          expect(completions.single.world, switch (id) {
            'sway-channel' => {
              ChannelSource.tiltX: [WorldInputOrigin.replay],
            },
            'prism-crossing' => {
              ChannelSource.tiltX: [WorldInputOrigin.replay],
            },
            _ => isEmpty,
          });
          expect(find.text('Light restored'), findsOneWidget);
          for (var frame = 0; frame < 10; frame++) {
            game.update(1 / fps);
          }
          expect(completions, hasLength(1));
          expect(tester.takeException(), isNull);
          await tester.pumpWidget(const SizedBox.shrink());
          await tester.pump();
        },
      );
    }
  }

  testWidgets(
    'exhausted input stops before the exit and cannot report or restart as live input',
    (tester) async {
      final level = V2Room().level;
      final replay = RunReplay.parse(jsonEncode(clip(level)), level: level);
      var completions = 0;
      await tester.pumpWidget(
        MaterialApp(
          home: LevelScreen.v2(
            document: level,
            runReplay: replay,
            onCompleted: (_) => completions++,
          ),
        ),
      );
      await tester.pump();
      final game =
          tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
              as LevelGame;
      game.update(.05);
      await tester.pump();
      expect(game.simulation.ticks, 3);
      expect(game.simulation.paused, true);
      expect(completions, 0);
      expect(find.text('Run replay ended before the exit'), findsOneWidget);
      expect(
        tester
            .widget<FilledButton>(find.widgetWithText(FilledButton, 'Continue'))
            .onPressed,
        isNull,
      );
      game.setUserPaused(false);
      game.restart();
      game.update(1);
      expect(game.simulation.ticks, 3);
      expect(game.simulation.paused, true);
      expect(completions, 0);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
}
