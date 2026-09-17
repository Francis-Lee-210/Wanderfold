import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';

void main() {
  final fixtureRoot = Directory('../../packages/contracts/fixtures/v1');
  Map<String, dynamic> starter() =>
      jsonDecode(File('${fixtureRoot.path}/starter.json').readAsStringSync())
          as Map<String, dynamic>;

  test('Dart accepts the shared V1 fixture with identical canonical bytes and SHA256', () {
    final fixture = starter();
    final document = LevelDocumentV1.parse(fixture['document']);
    expect(document.canonical, fixture['canonical']);
    expect(document.contentHash, fixture['sha256']);
    expect(document.terrain.length, 576);
    expect(document.spawn.x, 2);
    expect(document.goal.x, 29);
  });

  test('every shared invalid V1 document fails for the documented reason', () {
    final fixtures = jsonDecode(
      File('${fixtureRoot.path}/invalid.json').readAsStringSync(),
    ) as List;
    for (final fixture in fixtures) {
      expect(
        validateLevelV1(fixture['document']).map((issue) => issue.code),
        contains(fixture['code']),
        reason: fixture['name'] as String,
      );
      expect(
        () => LevelDocumentV1.parse(fixture['document']),
        throwsA(isA<LevelFormatException>()),
      );
    }
  });

  test('validated levels are detached and immutable', () {
    final source = starter()['document'] as Map;
    final document = LevelDocumentV1.parse(source);
    final hash = document.contentHash;
    (source['terrain'] as List)[0] = 'solid';
    (source['objects'] as List)[0]['x'] = 5;
    expect(document.contentHash, hash);
    expect(() => document.terrain.clear(), throwsUnsupportedError);
    expect(() => document.objects.clear(), throwsUnsupportedError);
  });

  test('JSON data, byte limits, unknown fields and integer-valued numbers are handled', () {
    final source = starter()['document'] as Map;
    source['schemaVersion'] = 1.0;
    source['objects'][0]['x'] = 2.0;
    expect(LevelDocumentV1.parse(source).contentHash, starter()['sha256']);
    source['extra'] = '纸' * 30000;
    expect(validateLevelV1(source).first.code, 'DOCUMENT_SIZE');
    for (final invalid in [
      double.nan,
      double.infinity,
      '\ud800',
      DateTime(2026),
    ]) {
      source['extra'] = invalid;
      expect(validateLevelV1(source).first.code, 'JSON_DATA');
    }
    source['extra'] = source;
    expect(validateLevelV1(source).first.code, 'JSON_DATA');
    source['extra'] = 1;
    expect(
      validateLevelV1(source).map((issue) => issue.code),
      contains('UNKNOWN_FIELD'),
    );
  });
}
