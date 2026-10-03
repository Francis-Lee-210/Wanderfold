import 'dart:convert';

import '../gameplay/run_completion.dart';
import '../levels/component_catalogue.dart';
import '../levels/level_document_v1.dart';
import '../levels/level_document_v2.dart';
import '../levels/level_json.dart';
import '../playtests/protocol.dart';
import '../workshop_endpoint.dart';

Never publicInvalid([
  String message =
      'The public stage data is inconsistent. Reload the fixed version.',
]) => throw PlaytestFormatException(message);
String publicText(Object? value, int maximum, [int minimum = 0]) =>
    value is String && value.length <= maximum && value.trim().length >= minimum
    ? value
    : publicInvalid();
const publicDifficulties = ['gentle', 'moderate', 'demanding'];
const publicGrantLifetime = Duration(days: 7);

class PublicAddress {
  const PublicAddress(this.publicationId, this.number);
  final String publicationId;
  final int number;
  String get apiPath =>
      '/api/v1/community/publications/$publicationId/versions/$number';
  String get webLink =>
      '${WorkshopEndpoint.fromBuild().webOrigin.origin}/community/stages/$publicationId/versions/$number';
  String get appLink =>
      'swaybound://play/publications/$publicationId/versions/$number';
  factory PublicAddress.parse(String text, {WorkshopEndpoint? endpoint}) {
    try {
      final value = text.trim();
      if (value.length > 256) publicInvalid();
      final uri = Uri.parse(value);
      final target = endpoint ?? WorkshopEndpoint.fromBuild();
      if (uri.userInfo.isNotEmpty || uri.hasQuery || uri.hasFragment) {
        publicInvalid();
      }
      final prefix =
          uri.scheme == 'swaybound' && uri.host == 'play' && !uri.hasPort
          ? '/publications/'
          : uri.hasAuthority &&
                uri.origin == target.webOrigin.origin &&
                uri.path.startsWith('/community/stages/')
          ? '/community/stages/'
          : uri.hasAuthority && uri.origin == target.origin.origin
          ? '/api/v1/community/publications/'
          : null;
      if (prefix == null || !uri.path.startsWith(prefix)) publicInvalid();
      final parts = uri.path.substring(prefix.length).split('/');
      if (parts.length != 3 ||
          parts[1] != 'versions' ||
          !RegExp(r'^[1-9][0-9]{0,2}$').hasMatch(parts[2])) {
        publicInvalid();
      }
      return PublicAddress(
        playtestId(parts[0]),
        playtestInteger(int.parse(parts[2]), 1, 200),
      );
    } on Object {
      publicInvalid(
        'Enter a fixed version link from this workshop. Public links never contain a playtest token.',
      );
    }
  }
}

class PublicVersion {
  PublicVersion._(this.json);
  final Map<String, Object?> json;
  String get id => json['id']! as String;
  int get number => json['number']! as int;
  String get description => json['description']! as String;
  String get difficulty => json['difficulty']! as String;
  Map<String, Object?> get snapshot =>
      json['snapshot']! as Map<String, Object?>;
  String get title => snapshot['title']! as String;
  String get snapshotId => snapshot['id']! as String;
  String get contentHash => snapshot['contentHash']! as String;
  String get rulesVersion => snapshot['rulesVersion']! as String;
  List<ChannelSource> get sources => (json['sources']! as List)
      .map((value) => ChannelSource.values.byName(value as String))
      .toList();
  factory PublicVersion.parse(Object? value) {
    final row = playtestObject(value, [
      'id',
      'number',
      'description',
      'difficulty',
      'sources',
      'approvedAt',
      'snapshot',
    ]);
    final snapshot = playtestObject(row['snapshot'], [
      'id',
      'title',
      'contentHash',
      'schemaVersion',
      'rulesVersion',
      'assetPackId',
    ]);
    final schema = playtestInteger(snapshot['schemaVersion'], 1, 2);
    if (snapshot['rulesVersion'] !=
            (schema == 1 ? 'legacy-1' : 'swaybound-1') ||
        !publicDifficulties.contains(row['difficulty'])) {
      publicInvalid();
    }
    final raw = row['sources'];
    if (raw is! List ||
        raw.length > ChannelSource.values.length ||
        raw.toSet().length != raw.length ||
        raw.any(
          (source) => !ChannelSource.values.any((item) => item.name == source),
        )) {
      publicInvalid();
    }
    return PublicVersion._(
      freezeLevelJson({
            'id': playtestId(row['id']),
            'number': playtestInteger(row['number'], 1, 200),
            'description': publicText(row['description'], 1200, 1),
            'difficulty': row['difficulty'],
            'sources': raw,
            'approvedAt': playtestDate(row['approvedAt']).toIso8601String(),
            'snapshot': {
              'id': playtestId(snapshot['id']),
              'title': publicText(snapshot['title'], 80, 1),
              'contentHash': playtestHash(snapshot['contentHash']),
              'schemaVersion': schema,
              'rulesVersion': snapshot['rulesVersion'],
              'assetPackId': publicText(snapshot['assetPackId'], 80, 1),
            },
          })!
          as Map<String, Object?>,
    );
  }
}

