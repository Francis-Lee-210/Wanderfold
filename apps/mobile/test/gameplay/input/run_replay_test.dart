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

LevelDocumentV2 windRoom({required int version}) {
  final room = V2Room();
  for (final id in ['wind-first', 'wind-second']) {
    final wind = room.add(ComponentKind.windField, id, 1, 14);
    if (version == 2) {
      wind['definitionVersion'] = 2;
      wind['activation'] = null;
    }
  }
  if (version == 2) room.data['channels'][0]['source'] = 'tiltX';
  return room.level;
}

void main() {
  test(
    'schema 2 addresses one same-source wind and restores immutable frame targets',
    () {
      final level = windRoom(version: 2);
      final json = clip(level)
        ..['schemaVersion'] = 2
        ..['steps'] = [
          {
            'ticks': 1,
            'horizontal': 0,
            'jump': false,
            'world': {'tiltX': 1000},
            'worldTargets': {'tiltX': 'wind-first'},
          },
          {
            'ticks': 1,
            'horizontal': 0,
            'jump': false,
            'world': {'tiltX': -500},
            'worldTargets': {'tiltX': 'wind-second'},
          },
          {
            'ticks': 1,
            'horizontal': 0,
            'jump': false,
            'world': {},
            'worldTargets': {},
          },
        ];
      final replay = RunReplay.parse(jsonEncode(json), level: level);
      expect(replay.schemaVersion, 2);
      final sim = LevelSimulation.fromV2(level);
      for (final tick in [1, 2]) {
        final frame = replay.frame(tick);
        sim.step(frame.movement, worldInput: frame.world);
        expect(sim.mechanisms!.view('wind-first').active, tick == 1);
        expect(sim.mechanisms!.view('wind-second').active, tick == 2);
      }
      final first = replay.frame(1).world;
      expect(first.targets, {ChannelSource.tiltX: 'wind-first'});
      expect(
        first.usable(ChannelSource.tiltX, 1, entityId: 'wind-first')!.value,
        1000,
      );
      expect(
        first.usable(ChannelSource.tiltX, 1, entityId: 'wind-second'),
        isNull,
      );
      expect(
        first.samples[ChannelSource.tiltX]!.origin,
        WorldInputOrigin.replay,
      );
      expect(
        () => first.targets[ChannelSource.tiltX] = 'wind-second',
        throwsUnsupportedError,
      );
      expect(replay.frame(2).world.targets, {
        ChannelSource.tiltX: 'wind-second',
      });
      expect(replay.frame(3).world.targets, isEmpty);
      expect(replay.frame(4).world.targets, isEmpty);
      final empty = replay.frame(3);
      sim.step(empty.movement, worldInput: empty.world);
      expect(sim.mechanisms!.view('wind-first').active, isFalse);
      expect(sim.mechanisms!.view('wind-second').active, isFalse);
    },
  );

  test(
    'schema 2 rejects missing, extra, invalid or source-mismatched targets',
    () {
      final room = V2Room();
      room.add(ComponentKind.windField, 'wind', 1, 13);
      room.add(ComponentKind.echoBellows, 'voice', 10, 10);
      final level = room.level;
      for (final mutate in <void Function(Map<String, dynamic>)>[
        (json) => json['steps'][0].remove('worldTargets'),
        (json) => json['steps'][0]['worldTargets'] = {},
        (json) => json['steps'][0]['worldTargets'] = {'tiltY': 'missing'},
        (json) => json['steps'][0]['worldTargets'] = {'tiltY': 'voice'},
        (json) => json['steps'][0]['worldTargets'] = {'tiltY': 'start'},
        (json) => json['steps'][0]['worldTargets'] = {'tiltY': ''},
        (json) => json['steps'][0]['worldTargets'] = {'tiltY': 3},
        (json) => json['steps'][0]['worldTargets'] = [],
        (json) => json['steps'][0]['worldTargets'] = {
          'tiltY': 'wind',
          'audioLevel': 'voice',
        },
        (json) => json['steps'][0]['worldTargets'] = {'unknown': 'wind'},
        (json) => json['steps'][0]['world'] = {},
        (json) => json['schemaVersion'] = 1,
        (json) => json['schemaVersion'] = 2.0,
        (json) => json['schemaVersion'] = 3,
      ]) {
        final json = clip(level)
          ..['schemaVersion'] = 2
          ..['steps'] = [
            {
              'ticks': 3,
              'horizontal': 0,
              'jump': false,
              'world': {'tiltY': 500},
              'worldTargets': {'tiltY': 'wind'},
            },
          ];
        mutate(json);
        expect(
          () => RunReplay.parse(jsonEncode(json), level: level),
          throwsFormatException,
          reason: json.toString(),
        );
      }
    },
  );

  test(
    'schema 1 keeps global world input for both historical same-source winds',
    () {
      final level = windRoom(version: 1);
      final json = clip(level);
      json['steps'][0]['world'] = {'tiltY': 500};
      final replay = RunReplay.parse(jsonEncode(json), level: level);
      expect(replay.schemaVersion, 1);
      final frame = replay.frame(1);
      expect(frame.world.targets, isEmpty);
      final sim = LevelSimulation.fromV2(level);
      sim.step(frame.movement, worldInput: frame.world);
      for (final id in ['wind-first', 'wind-second']) {
        expect(
          frame.world.usable(ChannelSource.tiltY, 1, entityId: id)!.value,
          500,
        );
        expect(sim.mechanisms!.view(id).active, isTrue);
      }
    },
  );

  test(
    'jump edges are fixed-tick, repeatable and released at the end; pulse is one tick',
    () {
      final level =
          (V2Room()..add(ComponentKind.resonanceSwitch, 'switch', 5, 10)).level;
      final source = level.channels.single.source;
      final json = clip(level)
        ..['steps'] = [
          {
            'ticks': 2,
            'horizontal': 1,
            'jump': false,
            'world': <String, int>{},
          },
          {
            'ticks': 1,
            'horizontal': 1,
            'jump': true,
            'world': {source.name: 1},
          },
          {
            'ticks': 2,
            'horizontal': -1,
            'jump': true,
            'world': <String, int>{},
          },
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
    },
  );

  test(
    'parser rejects wrong identity, commands, channel misuse and oversized input',
    () {
      final level =
          (V2Room()..add(ComponentKind.railPlatform, 'rail', 5, 10)).level;
      for (final mutate in <void Function(Map<String, dynamic>)>[
        (json) => json['contentHash'] = '0' * 64,
        (json) => json['rulesVersion'] = 'old',
        (json) => json['tickHz'] = 60,
        (json) => json['tickHz'] = 120.0,
        (json) => json['schemaVersion'] = 3,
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
          {
            'ticks': 1,
            'horizontal': 0,
            'jump': false,
            'world': <String, int>{},
          },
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
      badPulse['steps'][0]['world'] = {
        pulseLevel.channels.single.source.name: 1,
      };
      expect(
        () => RunReplay.parse(jsonEncode(badPulse), level: pulseLevel),
        throwsFormatException,
      );
    },
  );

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
