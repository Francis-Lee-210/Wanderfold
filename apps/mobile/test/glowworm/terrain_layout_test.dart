import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/terrain_layout.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';

import 'sectioned_run_test.dart' as fixture;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('slope interiors share solid fill and never retain a buried flat grass edge', () async {
    final stage = await fixture.load();
    for (final section in stage.sections.take(3)) {
      final layout = TerrainLayout.of(section.document);
      for (final slope in layout.edges.where((e) => e.surface != 'flat')) {
        final x = (slope.start.dx + slope.end.dx) / 2,
            y = slope.yAt((slope.start.dx + slope.end.dx) / 2);
        expect(layout.fill.contains(ui.Offset(x, y + 2)), true);
        expect(layout.fill.contains(ui.Offset(x, y - 2)), false);
        expect(
          layout.edges.where(
            (e) =>
                e.surface == 'flat' &&
                e.start.dx < slope.end.dx &&
                e.end.dx > slope.start.dx,
          ),
          isEmpty,
        );
      }
    }
  });

  test('Sheep Trail has no spikes; retained cave spikes have safe authored placement', () async {
    final stage = await fixture.load();
    const positions = [
      <int>[],
      [66, 158],
      [38, 201, 322],
    ];
    expect(
      stage.sections.first.document.entities.where(
        (e) => e.kind == ComponentKind.spikeUp,
      ),
      isEmpty,
    );
    expect(
      stage.sections[1].document.entities.any((e) => e.id == 'spikeUp-27'),
      false,
    );
    expect(
      stage.sections[2].document.entities.any((e) => e.id == 'spikeUp-39'),
      false,
    );
    for (var i = 0; i < 3; i++) {
      final level = stage.sections[i].document;
      for (final x in positions[i]) {
        final spike = level.entities.singleWhere(
          (e) => e.kind == ComponentKind.spikeUp && e.x == x,
        );
        expect(
          level.terrain[(spike.y + 1) * level.width + x],
          TerrainKind.solid,
        );
        for (var offset = 1; offset <= 3; offset++) {
          expect(
            level.terrain[(spike.y - offset) * level.width + x],
            TerrainKind.empty,
          );
        }
        expect(
          level.entities
              .where(
                (e) =>
                    e.kind == ComponentKind.checkpoint ||
                    e.kind == ComponentKind.playerSpawn,
              )
              .every((e) => (e.x - x).abs() >= 5),
          true,
        );
        expect(
          level.entities
              .where((e) => e.kind == ComponentKind.lowArch)
              .every((e) => x < e.x - 3 || x >= e.x + e.width + 3),
          true,
        );
      }
    }
  });

  test(
    'the final Cave Entrance Slide sign remains clear and keeps its passage',
    () async {
      final stage = await fixture.load();
      final run = SectionedRun(stage)..inspectSection(1);
      final assets = await GouacheAssets.load(chapterCues: true);
      addTearDown(assets.dispose);
      final slide = run.section.document.entities
          .where((e) => e.kind == ComponentKind.slideZone)
          .last;
      expect(slide.x, 226);
      expect(
        run.section.document.entities.any(
          (e) => e.kind == ComponentKind.lowArch && e.x == 232,
        ),
        true,
      );
      run.world.placeAtSafeSupport(x: 224 * 32, feet: 24 * 32);
      run.world.cavern!.lampSeconds = 6;
      final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
      GouacheScene(
        assets: assets,
        world: run.world,
        run: run,
        inspectionLighting: true,
      ).paint(canvas, const ui.Size(874, 402));
      expect(assets.missingImageIds, isEmpty);
      final picture = recorder.endRecording();
      final image = await picture.toImage(874, 402);
      final directory = Platform.environment['GLOWWORM_CAPTURE_DIR'];
      if (directory != null) {
        await Directory(directory).create(recursive: true);
        final png = (await image.toByteData(format: ui.ImageByteFormat.png))!;
        await File('$directory/entrance-slide-clear.png')
            .writeAsBytes(png.buffer.asUint8List());
      }
      image.dispose();
      picture.dispose();
    },
  );

  test('all six outdoor slope joins render at the phone viewport with the independent terrain art', () async {
    final assets = await GouacheAssets.load();
    addTearDown(assets.dispose);
    final stage = await fixture.load();
    final slopes = stage.sections.first.document.entities
        .where((e) => e.kind == ComponentKind.slope)
        .toList();
    final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
    for (var i = 0; i < slopes.length; i++) {
      final s = slopes[i], run = SectionedRun(stage)..inspectSection(0);
      run.world.placeAtSafeSupport(
        x: s.x * 32.0 - 32,
        feet: (s.y + (s.flag('risesRight') ? s.height : 0)) * 32.0,
      );
      run.world.setPaused(false);
      for (
        var tick = 0;
        tick < 1000 && run.world.player.x < (s.x + s.width / 2) * 32;
        tick++
      ) {
        run.world.step(const PlayerInputFrame(horizontal: 1));
      }
      expect(run.world.deaths, 0);
      canvas.save();
      canvas.translate(i % 2 * 874.0, i ~/ 2 * 402.0);
      canvas.clipRect(const ui.Rect.fromLTWH(0, 0, 874, 402));
      GouacheScene(
        assets: assets,
        world: run.world,
        run: run,
      ).paint(canvas, const ui.Size(874, 402));
      canvas.restore();
    }
    final picture = recorder.endRecording(),
        image = await picture.toImage(1748, 1206);
    final evidence = Platform.environment['GLOWWORM_CAPTURE_DIR'];
    if (evidence != null) {
      await Directory(evidence).create(recursive: true);
      final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
      await File('$evidence/six-slope-joins.png')
          .writeAsBytes(bytes.buffer.asUint8List());
    }
    image.dispose();
    picture.dispose();
  });
}
