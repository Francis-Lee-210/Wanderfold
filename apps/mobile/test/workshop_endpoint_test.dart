import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/workshop_endpoint.dart';
import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/public_play/api.dart';
import 'package:journalocracy_mobile/public_play/protocol.dart';

void main() {
  test('hosted build configuration requires an exact HTTPS origin', () {
    final endpoint = WorkshopEndpoint.hosted('https://workshop.example.test');
    expect(LocalPlaytestTransport(endpoint: endpoint).origin, endpoint.origin);
    expect(LocalPublicTransport(endpoint: endpoint).origin, endpoint.origin);
    expect(endpoint.webOrigin, endpoint.origin);
    for (final value in [
      'http://example.test',
      'https://127.0.0.1',
      'https://[::1]',
      'https://localhost',
      'https://test.localhost',
      'https://user:secret@example.test',
      'https://example.test/',
      'https://example.test/path',
      'https://example.test?next=evil',
      'https://example.test#next',
    ]) {
      expect(() => WorkshopEndpoint.hosted(value), throwsArgumentError);
    }
  });

  test(
    'public links cannot change the configured workshop or carry credentials',
    () {
      final endpoint = WorkshopEndpoint.hosted('https://workshop.example.test');
      const path =
          '/community/stages/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/versions/2';
      expect(
        PublicAddress.parse(
          '${endpoint.origin.origin}$path',
          endpoint: endpoint,
        ).number,
        2,
      );
      for (final value in [
        'https://evil.example.test$path',
        'http://workshop.example.test$path',
        '${endpoint.origin.origin}$path?token=secret',
      ]) {
        expect(
          () => PublicAddress.parse(value, endpoint: endpoint),
          throwsException,
        );
      }
    },
  );
}