class PublicPublication {
  const PublicPublication(this.id, this.author, this.version);
  final String id;
  final Map<String, Object?> author;
  final PublicVersion version;
  PublicAddress get address => PublicAddress(id, version.number);
  Map<String, Object?> toJson() => {
    'id': id,
    'author': author,
    'version': version.json,
  };
  factory PublicPublication.parse(Object? value) {
    final row = playtestObject(value, ['id', 'author', 'version']);
    final author = playtestObject(row['author'], ['id', 'displayName', 'bio']);
    return PublicPublication(
      playtestId(row['id']),
      Map.unmodifiable({
        'id': playtestId(author['id']),
        'displayName': publicText(author['displayName'], 60, 1),
        'bio': publicText(author['bio'], 600),
      }),
      PublicVersion.parse(row['version']),
    );
  }
}

class PublicStage extends PublicPublication {
  PublicStage._(PublicPublication publication, this.document)
    : super(publication.id, publication.author, publication.version);
  final Object document;
  @override
  Map<String, Object?> toJson() => {
    ...super.toJson(),
    'document': document is LevelDocumentV2
        ? (document as LevelDocumentV2).toJson()
        : (document as LevelDocumentV1).toJson(),
  };
  factory PublicStage.parse(Object? value, {Set<ComponentKind>? components}) {
    final row = playtestObject(value, ['id', 'author', 'version', 'document']);
    final publication = PublicPublication.parse({
      'id': row['id'],
      'author': row['author'],
      'version': row['version'],
    });
    final version = publication.version;
    final Object document;
    final String hash;
    List<String> sources = [];
    try {
      if (version.snapshot['schemaVersion'] == 1) {
        final level = LevelDocumentV1.parse(row['document']);
        document = level;
        hash = level.contentHash;
      } else {
        final level = LevelDocumentV2.parse(row['document']);
        document = level;
        hash = level.contentHash;
        validateLocalPlaytestRuntime(level, components: components);
        if (level.title != version.title ||
            level.rulesVersion != version.rulesVersion ||
            level.assetPackId != version.snapshot['assetPackId']) {
          publicInvalid('This app does not support the public stage.');
        }
        sources =
            level.channels
                .map((channel) => channel.source.name)
                .toSet()
                .toList()
              ..sort();
      }
    } on LevelFormatException catch (error) {
      if (error.issues.any(
        (issue) => const {
          'THEME',
          'ALPINE_BACKGROUND',
          'RULES_VERSION',
          'ASSET_PACK',
          'DEFINITION_VERSION',
        }.contains(issue.code),
      )) {
        publicInvalid(
          'Update the app: this public map requests an unsupported scene, background or mechanism version.',
        );
      }
      publicInvalid('The public map is invalid or incomplete.');
    }
    final declared = version.sources.map((source) => source.name).toList()
      ..sort();
    if (!localPlaytestComponentsByPack.containsKey(
          version.snapshot['assetPackId'],
        ) ||
        canonicalLevelJson(sources) != canonicalLevelJson(declared) ||
        hash != version.contentHash) {
      publicInvalid(
        'The public map does not match its supported fixed version. It has not been opened.',
      );
    }
    return PublicStage._(publication, document);
  }
}

