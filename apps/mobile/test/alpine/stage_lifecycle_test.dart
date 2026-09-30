import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_run.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/levels/alpine_stage.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';

import 'authored_route_test.dart' show loadStage;

void main() {
  test('ordinary valleys include two- and three-stone crumble runs with stable rest and bridge areas', () async {
    final stage = await loadStage();
    for (final index in [0, 1, 3]) {
      final level = stage.sections[index].document;
      final stones = level.entities
          .where((e) => e.kind == ComponentKind.crumblingLedge)
          .toList();
      expect(stones.map((e) => e.y), [48, 46, 44, 28, 26]);
      for (final stone in stones) {
        for (var x = stone.x; x < stone.x + stone.width; x++) {
          expect(level.terrain[stone.y * level.width + x], TerrainKind.empty);
        }
      }
      for (final bridge in level.entities.where(
        (e) =>
            e.kind == ComponentKind.prismBridge ||
            e.kind == ComponentKind.foldingBridge,
      )) {
        final a = bridge.activation!;
        expect(
          stones.any(
            (e) =>
                e.y == a.y + a.height &&
                e.x < a.x + a.width &&
                e.x + e.width > a.x,
          ),
          false,
        );
      }
      for (final rest in level.entities.where(
        (e) => e.kind == ComponentKind.checkpoint,
      )) {
        expect(
          level.terrain[(rest.y + 1) * level.width + rest.x],
          TerrainKind.solid,
        );
      }
    }
    for (final index in [2, 4, 5]) {
      expect(
        stage.sections[index].document.entities.any(
          (e) => e.kind == ComponentKind.crumblingLedge,
        ),
        false,
      );
    }
  });
  test(
    'bundled route stays bounded and rejects modified region bytes',
    () async {
      final stage = await loadStage();
      expect(stage.sections.map((s) => s.zone), [
        'foothills',
        'snowline',
        'camp',
        'upper',
        'cliff',
        'summit',
      ]);
      for (final s in stage.sections) {
        expect(s.document.width, 32);
        expect(s.document.height, lessThanOrEqualTo(64));
      }
      await expectLater(
        AlpineStage.load((p) async {
          final source = await File(p).readAsString();
          if (!p.endsWith('alpine-foothills.region.json')) return source;
          return jsonEncode({
            ...jsonDecode(source) as Map<String, dynamic>,
            'title': 'Modified',
          });
        }),
        throwsFormatException,
      );
    },
  );
  test(
    'camp scene pauses, resumes, persists completed hospitality and exits',
    () async {
      final stage = await loadStage(),
          run = AlpineRun(await loadStage())
            ..inspectSection(2)
            ..setPaused(false);
      for (var i = 0; i < 800 && !run.cinematic; i++) {
        run.step(const PlayerInputFrame(horizontal: 1), WorldInputFrame.empty);
      }
      expect(run.cinematic, true);
      expect(run.completed, false);
      final checkpoint = run.snapshot()!;
      final restored = AlpineRun(stage)..restore(checkpoint);
      expect(restored.section.zone, 'camp');
      expect(restored.paused, true);
      run.setPaused(true);
      for (var i = 0; i < 120; i++) {
        run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(run.sceneSeconds, 0);
      run.setPaused(false);
      for (var i = 0; i < 3601; i++) {
        run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(run.sceneDone, true);
      expect(run.completed, false);
      final afterTea = run.snapshot()!;
      restored.restore(afterTea);
      expect(restored.sceneDone, true);
      expect(restored.player.x, 730);
      restored.setPaused(false);
      for (var i = 0; i < 300 && restored.section.zone == 'camp'; i++) {
        restored.step(
          const PlayerInputFrame(horizontal: 1),
          WorldInputFrame.empty,
        );
      }
      expect(restored.section.zone, 'upper');
      expect(restored.snapshot()!.section, 3);
    },
  );
  test('summit awards completion only after arrival and sunrise; skip is deliberate', () async {
    final stage = await loadStage(),
        run = AlpineRun(await loadStage())
          ..inspectSection(5)
          ..setPaused(false);
    run.skipScene();
    expect(run.completed, false);
    for (var i = 0; i < 800 && !run.cinematic; i++) {
      run.step(const PlayerInputFrame(horizontal: 1), WorldInputFrame.empty);
    }
    expect(run.cinematic, true);
    run.skipScene();
    expect(run.completed, false);
    for (var i = 0; i < 2641; i++) {
      run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
    }
    expect(run.completed, true);
    expect(run.paused, true);
    expect(run.snapshot(), isNull);
    final invalid = LevelCheckpoint.decode({
      'version': 2,
      'rules': 'swaybound-1/section-checkpoint-1',
      'contentHash': stage.contentHash,
      'section': 5,
      'ticks': 0,
      'attempts': 1,
      'deaths': 0,
      'inputModes': <String>[],
      'local': null,
      'scenicMark': 1,
    });
    expect(
      () => AlpineRun.validateSaved(stage, invalid),
      throwsFormatException,
    );
    run.restart();
    expect(run.sectionIndex, 0);
    expect(run.completed, false);
    expect(run.hasRest, false);
  });
}
