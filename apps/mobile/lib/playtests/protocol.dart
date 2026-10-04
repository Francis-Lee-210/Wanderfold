import 'dart:convert';
import 'dart:math';

import '../levels/component_catalogue.dart';
import '../levels/alpine_background.dart';
import '../levels/level_document_v1.dart';
import '../levels/level_document_v2.dart';
import '../levels/level_json.dart';

class PlaytestFormatException implements Exception {
  const PlaytestFormatException(this.message);
  final String message;
  @override
  String toString() => message;
}

Never _invalid(String message) => throw PlaytestFormatException(message);
Map<String, Object?> playtestObject(Object? value, List<String> keys) {
  if (value is! Map ||
      value.keys.any((key) => key is! String) ||
      value.length != keys.length ||
      keys.any((key) => !value.containsKey(key))) {
    _invalid('Unexpected playtest fields.');
  }
  return Map<String, Object?>.from(value);
}

String playtestId(Object? value) =>
    value is String &&
        RegExp(
          r'^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
          caseSensitive: false,
        ).hasMatch(value)
    ? value.toLowerCase()
    : _invalid('Invalid playtest identifier.');
String playtestToken(Object? value) =>
    value is String && RegExp(r'^[A-Za-z0-9_-]{43}$').hasMatch(value)
    ? value
    : _invalid('Invalid playtest credential.');
String playtestHash(Object? value) =>
    value is String && RegExp(r'^[a-f0-9]{64}$').hasMatch(value)
    ? value
    : _invalid('Invalid snapshot hash.');
int playtestInteger(Object? value, int min, int max) =>
    value is num &&
        value.isFinite &&
        value == value.roundToDouble() &&
        value >= min &&
        value <= max
    ? value.toInt()
    : _invalid('Playtest number is outside its supported range.');
DateTime playtestDate(Object? value) {
  if (value is! String ||
      !RegExp(r'^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$').hasMatch(value)) {
    _invalid('Invalid playtest timestamp.');
  }
  final date = DateTime.tryParse(value);
  if (date == null || date.toIso8601String() != value) {
    _invalid('Invalid playtest timestamp.');
  }
  return date;
}

