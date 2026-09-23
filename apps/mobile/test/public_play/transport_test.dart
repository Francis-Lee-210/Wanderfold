import 'dart:io';
import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';
import 'package:journalocracy_mobile/public_play/api.dart';

import 'support.dart';

void main() {
  test('loopback transport refuses foreign origins, arbitrary paths and bearer forwarding', () async {
    for (final origin in [
      'https://example.test',
      'http://localhost:3000',
      'http://127.0.0.1:3000/path',
      'http://user@127.0.0.1:3000',
    ]) {
      expect(
        () => LocalPublicTransport(origin: Uri.parse(origin)),
        throwsArgumentError,
      );
    }
    final transport = LocalPublicTransport();
    for (final path in [
      'http://evil.test/api/v1/community/publications',
      '//evil.test/api/v1/community/publications',
      '/api/v1/users/me',
      '/api/v1/community/publications?token=x',
      '/api/v1/community/publications?q=x&q=y',
    ]) {
      await expectLater(transport.get(path), throwsArgumentError);
    }
    await expectLater(
      transport.post(
        '${entry().stage.address.apiPath}/play-grants',
        {},
        bearer: entry().grant.token,
      ),
      throwsArgumentError,
    );
  });
  test('real loopback HTTP sets only scoped headers and refuses redirects without forwarding grants', () async {
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    addTearDown(() => server.close(force: true));
    final received = <HttpRequest>[];
    var redirect = false;
    server.listen((request) async {
      received.add(request);
      if (redirect) {
        request.response.statusCode = 302;
        request.response.headers.set(
          'location',
          'http://127.0.0.1:${server.port}/leaked',
        );
      } else {
        request.response.headers.contentType = ContentType.json;
        request.response.write(jsonEncode({'ok': true}));
      }
      await request.response.close();
    });
    final transport = LocalPublicTransport(
      origin: Uri.parse('http://127.0.0.1:${server.port}'),
    );
    await transport.get('/api/v1/community/publications');
    expect(received.single.headers.value('authorization'), isNull);
    expect(received.single.headers.value('origin'), 'http://127.0.0.1:5173');
    redirect = true;
    await expectLater(
      transport.post(
        '/api/v1/community/play-grants/${entry().grant.id}/results',
        pending().report.toJson(),
        bearer: entry().grant.token,
      ),
      throwsA(isA<PlaytestFormatException>()),
    );
    expect(received, hasLength(2));
    expect(received.last.uri.path, endsWith('/results'));
  });
}
