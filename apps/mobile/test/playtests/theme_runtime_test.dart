import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';
import 'package:journalocracy_mobile/public_play/protocol.dart';

import '../support/v2_room.dart';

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
    expect(localPlaytestComponentsByPack['glowworm-gouache-v1']!.length, 28);
    expect(localPlaytestComponentsByPack['alpine-gouache-v1']!.length, 29);
    expect(localPlaytestComponentsByPack['round-door-gouache-v1']!.length, 23);
    expect(
      localPlaytestComponentsByPack['paper-theatre-v1'],
      contains(ComponentKind.regionStar),
    );
    for (final kinds in localPlaytestComponentsByPack.values) {
      expect(
        kinds,
        containsAll([
          ComponentKind.flameVent,
          ComponentKind.slideZone,
          ComponentKind.compassBridge,
          ComponentKind.fallZone,
          ComponentKind.tiltElevator,
          ComponentKind.ferryPlatform,
          ComponentKind.spikeUp,
          ComponentKind.spikeDown,
          ComponentKind.spikeLeft,
          ComponentKind.spikeRight,
        ]),
      );
      expect(kinds, isNot(contains(ComponentKind.colourLens)));
      expect(kinds, isNot(contains(ComponentKind.shadowGate)));
    }
    final room = V2Room()..add(ComponentKind.regionStar, 'region', 12, 8);
    room.data['assetPackId'] = 'glowworm-gouache-v1';
    room.data['themeId'] = 'glowworm-outdoor';
    final level = room.level;
    expect(
      () => validateLocalPlaytestRuntime(
        level,
        components: ComponentKind.values.toSet(),
      ),
      throwsA(isA<PlaytestFormatException>()),
    );
  });

  test('ferry V1/V2 enter QR and fixed public play in Paper and every gouache scene without changing identity', () {
    final themes = <String?, String>{
      null: 'paper-theatre-v1',
      'glowworm-outdoor': 'glowworm-gouache-v1',
      'glowworm-cave': 'glowworm-gouache-v1',
      'alpine-rain': 'alpine-gouache-v1',
      'alpine-snow': 'alpine-gouache-v1',
      'alpine-storm': 'alpine-gouache-v1',
      'alpine-cliff': 'alpine-gouache-v1',
      'round-door-pastoral': 'round-door-gouache-v1',
      'round-door-volcanic': 'round-door-gouache-v1',
    };
    for (final theme in themes.entries) {
      for (final version in [1, 2]) {
        final room = V2Room()..add(ComponentKind.ferryPlatform, 'boat', 3, 13);
        room.data['assetPackId'] = theme.value;
        if (theme.key != null) room.data['themeId'] = theme.key;
        room.entity('boat')['definitionVersion'] = version;
        room.entity('boat')['activation'] = version == 2
            ? null
            : {'x': 3, 'y': 10, 'width': 3, 'height': 3};
        final level = room.level;
        final protocol = read('playtests/v2') as Map;
        final resolved = protocol['resolved'] as Map;
        (resolved['snapshot'] as Map).addAll(<String, dynamic>{
          'title': level.title,
          'assetPackId': theme.value,
          'contentHash': level.contentHash,
          'document': room.data,
        });
        final opened = ResolvedPlaytest.parse(
          resolved,
          now: DateTime.parse(protocol['clock'] as String),
        );
        expect(
          (opened.snapshot.document as LevelDocumentV2).canonical,
          level.canonical,
        );
        final publicFixture = read('public-play/v2') as Map;
        final stage = publicFixture['stage'] as Map;
        stage['document'] = room.data;
        stage['version']['sources'] = ['tiltX'];
        (stage['version']['snapshot'] as Map).addAll(<String, dynamic>{
          'title': level.title,
          'assetPackId': theme.value,
          'contentHash': level.contentHash,
        });
        final publicStage = PublicStage.parse(stage);
        final grant = PublicPlayEntry.parse(
          {...stage, 'resultGrant': publicFixture['grant']['resultGrant']},
          publicStage,
          now: DateTime.parse(publicFixture['clock'] as String),
        );
        expect(
          (grant.stage.document as LevelDocumentV2).canonical,
          level.canonical,
        );
        final older = localPlaytestComponentsByPack[theme.value]!.difference({
          ComponentKind.ferryPlatform,
        });
        for (final parse in [
          () => ResolvedPlaytest.parse(
            resolved,
            now: DateTime.parse(protocol['clock'] as String),
            components: older,
          ),
          () => PublicStage.parse(stage, components: older),
        ]) {
          expect(
            parse,
            throwsA(
              isA<PlaytestFormatException>().having(
                (e) => e.message,
                'message',
                contains('Update the app'),
              ),
            ),
          );
        }
        resolved['snapshot']['contentHash'] = '0' * 64;
        expect(
          () => ResolvedPlaytest.parse(
            resolved,
            now: DateTime.parse(protocol['clock'] as String),
          ),
          throwsA(isA<PlaytestFormatException>()),
        );
      }
    }
  });

  test('all six shared mechanisms retain exact QR and fixed public snapshot identity in eight scenes', () {
    for (final entry in read('v2/theme-shared-mechanisms') as List) {
      final document = entry['document'] as Map;
      final level = LevelDocumentV2.parse(document);
      expect(level.contentHash, entry['sha256']);
      expect(level.canonical, entry['canonical']);
      expect(() => validateLocalPlaytestRuntime(level), returnsNormally);
      final protocol = read('playtests/v2') as Map;
      final resolved = protocol['resolved'] as Map;
      (resolved['snapshot'] as Map).addAll(<String, dynamic>{
        'title': document['title'],
        'assetPackId': document['assetPackId'],
        'contentHash': entry['sha256'],
        'document': document,
      });
      final opened = ResolvedPlaytest.parse(
        resolved,
        now: DateTime.parse(protocol['clock'] as String),
      );
      expect(
        (opened.snapshot.document as LevelDocumentV2).canonical,
        level.canonical,
      );
      final publicFixture = read('public-play/v2') as Map;
      final stage = publicFixture['stage'] as Map;
      stage['document'] = document;
      stage['version']['sources'] =
          level.channels.map((channel) => channel.source.name).toSet().toList()
            ..sort();
      (stage['version']['snapshot'] as Map).addAll(<String, dynamic>{
        'title': document['title'],
        'assetPackId': document['assetPackId'],
        'contentHash': entry['sha256'],
      });
      final publicStage = PublicStage.parse(stage);
      final grant = PublicPlayEntry.parse(
        {...stage, 'resultGrant': publicFixture['grant']['resultGrant']},
        publicStage,
        now: DateTime.parse(publicFixture['clock'] as String),
      );
      expect(
        (grant.stage.document as LevelDocumentV2).canonical,
        level.canonical,
      );
      expect(
        () => validateLocalPlaytestRuntime(
          level,
          components: localPlaytestComponentsByPack[level.assetPackId]!
              .difference({ComponentKind.windField}),
        ),
        throwsA(isA<PlaytestFormatException>()),
      );
      // Model the reviewed capability set shipped before this extension. Older
      // clients fail closed instead of opening a partially painted snapshot.
      expect(
        () => validateLocalPlaytestRuntime(
          level,
          components: localPlaytestComponentsByPack[level.assetPackId]!
              .difference({ComponentKind.resonanceSwitch}),
        ),
        throwsA(
          isA<PlaytestFormatException>().having(
            (error) => error.message,
            'message',
            contains('Update the app'),
          ),
        ),
      );
      resolved['snapshot']['contentHash'] = '0' * 64;
      expect(
        () => ResolvedPlaytest.parse(
          resolved,
          now: DateTime.parse(protocol['clock'] as String),
        ),
        throwsA(isA<PlaytestFormatException>()),
      );
      stage['version']['sources'] = [];
      expect(
        () => PublicStage.parse(stage),
        throwsA(isA<PlaytestFormatException>()),
      );
    }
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
