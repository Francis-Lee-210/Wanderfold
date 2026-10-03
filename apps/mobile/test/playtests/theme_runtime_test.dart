import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';
import 'package:journalocracy_mobile/public_play/protocol.dart';

Object? read(String path) => jsonDecode(
  File('../../packages/contracts/fixtures/$path.json').readAsStringSync(),
);

void main() {
  test('QR/PIN and fixed public grants support all explicit scenes with exact canonical identity', () {
    for (final entry in read('v2/theme-authoring') as List) {
      final document = entry['document'] as Map;
      final protocol = read('playtests/v2') as Map;
      final resolved = protocol['resolved'] as Map;
      final snapshot = resolved['snapshot'] as Map;
      snapshot.addAll(<String, dynamic>{
        'title': document['title'],
        'assetPackId': document['assetPackId'],
        'contentHash': entry['sha256'],
        'document': document,
      });
      final parsed = ResolvedPlaytest.parse(
        resolved,
        now: DateTime.parse(protocol['clock'] as String),
      );
      expect(parsed.snapshot.contentHash, entry['sha256']);
      expect(
        (parsed.snapshot.document as LevelDocumentV2).canonical,
        entry['canonical'],
      );
      final published = read('public-play/v2') as Map;
      final stage = published['stage'] as Map;
      stage['document'] = document;
      stage['version']['sources'] = [];
      (stage['version']['snapshot'] as Map).addAll(<String, dynamic>{
        'title': document['title'],
        'assetPackId': document['assetPackId'],
        'contentHash': entry['sha256'],
      });
      final publicStage = PublicStage.parse(stage);
      final grant = {
        ...stage,
        'resultGrant': published['grant']['resultGrant'],
      };
      final publicEntry = PublicPlayEntry.parse(
        grant,
        publicStage,
        now: DateTime.parse(published['clock'] as String),
      );
      expect(publicEntry.stage.version.contentHash, entry['sha256']);
      document['title'] = 'A later working draft';
      expect(
        (parsed.snapshot.document as LevelDocumentV2).title,
        isNot(document['title']),
      );
      expect(
        (publicEntry.stage.document as LevelDocumentV2).title,
        isNot(document['title']),
      );
      expect(
        () => ResolvedPlaytest.parse(
          resolved,
          now: DateTime.parse(protocol['clock'] as String),
        ),
        throwsA(isA<PlaytestFormatException>()),
      );
    }
  });

  test('theme runtime unions remain reviewed, and client overrides cannot widen them', () {
    expect(localPlaytestComponentsByPack['glowworm-gouache-v1']!.length, 15);
    expect(localPlaytestComponentsByPack['alpine-gouache-v1']!.length, 14);
    expect(localPlaytestComponentsByPack['round-door-gouache-v1']!.length, 11);
    expect(
      localPlaytestComponentsByPack['paper-theatre-v1'],
      contains(ComponentKind.regionStar),
    );
    for (final kinds in localPlaytestComponentsByPack.values) {
      expect(kinds, isNot(contains(ComponentKind.colourLens)));
      expect(kinds, isNot(contains(ComponentKind.shadowGate)));
    }
    final source =
        (read('v2/theme-authoring') as List).first['document'] as Map;
    (source['entities'] as List).add({
      'id': 'gate',
      'kind': 'gate',
      'definitionVersion': 1,
      'x': 12,
      'y': 8,
      'width': 1,
      'height': 3,
      'rotation': 0,
      'parameters': {'initiallyOpen': false},
      'binding': null,
      'activation': null,
      'track': [],
    });
    final level = LevelDocumentV2.parse(source);
    expect(
      () => validateLocalPlaytestRuntime(
        level,
        components: ComponentKind.values.toSet(),
      ),
      throwsA(isA<PlaytestFormatException>()),
    );
  });

  test(
    'unsupported background versions provide an explicit update instruction',
    () {
      final source = (read('v2/theme-authoring') as List).firstWhere(
        (row) => row['document']['themeId'] == 'alpine-rain',
      );
      final protocol = read('playtests/v2') as Map;
      final resolved = protocol['resolved'] as Map;
      resolved['snapshot']['document'] = source['document'];
      resolved['snapshot']['document']['alpineBackground'] =
          'mountain-modules-v2';
      expect(
        () => ResolvedPlaytest.parse(
          resolved,
          now: DateTime.parse(protocol['clock'] as String),
        ),
        throwsA(
          isA<PlaytestFormatException>().having(
            (error) => error.message,
            'message',
            contains('Update the app'),
          ),
        ),
      );
    },
  );
}
