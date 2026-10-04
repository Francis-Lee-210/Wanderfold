import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';

Map<String, dynamic> movingMap(String kind, String pack, int version) {
  final fixture = jsonDecode(
    File('../../packages/contracts/fixtures/v2/moving-shores.json')
        .readAsStringSync(),
  ) as Map<String, dynamic>;
  final document = fixture['document'] as Map<String, dynamic>;
  document['assetPackId'] = pack;
  document.remove('themeId');
  final entities = (document['entities'] as List)
      .where((entity) => ['playerSpawn', 'goal', kind].contains(entity['kind']))
      .toList();
  document['entities'] = entities;
  final moving = entities.firstWhere((entity) => entity['kind'] == kind) as Map;
  moving['definitionVersion'] = version;
  moving['activation'] = version == 2
      ? null
      : {
          'x': moving['x'],
          'y': (moving['y'] as int) - 1,
          'width': moving['width'],
          'height': 1,
        };
  document['channels'] = (document['channels'] as List)
      .where(
        (channel) =>
            entities.any((entity) => entity['binding'] == channel['id']),
      )
      .toList();
  document['links'] = [];
  return document;
}

void main() {
  test('moving platform v2 is accepted only in the reviewed theme union', () {
    for (final (kind, pack) in [
      ('railPlatform', 'paper-theatre-v1'),
      ('railPlatform', 'glowworm-gouache-v1'),
      ('railPlatform', 'alpine-gouache-v1'),
      ('railPlatform', 'round-door-gouache-v1'),
      ('pressureLift', 'paper-theatre-v1'),
      ('ferryPlatform', 'paper-theatre-v1'),
      ('ferryPlatform', 'glowworm-gouache-v1'),
      ('ferryPlatform', 'alpine-gouache-v1'),
      ('ferryPlatform', 'round-door-gouache-v1'),
      ('tiltElevator', 'round-door-gouache-v1'),
      ('tiltElevator', 'glowworm-gouache-v1'),
      ('tiltElevator', 'alpine-gouache-v1'),
      ('tiltElevator', 'paper-theatre-v1'),
    ]) {
      for (final version in [1, 2]) {
        final source = movingMap(kind, pack, version);
        final level = LevelDocumentV2.parse(source);
        final identity = level.canonical;
        expect(() => validateLocalPlaytestRuntime(level), returnsNormally);
        expect(level.canonical, identity);
        source['assetPackId'] = 'glowworm-gouache-v1';
        expect(
          () => validateLocalPlaytestRuntime(LevelDocumentV2.parse(source)),
          kind == 'railPlatform' ||
                  kind == 'tiltElevator' ||
                  kind == 'ferryPlatform'
              ? returnsNormally
              : throwsA(isA<PlaytestFormatException>()),
        );
      }
    }
    final ferry = LevelDocumentV2.parse(
      movingMap('ferryPlatform', 'paper-theatre-v1', 2),
    );
    expect(
      () => validateLocalPlaytestRuntime(
        ferry,
        components: localPlaytestComponents.difference({
          ComponentKind.ferryPlatform,
        }),
      ),
      throwsA(
        isA<PlaytestFormatException>().having(
          (e) => e.message,
          'message',
          contains('Update the app'),
        ),
      ),
    );
  });
}
