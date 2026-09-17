import 'dart:convert';
import 'dart:io';
import 'dart:ui';

import 'package:flame/components.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_terrain.dart';
import 'package:journalocracy_mobile/presentation/paper_atlas.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('bottom-grounded paper reaches the viewport without filling authored pits', () async {
    for (final name in ['firstlight-quay', 'sway-channel', 'windridge-walk']) {
      final document = LevelDocumentV2.parse(
        jsonDecode(File('assets/levels/$name.v2.json').readAsStringSync()),
      );
      for (final (size, overlay) in [
        (const Size(844, 390), 94.0),
        (const Size(568, 320), 154.0),
        (const Size(1024, 768), 154.0),
      ]) {
        final game =
            LevelGame.v2(
                document: document,
                inputProvider: () => PlayerInputFrame.idle,
                onInputClear: () {},
                worldInputProvider: null,
              )
              ..bottomOverlayPixels = overlay
              ..onGameResize(Vector2(size.width, size.height));
        // A zero-time update applies the existing safe-control camera constraint.
        game.update(0);
        final camera = game.camera.viewfinder.position;
        for (final left in {
          camera.x,
          document.width * 32.0 - LevelGame.viewWidth,
        }) {
          final bounds = Rect.fromLTWH(
            left,
            camera.y,
            LevelGame.viewWidth,
            LevelGame.viewHeight,
          );
          final scene = LevelPaperScene(
            terrain: document.terrain,
            columns: document.width,
            documentV2: document,
            simulation: game.simulation,
            hazardDirections: document.entities
                .where((e) => e.kind.name.startsWith('spike'))
                .map((e) => e.kind.name)
                .toList(),
            visibleBounds: () => bounds,
          );
          final recorder = PictureRecorder();
          scene.render(Canvas(recorder)..translate(-bounds.left, -bounds.top));
          final picture = recorder.endRecording();
          final image = await picture.toImage(768, 432);
          final bytes = (await image.toByteData(
            format: ImageByteFormat.rawRgba,
          ))!.buffer.asUint8List();
          for (final belowMap in [
            document.height * 32.0 + 8,
            bounds.bottom - 8,
          ]) {
            if (belowMap >= document.height * 32 && belowMap < bounds.bottom) {
              final sampleY = (belowMap - bounds.top).floor();
              for (var col = 0; col < document.width; col++) {
                final x = col * 32 + 16 - bounds.left;
                if (x < 0 || x >= 768) continue;
                final i = (sampleY * 768 + x.floor()) * 4;
                final hasPaper = bytes[i] > 190 && bytes[i + 1] > 170;
                final grounded =
                    document.terrain[(document.height - 1) * document.width +
                        col] ==
                    TerrainKind.solid;
                expect(
                  hasPaper,
                  grounded,
                  reason:
                      '$name $size: col $col, camera $camera, below-map gap ${bounds.bottom - document.height * 32}',
                );
              }
            }
          }
          image.dispose();
          picture.dispose();
          scene.atlas.dispose();
        }
        game.onRemove();
      }
    }
  });

  test(
    'only bottom solid columns continue; suspended solids and ledges stay open',
    () async {
      final atlas = PaperAtlas();
      final recorder = PictureRecorder();
      paintPaperTerrain(
        Canvas(recorder),
        atlas,
        const [
          TerrainKind.empty,
          TerrainKind.solid,
          TerrainKind.oneWay,
          TerrainKind.empty,
          TerrainKind.empty,
          TerrainKind.solid,
          TerrainKind.empty,
          TerrainKind.empty,
          TerrainKind.oneWay,
          TerrainKind.solid,
        ],
        5,
        const Rect.fromLTWH(0, 0, 160, 160),
      );
      final picture = recorder.endRecording();
      final image = await picture.toImage(160, 160);
      final bytes = (await image.toByteData(format: ImageByteFormat.rawRgba))!
          .buffer
          .asUint8List();
      for (var column = 0; column < 5; column++) {
        for (final y in [80, 112, 159]) {
          expect(
            bytes[(y * 160 + column * 32 + 16) * 4 + 3],
            column == 0 || column == 4 ? 255 : 0,
            reason: 'column $column at $y',
          );
        }
      }
      image.dispose();
      picture.dispose();
      atlas.dispose();
    },
  );
}
