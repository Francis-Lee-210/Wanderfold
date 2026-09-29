import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_landscape.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'authored_route_test.dart' show loadStage;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('cliff roots remain identical as the camera passes the old culling edge', () async {
    final stage = await loadStage(), level = stage.sections[4].document;
    final assets = await GouacheAssets.load(root: 'assets/art/alpine');
    addTearDown(assets.dispose);
    final wall = level.entities.firstWhere(
      (e) => e.kind == ComponentKind.climbWall,
    );
    final top = (wall.y + wall.height) * 32.0 + 129;
    Future<Uint8List> capture(double y) async {
      final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
      canvas.translate(0, -y);
      AlpineLandscape.cliff(
        canvas,
        assets,
        level,
        wall,
        ui.Rect.fromLTWH(0, y, 1024, 100),
      );
      final picture = recorder.endRecording(),
          image = await picture.toImage(1024, 100);
      final pixels = (await image.toByteData())!.buffer.asUint8List();
      image.dispose();
      picture.dispose();
      return pixels;
    }

    final before = await capture(top), after = await capture(top + 2);
    var painted = 0, different = 0;
    for (var y = 4; y < 94; y++) {
      for (var x = 0; x < 1024; x++) {
        final a = ((y + 2) * 1024 + x) * 4, b = (y * 1024 + x) * 4;
        if (after[b + 3] > 0) painted++;
        for (var channel = 0; channel < 4; channel++) {
          if ((before[a + channel] - after[b + channel]).abs() > 2) different++;
        }
      }
    }
    expect(
      painted,
      greaterThan(10000),
      reason: 'The mountain continues below its climbable face',
    );
    expect(
      different,
      lessThan(250),
      reason:
          'A camera culling transition must not erase or replace the mountain',
    );
  });
  test(
    'every decorative shelf root reaches the map base in world coordinates',
    () async {
      final stage = await loadStage();
      for (final section in stage.sections.where((s) => !s.scenic)) {
        final level = section.document;
        for (final (shelf, root, _) in AlpineLandscape.supports(level)) {
          expect(root.top, greaterThan(level.height * 32));
          expect(AlpineLandscape.supportBounds(shelf, root).bottom, root.top);
          expect(root.width, greaterThan(shelf.width));
        }
      }
    },
  );
}
