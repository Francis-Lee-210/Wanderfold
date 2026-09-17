import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';
import 'package:journalocracy_mobile/public_play/protocol.dart';

Map<String, dynamic> _json(String path) =>
    jsonDecode(File(path).readAsStringSync()) as Map<String, dynamic>;

LevelDocumentV2 _document(String map, String kind, int version) {
  final data = _json('assets/levels/$map.v2.json');
  for (final entity in data['entities'] as List) {
    if (entity['kind'] == kind) entity['definitionVersion'] = version;
  }
  return LevelDocumentV2.parse(data);
}

void main() {
  for (final (map, kind) in [
    ('north-garden', 'compassBridge'),
    ('prism-observatory', 'prismBridge'),
  ]) {
    for (final version in [1, 2]) {
      test(
        '$map v$version opens as an immutable playtest and public stage',
        () {
          final document = _document(map, kind, version);
          final playtest = _json(
            '../../packages/contracts/fixtures/playtests/v2.json',
          );
          final resolved = playtest['resolved'] as Map<String, dynamic>;
          final snapshot = resolved['snapshot'] as Map<String, dynamic>;
          snapshot.addAll({
            'title': document.title,
            'schemaVersion': 2,
            'rulesVersion': document.rulesVersion,
            'assetPackId': document.assetPackId,
            'contentHash': document.contentHash,
            'document': document.toJson(),
          });
          final opened = ResolvedPlaytest.parse(
            resolved,
            now: DateTime.parse(playtest['clock'] as String),
          );
          expect(
            (opened.snapshot.document as LevelDocumentV2).canonical,
            document.canonical,
          );

          final public = _json(
            '../../packages/contracts/fixtures/public-play/v2.json',
          );
          final stage = public['stage'] as Map<String, dynamic>;
          stage['document'] = document.toJson();
          final published = stage['version'] as Map<String, dynamic>;
          published['sources'] =
              document.channels.map((c) => c.source.name).toSet().toList()
                ..sort();
          (published['snapshot'] as Map<String, dynamic>).addAll({
            'title': document.title,
            'schemaVersion': 2,
            'rulesVersion': document.rulesVersion,
            'assetPackId': document.assetPackId,
            'contentHash': document.contentHash,
          });
          expect(
            (PublicStage.parse(stage).document as LevelDocumentV2).canonical,
            document.canonical,
          );

          snapshot['contentHash'] = '0' * 64;
          expect(
            () => ResolvedPlaytest.parse(
              resolved,
              now: DateTime.parse(playtest['clock'] as String),
            ),
            throwsA(isA<PlaytestFormatException>()),
          );
        },
      );
    }
  }
}
