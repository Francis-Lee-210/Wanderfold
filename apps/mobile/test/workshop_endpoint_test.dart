import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/workshop_endpoint.dart';
import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/public_play/api.dart';
import 'package:journalocracy_mobile/public_play/protocol.dart';

void main() {
  test(
    'build configuration selects both transports and public version links',
    () {
      const expectedApi = String.fromEnvironment(
        'EXPECTED_WORKSHOP_API_ORIGIN',
        defaultValue: 'https://wanderfold.app',
      );
      const expectedWeb = String.fromEnvironment(
        'EXPECTED_WORKSHOP_WEB_ORIGIN',
        defaultValue: 'https://wanderfold.app',
      );
      expect(WorkshopEndpoint.fromBuild().origin.origin, expectedApi);
      expect(LocalPlaytestTransport().origin.origin, expectedApi);
      expect(LocalPublicTransport().origin.origin, expectedApi);
      const path =
          '/community/stages/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/versions/2';
      final address = PublicAddress.parse('$expectedWeb$path');
      const directAddress = PublicAddress(
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        2,
      );
      expect(directAddress.webLink, '$expectedWeb$path');
      expect(address.appLink, directAddress.appLink);
      expect(address.webLink, '$expectedWeb$path');
      expect(
        PublicAddress.parse('$expectedApi${address.apiPath}').appLink,
        address.appLink,
      );
    },
  );

  test('local development requires an explicit, canonical loopback origin', () {
    final local = WorkshopEndpoint.configured('http://127.0.0.1:3000');
    expect(local.origin.origin, 'http://127.0.0.1:3000');
    expect(local.webOrigin.origin, 'http://127.0.0.1:5173');
    final customPort = WorkshopEndpoint.configured('http://127.0.0.1:55439');
    expect(customPort.origin.port, 55439);
    for (final value in [
      '',
      'http://localhost:3000',
      'http://192.168.1.2:3000',
      'http://wanderfold.app',
      'http://user:secret@127.0.0.1:3000',
      'http://127.0.0.1:3000/',
      'http://127.0.0.1:3000/api/v1',
      'http://127.0.0.1:3000?next=evil',
      'http://127.0.0.1:3000#next',
    ]) {
      expect(() => WorkshopEndpoint.configured(value), throwsArgumentError);
    }
  });

  test('hosted build configuration requires an exact HTTPS origin', () {
    final endpoint = WorkshopEndpoint.configured(
      'https://workshop.example.test',
    );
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
      'https://example.test:0',
      'https://example.test:65536',
      'https://example.test:443',
    ]) {
      expect(() => WorkshopEndpoint.hosted(value), throwsArgumentError);
      expect(() => WorkshopEndpoint.configured(value), throwsArgumentError);
    }
  });

  test('local test origins cannot be combined with a hosted endpoint', () {
    final local = Uri.parse('http://127.0.0.1:43111');
    final endpoint = WorkshopEndpoint.hosted('https://workshop.example.test');
    expect(LocalPlaytestTransport(origin: local).origin, local);
    expect(LocalPublicTransport(origin: local).origin, local);
    expect(
      () => LocalPlaytestTransport(origin: local, endpoint: endpoint),
      throwsArgumentError,
    );
    expect(
      () => LocalPublicTransport(origin: local, endpoint: endpoint),
      throwsArgumentError,
    );
  });

  test('public links cannot change the configured workshop or carry credentials', () {
    final endpoint = WorkshopEndpoint.hosted('https://workshop.example.test');
    const path =
        '/community/stages/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/versions/2';
    const address = PublicAddress('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 2);
    for (final value in [
      '${endpoint.origin.origin}$path',
      '${endpoint.origin.origin}${address.apiPath}',
      address.appLink,
    ]) {
      final parsed = PublicAddress.parse(value, endpoint: endpoint);
      expect(parsed.publicationId, address.publicationId);
      expect(parsed.number, address.number);
      expect(parsed.apiPath, address.apiPath);
    }
    for (final value in [
      'https://evil.example.test$path',
      'http://workshop.example.test$path',
      'https://workshop.example.test:444$path',
      'https://user:secret@workshop.example.test$path',
      '${endpoint.origin.origin}$path?token=secret',
      '${endpoint.origin.origin}$path#token',
      '${endpoint.origin.origin}${address.apiPath}?token=secret',
      '${endpoint.origin.origin}$path/extra',
      '${endpoint.origin.origin}${path.replaceFirst('/versions/2', '/versions/201')}',
      'swaybound://play/session?token=${'A' * 43}',
    ]) {
      expect(
        () => PublicAddress.parse(value, endpoint: endpoint),
        throwsException,
      );
    }
  });
}
