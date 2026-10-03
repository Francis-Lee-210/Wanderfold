/// The API destination comes from the build, never from a QR code or link.
/// Local development remains opt-in loopback HTTP; hosted builds require HTTPS.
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
    const value = String.fromEnvironment('SWAYBOUND_API_ORIGIN');
    return value.isEmpty
        ? WorkshopEndpoint.local()
        : WorkshopEndpoint.hosted(value);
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
