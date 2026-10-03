import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/alpine_background.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

Object? fixture(String name) => jsonDecode(
  File('../../packages/contracts/fixtures/v2/$name.json').readAsStringSync(),
);

void main() {
  test(
    'new scenes and background preserve TypeScript canonical bytes and hash',
    () {
      for (final entry in fixture('theme-authoring') as List) {
        final level = LevelDocumentV2.parse(entry['document']);
        expect(level.canonical, entry['canonical']);
        expect(level.contentHash, entry['sha256']);
        expect(level.themeId, entry['document']['themeId']);
        expect(level.alpineBackground, entry['document']['alpineBackground']);
      }
      for (final name in ['catalogue', 'alpine', 'glowworm']) {
        final source = fixture(name) as Map;
        final old = LevelDocumentV2.parse(source['document']);
        expect(old.toJson().containsKey('alpineBackground'), false);
        expect(old.canonical, source['canonical']);
        expect(old.contentHash, source['sha256']);
      }
    },
  );

  test(
    'modules validate only with matching theme, version and bounded dimensions',
    () {
      Map document(int width, int height) {
        final source = (fixture('theme-authoring') as List).firstWhere(
          (entry) => entry['document']['themeId'] == 'alpine-rain',
        );
        final value = source['document'] as Map;
        value['dimensions'] = {
          'width': width,
          'height': height,
          'tileSize': 32,
        };
        value['terrain'] = List.filled(width * height, 'empty');
        value['decorations'] = {
          'back': List.filled(width * height, 'none'),
          'front': List.filled(width * height, 'none'),
        };
        for (final entity in value['entities'] as List) {
          if (entity['y'] >= height - 1) entity['y'] = height - 2;
        }
        return value;
      }

      for (final height in [12, 17, 31, 64, 65, 512]) {
        expect(validateLevelV2(document(32, height)), isEmpty);
      }
      final missingTheme = document(32, 64)..remove('themeId');
      for (final value in [
        document(31, 64),
        document(33, 64),
        document(32, 11),
        document(32, 513),
        missingTheme,
        document(32, 64)..['alpineBackground'] = null,
        document(32, 64)..['alpineBackground'] = 'mountain-modules-v2',
        document(32, 64)
          ..['assetPackId'] = 'glowworm-gouache-v1'
          ..['themeId'] = 'glowworm-cave',
      ]) {
        expect(
          validateLevelV2(value).map((issue) => issue.code),
          contains('ALPINE_BACKGROUND'),
        );
      }
    },
  );

  test('Dart module positions equal shared TypeScript golden vectors', () {
    for (final vector in fixture('alpine-modules') as List) {
      expect(
        alpineModuleLayout(vector['height'] as int)
            .map(
              (module) => {
                'role': module.role.name,
                'y': module.y,
                'height': module.height,
              },
            )
            .toList(),
        vector['placements'],
      );
    }
    for (var height = 12; height <= 512; height++) {
      var y = 0;
      final layout = alpineModuleLayout(height);
      for (final module in layout) {
        expect(module.y, y);
        y += module.height;
      }
      expect(y, height);
      expect(layout.last.role, AlpineModuleRole.bottom);
    }
    expect(() => alpineModuleLayout(11), throwsRangeError);
    expect(() => alpineModuleLayout(513), throwsRangeError);
    expect(alpineBackgroundVersion, 'mountain-modules-v1');
  });
}
