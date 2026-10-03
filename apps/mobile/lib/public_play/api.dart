import 'dart:async';
import 'dart:convert';
import 'dart:io';

import '../levels/component_catalogue.dart';
import '../playtests/api.dart';
import '../playtests/protocol.dart';
import 'protocol.dart';
import '../workshop_endpoint.dart';

abstract interface class PublicTransport {
  Future<JsonReply> get(String path);
  Future<JsonReply> post(String path, Object body, {String? bearer});
}

/// A public link never supplies the transport origin; use the build's endpoint.
class LocalPublicTransport implements PublicTransport {
  LocalPublicTransport({
    Uri? origin,
    WorkshopEndpoint? endpoint,
    this.timeout = const Duration(seconds: 15),
  }) : endpoint = LocalPlaytestTransport(
         origin: origin,
         endpoint: endpoint,
       ).endpoint;
  final WorkshopEndpoint endpoint;
  Uri get origin => endpoint.origin;
  final Duration timeout;
  @override
  Future<JsonReply> get(String path) => _request('GET', path);
  @override
  Future<JsonReply> post(String path, Object body, {String? bearer}) =>
      _request('POST', path, body: body, bearer: bearer);
  Future<JsonReply> _request(
    String method,
    String path, {
    Object? body,
    String? bearer,
  }) async {
    final uri = Uri.parse(path);
    final browse =
        method == 'GET' && uri.path == '/api/v1/community/publications';
    final version = RegExp(
      r'^/api/v1/community/publications/[0-9a-f-]{36}/versions/[1-9][0-9]{0,2}$',
    ).hasMatch(uri.path);
    final start =
        method == 'POST' &&
        RegExp(
          r'^/api/v1/community/publications/[0-9a-f-]{36}/versions/[1-9][0-9]{0,2}/play-grants$',
        ).hasMatch(uri.path);
    final report =
        method == 'POST' &&
        RegExp(r'^/api/v1/community/play-grants/[0-9a-f-]{36}/results$')
            .hasMatch(uri.path);
    if (uri.hasScheme ||
        uri.hasAuthority ||
        uri.hasFragment ||
        uri.path != path.split('?').first ||
        (!browse && !(method == 'GET' && version) && !start && !report) ||
        (!browse && uri.hasQuery) ||
        (bearer != null && !report) ||
        uri.queryParametersAll.entries.any(
          (entry) =>
              ![
                'q',
                'difficulty',
                'source',
                'author',
                'cursor',
              ].contains(entry.key) ||
              entry.value.length != 1,
        )) {
      throw ArgumentError('Unsupported public stage API route.');
    }
    final client = HttpClient()
      ..connectionTimeout = timeout
      ..findProxy = (_) => 'DIRECT';
    Future<JsonReply> send() async {
      final request = await client.openUrl(method, origin.resolve(path));
      request.followRedirects = false;
      request.headers.set('Origin', endpoint.webOrigin.origin);
      request.headers.set('Accept', 'application/json');
      if (bearer != null) {
        request.headers.set('Authorization', 'Bearer ${playtestToken(bearer)}');
      }
      if (body != null) {
        request.headers.contentType = ContentType.json;
        request.add(utf8.encode(jsonEncode(body)));
      }
      final response = await request.close();
      if (response.statusCode >= 300 && response.statusCode < 400) {
        publicInvalid('Public stage redirects are not allowed.');
      }
      if (response.contentLength > 1048576) {
        publicInvalid('The public stage response is too large.');
      }
      final bytes = <int>[];
      await for (final chunk in response) {
        if (bytes.length + chunk.length > 1048576) {
          publicInvalid('The public stage response is too large.');
        }
        bytes.addAll(chunk);
      }
      try {
        return JsonReply(response.statusCode, jsonDecode(utf8.decode(bytes)));
      } on FormatException {
        publicInvalid('The local workshop returned invalid JSON.');
      }
    }

    try {
      return await send().timeout(timeout);
    } on SocketException {
      throw const PlaytestRequestException(
        0,
        'CONNECTION_FAILED',
        'Could not reach the local workshop. Saved results remain on this device.',
      );
    } on TimeoutException {
      throw const PlaytestRequestException(
        0,
        'TIMEOUT',
        'The local request timed out. Retry when the workshop is available.',
      );
    } finally {
      client.close(force: true);
    }
  }
}

class PublicFilter {
  const PublicFilter({this.search = '', this.difficulty, this.source});
  final String search;
  final String? difficulty;
  final ChannelSource? source;
  Map<String, String> get query {
    publicText(search, 80);
    if (difficulty != null && !publicDifficulties.contains(difficulty)) {
      publicInvalid();
    }
    return {
      if (search.trim().isNotEmpty) 'q': search.trim(),
      'difficulty': ?difficulty,
      if (source != null) 'source': source!.name,
    };
  }
}

