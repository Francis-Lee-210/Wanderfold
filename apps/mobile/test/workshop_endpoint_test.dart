import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/workshop_endpoint.dart';
import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/public_play/api.dart';
import 'package:journalocracy_mobile/public_play/protocol.dart';

void main() {
  test('default transports use the configured build origin', () {
    const configured = String.fromEnvironment('SWAYBOUND_API_ORIGIN');
    final endpoint = WorkshopEndpoint.fromBuild();
    final origin = configured.isEmpty ? 'http://127.0.0.1:3000' : configured;
    expect(endpoint.origin.origin, origin);
    expect(LocalPlaytestTransport().origin.origin, origin);
    expect(LocalPublicTransport().origin.origin, origin);
    expect(
      endpoint.webOrigin.origin,
      configured.isEmpty ? 'http://127.0.0.1:5173' : configured,
    );
    const address = PublicAddress('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 2);
    expect(address.webLink, startsWith('${endpoint.webOrigin.origin}/'));
    expect(PublicAddress.parse(address.webLink).appLink, address.appLink);
  });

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
      'https://example.test:0',
      'https://example.test:65536',
      'https://example.test:443',
    ]) {
      expect(() => WorkshopEndpoint.hosted(value), throwsArgumentError);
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
