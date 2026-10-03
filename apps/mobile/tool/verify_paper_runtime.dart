// Run from the repository root:
// SWAYBOUND_PAPER_QA_OUTPUT=../../output/paper-runtime-qa/round-1 \
//   bash scripts/flutter-tool.sh test --no-pub tool/verify_paper_runtime.dart
// Uses existing route fixtures and the actual Flame game/renderer. PNGs and
// host-only drawing measurements are review artifacts, not device performance.
import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:crypto/crypto.dart';
import 'package:flame/game.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/input/run_replay.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/presentation/paper_pack.generated.dart';

final output = Directory(
  Platform.environment['SWAYBOUND_PAPER_QA_OUTPUT'] ??
      '../../output/paper-runtime-qa/round-1',
);
final captures = <Map<String, Object?>>[];
final animationImages = <String, ui.Image>{};
final animationFrames = <String, ui.Image>{};
final costs = <Map<String, Object?>>[];

Future<void> saveImage(String name, ui.Image image) async {
  final png = (await image.toByteData(format: ui.ImageByteFormat.png))!;
  File('${output.path}/$name.png').writeAsBytesSync(png.buffer.asUint8List());
}

Map<String, Object?> state(LevelGame game, LevelPaperScene scene) => {
  'mapHash': game.contentHash,
  'tick': game.simulation.ticks,
  'phase': game.simulation.phase.name,
  'deaths': game.simulation.deaths,
  'travellerSprite': scene.travellerSprite,
  'player': {
    'x': game.simulation.player.x,
    'y': game.simulation.player.y,
    'vx': game.simulation.player.velocityX,
    'vy': game.simulation.player.velocityY,
    'grounded': game.simulation.player.grounded,
  },
  'camera': [
    game.camera.viewfinder.position.x,
    game.camera.viewfinder.position.y,
  ],
  'mechanisms': [
    for (final view in game.simulation.mechanisms!.views)
      if (view.entity.binding != null || view.entity.kind.name == 'gate')
        {
          'id': view.entity.id,
          'kind': view.entity.kind.name,
          'x': view.x,
          'y': view.y,
          'active': view.active,
          'progress': view.progress,
        },
  ],
  'checkpoints': [
    for (var i = 0; i < game.simulation.geometry.checkpoints.length; i++)
      game.simulation.isCheckpointVisited(i),
  ],
};

Future<void> capture(
  String name,
  LevelGame game,
  LevelPaperScene scene, {
  String mode = 'actual-follow-camera',
}) async {
  final recorder = ui.PictureRecorder();
  game.render(ui.Canvas(recorder));
  final picture = recorder.endRecording();
  final image = await picture.toImage(768, 432);
  await saveImage(name, image);
  image.dispose();
  picture.dispose();
  captures.add({'file': '$name.png', 'mode': mode, ...state(game, scene)});
}

Future<void> captureAnimation(LevelGame game, LevelPaperScene scene) async {
  final sprite = scene.travellerSprite;
  final name = sprite.split('-')[1];
  if (animationFrames.containsKey(sprite)) return;
  final p = game.simulation.player;
  final feet = p.y + game.simulation.tuning.playerHalfHeight;
  final recorder = ui.PictureRecorder();
  final canvas = ui.Canvas(recorder)
    ..scale(3)
    ..translate(-(p.x - 48), -(feet - 64));
  scene.render(canvas);
  final picture = recorder.endRecording();
  final image = await picture.toImage(288, 240);
  animationFrames[sprite] = image;
  if (!animationImages.containsKey(name)) {
    animationImages[name] = image;
    await saveImage('traveller-$name', image);
  }
  await saveImage('frame-$sprite', image);
  picture.dispose();
  captures.add({
    'file': 'frame-$sprite.png',
    'mode': 'actual-state-crop-3x',
    ...state(game, scene),
  });
}

Future<void> overview(String id, LevelGame game) async {
  final doc = game.documentV2!;
  final scene = LevelPaperScene(
    terrain: doc.terrain,
    columns: doc.width,
    simulation: game.simulation,
    documentV2: doc,
    hazardDirections: doc.entities
        .where((e) => e.kind.name.startsWith('spike'))
        .map((e) => e.kind.name)
        .toList(),
    visibleBounds: () =>
        ui.Rect.fromLTWH(0, 0, doc.width * 32.0, doc.height * 32.0),
  );
  scene.update(0);
  final recorder = ui.PictureRecorder();
  scene.render(ui.Canvas(recorder));
  final picture = recorder.endRecording();
  final image = await picture.toImage(doc.width * 32, doc.height * 32);
  await saveImage('$id-overview', image);
  captures.add({
    'file': '$id-overview.png',
    'mode': 'full-map-renderer-inspection',
    ...state(game, scene),
  });
  image.dispose();
  picture.dispose();
  scene.atlas.dispose();
}

Map<String, double> distribution(List<int> samples) {
  samples.sort();
  return {
    'medianMs': samples[samples.length ~/ 2] / 1000,
    'p95Ms': samples[((samples.length - 1) * .95).round()] / 1000,
    'maxMs': samples.last / 1000,
  };
}