class PublicGrant {
  const PublicGrant({
    required this.id,
    required this.token,
    required this.createdAt,
    required this.expiresAt,
  });
  final String id, token;
  final DateTime createdAt, expiresAt;
  Map<String, Object?> toJson() => {
    'id': id,
    'token': token,
    'createdAt': createdAt.toUtc().toIso8601String(),
    'expiresAt': expiresAt.toUtc().toIso8601String(),
  };
  factory PublicGrant.parse(Object? value) {
    final row = playtestObject(value, [
      'id',
      'token',
      'createdAt',
      'expiresAt',
    ]);
    final created = playtestDate(row['createdAt']),
        expires = playtestDate(row['expiresAt']);
    if (expires.difference(created) != publicGrantLifetime) {
      publicInvalid('The public result credential lifetime is invalid.');
    }
    return PublicGrant(
      id: playtestId(row['id']),
      token: playtestToken(row['token']),
      createdAt: created,
      expiresAt: expires,
    );
  }
}

class PublicPlayEntry {
  const PublicPlayEntry(this.stage, this.grant);
  final PublicStage stage;
  final PublicGrant grant;
  factory PublicPlayEntry.parse(
    Object? value,
    PublicPublication expected, {
    DateTime? now,
  }) {
    final row = playtestObject(value, [
      'id',
      'author',
      'version',
      'document',
      'resultGrant',
    ]);
    final grant = PublicGrant.parse(row.remove('resultGrant'));
    final stage = PublicStage.parse(row);
    if (stage.id != expected.id ||
        canonicalLevelJson(stage.version.json) !=
            canonicalLevelJson(expected.version.json)) {
      publicInvalid(
        'The play entry does not match the reviewed public version.',
      );
    }
    if (!grant.expiresAt.isAfter(now ?? DateTime.now())) {
      publicInvalid(
        'This public play entry has expired. Load the version again.',
      );
    }
    return PublicPlayEntry(stage, grant);
  }
}

class PublicReport {
  PublicReport._(
    this.publicationId,
    this.versionId,
    this.versionNumber,
    this.completion,
  );
  final String publicationId, versionId;
  final int versionNumber;
  final PlaytestReport completion;
  String get id => completion.id;
  Map<String, Object?> toJson() => {
    'publicationId': publicationId,
    'versionId': versionId,
    'versionNumber': versionNumber,
    'completion': completion.json,
  };
  String get canonical => canonicalLevelJson(toJson());
  factory PublicReport.parse(Object? value) {
    if (utf8.encode(canonicalLevelJson(value)).length > 16384) {
      publicInvalid('The public result is too large.');
    }
    final row = playtestObject(value, [
      'publicationId',
      'versionId',
      'versionNumber',
      'completion',
    ]);
    return PublicReport._(
      playtestId(row['publicationId']),
      playtestId(row['versionId']),
      playtestInteger(row['versionNumber'], 1, 200),
      PlaytestReport.parse(row['completion']),
    );
  }
  factory PublicReport.completed(PublicStage stage, RunCompletion run) =>
      PublicReport.parse({
        'publicationId': stage.id,
        'versionId': stage.version.id,
        'versionNumber': stage.version.number,
        'completion': {
          'clientResultId': newCompletionId(),
          'snapshotId': stage.version.snapshotId,
          'contentHash': stage.version.contentHash,
          'rulesVersion': stage.version.rulesVersion,
          'outcome': 'passed',
          'attempts': run.attempts,
          'durationMs': run.durationMs,
          'inputUsage': {
            'movement': run.movement.map((mode) => mode.name).toList(),
            'world': [
              for (final input in run.world.entries)
                {
                  'source': input.key.name,
                  'origins': input.value.map((origin) => origin.name).toList(),
                },
            ],
          },
        },
      });
}
