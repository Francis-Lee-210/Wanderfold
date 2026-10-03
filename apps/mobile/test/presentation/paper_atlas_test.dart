import 'package:journalocracy_mobile/gameplay/alpine/alpine_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_mechanics.dart';

import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/presentation/paper_atlas.dart';
import 'package:journalocracy_mobile/presentation/paper_pack.generated.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'shared paper resources cover all component families and animation states',
    () {
      final sprites = paperPackData['sprites']! as Map;
      const custom = {
        'playerSpawn',
        'checkpoint',
        'goal',
        'windField',
        'railPlatform',
        'gate',
        'foldingBridge',
        'ferryPlatform',
        'tiltElevator',
        'prismBridge',
        'flameVent',
      };
      for (final kind in ComponentKind.values) {
        if (alpineKinds.contains(kind) ||
            cavernKinds.contains(kind) ||
            kind.name.startsWith('spike') ||
            custom.contains(kind.name)) {
          continue;
        }
        expect(
          sprites.containsKey('sign-${kind.name}'),
          true,
          reason: kind.name,
        );
      }
      final states = paperPackData['animationFrames']! as Map;
      expect(states.keys.toSet(), {
        'idle',
        'run',
        'jump',
        'fall',
        'landing',
        'death',
        'finish',
      });
      for (final entry in states.entries) {
        for (var frame = 0; frame < (entry.value as int); frame++) {
          final sprite = sprites['traveller-${entry.key}-$frame'] as Map;
          expect(sprite['anchor'], [16, 38]);
        }
      }
    },
  );

  test(
    'every resource renders and connected solid cells remain fully opaque',
    () async {
      final atlas = PaperAtlas();
      addTearDown(atlas.dispose);
      final sprites = paperPackData['sprites']! as Map;
      for (final entry in sprites.entries) {
        final sprite = entry.value as Map;
        final width = sprite['width'] as int, height = sprite['height'] as int;
        final recorder = ui.PictureRecorder();
        final canvas = ui.Canvas(recorder);
        atlas.draw(
          canvas,
          entry.key as String,
          ui.Rect.fromLTWH(0, 0, width.toDouble(), height.toDouble()),
        );
        final picture = recorder.endRecording();
        final image = await picture.toImage(width, height);
        final bytes = (await image.toByteData(
          format: ui.ImageByteFormat.rawRgba,
        ))!.buffer.asUint8List();
        var opaque = 0;
        for (var i = 3; i < bytes.length; i += 4) {
          if (bytes[i] > 0) opaque++;
          if ((entry.key as String).startsWith('solid-')) {
            expect(bytes[i], 255, reason: '${entry.key} pixel ${i ~/ 4}');
          }
        }
        expect(opaque, greaterThan(0), reason: entry.key as String);
        image.dispose();
        picture.dispose();
      }
    },
  );
}
