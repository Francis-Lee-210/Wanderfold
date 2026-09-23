import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/input/run_replay.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';

import '../support/game_audio.dart';
import '../support/v2_room.dart';

void main() {
  final capturePath = Platform.environment['SWAYBOUND_GOAL_LANDING_CAPTURE'];
  if (capturePath != null) {
    setUpAll(() async {
      final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK']!;
      for (final entry in {
        'Roboto': 'Roboto-Regular.ttf',
        'MaterialIcons': 'MaterialIcons-Regular.otf',
      }.entries) {
        final loader = FontLoader(entry.key)
          ..addFont(
            File('$sdk/bin/cache/artifacts/material_fonts/${entry.value}')
                .readAsBytes()
                .then(ByteData.sublistView),
          );
        await loader.load();
      }
    });
  }
  for (final useReplay in [false, true]) {
    testWidgets(
      '${useReplay ? 'replay ending at airborne contact' : 'live jump'} celebrates only after landing',
      (tester) async {
        tester.view.physicalSize = const Size(844, 390);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final room = V2Room();
        room.entity('exit')['x'] = 6;
        final document = room.level;

        // End this clip on its first airborne goal contact, before landing.
        // This exercises the real exhausted-replay boundary, not a timed delay.
        final probe = LevelSimulation.fromV2(document);
        probe.step(PlayerInputFrame.idle);
        for (var tick = 0; tick < 240 && !probe.awaitingGoalLanding; tick++) {
          probe.step(
            PlayerInputFrame(
              horizontal: 1,
              jumpPressed: tick == 0,
              jumpHeld: true,
            ),
          );
        }
        expect(probe.awaitingGoalLanding, true);
        expect(probe.player.grounded, false);
        final replay = RunReplay.parse(
          jsonEncode({
            'schemaVersion': 1,
            'contentHash': document.contentHash,
            'rulesVersion': RunReplay.rulesVersion,
            'tickHz': 120,
            'steps': [
              {
                'ticks': 1,
                'horizontal': 0,
                'jump': false,
                'world': <String, int>{},
              },
              {
                'ticks': probe.ticks - 1,
                'horizontal': 1,
                'jump': true,
                'world': <String, int>{},
              },
            ],
          }),
          level: document,
        );
        var completions = 0;
        await tester.pumpWidget(
          MaterialApp(
            theme: capturePath == null ? null : ThemeData(fontFamily: 'Roboto'),
            home: RepaintBoundary(
              key: const ValueKey('goal-landing-capture'),
              child: LevelScreen.v2(
                document: document,
                runReplay: useReplay ? replay : null,
                audio: AudioProbe(),
                onCompleted: (_) => completions++,
              ),
            ),
          ),
        );
        await tester.pump();
        final game =
            tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
                as LevelGame;
        final scene = game.world.children.whereType<LevelPaperScene>().single;
        game.update(1 / 120);
        if (!useReplay) {
          await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
          await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
        }
        for (
          var tick = 0;
          tick < 240 && !game.simulation.awaitingGoalLanding;
          tick++
        ) {
          game.update(1 / 120);
        }
        await tester.pump();
        expect(game.simulation.awaitingGoalLanding, true);
        expect(game.simulation.player.grounded, false);
        expect(scene.travellerSprite, startsWith('traveller-fall-'));
        expect(completions, 0);
        expect(find.text('Light restored'), findsNothing);
        expect(game.simulation.paused, false);
        if (useReplay) expect(game.simulation.ticks, replay.totalTicks);

        Future<void> capture(String name) async {
          if (capturePath == null || useReplay) return;
          final boundary = tester.renderObject<RenderRepaintBoundary>(
            find.byKey(const ValueKey('goal-landing-capture')),
          );
          await tester.runAsync(() async {
            final image = await boundary.toImage();
            final bytes = (await image.toByteData(
              format: ui.ImageByteFormat.png,
            ))!;
            Directory(capturePath).createSync(recursive: true);
            File('$capturePath/$name.png')
                .writeAsBytesSync(bytes.buffer.asUint8List());
            image.dispose();
          });
        }

        await capture('airborne-contact');
        final contactY = game.simulation.player.y;
        for (
          var tick = 0;
          tick < 240 && game.simulation.phase != LevelPhase.completed;
          tick++
        ) {
          game.update(1 / 120);
        }
        await tester.pump();
        expect(game.simulation.phase, LevelPhase.completed);
        expect(game.simulation.player.grounded, true);
        expect(game.simulation.player.velocityY, 0);
        expect(game.simulation.player.y, greaterThan(contactY));
        expect(
          game.simulation.player.y + game.simulation.tuning.playerHalfHeight,
          17 * 32,
        );
        expect(scene.travellerSprite, startsWith('traveller-finish-'));
        expect(completions, 1);
        expect(find.text('Light restored'), findsOneWidget);
        if (useReplay) {
          expect(game.simulation.ticks, greaterThan(replay.totalTicks));
        }
        await capture('landed-finish');
        game.update(.1);
        expect(completions, 1);
        if (!useReplay) {
          await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
          await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
        }
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pump();
      },
    );
  }
}
