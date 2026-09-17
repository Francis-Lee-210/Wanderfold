import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';

Map<String, dynamic> fixture([int version = 2]) => jsonDecode(
  File('../../packages/contracts/fixtures/playtests/v$version.json')
      .readAsStringSync(),
) as Map<String, dynamic>;
void main() {
  test(
    'shared V1/V2 envelopes and report canonical bytes match TypeScript',
    () {
      for (final version in [1, 2]) {
        final source = fixture(version);
        final value = ResolvedPlaytest.parse(
          source['resolved'],
          now: DateTime.parse(source['clock'] as String),
        );
        expect(value.snapshot.revision, 2);
        expect(
          value.snapshot.document,
          version == 1 ? isA<LevelDocumentV1>() : isA<LevelDocumentV2>(),
        );
        expect(
          PlaytestReport.parse(source['report']).canonical,
          source['reportCanonical'],
        );
      }
    },
  );
  test(
    'PINs retain leading zeros and links cannot choose a network destination',
    () {
      final token = 'A' * 43;
      final link = 'swaybound://play/session?token=$token';
      expect(parsePlaytestCredential(' 001234 '), {'pin': '001234'});
      expect(parsePlaytestCredential(link), {'token': token});
      for (final invalid in [
        '12345',
        '1234567',
        'https://evil.test/?token=$token',
        '$link&token=$token',
        '$link&api=http://evil.test',
        '$link#fragment',
        'swaybound://user@play/session?token=$token',
        'swaybound://play:3000/session?token=$token',
        '{}',
      ]) {
        expect(
          () => parsePlaytestCredential(invalid),
          throwsA(isA<PlaytestFormatException>()),
        );
      }
      for (var index = 0; index < 30; index++) {
        expect(playtestId(newCompletionId()), isNotEmpty);
      }
    },
  );
  test('download rejects mismatch, unsupported art/components, expiry and unknown fields before execution', () {
    final now = DateTime.parse(fixture()['clock'] as String);
    for (final mutate in <void Function(Map<String, dynamic>)>[
      (row) => row['snapshot']['contentHash'] = '0' * 64,
      (row) => row['snapshot']['title'] = 'Wrong title',
      (row) => row['snapshot']['rulesVersion'] = 'legacy-1',
      (row) => row['snapshot']['schemaVersion'] = '2',
      (row) => row['snapshot']['assetPackId'] = 'pixel-ruins-v1',
      (row) => row['resultGrant']['expiresAt'] = '2026-09-10T00:00:00.000Z',
      (row) => row['resultGrant']['token'] = 'short',
      (row) => row['expiresAt'] = now.toIso8601String(),
      (row) => row['snapshot']['createdAt'] = '2026-02-31T00:00:00.000Z',
      (row) => row['privateMedia'] = 'raw',
    ]) {
      final row = fixture()['resolved'] as Map<String, dynamic>;
      mutate(row);
      expect(
        () => ResolvedPlaytest.parse(row, now: now),
        throwsA(isA<PlaytestFormatException>()),
      );
    }
    expect(
      () => ResolvedPlaytest.parse(
        fixture()['resolved'],
        now: now,
        components: {},
      ),
      throwsA(isA<PlaytestFormatException>()),
    );
  });
  test('reports are immutable, bounded, and reject missing, duplicate or invented input provenance', () {
    final value = PlaytestReport.parse(fixture()['report']);
    expect(() => value.json['attempts'] = 9, throwsUnsupportedError);
    expect(
      PlaytestReport.parse({
        ...value.json,
        'inputUsage': {'movement': [], 'world': []},
      }).json['inputUsage'],
      {'movement': [], 'world': []},
    );
    for (final change in <Map<String, Object?>>[
      {'durationMs': 0},
      {'attempts': 1.5},
      {'attempts': 100001},
      {'durationMs': 86400001},
      {'rawAudio': 'media'},
      {
        'inputUsage': {
          'movement': ['touch', 'touch'],
          'world': [],
        },
      },
      {
        'inputUsage': {
          'movement': ['touch'],
          'world': [
            {
              'source': 'gps',
              'origins': ['native'],
            },
          ],
        },
      },
      {
        'inputUsage': {
          'movement': ['touch'],
          'world': [
            {
              'source': 'tiltX',
              'origins': ['native', 'native'],
            },
          ],
        },
      },
    ]) {
      expect(
        () => PlaytestReport.parse({...value.json, ...change}),
        throwsA(isA<PlaytestFormatException>()),
      );
    }
  });
  test('API correlates exact result acknowledgements and rejects mismatches or lost access', () async {
    final source = fixture();
    final envelope = ResolvedPlaytest.parse(
      source['resolved'],
      now: DateTime.parse(source['clock'] as String),
    );
    final report = PlaytestReport.parse(source['report']);
    final transport = FakeTransport();
    final api = PlaytestApi(
      transport,
      clock: () => DateTime.parse(source['clock'] as String),
    );
    transport.reply = JsonReply(200, source['resolved']);
    expect((await api.resolve('001234')).sessionId, envelope.sessionId);
    expect(transport.body, {'pin': '001234'});
    final result = {
      'id': newCompletionId(),
      'sessionId': envelope.sessionId,
      'clientClaimed': true,
      'receivedAt': '2026-09-08T01:01:00.000Z',
      ...report.json,
    };
    transport.reply = JsonReply(201, {'created': true, 'result': result});
    expect(
      (await api.report(envelope.sessionId, envelope.grantToken, report)).id,
      result['id'],
    );
    expect(transport.bearer, envelope.grantToken);
    transport.reply = JsonReply(200, {
      'created': false,
      'result': {...result, 'attempts': 99},
    });
    await expectLater(
      api.report(envelope.sessionId, envelope.grantToken, report),
      throwsA(isA<PlaytestFormatException>()),
    );
    transport.reply = const JsonReply(404, {'code': 'PLAYTEST_UNAVAILABLE'});
    await expectLater(
      api.resolve('001234'),
      throwsA(
        isA<PlaytestRequestException>().having(
          (error) => error.status,
          'status',
          404,
        ),
      ),
    );
  });
}

class FakeTransport implements PlaytestTransport {
  JsonReply reply = const JsonReply(500, {});
  Object? body;
  String? bearer;
  @override
  Future<JsonReply> post(String path, Object body, {String? bearer}) async {
    this.body = body;
    this.bearer = bearer;
    return reply;
  }
}
