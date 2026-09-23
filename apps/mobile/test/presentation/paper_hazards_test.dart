import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_hazards.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/presentation/paper_atlas.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'neutral folds face the backing solid for all four spike directions',
    () {
      for (final (direction, backing, box) in [
        ('spikeUp', 7, const Rect.fromLTWH(37, 32, 22, 16)),
        ('spikeDown', 1, const Rect.fromLTWH(37, 48, 22, 16)),
        ('spikeLeft', 5, const Rect.fromLTWH(32, 37, 16, 22)),
        ('spikeRight', 3, const Rect.fromLTWH(48, 37, 16, 22)),
      ]) {
        final terrain = List.filled(9, TerrainKind.empty);
        terrain[backing] = TerrainKind.solid;
        expect(paperSpikeBackingDepth(terrain, 3, box, direction), 16);
        terrain[backing] = TerrainKind.oneWay;
        expect(paperSpikeBackingDepth(terrain, 3, box, direction), 0);
        terrain[backing] = TerrainKind.empty;
        expect(paperSpikeBackingDepth(terrain, 3, box, direction), 0);
      }
    },
  );

  test('embedded spikes and map edges cannot create artificial supports', () {
    final terrain = List.filled(9, TerrainKind.solid);
    expect(
      paperSpikeBackingDepth(
        terrain,
        3,
        const Rect.fromLTWH(37, 22, 22, 26),
        'spikeUp',
      ),
      0,
    );
    terrain[2] = TerrainKind.empty;
    // A solid in the next row must not wrap around the right map boundary.
    expect(
      paperSpikeBackingDepth(
        terrain,
        3,
        const Rect.fromLTWH(64, 5, 16, 22),
        'spikeLeft',
      ),
      0,
    );
    terrain[0] = TerrainKind.empty;
    expect(
      paperSpikeBackingDepth(
        terrain,
        3,
        const Rect.fromLTWH(5, 16, 22, 16),
        'spikeDown',
      ),
      0,
    );
  });

  test(
    'four rotated folds are broad neutral paper and do not extend red danger',
    () async {
      final atlas = PaperAtlas();
      addTearDown(atlas.dispose);
      for (final (angle, sideways) in [
        (0.0, false),
        (math.pi, false),
        (-math.pi / 2, true),
        (math.pi / 2, true),
      ]) {
        final recorder = PictureRecorder();
        final canvas = Canvas(recorder)
          ..translate(32, 32)
          ..rotate(angle);
        paintPaperSpikeBacking(canvas, atlas, 22, 8, 16);
        atlas.draw(canvas, 'spike', const Rect.fromLTWH(-11, -8, 22, 16));
        final picture = recorder.endRecording();
        final image = await picture.toImage(64, 64);
        final bytes = (await image.toByteData(format: ImageByteFormat.rawRgba))!
            .buffer
            .asUint8List();
        final hazard = sideways
            ? const Rect.fromLTWH(24, 21, 16, 22)
            : const Rect.fromLTWH(21, 24, 22, 16);
        var coralInside = 0, neutralOutside = 0;
        for (var y = 0; y < 64; y++) {
          for (var x = 0; x < 64; x++) {
            final i = (y * 64 + x) * 4;
            if (bytes[i + 3] < 240) continue;
            final coral =
                bytes[i] > bytes[i + 1] * 1.3 && bytes[i] > bytes[i + 2] * 1.2;
            if (hazard.inflate(1).contains(Offset(x + .5, y + .5))) {
              if (coral) coralInside++;
            } else {
              expect(coral, isFalse, reason: 'Red outside $hazard at $x,$y');
              neutralOutside++;
            }
          }
        }
        expect(coralInside, greaterThan(100));
        expect(
          neutralOutside,
          greaterThan(280),
        ); // A wide fold, not a narrow stalk.
        image.dispose();
        picture.dispose();
      }
    },
  );

  test(
    'version 2 paints continuous teeth through the former backing half',
    () async {
      for (final direction in [
        'spikeUp',
        'spikeDown',
        'spikeLeft',
        'spikeRight',
      ]) {
        for (final version in [1, 2]) {
          final json = jsonDecode(
            File('assets/levels/firstlight-quay.v2.json').readAsStringSync(),
          ) as Map<String, dynamic>;
          final entities = json['entities'] as List;
          entities.removeWhere(
            (value) =>
                value['kind'] != 'playerSpawn' && value['kind'] != 'goal',
          );
          entities.add({
            'id': 'visual-spike',
            'kind': direction,
            'definitionVersion': version,
            'rotation': 0,
            'x': 10,
            'y': 5,
            'width': 1,
            'height': 1,
            'parameters': {},
            'binding': null,
            'activation': null,
            'track': [],
          });
          final width = (json['dimensions'] as Map)['width'] as int;
          final (dx, dy) = switch (direction) {
            'spikeDown' => (0, -1),
            'spikeLeft' => (1, 0),
            'spikeRight' => (-1, 0),
            _ => (0, 1),
          };
          (json['terrain'] as List)[(5 + dy) * width + 10 + dx] = 'solid';
          final document = LevelDocumentV2.parse(json);
          final simulation = LevelSimulation.fromV2(document);
          final scene = LevelPaperScene(
            terrain: document.terrain,
            columns: document.width,
            simulation: simulation,
            hazardDirections: [direction],
            visibleBounds: () => const Rect.fromLTWH(320, 160, 32, 32),
          );
          final recorder = PictureRecorder();
          scene.render(Canvas(recorder)..translate(-320, -160));
          final picture = recorder.endRecording();
          final image = await picture.toImage(32, 32);
          final bytes = (await image.toByteData(
            format: ImageByteFormat.rawRgba,
          ))!.buffer.asUint8List();
          var coralInFormerBacking = 0;
          for (var y = 0; y < 32; y++) {
            for (var x = 0; x < 32; x++) {
              final inFormerBacking = switch (direction) {
                'spikeDown' => y < 16,
                'spikeLeft' => x >= 16,
                'spikeRight' => x < 16,
                _ => y >= 16,
              };
              final i = (y * 32 + x) * 4;
              final coral =
                  bytes[i] > bytes[i + 1] * 1.3 &&
                  bytes[i] > bytes[i + 2] * 1.2;
              if (inFormerBacking && coral) coralInFormerBacking++;
            }
          }
          expect(
            coralInFormerBacking,
            version == 1 ? 0 : greaterThan(140),
            reason: '$direction definition $version',
          );
          image.dispose();
          picture.dispose();
          scene.atlas.dispose();
        }
      }
    },
  );
}
