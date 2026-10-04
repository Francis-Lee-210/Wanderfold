import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_geometry.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/sectioned_stage.dart';

import 'sectioned_run_test.dart' as fixture;

Map<String, dynamic> region({int width = 512, int height = 48}) {
  final data = jsonDecode(
    File('assets/levels/glowworm-outside.region.json').readAsStringSync(),
  ) as Map<String, dynamic>;
  final oldWidth = data['dimensions']['width'] as int;
  final oldHeight = data['dimensions']['height'] as int;
  final old = data['terrain'] as List;
  data['dimensions'] = {'width': width, 'height': height, 'tileSize': 32};
  data['terrain'] = List.generate(
    width * height,
    (i) => i % width < oldWidth && i ~/ width < oldHeight
        ? old[(i ~/ width) * oldWidth + i % width]
        : 'empty',
  );
  data['decorations'] = {
    'back': List.filled(width * height, 'none'),
    'front': List.filled(width * height, 'none'),
  };
  return data;
}

void main() {
  test(
    'four official regions preserve six rests and narrower public bounds',
    () async {
      final stage = await fixture.load();
      expect(stage.sections.map((e) => e.zone), [
        'pasture',
        'entrance',
        'colony',
        'ferry',
      ]);
      expect(stage.sections.map((e) => e.document.width), [252, 260, 336, 128]);
      expect(
        stage.sections.map(
          (e) => e.document.entities
              .where((e) => e.kind == ComponentKind.checkpoint)
              .length,
        ),
        [1, 2, 2, 1],
      );
      expect(
        stage.sections.first.document.entities.where(
          (e) => e.kind == ComponentKind.spikeUp,
        ),
        isEmpty,
      );
      expect(
        stage.sections
            .skip(1)
            .expand((s) => s.document.entities)
            .where((e) => e.kind == ComponentKind.spikeUp),
        isNotEmpty,
      );
      for (final section in stage.sections) {
        expect(section.document.officialRegion, true);
        expect(() => LevelSimulation.fromV2(section.document), returnsNormally);
        final cached = GouacheGeometry.of(section.document);
        expect(identical(cached, GouacheGeometry.of(section.document)), true);
        expect(cached.surfaces.length, lessThan(section.document.width));
      }
      final max = region();
      expect(LevelDocumentV2.officialGlowwormRegion(max).width, 512);
      expect(
        () => LevelDocumentV2.parse(max),
        throwsA(isA<LevelFormatException>()),
      );
      for (final invalid in [
        region(width: 513),
        region(height: 49),
        region()..['assetPackId'] = 'paper-theatre-v1',
        region()..['officialRegion'] = true,
      ]) {
        expect(
          () => LevelDocumentV2.officialGlowwormRegion(invalid),
          throwsA(isA<LevelFormatException>()),
        );
      }
      final crowded = region();
      crowded['entities'] = List.generate(
        129,
        (i) => {...(crowded['entities'] as List).first as Map, 'id': 'copy-$i'},
      );
      expect(
        () => LevelDocumentV2.officialGlowwormRegion(crowded),
        throwsA(isA<LevelFormatException>()),
      );
    },
  );

  for (final (regionIndex, ordinal) in [(1, 3), (2, 5)]) {
    test(
      'second checkpoint in region $regionIndex survives cold restore as rest $ordinal',
      () async {
        final stage = await fixture.load();
        final run = SectionedRun(stage)
          ..inspectSection(regionIndex)
          ..setPaused(false);
        final marker = run.section.document.entities
            .where((e) => e.kind == ComponentKind.checkpoint)
            .last;
        run.world.placeAtSafeSupport(
          x: (marker.x + .5) * 32,
          feet: (marker.y + marker.height) * 32.0,
        );
        run.step(PlayerInputFrame.idle, fixture.signal(1));
        expect(run.restNumber, ordinal);
        final saved = run.snapshot()!;
        expect(saved.local!.checkpoint, 1);
        final restored = SectionedRun(stage)..restore(saved);
        expect(restored.paused, true);
        expect(restored.restNumber, ordinal);
        expect(restored.sectionIndex, regionIndex);
        expect(restored.player.x, closeTo((marker.x + .5) * 32, 1));
        expect(restored.completed, false);
      },
    );
  }

  test(
    'official manifest rejects reordered regions or duplicate rest numbers',
    () async {
      for (final mutation in ['zone', 'checkpoint']) {
        final raw = jsonDecode(
          File('assets/levels/glowworm-cavern.stage.json').readAsStringSync(),
        );
        raw['sections'][1][mutation] = mutation == 'zone' ? 'colony' : 1;
        await expectLater(
          SectionedStage.load(
            jsonEncode(raw),
            (name) => File('assets/levels/$name').readAsString(),
          ),
          throwsFormatException,
        );
      }
    },
  );
}
