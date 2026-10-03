import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_mechanisms.dart';
import 'package:journalocracy_mobile/gameplay/flame/region_constellation.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/presentation/paper_atlas.dart';

Future<List<int>> renderChosenSeed(int seed) async {
  final sim = LevelSimulation.fromV2(
    LevelDocumentV2.parse(
      jsonDecode(
        File('test/fixtures/device_experiments/region-lab.v2.json')
            .readAsStringSync(),
      ),
    ),
  );
  for (var tick = 0; tick < 100 && sim.player.x < 176; tick++) {
    sim.step(const PlayerInputFrame(horizontal: 1));
  }
  sim.setPaused(true);
  final station = sim.beginStation('region-star');
  station.step(
    WorldInputFrame({
      station.source: WorldSample(
        value: seed,
        tick: station.tick + 1,
        origin: WorldInputOrigin.equivalent,
      ),
    }),
  );
  station.confirm();
  final view = sim.mechanisms!.view('region-star');
  expect(view.active, true);
  final atlas = PaperAtlas();
  final recorder = ui.PictureRecorder();
  final canvas = ui.Canvas(recorder)..translate(-view.x, -view.y);
  paintPaperMechanisms(
    canvas,
    sim.mechanisms!,
    ui.Rect.fromLTWH(view.x, view.y, 32, 32),
    atlas,
  );
  final picture = recorder.endRecording();
  final image = await picture.toImage(32, 32);
  final data = await image.toByteData(format: ui.ImageByteFormat.rawRgba);
  final result = data!.buffer.asUint8List().toList();
  image.dispose();
  picture.dispose();
  atlas.dispose();
  return result;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'each supported region seed has a repeatable, distinct, bounded star map',
    () {
      final patterns = <String>{};
      for (var seed = 0; seed <= 1000; seed++) {
        final stars = regionConstellation(seed);
        expect(stars, regionConstellation(seed));
        expect(stars, hasLength(5));
        expect(stars.toSet(), hasLength(5));
        for (final star in stars) {
          expect(star.x, inExclusiveRange(0, 1));
          expect(star.y, inExclusiveRange(0, 1));
        }
        expect(patterns.add(stars.toString()), true, reason: 'seed $seed');
      }
    },
  );

  test(
    'the actual region badge changes when a different seed is confirmed',
    () async {
      final first = await renderChosenSeed(267);
      final second = await renderChosenSeed(734);
      expect(first, isNot(equals(second)));
      expect(first, await renderChosenSeed(267));
    },
  );
}
