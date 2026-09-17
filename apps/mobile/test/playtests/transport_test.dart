import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';

void main() {
  test('real loopback requests preserve credentials and block redirects, malformed and oversized streams', () async {
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    addTearDown(() => server.close(force: true));
    var mode = 'valid', requests = 0;
    final bodies = <Object?>[];
    server.listen((request) async {
      requests++;
      expect(request.method, 'POST');
      expect(request.headers.value('Origin'), 'http://127.0.0.1:5173');
      expect(request.headers.value('Authorization'), 'Bearer ${'A' * 43}');
      bodies.add(jsonDecode(await utf8.decodeStream(request)));
      final response = request.response;
      try {
        if (mode == 'redirect') {
          response.statusCode = 307;
          response.headers.set('Location', '/unwanted-redirect');
          response.write('{}');
        } else if (mode == 'invalid') {
          response.write('not json');
        } else if (mode == 'oversize') {
          for (var index = 0; index < 17; index++) {
            response.write('a' * 65536);
          }
        } else {
          response.headers.contentType = ContentType.json;
          response.write('{"ok":true}');
        }
        await response.close();
      } on SocketException {
        /* Oversized replies are intentionally disconnected. */
      }
    });
    final transport = LocalPlaytestTransport(
      origin: Uri.parse('http://127.0.0.1:${server.port}'),
    );
    Future<JsonReply> request() => transport.post(
      '/api/v1/playtest-sessions/resolve',
      {'pin': '001234'},
      bearer: 'A' * 43,
    );
    expect((await request()).body, {'ok': true});
    for (final next in ['redirect', 'invalid', 'oversize']) {
      mode = next;
      await expectLater(request(), throwsA(isA<PlaytestFormatException>()));
    }
    expect(requests, 4);
    expect(bodies, List.generate(4, (_) => {'pin': '001234'}));
    await expectLater(
      transport.post('/unwanted-redirect', {}),
      throwsArgumentError,
    );
    expect(requests, 4);
    for (final uri in [
      'https://127.0.0.1:3000',
      'http://example.com',
      'http://127.0.0.1:3000?redirect=x',
      'http://127.0.0.1:3000/path',
    ]) {
      expect(
        () => LocalPlaytestTransport(origin: Uri.parse(uri)),
        throwsArgumentError,
      );
    }
  });
  test('real stalled responses time out and close the request', () async {
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    addTearDown(() => server.close(force: true));
    server.listen((request) async {
      await request.drain<void>();
    });
    final transport = LocalPlaytestTransport(
      origin: Uri.parse('http://127.0.0.1:${server.port}'),
      timeout: const Duration(milliseconds: 100),
    );
    await expectLater(
      transport.post('/api/v1/playtest-sessions/resolve', {'pin': '123456'}),
      throwsA(
        isA<PlaytestRequestException>().having(
          (error) => error.code,
          'code',
          'TIMEOUT',
        ),
      ),
    );
  });
}
