import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';
import 'package:journalocracy_mobile/public_play/api.dart';
import 'package:journalocracy_mobile/public_play/link_inbox.dart';
import 'package:journalocracy_mobile/public_play/protocol.dart';
import 'package:journalocracy_mobile/workshop_endpoint.dart';

import 'support.dart';

void main() {
  test(
    'shared public V1/V2 maps, grant and canonical completion match TypeScript',
    () async {
      for (final version in [1, 2]) {
        final f = fixture(version), e = entry(version);
        expect(
          e.stage.document,
          version == 1 ? isA<LevelDocumentV1>() : isA<LevelDocumentV2>(),
        );
        expect(e.stage.version.number, 2);
        final report = PublicReport.parse(f['report']);
        expect(report.canonical, f['reportCanonical']);
        final transport = FakeTransport()..reply = JsonReply(201, f['receipt']);
        final api = PublicPlayApi(transport, clock: () => now);
        expect(
          (await api.report(e.grant, report)).id,
          f['receipt']['result']['id'],
        );
        expect(transport.body, report.toJson());
        expect(transport.bearer, e.grant.token);
        expect(
          transport.path,
          '/api/v1/community/play-grants/${e.grant.id}/results',
        );
      }
    },
  );
  test('only configured public links are retained; session tokens and foreign origins are separate', () {
    final address = entry().stage.address;
    final endpoint = WorkshopEndpoint.fromBuild();
    final inbox = PublicLinkInbox();
    addTearDown(inbox.dispose);
    for (final link in [
      address.webLink,
      address.appLink,
      '${endpoint.origin.origin}${address.apiPath}',
    ]) {
      expect(PublicAddress.parse(link).appLink, address.appLink);
    }
    for (final link in [
      '${address.webLink}?token=${'A' * 43}',
      '${address.appLink}#x',
      Uri.parse(address.webLink).replace(host: 'evil.test').toString(),
      Uri.parse(address.webLink)
          .replace(
            scheme: endpoint.webOrigin.scheme == 'https' ? 'http' : 'https',
          )
          .toString(),
      address.appLink.replaceFirst('play/', 'play:3000/'),
      'swaybound://play/session?token=${'A' * 43}',
      address.webLink.replaceFirst('/versions/2', '/versions/201'),
    ]) {
      expect(inbox.receive(link), isFalse);
    }
    expect(inbox.openNext(), isNull);
    expect(inbox.receive(address.appLink), isTrue);
    expect(inbox.openNext()!.appLink, address.appLink);
    expect(inbox.receive(address.appLink), isTrue);
    inbox.closeActive();
    expect(inbox.openNext(), isNull);
  });
  test('strict fixed identity, supported components and grant lifetime checked before run', () {
    for (final change in <void Function(Map<String, dynamic>)>[
      (r) => r['version']['snapshot']['contentHash'] = '0' * 64,
      (r) => r['version']['snapshot']['title'] = 'Wrong title',
      (r) => r['version']['snapshot']['assetPackId'] = 'unknown',
      (r) => r['version']['sources'] = [],
      (r) => r['version']['approvedAt'] = '2026-02-31T00:00:00.000Z',
      (r) => r['author']['email'] = 'private@example.test',
    ]) {
      final row = fixture()['stage'] as Map<String, dynamic>;
      change(row);
      expect(
        () => PublicStage.parse(row),
        throwsA(isA<PlaytestFormatException>()),
      );
    }
    expect(
      () => PublicStage.parse(fixture()['stage'], components: {}),
      throwsA(isA<PlaytestFormatException>()),
    );
    final row = fixture()['grant'] as Map<String, dynamic>;
    row['resultGrant']['expiresAt'] = now
        .add(const Duration(days: 8))
        .toIso8601String();
    expect(
      () => PublicPlayEntry.parse(row, entry().stage, now: now),
      throwsA(isA<PlaytestFormatException>()),
    );
    expect(
      () => PublicPlayEntry.parse(
        fixture()['grant'],
        entry().stage,
        now: entry().grant.expiresAt,
      ),
      throwsA(isA<PlaytestFormatException>()),
    );
  });
  test('grant binding and result acknowledgement cannot silently switch a version or payload', () async {
    final transport = FakeTransport();
    final bound = PublicPlayApi(transport, clock: () => now);
    final row = fixture()['grant'] as Map<String, dynamic>;
    row['version']['number'] = 3;
    transport.reply = JsonReply(201, row);
    await expectLater(
      bound.start(entry().stage),
      throwsA(isA<PlaytestFormatException>()),
    );
    expect(transport.body, {
      'versionId': entry().stage.version.id,
      'contentHash': entry().stage.version.contentHash,
    });
    for (final mutate in <void Function(Map<String, dynamic>)>[
      (r) => r['result']['completion']['attempts'] = 99,
      (r) => r['result']['grantId'] = 'bb8b57a9-04ee-4d09-b910-a7ff925e31d0',
      (r) => r['result']['clientClaimed'] = false,
      (r) => r['created'] = false,
    ]) {
      final row = fixture()['receipt'] as Map<String, dynamic>;
      mutate(row);
      transport.reply = JsonReply(201, row);
      await expectLater(
        bound.report(entry().grant, pending().report),
        throwsA(isA<PlaytestFormatException>()),
      );
    }
    transport.reply = const JsonReply(404, {'code': 'PUBLIC_PLAY_UNAVAILABLE'});
    await expectLater(
      bound.detail(entry().stage.address),
      throwsA(
        isA<PlaytestRequestException>().having((e) => e.status, 'status', 404),
      ),
    );
  });
  test('browse only accepts bounded server cursor pages and matching filter values', () async {
    final transport = FakeTransport(), stage = entry().stage;
    final api = PublicPlayApi(transport);
    final row = {
      'id': stage.id,
      'author': stage.author,
      'version': stage.version.json,
    };
    transport.reply = JsonReply(200, {
      'items': [row],
      'nextCursor': null,
    });
    expect(
      (await api.browse(
        PublicFilter(search: '  prism  ', difficulty: stage.version.difficulty),
      )).items,
      hasLength(1),
    );
    expect(transport.path, contains('q=prism'));
    transport.reply = JsonReply(200, {
      'items': [row],
      'nextCursor': stage.id,
    });
    await expectLater(
      api.browse(const PublicFilter()),
      throwsA(isA<PlaytestFormatException>()),
    );
    transport.reply = JsonReply(200, {
      'items': [row, row],
      'nextCursor': null,
    });
    await expectLater(
      api.browse(const PublicFilter()),
      throwsA(isA<PlaytestFormatException>()),
    );
  });
}
