import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';

void main() {
  test(
    'wind versions keep their identity and remain closed to other theme packs',
    () {
      for (final name in ['catalogue', 'wind-controls']) {
        final fixture = jsonDecode(
          File('../../packages/contracts/fixtures/v2/$name.json')
              .readAsStringSync(),
        ) as Map<String, dynamic>;
        final source = fixture['document'] as Map<String, dynamic>;
        final entities = (source['entities'] as List)
            .where(
              (entity) =>
                  ['playerSpawn', 'goal', 'windField'].contains(entity['kind']),
            )
            .toList();
        source['entities'] = entities;
        source['channels'] = (source['channels'] as List)
            .where(
              (channel) =>
                  entities.any((entity) => entity['binding'] == channel['id']),
            )
            .toList();
        source['links'] = [];
        final level = LevelDocumentV2.parse(source);
        final identity = level.canonical;
        expect(() => validateLocalPlaytestRuntime(level), returnsNormally);
        expect(level.canonical, identity);
        for (final pack in [
          'glowworm-gouache-v1',
          'alpine-gouache-v1',
          'round-door-gouache-v1',
        ]) {
          source['assetPackId'] = pack;
          expect(
            () => validateLocalPlaytestRuntime(LevelDocumentV2.parse(source)),
            throwsA(isA<PlaytestFormatException>()),
          );
        }
      }
    },
  );
}