class PublicPage {
  PublicPage(Iterable<PublicPublication> items, this.cursor)
    : items = List.unmodifiable(items);
  final List<PublicPublication> items;
  final String? cursor;
}

class PublicPlayApi {
  PublicPlayApi(this.transport, {DateTime Function()? clock})
    : clock = clock ?? DateTime.now;
  final PublicTransport transport;
  final DateTime Function() clock;
  Object? _accepted(JsonReply reply, List<int> statuses) {
    if (statuses.contains(reply.status)) return reply.body;
    final raw = reply.body;
    final code =
        raw is Map &&
            raw['code'] is String &&
            RegExp(r'^[A-Z][A-Z0-9_]{0,79}$').hasMatch(raw['code'] as String)
        ? raw['code'] as String
        : 'REQUEST_FAILED';
    final message = switch (code) {
      'PUBLIC_PLAY_UNAVAILABLE' || 'PUBLICATION_UNAVAILABLE' => 'This public version is hidden, blocked or unavailable. Choose another stage.',
      'PUBLIC_PLAY_EXPIRED' => 'This public result entry has expired. Your completed run remains on this device.',
      'COMMUNITY_RATE_LIMIT' => 'Too many requests. Wait before retrying.',
      'PUBLIC_PLAY_CAPACITY' => 'This version has reached its active play-entry limit. Try again later.',
      'PUBLIC_PLAY_RESULT_LIMIT' => 'This play entry has reached its result limit. Open the public version again.',
      'INVALID_CURSOR' =>
        'The stage list changed. Refresh to start from the first page.',
      'PUBLIC_VERSION_MISMATCH' => 'The public version changed or does not match. Reload its fixed details.',
      _ => 'The local workshop could not accept this public request ($code).',
    };
    throw PlaytestRequestException(reply.status, code, message);
  }

  Future<PublicPage> browse(PublicFilter filter, {String? cursor}) async {
    final query = {
      ...filter.query,
      if (cursor != null) 'cursor': playtestId(cursor),
    };
    final path = Uri(
      path: '/api/v1/community/publications',
      queryParameters: query.isEmpty ? null : query,
    ).toString();
    final row = playtestObject(_accepted(await transport.get(path), [200]), [
      'items',
      'nextCursor',
    ]);
    final raw = row['items'];
    if (raw is! List || raw.length > 20) publicInvalid();
    final items = raw.map(PublicPublication.parse).toList();
    final next = row['nextCursor'] == null
        ? null
        : playtestId(row['nextCursor']);
    if (items.map((item) => item.id).toSet().length != items.length ||
        (next != null &&
            (items.length != 20 || next != items.last.id || next == cursor)) ||
        items.any(
          (item) =>
              filter.difficulty != null &&
                  item.version.difficulty != filter.difficulty ||
              filter.source != null &&
                  !item.version.sources.contains(filter.source),
        )) {
      publicInvalid();
    }
    return PublicPage(items, next);
  }

  Future<PublicStage> detail(PublicAddress address) async {
    final stage = PublicStage.parse(
      _accepted(await transport.get(address.apiPath), [200]),
    );
    if (stage.id != address.publicationId ||
        stage.version.number != address.number) {
      publicInvalid();
    }
    return stage;
  }

  Future<PublicPlayEntry> start(PublicStage stage) async =>
      PublicPlayEntry.parse(
        _accepted(
          await transport.post('${stage.address.apiPath}/play-grants', {
            'versionId': stage.version.id,
            'contentHash': stage.version.contentHash,
          }),
          [201],
        ),
        stage,
        now: clock(),
      );
  Future<ResultReceipt> report(PublicGrant grant, PublicReport report) async {
    final reply = await transport.post(
      '/api/v1/community/play-grants/${playtestId(grant.id)}/results',
      report.toJson(),
      bearer: grant.token,
    );
    final row = playtestObject(_accepted(reply, [200, 201]), [
      'created',
      'result',
    ]);
    final result = playtestObject(row['result'], [
      'id',
      'grantId',
      'publicationId',
      'versionId',
      'versionNumber',
      'completion',
      'clientClaimed',
      'receivedAt',
    ]);
    final id = playtestId(result.remove('id')),
        received = playtestDate(result.remove('receivedAt'));
    if (row['created'] != (reply.status == 201) ||
        result.remove('grantId') != grant.id ||
        result.remove('clientClaimed') != true ||
        PublicReport.parse(result).canonical != report.canonical) {
      publicInvalid(
        'The workshop did not acknowledge this exact public completion.',
      );
    }
    return ResultReceipt(id, received);
  }
}
