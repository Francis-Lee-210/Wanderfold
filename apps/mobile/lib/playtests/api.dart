import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'protocol.dart';

class PlaytestRequestException implements Exception {
  const PlaytestRequestException(this.status, this.code, this.message);
  final int status;
  final String code, message;
  @override
  String toString() => message;
}

class JsonReply {
  const JsonReply(this.status, this.body);
  final int status;
  final Object? body;
}

abstract interface class PlaytestTransport {
  Future<JsonReply> post(String path, Object body, {String? bearer});
}

/// Network policy stays outside gameplay and the scanned payload. This local
/// development build contacts loopback only, with no redirect or proxy fallback.
class LocalPlaytestTransport implements PlaytestTransport {
  LocalPlaytestTransport({
    Uri? origin,
    this.timeout = const Duration(seconds: 15),
  }) : origin = origin ?? Uri.parse('http://127.0.0.1:3000') {
    if (this.origin.scheme != 'http' ||
        this.origin.host != '127.0.0.1' ||
        this.origin.userInfo.isNotEmpty ||
        this.origin.hasQuery ||
        this.origin.hasFragment ||
        !['', '/'].contains(this.origin.path) ||
        this.origin.port < 1) {
      throw ArgumentError(
        'The local playtest API must use a loopback HTTP origin.',
      );
    }
  }
  final Uri origin;
  final Duration timeout;
  @override
  Future<JsonReply> post(String path, Object body, {String? bearer}) async {
    if (!RegExp(r'^/api/v1/playtest-sessions/(resolve|[0-9a-f-]{36}/results)$')
        .hasMatch(path)) {
      throw ArgumentError('Unsupported playtest API route.');
    }
    final client = HttpClient()
      ..connectionTimeout = timeout
      ..findProxy = (_) => 'DIRECT';
    Future<JsonReply> request() async {
      final call = await client.postUrl(origin.resolve(path));
      call.followRedirects = false;
      call.headers.contentType = ContentType.json;
      call.headers.set('Origin', 'http://127.0.0.1:5173');
      call.headers.set('Accept', 'application/json');
      if (bearer != null) {
        call.headers.set('Authorization', 'Bearer ${playtestToken(bearer)}');
      }
      call.add(utf8.encode(jsonEncode(body)));
      final response = await call.close();
      if (response.contentLength > 1048576) {
        throw const PlaytestFormatException(
          'The server response is too large.',
        );
      }
      final bytes = <int>[];
      await for (final chunk in response) {
        if (bytes.length + chunk.length > 1048576) {
          throw const PlaytestFormatException(
            'The server response is too large.',
          );
        }
        bytes.addAll(chunk);
      }
      if (response.statusCode >= 300 && response.statusCode < 400) {
        throw const PlaytestFormatException(
          'Playtest redirects are not allowed.',
        );
      }
      try {
        return JsonReply(response.statusCode, jsonDecode(utf8.decode(bytes)));
      } on FormatException {
        throw const PlaytestFormatException(
          'The local server returned invalid JSON.',
        );
      }
    }

    try {
      return await request().timeout(timeout);
    } on SocketException {
      throw const PlaytestRequestException(
        0,
        'CONNECTION_FAILED',
        'Could not reach this Mac’s local API. Check the server and retry.',
      );
    } on TimeoutException {
      throw const PlaytestRequestException(
        0,
        'TIMEOUT',
        'The local request timed out. Retry when the server is available.',
      );
    } finally {
      client.close(force: true);
    }
  }
}

class ResultReceipt {
  const ResultReceipt(this.id, this.receivedAt);
  final String id;
  final DateTime receivedAt;
}

class PlaytestApi {
  PlaytestApi(this.transport, {DateTime Function()? clock})
    : clock = clock ?? DateTime.now;
  final PlaytestTransport transport;
  final DateTime Function() clock;
  Object? _accepted(JsonReply reply, List<int> statuses) {
    if (statuses.contains(reply.status)) return reply.body;
    final body = reply.body;
    final code =
        body is Map &&
            body['code'] is String &&
            RegExp(r'^[A-Z][A-Z0-9_]{0,79}$').hasMatch(body['code'] as String)
        ? body['code'] as String
        : 'REQUEST_FAILED';
    final message = switch (code) {
      'PLAYTEST_UNAVAILABLE' => 'This playtest is expired, revoked or unavailable. Ask the author for a new one.',
      'PLAYTEST_RATE_LIMIT' =>
        'Too many requests. Wait a minute before retrying.',
      'RESULT_GRANT_LIMIT' => 'This playtest has reached its entry limit. Ask the author for a new one.',
      'PLAYTEST_RESULT_LIMIT' => 'This playtest has reached its report limit.',
      _ => 'The local server could not accept this playtest request ($code).',
    };
    throw PlaytestRequestException(reply.status, code, message);
  }

  Future<ResolvedPlaytest> resolve(String credential) async =>
      ResolvedPlaytest.parse(
        _accepted(
          await transport.post(
            '/api/v1/playtest-sessions/resolve',
            parsePlaytestCredential(credential),
          ),
          [200],
        ),
        now: clock(),
      );
  Future<ResultReceipt> report(
    String sessionId,
    String token,
    PlaytestReport report,
  ) async {
    final reply = await transport.post(
      '/api/v1/playtest-sessions/${playtestId(sessionId)}/results',
      report.json,
      bearer: token,
    );
    final root = playtestObject(_accepted(reply, [200, 201]), [
      'created',
      'result',
    ]);
    if (root['created'] != (reply.status == 201)) {
      throw const PlaytestFormatException(
        'Inconsistent report acknowledgement.',
      );
    }
    final result = playtestObject(root['result'], [
      'id',
      'sessionId',
      'clientClaimed',
      'receivedAt',
      'clientResultId',
      'snapshotId',
      'contentHash',
      'rulesVersion',
      'outcome',
      'attempts',
      'durationMs',
      'inputUsage',
    ]);
    final id = playtestId(result.remove('id'));
    final received = playtestDate(result.remove('receivedAt'));
    if (result.remove('sessionId') != sessionId ||
        result.remove('clientClaimed') != true ||
        PlaytestReport.parse(result).canonical != report.canonical) {
      throw const PlaytestFormatException(
        'The server did not acknowledge this exact completion.',
      );
    }
    return ResultReceipt(id, received);
  }
}