Future<void> measure(String label, LevelGame game) async {
  final recording = <int>[], raster = <int>[];
  for (var i = 0; i < 140; i++) {
    final recorder = ui.PictureRecorder();
    final canvas = ui.Canvas(recorder);
    final watch = Stopwatch()..start();
    game.render(canvas);
    final picture = recorder.endRecording();
    watch.stop();
    if (i >= 20) recording.add(watch.elapsedMicroseconds);
    if (i >= 110) {
      watch.reset();
      watch.start();
      final image = await picture.toImage(768, 432);
      watch.stop();
      raster.add(watch.elapsedMicroseconds);
      image.dispose();
    }
    picture.dispose();
  }
  costs.add({
    'label': label,
    'recordingSamples': recording.length,
    'rasterSamples': raster.length,
    'viewport': [768, 432],
    'recording': distribution(recording),
    'toImageRasterAndReadback': distribution(raster),
  });
}

void main() {
  testWidgets(
    'bounded production Paper Theatre render inspection from existing routes',
    (tester) async {
      output.createSync(recursive: true);
      tester.view.physicalSize = const Size(768, 432);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final routes = <Map<String, Object?>>[];
      for (final id in ['firstlight-quay', 'sway-channel', 'prism-crossing']) {
        final level = LevelDocumentV2.parse(
          jsonDecode(File('assets/levels/$id.v2.json').readAsStringSync()),
        );
        final replay = RunReplay.parse(
          File(
            'assets/replays/${id == 'prism-crossing' ? 'prism-crossing-folding-cleanup' : id}.json',
          ).readAsStringSync(),
          level: level,
        );
        var movement = PlayerInputFrame.idle;
        var world = WorldInputFrame.empty;
        final game = LevelGame.v2(
          document: level,
          inputProvider: () => movement,
          onInputClear: () {},
          worldInputProvider: (_) => world,
        );
        await tester.pumpWidget(
          Directionality(
            textDirection: TextDirection.ltr,
            child: GameWidget(game: game),
          ),
        );
        await tester.pump();
        await tester.runAsync(game.ready);
        final scene = game.world.children.whereType<LevelPaperScene>().single;
        for (var i = 0; i < 120; i++) {
          game.update(1 / 120);
          if (game.simulation.player.grounded) {
            await tester.runAsync(() => captureAnimation(game, scene));
          }
        }
        await tester.runAsync(() async {
          await capture('$id-start', game, scene);
          await captureAnimation(game, scene);
          await overview(id, game);
        });
        game.restart();
        final offset = game.simulation.ticks;
        final observed = <String>{};
        final transitions = <Map<String, Object?>>[];
        String? previousAnimation;
        for (var tick = 1; tick <= replay.totalTicks; tick++) {
          final frame = replay.frame(tick);
          movement = frame.movement;
          world = WorldInputFrame({
            for (final entry in frame.world.samples.entries)
              entry.key: WorldSample(
                value: entry.value.value,
                tick: entry.value.tick + offset,
                sequence: entry.value.sequence,
                quality: entry.value.quality,
                confidence: entry.value.confidence,
                saturation: entry.value.saturation,
                readiness: entry.value.readiness,
                origin: entry.value.origin,
              ),
          });
          game.update(1 / 120);
          final animation = scene.travellerSprite.split('-')[1];
          if (animation != previousAnimation) {
            transitions.add({
              'tick': game.simulation.ticks,
              'sprite': scene.travellerSprite,
            });
            previousAnimation = animation;
          }
          if (!animationFrames.containsKey(scene.travellerSprite)) {
            await tester.runAsync(() => captureAnimation(game, scene));
          }
          final changed = game.simulation.mechanisms!.views.where(
            (view) =>
                (view.entity.kind.name == 'gate' && view.active) ||
                (view.entity.kind.name == 'stabilityBridge' && view.active) ||
                (view.entity.kind.name == 'railPlatform' &&
                    view.x > view.entity.x * 32 + 40),
          );
          for (final view in changed) {
            final key = view.entity.kind.name;
            if (observed.add(key)) {
              await tester.runAsync(() async {
                await capture('$id-$key-active', game, scene);
                await measure('$id-$key-active', game);
              });
            }
          }
          if (game.simulation.player.x > 550 &&
              game.simulation.player.grounded &&
              observed.add('lantern')) {
            await tester.runAsync(
              () => capture('$id-lit-checkpoint', game, scene),
            );
          }
        }
        expect(game.simulation.phase, LevelPhase.completed, reason: id);
        expect(game.simulation.deaths, 0, reason: id);
        await tester.runAsync(() async {
          await capture('$id-finish-right-edge', game, scene);
          await measure('$id-finish', game);
        });
        movement = PlayerInputFrame.idle;
        for (var tick = 0; tick < 60; tick++) {
          game.update(1 / 120);
          if (!animationFrames.containsKey(scene.travellerSprite)) {
            await tester.runAsync(() => captureAnimation(game, scene));
          }
        }
        routes.add({
          'id': id,
          'mapHash': level.contentHash,
          'ticks': replay.totalTicks,
          'deaths': game.simulation.deaths,
          'transitions': transitions,
        });
        if (id == 'firstlight-quay') {
          game.restart();
          final retryOffset = game.simulation.ticks;
          for (var tick = 1; tick <= replay.totalTicks; tick++) {
            movement = replay.frame(tick).movement;
            world = WorldInputFrame.empty;
            game.update(1 / 120);
            if (game.simulation.player.x >= 600 &&
                game.simulation.player.grounded) {
              break;
            }
          }
          movement = const PlayerInputFrame(horizontal: 1);
          for (
            var tick = 0;
            tick < 120 && game.simulation.deaths == 0;
            tick++
          ) {
            game.update(1 / 120);
          }
          expect(game.simulation.deaths, 1);
          expect(game.simulation.ticks, greaterThan(retryOffset));
          await tester.runAsync(() async {
            await capture('firstlight-death-at-mounted-spike', game, scene);
            await captureAnimation(game, scene);
          });
          movement = PlayerInputFrame.idle;
          for (var tick = 0; tick < 80; tick++) {
            game.update(1 / 120);
            if (!animationFrames.containsKey(scene.travellerSprite)) {
              await tester.runAsync(() => captureAnimation(game, scene));
            }
          }
          expect(game.simulation.player.x, closeTo(560, .02));
          await tester.runAsync(
            () => capture('firstlight-checkpoint-recovery', game, scene),
          );
        }
        // Explicit presentation probes cover the upper camera boundary, without
        // moving the traveller or treating a camera jump as route completion.
        for (final right in [false, true]) {
          game.camera.viewfinder.position = Vector2(
            right ? level.width * 32.0 - 768 : 0,
            0,
          );
          await tester.runAsync(
            () => capture(
              '$id-${right ? 'top-right' : 'top-left'}-camera-probe',
              game,
              scene,
              mode: 'explicit-camera-boundary-probe',
            ),
          );
        }
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pump();
      }
      expect(animationImages.keys.toSet(), {
        'idle',
        'run',
        'jump',
        'fall',
        'landing',
        'finish',
        'death',
      });
      expect(animationFrames.keys.toSet(), {
        for (final entry in (paperPackData['animationFrames']! as Map).entries)
          for (var frame = 0; frame < (entry.value as int); frame++)
            'traveller-${entry.key}-$frame',
      });
      await tester.runAsync(() async {
        final recorder = ui.PictureRecorder();
        final canvas = ui.Canvas(recorder)
          ..drawColor(const ui.Color(0xffac9dc5), ui.BlendMode.src);
        var index = 0;
        for (final image in animationImages.values) {
          canvas.drawImage(
            image,
            ui.Offset((index % 4) * 288.0, (index ~/ 4) * 240.0),
            ui.Paint(),
          );
          index++;
        }
        final picture = recorder.endRecording();
        final sheet = await picture.toImage(1152, 480);
        await saveImage('traveller-states-contact', sheet);
        sheet.dispose();
        picture.dispose();
        final frameRecorder = ui.PictureRecorder();
        final frameCanvas = ui.Canvas(frameRecorder)
          ..drawColor(const ui.Color(0xffac9dc5), ui.BlendMode.src);
        final frameIds = animationFrames.keys.toList()..sort();
        for (var i = 0; i < frameIds.length; i++) {
          final x = (i % 4) * 288.0, y = (i ~/ 4) * 240.0;
          frameCanvas.drawImage(
            animationFrames[frameIds[i]]!,
            ui.Offset(x, y),
            ui.Paint(),
          );
        }
        final framePicture = frameRecorder.endRecording();
        final frameSheet = await framePicture.toImage(
          1152,
          ((frameIds.length + 3) ~/ 4) * 240,
        );
        await saveImage('traveller-frames-contact', frameSheet);
        frameSheet.dispose();
        framePicture.dispose();
        for (final image in animationFrames.values) {
          image.dispose();
        }
      });
      final report = {
        'host': Platform.operatingSystemVersion,
        'dart': Platform.version,
        'measurementScope': 'Flutter test process on this Mac; warmed picture recording and toImage raster/readback only. Excludes PNG encoding, disk I/O, UI composition, native sensor acquisition and physical-phone performance. These are not frame-rate measurements.',
        'sources': {
          for (final path in [
            'lib/gameplay/flame/level_paper_scene.dart',
            'lib/gameplay/flame/paper_mechanisms.dart',
            'lib/gameplay/flame/paper_hazards.dart',
            'lib/presentation/paper_pack.generated.dart',
            'tool/verify_paper_runtime.dart',
          ])
            path: sha256.convert(File(path).readAsBytesSync()).toString(),
        },
        'routes': routes,
        'animationFrames': animationFrames.keys.toList()..sort(),
        'captures': captures,
        'drawingCosts': costs,
      };
      File('${output.path}/verification.json').writeAsStringSync(
        '${const JsonEncoder.withIndent('  ').convert(report)}\n',
      );
      // ignore: avoid_print
      print(
        'Paper runtime QA: ${captures.length} captures; ${animationImages.length} actual animation states; ${routes.length} completed existing routes. ${output.absolute.path}',
      );
    },
  );
}
