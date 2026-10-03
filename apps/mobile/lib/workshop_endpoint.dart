/// The API destination comes from the build, never from a QR code or link.
/// Builds default to Wanderfold; local development explicitly selects loopback.
class WorkshopEndpoint {
  WorkshopEndpoint.local([Uri? value])
    : origin = value ?? Uri.parse('http://127.0.0.1:3000'),
      webOrigin = Uri.parse('http://127.0.0.1:5173') {
    if (origin.scheme != 'http' || origin.host != '127.0.0.1') {
      throw ArgumentError('The local workshop must use loopback HTTP.');
    }
    _validate(origin);
  }

  WorkshopEndpoint.hosted(String value)
    : origin = Uri.parse(value),
      webOrigin = Uri.parse(value) {
    _validate(origin);
    if (origin.scheme != 'https' ||
        !origin.host.contains('.') ||
        RegExp(r'^[0-9.]+$').hasMatch(origin.host) ||
        origin.host.contains(':') ||
        origin.host.endsWith('.localhost') ||
        origin.origin != value) {
      throw ArgumentError(
        'The hosted workshop must use a canonical HTTPS origin.',
      );
    }
  }

  factory WorkshopEndpoint.fromBuild() {
    const value = String.fromEnvironment(
      'SWAYBOUND_API_ORIGIN',
      defaultValue: 'https://wanderfold.app',
    );
    return WorkshopEndpoint.configured(value);
  }

  factory WorkshopEndpoint.configured(String value) {
    final uri = Uri.parse(value);
    if (uri.scheme == 'http' && uri.host == '127.0.0.1') {
      if (uri.origin != value) {
        throw ArgumentError('The local workshop must use an exact origin.');
      }
      return WorkshopEndpoint.local(uri);
    }
    return WorkshopEndpoint.hosted(value);
  }

  final Uri origin;
  final Uri webOrigin;

  static void _validate(Uri value) {
    if (value.userInfo.isNotEmpty ||
        value.hasQuery ||
        value.hasFragment ||
        !['', '/'].contains(value.path) ||
        value.port < 1 ||
        value.port > 65535) {
      throw ArgumentError(
        'The workshop endpoint must be an origin without credentials.',
      );
    }
  }
}
