import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_decorations.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/presentation/paper_atlas.dart';

import '../support/v2_room.dart';

V2Room _garden() {
  final room = V2Room();
  room.data['decorations'] = {
    'back': List.filled(576, 'none'),
    'front': List.filled(576, 'none'),
  };
  room.add(ComponentKind.checkpoint, 'rest', 10, 16);
  room.add(ComponentKind.resonanceSwitch, 'device', 22, 16)['activation'] = {
    'x': 17,
    'y': 15,
    'width': 3,
    'height': 2,
  };
  final layers = room.data['decorations'] as Map;
  final back = layers['back'] as List, front = layers['front'] as List;
  back[12 * 32 + 5] = 'fan';
  back[16 * 32 + 6] = 'grass';
  back[16 * 32 + 9] = 'fan';
  back[16 * 32 + 16] = 'fan';
  front[16 * 32 + 21] = 'grass';
  front[16 * 32 + 28] = 'grass';
  back[12 * 32 + 7] = 'cloud';
  return room;
}

int _opaquePixels(Uint8List pixels, int x, int y) {
  var count = 0;
  for (var py = y * 32; py < (y + 1) * 32; py++) {
    for (var px = x * 32; px < (x + 1) * 32; px++) {
      if (pixels[(py * 1024 + px) * 4 + 3] > 0) count++;
    }
  }
  return count;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'plants need exposed ground and clearance around marks, lights and devices',
    () {
      final room = _garden(), before = jsonEncode(room.data);
      final policy = PaperDecorations(room.level);
      expect(
        policy.hiddenReason('fan', 12 * 32 + 5),
        HiddenPlantReason.needsGround,
      );
      expect(policy.hiddenReason('grass', 16 * 32 + 6), isNull);
      for (final x in [9, 16, 21, 28]) {
        expect(
          policy.hiddenReason('grass', 16 * 32 + x),
          HiddenPlantReason.keepClear,
        );
      }
      for (final kind in ['cloud', 'gear', 'star']) {
        expect(policy.hiddenReason(kind, 12 * 32 + 5), isNull);
      }
      expect(jsonEncode(room.data), before);
    },
  );

  test('one-way ledges support plants while embedded and bottom-edge plants stay hidden', () {
    final room = _garden(), terrain = room.data['terrain'] as List;
    terrain[17 * 32 + 6] = 'oneWay';
    terrain[16 * 32 + 7] = 'solid';
    final policy = PaperDecorations(room.level);
    expect(policy.hiddenReason('grass', 16 * 32 + 6), isNull);
    expect(
      policy.hiddenReason('fan', 16 * 32 + 7),
      HiddenPlantReason.needsGround,
    );
    expect(policy.hiddenReason('grass', 575), HiddenPlantReason.needsGround);
  });

  test(
    'vehicle marks reserve their swept corridor before the vehicle moves',
    () {
      final room = V2Room();
      room.add(
        ComponentKind.ferryPlatform,
        'ferry',
        4,
        16,
        track: [
          {'x': 4, 'y': 16},
          {'x': 14, 'y': 16},
        ],
      )['activation'] = {
        'x': 4,
        'y': 14,
        'width': 4,
        'height': 2,
      };
      (room.data['terrain'] as List)[14 * 32 + 12] = 'solid';
      final policy = PaperDecorations(room.level);
      expect(
        policy.hiddenReason('fan', 16 * 32 + 12),
        HiddenPlantReason.keepClear,
      );
      expect(
        policy.hiddenReason('grass', 13 * 32 + 12),
        HiddenPlantReason.keepClear,
      );
      expect(policy.hiddenReason('grass', 16 * 32 + 21), isNull);
    },
  );

  test(
    'rendered foliage is grounded and the original clear plant remains visible',
    () async {
      final level = _garden().level,
          policy = PaperDecorations(level),
          atlas = PaperAtlas();
      final recorder = PictureRecorder(), canvas = Canvas(recorder);
      const visible = Rect.fromLTWH(0, 0, 1024, 576);
      policy.paint(canvas, 'back', visible, atlas);
      policy.paint(canvas, 'front', visible, atlas);
      final picture = recorder.endRecording(),
          image = await picture.toImage(1024, 576);
      final pixels = (await image.toByteData(format: ImageByteFormat.rawRgba))!
          .buffer
          .asUint8List();
      expect(_opaquePixels(pixels, 6, 16), greaterThan(200));
      expect(_opaquePixels(pixels, 7, 12), greaterThan(200));
      for (final point in [(5, 12), (9, 16), (16, 16), (21, 16), (28, 16)]) {
        expect(_opaquePixels(pixels, point.$1, point.$2), 0);
      }
      image.dispose();
      picture.dispose();
      atlas.dispose();

      final output = Platform.environment['SWAYBOUND_DECORATION_CAPTURE'];
      if (output != null) {
        final simulation = LevelSimulation.fromV2(level);
        final scene = LevelPaperScene(
          terrain: level.terrain,
          columns: level.width,
          simulation: simulation,
          documentV2: level,
          visibleBounds: () => visible,
          hazardDirections: const [],
        );
        final recorder = PictureRecorder();
        scene.render(Canvas(recorder));
        final picture = recorder.endRecording(),
            image = await picture.toImage(1024, 576);
        final bytes = (await image.toByteData(format: ImageByteFormat.png))!;
        Directory(output).createSync(recursive: true);
        File('$output/decoration-clearance-fixture.png')
            .writeAsBytesSync(bytes.buffer.asUint8List());
        image.dispose();
        picture.dispose();
        scene.onRemove();
      }
    },
  );
}