String newCompletionId() {
  final random = Random.secure();
  final bytes = List.generate(16, (_) => random.nextInt(256));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  final hex = bytes
      .map((byte) => byte.toRadixString(16).padLeft(2, '0'))
      .join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

/// A scanned payload chooses a credential, never a network destination.
Map<String, String> parsePlaytestCredential(String text) {
  final value = text.trim();
  if (RegExp(r'^\d{6}$').hasMatch(value)) return {'pin': value};
  if (value.length > 256) {
    _invalid('Enter a six-digit PIN or Swaybound playtest link.');
  }
  final uri = Uri.tryParse(value);
  if (uri == null ||
      uri.scheme != 'swaybound' ||
      uri.host != 'play' ||
      uri.path != '/session' ||
      uri.hasPort ||
      uri.userInfo.isNotEmpty ||
      uri.hasFragment ||
      uri.queryParametersAll.length != 1 ||
      uri.queryParametersAll['token']?.length != 1) {
    _invalid('Enter a six-digit PIN or Swaybound playtest link.');
  }
  return {'token': playtestToken(uri.queryParameters['token'])};
}

/// Explicitly reviewed against the implemented mechanisms and paper renderer.
/// Catalogue presence alone is not evidence that a component can be executed.
const localPlaytestComponents = {
  ComponentKind.playerSpawn,
  ComponentKind.goal,
  ComponentKind.checkpoint,
  ComponentKind.spikeUp,
  ComponentKind.spikeDown,
  ComponentKind.spikeLeft,
  ComponentKind.spikeRight,
  ComponentKind.gate,
  ComponentKind.railPlatform,
  ComponentKind.windField,
  ComponentKind.stabilityBridge,
  ComponentKind.resonanceSwitch,
  ComponentKind.prismWheel,
  ComponentKind.prismBridge,
  ComponentKind.compassBeacon,
  ComponentKind.compassBridge,
  ComponentKind.echoBellows,
  ComponentKind.rhythmLock,
  ComponentKind.pitchBloom,
  ComponentKind.proximityWard,
  ComponentKind.ambientBloom,
  ComponentKind.pressureLift,
  ComponentKind.regionStar,
  ComponentKind.quietCrystal,
  ComponentKind.foldingBridge,
  ComponentKind.flameVent,
  ComponentKind.slideZone,
  ComponentKind.fallZone,
  ComponentKind.tiltElevator,
  ComponentKind.ferryPlatform,
};

/// Closed, reviewed ordinary-map capabilities; authoring catalogue presence
/// does not grant execution, and a test override may only narrow these sets.
const localPlaytestComponentsByPack = {
  'paper-theatre-v1': localPlaytestComponents,
  'glowworm-gouache-v1': {
    ComponentKind.gate,
    ComponentKind.railPlatform,
    ComponentKind.windField,
    ComponentKind.stabilityBridge,
    ComponentKind.resonanceSwitch,
    ComponentKind.rhythmLock,
    ComponentKind.playerSpawn,
    ComponentKind.goal,
    ComponentKind.checkpoint,
    ComponentKind.slope,
    ComponentKind.slideZone,
    ComponentKind.headlamp,
    ComponentKind.lightSwarm,
    ComponentKind.fixedLamp,
    ComponentKind.glowThread,
    ComponentKind.crumblingLedge,
    ComponentKind.lowArch,
    ComponentKind.spikeUp,
    ComponentKind.compassBridge,
    ComponentKind.foldingBridge,
    ComponentKind.prismBridge,
    ComponentKind.flameVent,
    ComponentKind.fallZone,
    ComponentKind.tiltElevator,
    ComponentKind.ferryPlatform,
    ComponentKind.spikeDown,
    ComponentKind.spikeLeft,
    ComponentKind.spikeRight,
  },
  'alpine-gouache-v1': {
    ComponentKind.gate,
    ComponentKind.railPlatform,
    ComponentKind.windField,
    ComponentKind.stabilityBridge,
    ComponentKind.resonanceSwitch,
    ComponentKind.rhythmLock,
    ComponentKind.playerSpawn,
    ComponentKind.goal,
    ComponentKind.checkpoint,
    ComponentKind.slope,
    ComponentKind.headlamp,
    ComponentKind.crumblingLedge,
    ComponentKind.rockfall,
    ComponentKind.avalanche,
    ComponentKind.blizzard,
    ComponentKind.fallZone,
    ComponentKind.climbWall,
    ComponentKind.piton,
    ComponentKind.foldingBridge,
    ComponentKind.prismBridge,
    ComponentKind.flameVent,
    ComponentKind.slideZone,
    ComponentKind.compassBridge,
    ComponentKind.tiltElevator,
    ComponentKind.ferryPlatform,
    ComponentKind.spikeUp,
    ComponentKind.spikeDown,
    ComponentKind.spikeLeft,
    ComponentKind.spikeRight,
  },
  'round-door-gouache-v1': {
    ComponentKind.railPlatform,
    ComponentKind.windField,
    ComponentKind.stabilityBridge,
    ComponentKind.resonanceSwitch,
    ComponentKind.rhythmLock,
    ComponentKind.playerSpawn,
    ComponentKind.goal,
    ComponentKind.checkpoint,
    ComponentKind.crumblingLedge,
    ComponentKind.rockfall,
    ComponentKind.flameVent,
    ComponentKind.spikeUp,
    ComponentKind.gate,
    ComponentKind.tiltElevator,
    ComponentKind.ferryPlatform,
    ComponentKind.foldingBridge,
    ComponentKind.prismBridge,
    ComponentKind.slideZone,
    ComponentKind.compassBridge,
    ComponentKind.fallZone,
    ComponentKind.spikeDown,
    ComponentKind.spikeLeft,
    ComponentKind.spikeRight,
  },
};

void validateLocalPlaytestRuntime(
  LevelDocumentV2 level, {
  Set<ComponentKind>? components,
}) {
  final supported = localPlaytestComponentsByPack[level.assetPackId];
  const versionTwo = {
    ComponentKind.slideZone,
    ComponentKind.windField,
    ComponentKind.spikeUp,
    ComponentKind.spikeDown,
    ComponentKind.spikeLeft,
    ComponentKind.spikeRight,
    ComponentKind.compassBridge,
    ComponentKind.prismBridge,
    ComponentKind.railPlatform,
    ComponentKind.pressureLift,
    ComponentKind.tiltElevator,
    ComponentKind.ferryPlatform,
  };
  if (supported == null ||
      level.retiredCameraIssues.isNotEmpty ||
      level.entities.any(
        (entity) =>
            !supported.contains(entity.kind) ||
            (components != null && !components.contains(entity.kind)) ||
            (entity.definitionVersion != 1 &&
                !(entity.definitionVersion == 2 &&
                    versionTwo.contains(entity.kind))),
      ) ||
      (level.alpineBackground != null &&
          level.alpineBackground != alpineBackgroundVersion)) {
    _invalid(
      'Update the app: this version does not support the map’s art, background or mechanisms.',
    );
  }
}

class PlaytestSnapshot {
  const PlaytestSnapshot({
    required this.id,
    required this.draftId,
    required this.revision,
    required this.title,
    required this.contentHash,
    required this.rulesVersion,
    required this.assetPackId,
    required this.createdAt,
    required this.document,
  });
  final String id, draftId, title, contentHash, rulesVersion, assetPackId;
  final int revision;
  final DateTime createdAt;
  final Object document;
}

class ResolvedPlaytest {
  const ResolvedPlaytest({
    required this.sessionId,
    required this.expiresAt,
    required this.snapshot,
    required this.grantId,
    required this.grantToken,
  });
  final String sessionId, grantId, grantToken;
  final DateTime expiresAt;
  final PlaytestSnapshot snapshot;
  factory ResolvedPlaytest.parse(
    Object? value, {
    DateTime? now,
    Set<ComponentKind>? components,
  }) {
    final record = playtestObject(value, [
      'sessionId',
      'expiresAt',
      'snapshot',
      'resultGrant',
    ]);
    final expiresAt = playtestDate(record['expiresAt']);
    if (!expiresAt.isAfter(now ?? DateTime.now())) {
      _invalid('This playtest has expired. Ask the author for a new one.');
    }
    final raw = playtestObject(record['snapshot'], [
      'id',
      'draftId',
      'draftRevision',
      'title',
      'schemaVersion',
      'rulesVersion',
      'assetPackId',
      'contentHash',
      'document',
      'createdAt',
    ]);
    final title = raw['title'];
    if (title is! String || title.trim().isEmpty || title.length > 80) {
      _invalid('Invalid playtest title.');
    }
    final version = raw['schemaVersion'];
    final Object document;
    final String hash, rules, pack;
    try {
      if (version == 1) {
        final level = LevelDocumentV1.parse(raw['document']);
        document = level;
        hash = level.contentHash;
        rules = 'legacy-1';
        pack = 'paper-theatre-v1';
      } else if (version == 2) {
        final level = LevelDocumentV2.parse(raw['document']);
        document = level;
        hash = level.contentHash;
        rules = level.rulesVersion;
        pack = level.assetPackId;
        validateLocalPlaytestRuntime(level, components: components);
        if (title != level.title) {
          _invalid('This app does not support the snapshot.');
        }
      } else {
        _invalid('Update the app to open this snapshot format.');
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
        _invalid(
          'Update the app: this map requests an unsupported scene, background or mechanism version.',
        );
      }
      _invalid('The downloaded map is invalid or incomplete.');
    }
    if (raw['rulesVersion'] != rules ||
        raw['assetPackId'] != pack ||
        !localPlaytestComponentsByPack.containsKey(pack)) {
      _invalid('This app does not support the snapshot rules or art pack.');
    }
    if (playtestHash(raw['contentHash']) != hash) {
      _invalid(
        'Snapshot hash mismatch. The downloaded map has not been opened.',
      );
    }
    final createdAt = playtestDate(raw['createdAt']);
    if (createdAt.isAfter(expiresAt)) _invalid('Invalid snapshot time bounds.');
    final grant = playtestObject(record['resultGrant'], [
      'id',
      'token',
      'expiresAt',
    ]);
    if (playtestDate(grant['expiresAt']) != expiresAt) {
      _invalid('Result credential expiry does not match its playtest.');
    }
    return ResolvedPlaytest(
      sessionId: playtestId(record['sessionId']),
      expiresAt: expiresAt,
      snapshot: PlaytestSnapshot(
        id: playtestId(raw['id']),
        draftId: playtestId(raw['draftId']),
        revision: playtestInteger(raw['draftRevision'], 1, 2147483646),
        title: title,
        contentHash: hash,
        rulesVersion: rules,
        assetPackId: pack,
        createdAt: createdAt,
        document: document,
      ),
      grantId: playtestId(grant['id']),
      grantToken: playtestToken(grant['token']),
    );
  }
}

class PlaytestReport {
  PlaytestReport._(this.json);
  final Map<String, Object?> json;
  String get id => json['clientResultId']! as String;
  String get contentHash => json['contentHash']! as String;
  String get snapshotId => json['snapshotId']! as String;
  String get canonical => canonicalLevelJson(json);
  factory PlaytestReport.parse(Object? value) {
    final Map<String, Object?> row;
    try {
      if (utf8.encode(canonicalLevelJson(value)).length > 8192) {
        _invalid('Completion report is too large.');
      }
      row = playtestObject(value, [
        'clientResultId',
        'snapshotId',
        'contentHash',
        'rulesVersion',
        'outcome',
        'attempts',
        'durationMs',
        'inputUsage',
      ]);
    } on PlaytestFormatException {
      rethrow;
    } on Object {
      _invalid('Invalid completion report.');
    }
    if (row['outcome'] != 'passed' ||
        !['legacy-1', 'swaybound-1'].contains(row['rulesVersion'])) {
      _invalid('Unsupported completion report.');
    }
    final usage = playtestObject(row['inputUsage'], ['movement', 'world']);
    List<String> choices(
      Object? value,
      List<String> allowed, {
      bool empty = false,
    }) {
      if (value is! List ||
          (!empty && value.isEmpty) ||
          value.length > allowed.length ||
          value.any((item) => !allowed.contains(item)) ||
          value.toSet().length != value.length) {
        _invalid('Invalid input modes.');
      }
      return value.cast<String>();
    }

    final movement = choices(usage['movement'], [
      'touch',
      'keyboard',
      'tapHold',
      'replay',
    ], empty: true);
    final rawWorld = usage['world'];
    if (rawWorld is! List || rawWorld.length > ChannelSource.values.length) {
      _invalid('Invalid world input usage.');
    }
    final sources = <String>{};
    final world = rawWorld.map((value) {
      final item = playtestObject(value, ['source', 'origins']);
      if (item['source'] is! String ||
          !ChannelSource.values.any(
            (source) => source.name == item['source'],
          ) ||
          !sources.add(item['source']! as String)) {
        _invalid('Unknown or repeated world input.');
      }
      return {
        'source': item['source'],
        'origins': choices(item['origins'], [
          'native',
          'equivalent',
          'replay',
          'synthetic',
        ]),
      };
    }).toList();
    return PlaytestReport._(
      freezeLevelJson({
            'clientResultId': playtestId(row['clientResultId']),
            'snapshotId': playtestId(row['snapshotId']),
            'contentHash': playtestHash(row['contentHash']),
            'rulesVersion': row['rulesVersion'],
            'outcome': 'passed',
            'attempts': playtestInteger(row['attempts'], 1, 100000),
            'durationMs': playtestInteger(row['durationMs'], 1, 86400000),
            'inputUsage': {'movement': movement, 'world': world},
          })!
          as Map<String, Object?>,
    );
  }
}
