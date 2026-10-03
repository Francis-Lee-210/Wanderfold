import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/levels/level_json.dart';

Map<String, dynamic> largeMap(int width, int height) {
  final fixture = jsonDecode(
    File('../../packages/contracts/fixtures/v2/catalogue.json')
        .readAsStringSync(),
  ) as Map;
  final map =
      jsonDecode(jsonEncode(fixture['document'])) as Map<String, dynamic>;
  map['dimensions'] = {'width': width, 'height': height, 'tileSize': 32};
  map['terrain'] = List.filled(width * height, 'empty');
  map['decorations'] = {
    'back': List.filled(width * height, 'none'),
    'front': List.filled(width * height, 'none'),
  };
  map['channels'] = [];
  map['links'] = [];
  map['entities'] = (map['entities'] as List)
      .where((entity) => ['playerSpawn', 'goal'].contains(entity['kind']))
      .indexed
      .map((pair) => {...pair.$2 as Map, 'x': pair.$1, 'y': 0})
      .toList();
  return map;
}

Map<String, dynamic> longRails() {
  final fixture = jsonDecode(
    File('../../packages/contracts/fixtures/v2/catalogue.json')
        .readAsStringSync(),
  ) as Map;
  final rail = (fixture['document']['entities'] as List).firstWhere(
    (entity) => entity['kind'] == 'railPlatform',
  ) as Map;
  final map = largeMap(1365, 12);
  map['channels'] = [
    {'id': 'tilt', 'source': 'tiltX', 'fallback': 'slider'},
  ];
  for (var i = 0; i < 254; i++) {
    final x = i * 5;
    (map['entities'] as List).add({
      ...rail,
      'id': 'rail-$i',
      'x': x,
      'y': 4,
      'binding': 'tilt',
      'activation': {'x': x, 'y': 7, 'width': 3, 'height': 2},
      'track': List.generate(8, (step) => {'x': step.isOdd ? 1362 : x, 'y': 4}),
    });
  }
  return map;
}

void main() {
  test(
    'round-door trusted limits are independent of the public cell budget',
    () {
      for (final height in [36, 48]) {
        final source = largeMap(512, height)
          ..['assetPackId'] = 'round-door-gouache-v1';
        expect(LevelDocumentV2.officialRoundDoorRegion(source).height, height);
        expect(
          () => LevelDocumentV2.parse(source),
          throwsA(isA<LevelFormatException>()),
        );
        expect(
          () => LevelDocumentV2.officialGlowwormRegion(source),
          throwsA(isA<LevelFormatException>()),
        );
        if (height == 36) {
          expect(
            utf8.encode(jsonEncode(source)).length,
            lessThan(ComponentCatalogue.standard.limit('bytes')),
          );
          expect(validateLevelV2(source).single.code, 'DIMENSIONS');
        }
        source['dimensions'] = {'width': 513, 'height': height, 'tileSize': 32};
        expect(
          () => LevelDocumentV2.officialRoundDoorRegion(source),
          throwsA(
            isA<LevelFormatException>().having(
              (error) => error.issues.single.message,
              'bounded dimensions',
              contains('512 × 48'),
            ),
          ),
        );
      }
    },
  );
  for (final (width, height) in [
    (512, 32),
    (1024, 16),
    (16, 1024),
    (1365, 12),
  ]) {
    test('accepts $width by $height and preserves canonical content', () {
      final source = largeMap(width, height),
          parsed = LevelDocumentV2.parse(source);
      expect(parsed.width, width);
      expect(parsed.height, height);
      expect(parsed.canonical, canonicalLevelJson(source));
    });
  }
  test(
    'rejects over-budget and malformed dimensions before dense validation',
    () {
      for (final (width, height) in [
        (565, 29),
        (512, 33),
        (1366, 12),
        (16, 1025),
        (16.5, 12),
        (9007199254740992, 12),
        (16, 0),
      ]) {
        final source = largeMap(16, 12);
        source['dimensions'] = {
          'width': width,
          'height': height,
          'tileSize': 32,
        };
        expect(
          validateLevelV2(source).any((issue) => issue.code == 'DIMENSIONS'),
          true,
        );
      }
      final source = largeMap(512, 32);
      source['terrain'] = (source['terrain'] as List).sublist(1);
      expect(
        validateLevelV2(source).any((issue) => issue.code == 'TILE_COUNT'),
        true,
      );
      source['extra'] = 'x' * ComponentCatalogue.standard.limit('bytes');
      expect(validateLevelV2(source).single.code, 'DOCUMENT_SIZE');
    },
  );
  test('validates 254 long tracks and bounds malformed diagnostics', () {
    final source = longRails();
    expect(validateLevelV2(source), isEmpty);
    (source['terrain'] as List)[4 * 1365 + 1300] = 'solid';
    final issues = validateLevelV2(source);
    expect(issues.any((issue) => issue.code == 'TERRAIN_OCCUPANCY'), true);
    expect(issues.length, ComponentCatalogue.standard.limit('issues'));
    expect(issues.last.code, 'ISSUE_LIMIT');
  });
  test(
    'guards invalid folding dimensions before constructing its swept rectangle',
    () {
      final source = largeMap(1365, 12);
      (source['entities'] as List).add({
        ...(longRails()['entities'] as List)[2] as Map,
        'id': 'bad-fold',
        'kind': 'foldingBridge',
        'x': 0,
        'y': 0,
        'width': 1365,
        'height': 12,
        'track': [],
      });
      final issues = validateLevelV2(source);
      expect(issues.any((issue) => issue.code == 'FOOTPRINT'), true);
      expect(
        issues.any(
          (issue) => ['SWEEP_BOUNDS', 'OCCUPANCY'].contains(issue.code),
        ),
        false,
      );
    },
  );
  test('preserves historical fixture hashes and the trusted official parser boundary', () {
    for (final name in [
      'catalogue',
      'folding-bridge',
      'compass-bridge',
      'travelling-mechanisms',
      'glowworm',
      'alpine',
    ]) {
      final fixture = jsonDecode(
        File('../../packages/contracts/fixtures/v2/$name.json')
            .readAsStringSync(),
      ) as Map;
      final parsed = LevelDocumentV2.parse(fixture['document']);
      expect(parsed.canonical, fixture['canonical']);
      expect(parsed.contentHash, fixture['sha256']);
    }
    for (final name in ['outside', 'entrance', 'depths', 'river']) {
      final region = jsonDecode(
        File('assets/levels/glowworm-$name.region.json').readAsStringSync(),
      );
      final parsed = LevelDocumentV2.officialGlowwormRegion(region);
      expect(parsed.officialRegion, true);
      expect(parsed.canonical, canonicalLevelJson(region));
    }
    final oversized = largeMap(512, 48)
      ..['assetPackId'] = 'glowworm-gouache-v1';
    expect(() => LevelDocumentV2.parse(oversized), throwsA(isA<Exception>()));
    expect(LevelDocumentV2.officialGlowwormRegion(oversized).width, 512);
    oversized['officialRegion'] = true;
    expect(() => LevelDocumentV2.parse(oversized), throwsA(isA<Exception>()));
    expect(
      () => LevelDocumentV2.officialGlowwormRegion(oversized),
      throwsA(isA<Exception>()),
    );
  });
}
