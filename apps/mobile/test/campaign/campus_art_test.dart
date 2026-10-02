import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/gameplay/campus/campus_appearance.dart';
import 'package:journalocracy_mobile/gameplay/campus/campus_scene.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/mechanism_lesson.dart';
import 'package:journalocracy_mobile/presentation/paper_theme.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart';
import 'approved_campaign_routes.dart';

import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'campaign_test.dart' show CampaignFileBundle;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final output = Platform.environment['SWAYBOUND_CAMPUS_ART_CAPTURE'];
  late CampaignLibrary library;
  setUpAll(() async {
    library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    if (output != null) {
      final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK']!;
      for (final font in {
        'Roboto': 'Roboto-Regular.ttf',
        'MaterialIcons': 'MaterialIcons-Regular.otf',
      }.entries) {
        await (FontLoader(font.key)..addFont(
              File('$sdk/bin/cache/artifacts/material_fonts/${font.value}')
                  .readAsBytes()
                  .then(ByteData.sublistView),
            ))
            .load();
      }
    }
  });

  Future<void> save(String name, ui.Image image) async {
    if (output != null) {
      final file = File('$output/$name');
      await file.parent.create(recursive: true);
      final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
      await file.writeAsBytes(bytes.buffer.asUint8List());
    }
    image.dispose();
  }

  test(
    'artwork is explicitly limited to the fourteen foundational story stages',
    () {
      expect(
        CampusAppearance.stages.keys.toSet(),
        library.story.where((s) => s.chapter <= 4).map((s) => s.id).toSet(),
      );
      for (final stage in library.levels.where(
        (s) => s.chapter > 4 || s.laboratory,
      )) {
        expect(CampusAppearance.forStage(stage.id), isNull);
      }
      expect(CampusAppearance.forStage('a-public-copy'), isNull);
      final bridge = library
          .byId('north-garden')
          .document
          .entities
          .firstWhere((e) => e.kind.name == 'compassBridge');
      expect(MechanismLesson.forEntity(bridge).action, contains('Point north'));
      expect(
        MechanismLesson.forEntity(bridge, clockBridge: true).action,
        contains('12'),
      );
      expect(
        MechanismLesson.forEntity(bridge, clockBridge: true).effect,
        contains('north'),
      );
    },
  );

  test(
    'all character frames have transparent margins and valid sole anchors',
    () async {
      final assets = await GouacheAssets.load(
        root: 'assets/art/campus-comic',
        assetIds: {'student-locomotion-v1', 'student-actions-v1'},
      );
      addTearDown(assets.dispose);
      final sprites = (assets.manifest['sprites'] as Map).entries
          .where((e) => (e.key as String).startsWith('student-'))
          .toList();
      expect(sprites, hasLength(16));
      final recorder = ui.PictureRecorder();
      final canvas = ui.Canvas(recorder);
      for (var i = 0; i < sprites.length; i++) {
        final entry = sprites[i];
        final rect = assets.source(entry.key as String);
        final row = entry.value as Map;
        final pixels = (await assets.images[row['asset']]!.toByteData())!;
        final imageWidth = assets.images[row['asset']]!.width;
        int alpha(int x, int y) => pixels.getUint8(
          ((rect.top.toInt() + y) * imageWidth + rect.left.toInt() + x) * 4 + 3,
        );
        expect(alpha(0, 0), lessThan(8), reason: entry.key);
        expect(
          alpha(rect.width.toInt() - 1, rect.height.toInt() - 1),
          lessThan(8),
          reason: entry.key,
        );
        final cell = ui.Rect.fromLTWH(
          (i % 8) * 192.0,
          (i ~/ 8) * 256.0,
          192,
          256,
        );
        canvas.drawRect(
          cell,
          ui.Paint()
            ..color = i.isEven
                ? const Color(0xfffaf3e2)
                : const Color(0xff172c3c),
        );
        assets.draw(canvas, entry.key as String, cell);
      }
      final picture = recorder.endRecording();
      await save(
        'character-alpha-contact.png',
        await picture.toImage(1536, 512),
      );
      picture.dispose();
    },
  );

  test(
    'first tutorial renders every core object without a canvas exception',
    () async {
      final stage = library.byId('firstlight-quay');
      final appearance = CampusAppearance.forStage(stage.id)!;
      final assets = await GouacheAssets.load(
        root: 'assets/art/campus-comic',
        assetIds: appearance.assetIds,
      );
      final sim = LevelSimulation.fromV2(stage.document);
      for (var i = 0; i < 120; i++) {
        sim.step(PlayerInputFrame.idle);
      }
      final scene = CampusScene(
        document: stage.document,
        simulation: sim,
        appearance: appearance,
        assets: assets,
        visibleBounds: () => const Rect.fromLTWH(0, 256, 934, 432),
      );
      final recorder = ui.PictureRecorder();
      final canvas = ui.Canvas(recorder)..translate(0, -256);
      scene.update(1 / 60);
      scene.update(.1);
      scene.update(.1);
      scene.render(canvas);
      final picture = recorder.endRecording();
      await save(
        'firstlight-direct-render.png',
        await picture.toImage(934, 432),
      );
      picture.dispose();
      // Capture actual renderer registration at the game's 56-unit body height,
      // with both travel directions and light/dark backgrounds for visual QA.
      if (output != null) {
        const poses = [
          'idle-0',
          'run-0',
          'run-1',
          'run-2',
          'run-3',
          'jump-0',
          'fall-0',
          'landing-0',
          'death-0',
          'death-2',
          'finish-0',
          'finish-2',
        ];
        final contactRecorder = ui.PictureRecorder();
        final contactCanvas = ui.Canvas(contactRecorder);
        for (var row = 0; row < 2; row++) {
          for (var col = 0; col < poses.length; col++) {
            contactCanvas.save();
            contactCanvas.translate(col * 96.0, row * 104.0);
            contactCanvas.drawRect(
              const Rect.fromLTWH(0, 0, 96, 104),
              Paint()
                ..color = row == 0
                    ? const Color(0xfffaf3e2)
                    : const Color(0xff172c3c),
            );
            contactCanvas.translate(48 - sim.player.x, 0);
            scene.atlas.draw(
              contactCanvas,
              'traveller-${poses[col]}',
              Rect.fromLTWH(sim.player.x - 10, 46, 20, 40),
              mirror: row == 1,
            );
            contactCanvas.restore();
          }
        }
        final contact = contactRecorder.endRecording();
        await save(
          'character-registration-contact.png',
          await contact.toImage(1152, 208),
        );
        contact.dispose();
      }
      scene.atlas.dispose();
      assets.dispose();
    },
  );

  test('comic mechanism art follows real unlocked and locked states', () async {
    for (final (id, target, approach, source, value) in [
      ('sway-channel', 'channel-ferry', 432.0, ChannelSource.tiltX, 1000),
      ('windridge-walk', 'ridge-elevator', 224.0, ChannelSource.tiltY, 1000),
      ('prism-crossing', 'folding-bridge', 196.0, ChannelSource.tiltX, 650),
      ('north-garden', 'north-bridge', 196.0, ChannelSource.heading, 0),
      (
        'prism-observatory',
        'observatory-prism',
        240.0,
        ChannelSource.relativeRotation,
        -250,
      ),
    ]) {
      final route = ApprovedCampaignRoute(id)
        ..walkTo(approach)
        ..stop();
      final appearance = CampusAppearance.forStage(id)!;
      final assets = await GouacheAssets.load(
        root: 'assets/art/campus-comic',
        assetIds: appearance.assetIds,
      );
      final sim = route.sim;
      final initial = sim.mechanisms!.view(target);
      final bounds = Rect.fromLTWH(
        (initial.x - 280).clamp(0, double.infinity),
        initial.bounds.top - 310,
        934,
        432,
      );
      final scene = CampusScene(
        document: route.document,
        simulation: sim,
        appearance: appearance,
        assets: assets,
        visibleBounds: () => bounds,
        controlTargetId: () => target,
      );
      for (final state in ['before', 'active']) {
        if (state == 'active') {
          route.signal(source, 0, 30);
          route.signal(
            source,
            value,
            id == 'sway-channel' || id == 'windridge-walk' ? 60 : 200,
          );
          final view = sim.mechanisms!.view(target);
          if (id == 'sway-channel' || id == 'windridge-walk') {
            expect(view.docked, false, reason: id);
          } else {
            expect(view.locked, true, reason: id);
          }
          expect(sim.deaths, 0, reason: id);
        }
        scene.update(1 / 60);
        final recorder = ui.PictureRecorder();
        final canvas = ui.Canvas(recorder)
          ..translate(-bounds.left, -bounds.top);
        scene.render(canvas);
        final picture = recorder.endRecording();
        await save(
          'mechanisms/$id-$state.png',
          await picture.toImage(934, 432),
        );
        picture.dispose();
      }
      scene.atlas.dispose();
      assets.dispose();
    }
  });

  testWidgets(
    'fourteen official entry screens load comic art without changing maps or input lifecycle',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      const key = ValueKey('campus-production-capture');
      final snapshots = <Map<String, Object?>>[];
      for (final stage in library.story.where((s) => s.chapter <= 4)) {
        await tester.pumpWidget(
          MaterialApp(
            theme: paperTheme().copyWith(
              textTheme: paperTheme().textTheme.apply(fontFamily: 'Roboto'),
            ),
            builder: (context, child) => MediaQuery(
              data: MediaQuery.of(context).copyWith(
                padding: const EdgeInsets.fromLTRB(47, 0, 47, 21),
                viewPadding: const EdgeInsets.fromLTRB(47, 0, 47, 21),
              ),
              child: RepaintBoundary(key: key, child: child!),
            ),
            home: LevelScreen.v2(
              document: stage.document,
              campusAppearance: CampusAppearance.forStage(stage.id),
              title: stage.title,
              instructions: stage.briefing,
              audio: AudioProbe(),
              sensorDevice: FakeDevice.new,
            ),
          ),
        );
        await tester.pump();
        final game = tester
            .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
            .game!;
        for (var attempt = 0; !game.isLoaded && attempt < 100; attempt++) {
          await tester.runAsync(
            () => Future<void>.delayed(const Duration(milliseconds: 30)),
          );
          await tester.pump(const Duration(milliseconds: 16));
        }
        await tester.runAsync(game.ready);
        for (var i = 0; i < 60; i++) {
          await tester.pump(const Duration(milliseconds: 16));
        }
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 100)),
        );
        await tester.pump(const Duration(milliseconds: 16));
        expect(game.isLoaded, isTrue, reason: stage.id);
        expect(game.contentHash, stage.contentHash);
        expect(game.simulation.deaths, 0, reason: stage.id);
        expect(tester.takeException(), isNull, reason: stage.id);
        if (output != null) {
          final boundary = tester.renderObject<RenderRepaintBoundary>(
            find.byKey(key),
          );
          await tester.runAsync(
            () async =>
                save('screens/${stage.id}.png', await boundary.toImage()),
          );
        }
        snapshots.add({
          'stage': stage.id,
          'contentHash': stage.contentHash,
          'art': game.campusAppearance!.backdrop,
          'playerX': game.simulation.player.x,
          'playerY': game.simulation.player.y,
          'phase': game.simulation.phase.name,
        });
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pump();
      }
      if (output != null) {
        File('$output/stages.json').writeAsStringSync(
          '${const JsonEncoder.withIndent('  ').convert(snapshots)}\n',
        );
      }
    },
  );
}
