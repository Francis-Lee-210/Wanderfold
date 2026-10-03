import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

Map<String, dynamic> fixture(String name) =>
    jsonDecode(
          File(
            '../../packages/contracts/fixtures/v2/$name.json',
          ).readAsStringSync(),
        )
        as Map<String, dynamic>;

void main() {
  test(
    'wind field controls share TypeScript canonical identity and distinct ownership',
    () {
      final source = fixture('wind-controls');
      final level = LevelDocumentV2.parse(source['document']);
      expect(level.canonical, source['canonical']);
      expect(level.contentHash, source['sha256']);
      final winds = level.entities.where(
        (entity) => entity.kind == ComponentKind.windField,
      );
      expect(winds, hasLength(3));
      for (final wind in winds) {
        expect(wind.fieldWindControl, isTrue);
        expect(wind.movingMarkedShore, isFalse);
        expect(wind.activation, isNull);
      }
      expect(
        ComponentCatalogue
            .standard
            .components[ComponentKind.windField]!
            .data['version'],
        2,
      );
      expect(
        ComponentCatalogue
            .standard
            .components[ComponentKind.windField]!
            .supportedVersions,
        [1, 2],
      );
      expect(
        ComponentCatalogue
            .standard
            .components[ComponentKind.windField]!
            .sources
            .first,
        ChannelSource.tiltX,
      );
    },
  );

  test(
    'wind source and activation validation respects both definition versions',
    () {
      for (final version in [1, 2]) {
        for (final axis in ['horizontal', 'vertical']) {
          for (final source in ['tiltX', 'tiltY', 'audioLevel']) {
            final data = fixture('catalogue')['document'] as Map;
            final wind =
                (data['entities'] as List).singleWhere(
                      (entity) => entity['kind'] == 'windField',
                    )
                    as Map;
            wind['definitionVersion'] = version;
            wind['parameters']['axis'] = axis;
            wind['binding'] = 'ch-$source';
            if (version == 2) wind['activation'] = null;
            data['channels'] = (data['channels'] as List)
                .where(
                  (channel) => (data['entities'] as List).any(
                    (entity) => entity['binding'] == channel['id'],
                  ),
                )
                .toList();
            final allowed =
                source == 'audioLevel' ||
                source ==
                    (version == 2 && axis == 'horizontal' ? 'tiltX' : 'tiltY');
            final issues = validateLevelV2(data);
            expect(
              issues.any((issue) => issue.code == 'BINDING'),
              !allowed,
              reason: '$version $axis $source',
            );
            if (allowed) expect(issues, isEmpty);
          }
        }
        final data = fixture('catalogue')['document'] as Map;
        final wind =
            (data['entities'] as List).singleWhere(
                  (entity) => entity['kind'] == 'windField',
                )
                as Map;
        wind['definitionVersion'] = version;
        wind['binding'] = 'ch-audioLevel';
        wind['activation'] = version == 1
            ? null
            : {'x': 2, 'y': 2, 'width': 2, 'height': 2};
        expect(
          validateLevelV2(data).map((issue) => issue.code),
          contains('ACTIVATION'),
        );
        wind['definitionVersion'] = 3;
        expect(
          validateLevelV2(data).map((issue) => issue.code),
          contains('DEFINITION_VERSION'),
        );
      }
    },
  );

  test(
    'all historical shared wind fixtures retain canonical bytes and legacy controls',
    () {
      for (final name in [
        'catalogue',
        'folding-bridge',
        'compass-bridge',
        'travelling-mechanisms',
        'moving-shores',
        'alpine',
        'flame-vent',
      ]) {
        final source = fixture(name);
        final level = LevelDocumentV2.parse(source['document']);
        expect(level.canonical, source['canonical'], reason: name);
        expect(level.contentHash, source['sha256'], reason: name);
        final wind = level.entities.singleWhere(
          (entity) => entity.kind == ComponentKind.windField,
        );
        expect(wind.definitionVersion, 1);
        expect(wind.fieldWindControl, isFalse);
        expect(wind.activation, isNotNull);
        expect(
          level.channels
              .singleWhere((channel) => channel.id == wind.binding)
              .source,
          ChannelSource.tiltY,
        );
      }
    },
  );
}
