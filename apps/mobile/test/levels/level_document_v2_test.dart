import 'package:journalocracy_mobile/gameplay/alpine/alpine_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_mechanics.dart';

import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/level_json.dart';

Object? fixture(String name) => jsonDecode(
  File('../../packages/contracts/fixtures/v2/$name.json').readAsStringSync(),
);
Map<String, dynamic> document() =>
    (fixture('catalogue') as Map)['document'] as Map<String, dynamic>;
void main() {
  test(
    'automatic moving shores share canonical bytes and reject authored areas',
    () {
      final fixtureValue = fixture('moving-shores') as Map;
      final level = LevelDocumentV2.parse(fixtureValue['document']);
      expect(level.canonical, fixtureValue['canonical']);
      expect(level.contentHash, fixtureValue['sha256']);
      final moving = level.entities
          .where((entity) => entity.movingMarkedShore)
          .toList();
      expect(moving, hasLength(4));
      expect(moving.every((entity) => entity.activation == null), isTrue);
      for (final original in moving) {
        final data = (fixture('moving-shores') as Map)['document'] as Map;
        final entity = (data['entities'] as List).singleWhere(
          (entity) => entity['id'] == original.id,
        ) as Map;
        entity['activation'] = {
          'x': original.x,
          'y': original.y - 2,
          'width': original.width,
          'height': 2,
        };
        expect(
          validateLevelV2(data).map((issue) => issue.code),
          contains('ACTIVATION'),
        );
        entity['definitionVersion'] = 1;
        expect(validateLevelV2(data), isEmpty);
        entity['activation'] = null;
        expect(
          validateLevelV2(data).map((issue) => issue.code),
          contains('ACTIVATION'),
        );
      }
    },
  );

  test('alpine fixture matches canonical TypeScript identity and theme', () {
    final source = fixture('alpine') as Map;
    final level = LevelDocumentV2.parse(source['document']);
    expect(level.canonical, source['canonical']);
    expect(level.contentHash, source['sha256']);
    expect(
      level.entities.map((e) => e.kind).toSet().containsAll(alpineKinds),
      true,
    );
    expect(level.themeId, 'alpine-snow');
  });
  test('glowworm additive fixture matches TypeScript bytes and hash', () {
    final source = fixture('glowworm') as Map;
    final level = LevelDocumentV2.parse(source['document']);
    expect(level.canonical, source['canonical']);
    expect(level.contentHash, source['sha256']);
    expect(
      level.entities.map((e) => e.kind).toSet().containsAll(cavernKinds),
      true,
    );
  });
  test('shared full catalogue has exactly the TypeScript canonical bytes/hash and enum metadata', () {
    final source = fixture('catalogue') as Map;
    final level = LevelDocumentV2.parse(source['document']);
    expect(level.canonical, source['canonical']);
    expect(level.contentHash, source['sha256']);
    expect(
      level.entities.map((entity) => entity.kind).toSet(),
      ComponentKind.values
          .where(
            (kind) =>
                !cavernKinds.contains(kind) &&
                !alpineKinds.contains(kind) &&
                kind != ComponentKind.flameVent &&
                kind != ComponentKind.foldingBridge &&
                kind != ComponentKind.compassBridge &&
                kind != ComponentKind.ferryPlatform &&
                kind != ComponentKind.tiltElevator &&
                kind != ComponentKind.prismBridge,
          )
          .toSet(),
    );
    expect(
      ComponentCatalogue.standard.components.keys.toSet(),
      ComponentKind.values.toSet(),
    );
    expect(
      ComponentCatalogue.standard.channels.keys.toSet(),
      ChannelSource.values.toSet(),
    );
    for (final vector in fixture('canonical') as List) {
      expect(canonicalLevelJson(vector['value']), vector['canonical']);
    }
    expect(
      canonicalLevelJson({'value': 1.0, 'zero': -0.0}),
      '{"value":1,"zero":0}',
    );
  });
  test('new travelling prefabs preserve canonical identity and share rejection codes', () {
    final source = fixture('travelling-mechanisms') as Map;
    final level = LevelDocumentV2.parse(source['document']);
    expect(level.canonical, source['canonical']);
    expect(level.contentHash, source['sha256']);
    for (final kind in [
      ComponentKind.ferryPlatform,
      ComponentKind.tiltElevator,
      ComponentKind.prismBridge,
    ]) {
      expect(level.entities.any((entity) => entity.kind == kind), true);
    }
    for (final example in fixture('travelling-invalid') as List) {
      final candidate =
          (fixture('travelling-mechanisms') as Map)['document'] as Map;
      (candidate['entities'] as List)[example['index'] as int] =
          example['valid'];
      expect(
        validateLevelV2(candidate),
        isEmpty,
        reason: example['name'] as String,
      );
      (candidate['entities'] as List)[example['index'] as int] =
          example['invalid'];
      expect(
        validateLevelV2(candidate).map((issue) => issue.code),
        contains(example['code']),
        reason: example['name'] as String,
      );
    }
  });
  test(
    'both monotonic vehicle directions and legacy return tracks remain valid',
    () {
      for (final kind in [
        'ferryPlatform',
        'tiltElevator',
        'railPlatform',
        'pressureLift',
      ]) {
        final candidate =
            (fixture('travelling-mechanisms') as Map)['document'] as Map;
        final entity = (candidate['entities'] as List).singleWhere(
          (item) => item['kind'] == kind,
        ) as Map;
        final axis = kind == 'ferryPlatform' || kind == 'railPlatform'
            ? 'x'
            : 'y';
        if (kind == 'railPlatform' || kind == 'pressureLift') {
          (entity['track'] as List).add(
            Map.of((entity['track'] as List).first as Map),
          );
          expect(validateLevelV2(candidate), isEmpty, reason: kind);
        } else {
          for (final direction in [-1, 1]) {
            entity['track'] = [0, 2, 4]
                .map(
                  (distance) => {
                    'x': entity['x'],
                    'y': entity['y'],
                    axis: (entity[axis] as int) + direction * distance,
                  },
                )
                .toList();
            expect(
              validateLevelV2(candidate),
              isEmpty,
              reason: '$kind $direction',
            );
          }
        }
      }
    },
  );
  test('every component valid/invalid fixture and shared mutation agrees with TypeScript rejection codes', () {
    for (final example in fixture('components') as List) {
      final valid =
          (alpineKinds.any((k) => k.name == example['valid']['kind'])
                  ? (fixture('alpine') as Map)['document']
                  : example['valid']['kind'] == 'flameVent'
                  ? (fixture('flame-vent') as Map)['document']
                  : document())
              as Map<String, dynamic>;
      (valid['entities'] as List)[example['index'] as int] = example['valid'];
      expect(
        validateLevelV2(valid),
        isEmpty,
        reason: example['kind'] as String,
      );
      (valid['entities'] as List)[example['index'] as int] = example['invalid'];
      expect(
        validateLevelV2(valid).map((issue) => issue.code),
        contains(example['code']),
        reason: example['kind'] as String,
      );
    }
    for (final example in fixture('invalid') as List) {
      final value = document();
      final path = example['path'] as List;
      dynamic parent = value;
      for (final key in path.take(path.length - 1)) {
        parent = parent[key];
      }
      parent[path.last] = example['value'];
      expect(
        validateLevelV2(value).map((issue) => issue.code),
        contains(example['code']),
        reason: example['name'] as String,
      );
      expect(
        () => LevelDocumentV2.parse(value),
        throwsA(isA<LevelFormatException>()),
      );
    }
  });
  test('the actual browser-authored export retains its identity, geometry and parameters', () {
    final source = jsonDecode(
      File('../../docs/evidence/2026-09-08-editor/authored-map.v2.json')
          .readAsStringSync(),
    );
    final level = LevelDocumentV2.parse(source);
    expect(
      level.contentHash,
      '552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645',
    );
    final rail = level.entities.singleWhere(
      (entity) => entity.kind == ComponentKind.railPlatform,
    );
    expect(
      [rail.x, rail.y, rail.width, rail.height, rail.integer('speed')],
      [14, 8, 3, 1, 128],
    );
    expect(rail.track.map((point) => point.x), [14, 20]);
    expect(rail.activation!.x, 12);
  });
  test('parsed nested data is detached, immutable and normalizes integer-valued doubles', () {
    final source = document();
    source['schemaVersion'] = 2.0;
    source['entities'][0]['x'] = 2.0;
    final level = LevelDocumentV2.parse(source);
    final hash = level.contentHash;
    source['title'] = 'changed';
    source['entities'][8]['parameters']['speed'] = 100;
    expect(level.contentHash, hash);
    expect(() => level.toJson()['title'] = 'mutated', throwsUnsupportedError);
    expect(() => level.entities.clear(), throwsUnsupportedError);
    expect(
      () => level.entities[8].parameters['speed'] = 0,
      throwsUnsupportedError,
    );
    expect(() => level.entities[8].track.clear(), throwsUnsupportedError);
    expect(
      () =>
          ComponentCatalogue
                  .standard
                  .components[ComponentKind.gate]!
                  .data['label'] =
              'changed',
      throwsUnsupportedError,
    );
  });
  test('draft prerequisites are separate and signal order follows dependencies after reordering entities', () {
    final source = document();
    final entities = source['entities'] as List;
    source['entities'] = entities.reversed.toList();
    final level = LevelDocumentV2.parse(source);
    final order = level.signalOrder.map((entity) => entity.id).toList();
    for (final link in level.links) {
      expect(order.indexOf(link.from), lessThan(order.indexOf(link.to)));
    }
    expect(
      order,
      LevelDocumentV2.parse(document()).signalOrder
          .map((entity) => entity.id)
          .toList(),
    );
    source['entities'] = [];
    source['links'] = [];
    source['title'] = '';
    expect(validateLevelV2(source, playable: false), isEmpty);
    expect(
      validateLevelV2(source).map((issue) => issue.code),
      containsAll(['TITLE', 'SPAWN_COUNT', 'GOAL_COUNT', 'UNUSED_CHANNEL']),
    );
  });
  test('unknown or malformed data, cycles, ranges, oversized JSON and non-JSON values fail safely', () {
    for (final invalid in [
      null,
      false,
      'entity',
      7,
      [],
      {'id': []},
      {'kind': {}},
      {'id': 'bad', 'kind': 'gate', 'parameters': []},
    ]) {
      final source = document();
      source['entities'][8] = invalid;
      expect(validateLevelV2(source), isNotEmpty);
    }
    final source = document();
    source['extra'] = '纸' * 180000;
    expect(validateLevelV2(source).first.code, 'DOCUMENT_SIZE');
    for (final invalid in [
      double.nan,
      double.infinity,
      '\ud800',
      DateTime(2026),
    ]) {
      source['extra'] = invalid;
      expect(validateLevelV2(source).first.code, 'JSON_DATA');
    }
    source['extra'] = source;
    expect(validateLevelV2(source).first.code, 'JSON_DATA');
    source.remove('extra');
    source['links'] = [
      {
        'id': 'a',
        'from': 'component-prismWheel',
        'output': 'active',
        'to': 'component-compassBeacon',
        'input': 'enabled',
      },
      {
        'id': 'b',
        'from': 'component-compassBeacon',
        'output': 'active',
        'to': 'component-prismWheel',
        'input': 'enabled',
      },
    ];
    expect(
      validateLevelV2(source).map((issue) => issue.code),
      contains('SIGNAL_CYCLE'),
    );
    source['links'] = List.generate(
      9,
      (i) => {
        'id': 'link$i',
        'from': 'component-prismWheel',
        'output': 'active',
        'to': 'component-gate',
        'input': 'open',
      },
    );
    expect(
      validateLevelV2(source).map((issue) => issue.code),
      containsAll(['FAN_IN', 'FAN_OUT']),
    );
  });
}
