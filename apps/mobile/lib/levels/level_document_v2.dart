import 'dart:convert';
import 'dart:math' as math;
import 'dart:typed_data';

import 'package:crypto/crypto.dart';

import 'alpine_background.dart';
import 'component_catalogue.dart';
import 'level_document_v1.dart';
import 'level_json.dart';

bool isMovingMarkedShore(ComponentKind kind, int version) =>
    version == 2 &&
    const {
      ComponentKind.railPlatform,
      ComponentKind.pressureLift,
      ComponentKind.ferryPlatform,
      ComponentKind.tiltElevator,
    }.contains(kind);

class GridPoint {
  const GridPoint(this.x, this.y);
  final int x;
  final int y;
  factory GridPoint.fromJson(Map value) =>
      GridPoint((value['x'] as num).toInt(), (value['y'] as num).toInt());
}

class GridRect extends GridPoint {
  const GridRect(super.x, super.y, this.width, this.height);
  final int width;
  final int height;
  factory GridRect.fromJson(Map value) => GridRect(
    (value['x'] as num).toInt(),
    (value['y'] as num).toInt(),
    (value['width'] as num).toInt(),
    (value['height'] as num).toInt(),
  );
}

class LevelEntity extends GridRect {
  LevelEntity._(Map<String, Object?> value)
    : id = value['id']! as String,
      kind = ComponentKind.values.byName(value['kind']! as String),
      definitionVersion = value['definitionVersion']! as int,
      parameters = value['parameters']! as Map<String, Object?>,
      binding = value['binding'] as String?,
      activation = value['activation'] == null
          ? null
          : GridRect.fromJson(value['activation']! as Map),
      track = List.unmodifiable(
        (value['track']! as List).map(
          (point) => GridPoint.fromJson(point as Map),
        ),
      ),
      super(
        value['x']! as int,
        value['y']! as int,
        value['width']! as int,
        value['height']! as int,
      );
  final String id;
  final ComponentKind kind;
  final int definitionVersion;
  final Map<String, Object?> parameters;
  final String? binding;
  final GridRect? activation;
  final List<GridPoint> track;
  bool get movingMarkedShore => isMovingMarkedShore(kind, definitionVersion);
  bool get fieldWindControl =>
      kind == ComponentKind.windField && definitionVersion == 2;
  int integer(String key) => parameters[key]! as int;
  bool flag(String key) => parameters[key]! as bool;
  String choice(String key) => parameters[key]! as String;
}

class LevelChannel {
  const LevelChannel(this.id, this.source, this.fallback);
  final String id;
  final ChannelSource source;
  final String fallback;
}

class SignalLink {
  const SignalLink(this.id, this.from, this.output, this.to, this.input);
  final String id;
  final String from;
  final String output;
  final String to;
  final String input;
}

class LevelDocumentV2 {
  LevelDocumentV2._(this._json, [this._officialAssetPack]) {
    final dimensions = _json['dimensions']! as Map;
    width = dimensions['width'] as int;
    height = dimensions['height'] as int;
    terrain = List.unmodifiable(
      (_json['terrain']! as List).map(
        (kind) => TerrainKind.values.byName(kind as String),
      ),
    );
    entities = List.unmodifiable(
      (_json['entities']! as List).map(
        (entity) => LevelEntity._(entity as Map<String, Object?>),
      ),
    );
    channels = List.unmodifiable(
      (_json['channels']! as List).map((raw) {
        final channel = raw as Map;
        return LevelChannel(
          channel['id'] as String,
          ChannelSource.values.byName(channel['source'] as String),
          channel['fallback'] as String,
        );
      }),
    );
    links = List.unmodifiable(
      (_json['links']! as List).map((raw) {
        final link = raw as Map;
        return SignalLink(
          link['id'] as String,
          link['from'] as String,
          link['output'] as String,
          link['to'] as String,
          link['input'] as String,
        );
      }),
    );
  }
  final Map<String, Object?> _json;
  final String? _officialAssetPack;
  bool get officialRegion => _officialAssetPack != null;
  List<LevelIssue> validateForSimulation() => [
    ..._validateLevelV2(
      _json,
      playable: true,
      officialAssetPack: _officialAssetPack,
    ),
    ...retiredCameraIssues,
  ];

  /// Historical documents remain readable; retired camera input cannot run.
  List<LevelIssue> get retiredCameraIssues => [
    for (var i = 0; i < entities.length; i++)
      if ({
        ComponentKind.colourLens,
        ComponentKind.shadowGate,
      }.contains(entities[i].kind))
        LevelIssue(
          '\$.entities[$i]',
          'RETIRED_MECHANISM',
          'Camera colour and brightness mechanisms have been retired. Remove this mechanism and its dependent gate before playing.',
        ),
    for (var i = 0; i < channels.length; i++)
      if ({
        ChannelSource.cameraHue,
        ChannelSource.cameraLuminance,
      }.contains(channels[i].source))
        LevelIssue(
          '\$.channels[$i]',
          'RETIRED_CHANNEL',
          'Camera gameplay input is no longer supported.',
        ),
  ];
  late final int width;
  late final int height;
  late final List<TerrainKind> terrain;
  late final List<LevelEntity> entities;
  late final List<LevelChannel> channels;
  late final List<SignalLink> links;
  String get title => _json['title']! as String;
  String get rulesVersion => _json['rulesVersion']! as String;
  String get assetPackId => _json['assetPackId']! as String;
  String? get themeId => _json['themeId'] as String?;
  String? get alpineBackground => _json['alpineBackground'] as String?;
  Map<String, Object?> toJson() => _json;
  String get canonical => canonicalLevelJson(_json);
  String get contentHash => sha256.convert(utf8.encode(canonical)).toString();
  factory LevelDocumentV2.parse(Object? value, {bool playable = true}) {
    final issues = validateLevelV2(value, playable: playable);
    if (issues.isNotEmpty) {
      throw LevelFormatException(List.unmodifiable(issues));
    }
    return LevelDocumentV2._(freezeLevelJson(value)! as Map<String, Object?>);
  }

  /// Trusted offline 5-1 regions only. Public/editor parsing keeps V2 limits.
  factory LevelDocumentV2.officialGlowwormRegion(Object? value) =>
      LevelDocumentV2._official(value, 'glowworm-gouache-v1');

  /// Explicit offline 5-3 caller; neither a theme nor a JSON flag opts in.
  factory LevelDocumentV2.officialRoundDoorRegion(Object? value) =>
      LevelDocumentV2._official(value, 'round-door-gouache-v1');

  factory LevelDocumentV2._official(Object? value, String pack) {
    final issues = _validateLevelV2(
      value,
      playable: true,
      officialAssetPack: pack,
    );
    if (issues.isNotEmpty) {
      throw LevelFormatException(List.unmodifiable(issues));
    }
    return LevelDocumentV2._(
      freezeLevelJson(value)! as Map<String, Object?>,
      pack,
    );
  }
  List<LevelEntity> get signalOrder {
    final degrees = {for (final entity in entities) entity.id: 0};
    final outgoing = <String, List<String>>{};
    for (final link in links) {
      degrees[link.to] = degrees[link.to]! + 1;
      (outgoing[link.from] ??= []).add(link.to);
    }
    final ready = degrees.keys.where((id) => degrees[id] == 0).toList()..sort();
    final byId = {for (final entity in entities) entity.id: entity};
    final result = <LevelEntity>[];
    while (ready.isNotEmpty) {
      final id = ready.removeAt(0);
      result.add(byId[id]!);
      for (final next in outgoing[id] ?? <String>[]) {
        degrees[next] = degrees[next]! - 1;
        if (degrees[next] == 0) {
          ready.add(next);
          ready.sort();
        }
      }
    }
    return List.unmodifiable(result);
  }
}

List<LevelIssue> validateLevelV2(Object? value, {bool playable = true}) {
  return _validateLevelV2(value, playable: playable);
}

List<LevelIssue> _validateLevelV2(
  Object? value, {
  bool playable = true,
  String? officialAssetPack,
}) {
  final catalogue = ComponentCatalogue.standard;
  int limit(String key) => officialAssetPack != null
      ? switch (key) {
          'maxWidth' => 512,
          'maxHeight' => 48,
          'cells' => 512 * 48,
          'entities' => 128,
          'bytes' => 786432,
          _ => catalogue.limit(key),
        }
      : catalogue.limit(key);
  final issues = <LevelIssue>[];
  void issue(String path, String code, String message) {
    if (issues.length < limit('issues') - 1) {
      issues.add(LevelIssue(path, code, message));
    } else if (issues.length == limit('issues') - 1) {
      issues.add(
        const LevelIssue(
          r'$',
          'ISSUE_LIMIT',
          'Further issues omitted; fix the reported issues and validate again',
        ),
      );
    }
  }

  void exact(Map record, List<String> keys, String path) {
    for (final key in record.keys) {
      if (!keys.contains(key)) {
        issue('$path.$key', 'UNKNOWN_FIELD', 'Unknown field');
      }
    }
    for (final key in keys) {
      if (!record.containsKey(key)) {
        issue('$path.$key', 'REQUIRED', 'Required field');
      }
    }
  }

  bool identifier(Object? id) =>
      id is String && RegExp(r'^[A-Za-z][A-Za-z0-9_-]{0,63}$').hasMatch(id);
  if (value is! Map) {
    return [const LevelIssue(r'$', 'TYPE', 'Expected level object')];
  }
  if (officialAssetPack != null && value['assetPackId'] != officialAssetPack) {
    return [
      const LevelIssue(
        r'$.assetPackId',
        'ASSET_PACK',
        'Matching official region asset pack required',
      ),
    ];
  }
  try {
    if (utf8.encode(canonicalLevelJson(value)).length > limit('bytes')) {
      return [
        LevelIssue(
          r'$',
          'DOCUMENT_SIZE',
          'Maximum ${limit('bytes')} UTF-8 bytes',
        ),
      ];
    }
  } on Object {
    return [
      const LevelIssue(
        r'$',
        'JSON_DATA',
        'Expected finite, acyclic Unicode JSON data',
      ),
    ];
  }
  exact(value, [
    'schemaVersion',
    'rulesVersion',
    'assetPackId',
    'title',
    'dimensions',
    'terrain',
    'decorations',
    'channels',
    'entities',
    'links',
    if (value.containsKey('themeId')) 'themeId',
    if (value.containsKey('alpineBackground')) 'alpineBackground',
  ], r'$');
  if (value['schemaVersion'] != 2) {
    issue(r'$.schemaVersion', 'VERSION', 'Expected schemaVersion 2');
  }
  if (value['rulesVersion'] != catalogue.rulesVersion) {
    issue(r'$.rulesVersion', 'RULES_VERSION', 'Unsupported rules version');
  }
  if (!catalogue.assetPacks.contains(value['assetPackId'])) {
    issue(r'$.assetPackId', 'ASSET_PACK', 'Unknown asset pack');
  }
  const themePacks = {
    'glowworm-outdoor': 'glowworm-gouache-v1',
    'glowworm-cave': 'glowworm-gouache-v1',
    'alpine-rain': 'alpine-gouache-v1',
    'alpine-snow': 'alpine-gouache-v1',
    'alpine-storm': 'alpine-gouache-v1',
    'alpine-cliff': 'alpine-gouache-v1',
    'round-door-pastoral': 'round-door-gouache-v1',
    'round-door-volcanic': 'round-door-gouache-v1',
  };
  if (value.containsKey('themeId') &&
      (!themePacks.containsKey(value['themeId']) ||
          themePacks[value['themeId']] != value['assetPackId'])) {
    issue(r'$.themeId', 'THEME', 'Unknown theme or incompatible asset pack');
  }
  final title = value['title'];
  if (title is! String ||
      title.length > 80 ||
      (playable && title.trim().isEmpty)) {
    issue(
      r'$.title',
      'TITLE',
      'Expected a title of at most 80 UTF-16 units; playable levels need a name',
    );
  }
  final dimensions = value['dimensions'];
  if (dimensions is! Map) {
    issue(r'$.dimensions', 'DIMENSIONS', 'Expected dimensions');
    return issues;
  }
  exact(dimensions, ['width', 'height', 'tileSize'], r'$.dimensions');
  if (value.containsKey('alpineBackground') &&
      (value['alpineBackground'] != alpineBackgroundVersion ||
          value['assetPackId'] != 'alpine-gouache-v1' ||
          themePacks[value['themeId']] != 'alpine-gouache-v1' ||
          dimensions['width'] != 32 ||
          !boundedInteger(dimensions['height'], 12, 512))) {
    issue(
      r'$.alpineBackground',
      'ALPINE_BACKGROUND',
      'Mountain modules require their declared version, an Alpine theme, width 32 and height 12–512',
    );
  }
  if (!boundedInteger(
        dimensions['width'],
        catalogue.limit('minWidth'),
        limit('maxWidth'),
      ) ||
      !boundedInteger(
        dimensions['height'],
        catalogue.limit('minHeight'),
        limit('maxHeight'),
      ) ||
      (dimensions['width'] as num) >
          limit('cells') ~/ (dimensions['height'] as num) ||
      dimensions['tileSize'] != 32) {
    issue(
      r'$.dimensions',
      'DIMENSIONS',
      'Expected integer dimensions at least 16 × 12, at most ${limit('cells')} cells, and tileSize 32${officialAssetPack != null ? '; official regions are at most 512 × 48' : ''}',
    );
    return issues;
  }
  final width = (dimensions['width'] as num).toInt();
  final height = (dimensions['height'] as num).toInt();
  final cells = width * height;
  final terrain = value['terrain'];
  void checkLayer(Object? layer, List<String> kinds, String path) {
    if (layer is! List || layer.length != cells) {
      issue(path, 'TILE_COUNT', 'Expected $cells row-major cells');
      return;
    }
    for (
      var index = 0;
      index < layer.length && issues.length < limit('issues');
      index++
    ) {
      if (!kinds.contains(layer[index])) {
        issue('$path[$index]', 'TILE_KIND', 'Unknown tile');
      }
    }
  }

  checkLayer(
    terrain,
    TerrainKind.values.map((kind) => kind.name).toList(),
    r'$.terrain',
  );
  final decorations = value['decorations'];
  if (decorations is! Map) {
    issue(r'$.decorations', 'TYPE', 'Expected decoration layers');
  } else {
    exact(decorations, ['back', 'front'], r'$.decorations');
    for (final name in ['back', 'front']) {
      checkLayer(
        decorations[name],
        catalogue.decorationKinds,
        r'$.decorations.' + name,
      );
    }
  }
  // Constant-time swept-rectangle checks after one bounded terrain pass.
  final stride = width + 1;
  final solid = Uint32List(stride * (height + 1));
  final solidOrLedge = Uint32List(solid.length);
  if (terrain is List && terrain.length == cells) {
    for (var y = 0; y < height; y++) {
      var rowSolid = 0;
      var rowBlocked = 0;
      for (var x = 0; x < width; x++) {
        final tile = terrain[y * width + x];
        if (tile == 'solid') rowSolid++;
        if (tile == 'solid' || tile == 'oneWay') rowBlocked++;
        final index = (y + 1) * stride + x + 1;
        solid[index] = solid[index - stride] + rowSolid;
        solidOrLedge[index] = solidOrLedge[index - stride] + rowBlocked;
      }
    }
  }
  int terrainCount(Uint32List table, int x, int y, int w, int h) =>
      table[(y + h) * stride + x + w] -
      table[y * stride + x + w] -
      table[(y + h) * stride + x] +
      table[y * stride + x];

  List boundedArray(Object? items, String key, String path) {
    if (items is! List || items.length > limit(key)) {
      issue(path, 'COUNT', 'Expected at most ${limit(key)} entries');
      return [];
    }
    return items;
  }

  bool rectangle(Map item, String path) {
    final valid =
        boundedInteger(item['x'], 0, width - 1) &&
        boundedInteger(item['y'], 0, height - 1) &&
        boundedInteger(item['width'], 1, width) &&
        boundedInteger(item['height'], 1, height) &&
        (item['x'] as num) + (item['width'] as num) <= width &&
        (item['y'] as num) + (item['height'] as num) <= height;
    if (!valid) {
      issue(
        path,
        'BOUNDS',
        'Expected a positive integer rectangle inside the map',
      );
    }
    return valid;
  }

  final channelMap = <String, Map>{};
  final sources = {
    for (final source in ChannelSource.values) source.name: source,
  };
  final kinds = {for (final kind in ComponentKind.values) kind.name: kind};
  final channelValues = boundedArray(
    value['channels'],
    'channels',
    r'$.channels',
  );
  for (var index = 0; index < channelValues.length; index++) {
    final channel = channelValues[index];
    final path =
        r'$.channels['
        '$index]';
    if (channel is! Map) {
      issue(path, 'TYPE', 'Expected channel');
      continue;
    }
    exact(channel, ['id', 'source', 'fallback'], path);
    if (!identifier(channel['id'])) {
      issue('$path.id', 'ID', 'Expected a stable identifier');
    } else {
      final id = channel['id'] as String;
      if (channelMap.containsKey(id)) {
        issue('$path.id', 'DUPLICATE_ID', 'Duplicate channel ID');
      }
      channelMap[id] = channel;
    }
    final source = sources[channel['source']];
    if (source == null) {
      issue('$path.source', 'CHANNEL_SOURCE', 'Unknown derived channel');
    } else if (channel['fallback'] != catalogue.channels[source]!['fallback']) {
      issue(
        '$path.fallback',
        'FALLBACK',
        'Expected the declared equivalent control',
      );
    }
  }
  final entityMap = <String, Map>{};
  final usedChannels = <String>{};
  final occupied = <int>{};
  var spawns = 0;
  var goals = 0;
  final entityValues = boundedArray(
    value['entities'],
    'entities',
    r'$.entities',
  );
  for (var index = 0; index < entityValues.length; index++) {
    final entity = entityValues[index];
    final path =
        r'$.entities['
        '$index]';
    if (entity is! Map) {
      issue(path, 'TYPE', 'Expected entity');
      continue;
    }
    exact(entity, [
      'id',
      'kind',
      'definitionVersion',
      'x',
      'y',
      'width',
      'height',
      'rotation',
      'parameters',
      'binding',
      'activation',
      'track',
    ], path);
    if (!identifier(entity['id'])) {
      issue('$path.id', 'ID', 'Expected a stable identifier');
    } else {
      final id = entity['id'] as String;
      if (entityMap.containsKey(id)) {
        issue('$path.id', 'DUPLICATE_ID', 'Duplicate component ID');
      }
      entityMap[id] = entity;
    }
    final kind = kinds[entity['kind']];
    if (kind == null) {
      issue('$path.kind', 'COMPONENT_KIND', 'Unknown component');
      continue;
    }
    final definition = catalogue.components[kind]!;
    if (!definition.supportedVersions.contains(entity['definitionVersion'])) {
      issue(
        '$path.definitionVersion',
        'DEFINITION_VERSION',
        'Unsupported component version',
      );
    }
    if (entity['rotation'] != 0) {
      issue(
        '$path.rotation',
        'ROTATION',
        'This component supports only its authored orientation',
      );
    }
    if (kind == ComponentKind.playerSpawn) spawns++;
    if (kind == ComponentKind.goal) goals++;
    final boundsValid = rectangle(entity, path);
    final footprintValid =
        boundedInteger(
          entity['width'],
          definition.width[0],
          definition.width[1],
        ) &&
        boundedInteger(
          entity['height'],
          definition.height[0],
          definition.height[1],
        );
    if (!footprintValid) {
      issue(
        path,
        'FOOTPRINT',
        'Dimensions do not match the component definition',
      );
    }
    void checkTerrain(int x, int y, int w, int h, String location) {
      if (definition.terrain == 'any') return;
      final table = definition.terrain == 'empty' ? solidOrLedge : solid;
      if (terrainCount(table, x, y, w, h) > 0) {
        issue(
          location,
          'TERRAIN_OCCUPANCY',
          'Component footprint intersects incompatible terrain',
        );
      }
    }

    GridRect? bounds;
    if (boundsValid && footprintValid) {
      bounds = GridRect.fromJson(entity);
      final sweep = kind == ComponentKind.foldingBridge
          ? GridRect(
              bounds.x,
              bounds.y - bounds.width,
              bounds.width,
              bounds.width + bounds.height,
            )
          : bounds;
      if (sweep.y < 0) {
        issue(
          path,
          'SWEEP_BOUNDS',
          'The upright bridge and its complete folding area must remain inside the map',
        );
      } else {
        checkTerrain(sweep.x, sweep.y, sweep.width, sweep.height, path);
      }
      if (sweep.y >= 0 && definition.occupancy == 'exclusive') {
        var collision = false;
        for (var dy = 0; dy < sweep.height; dy++) {
          for (var dx = 0; dx < sweep.width; dx++) {
            if (!occupied.add((sweep.y + dy) * width + sweep.x + dx)) {
              collision = true;
            }
          }
        }
        if (collision) {
          issue(path, 'OCCUPANCY', 'Exclusive component footprints overlap');
        }
      }
    }
    final parameters = entity['parameters'];
    if (parameters is! Map) {
      issue('$path.parameters', 'TYPE', 'Expected parameter object');
    } else {
      exact(
        parameters,
        definition
            .parametersForVersion(
              entity['definitionVersion'] is int
                  ? entity['definitionVersion'] as int
                  : 1,
            )
            .keys
            .toList(),
        '$path.parameters',
      );
      for (final entry
          in definition
              .parametersForVersion(
                entity['definitionVersion'] is int
                    ? entity['definitionVersion'] as int
                    : 1,
              )
              .entries) {
        final parameter = entry.value! as Map;
        final current = parameters[entry.key];
        final valid = switch (parameter['type']) {
          'integer' => boundedInteger(
            current,
            parameter['min'] as num,
            parameter['max'] as num,
          ),
          'boolean' => current is bool,
          _ =>
            current is String &&
                (parameter['values'] as List).contains(current),
        };
        if (!valid) {
          issue(
            '$path.parameters.${entry.key}',
            'PARAMETER',
            'Parameter does not match its declared type or range',
          );
        }
      }
    }
    final travelling =
        kind == ComponentKind.ferryPlatform ||
        kind == ComponentKind.tiltElevator;
    GridRect? travellingArea;
    if (definition.sources.isNotEmpty) {
      final channel = channelMap[entity['binding']];
      final channelSource = channel == null ? null : sources[channel['source']];
      final compatibleSource = kind == ComponentKind.windField
          ? channelSource == ChannelSource.audioLevel ||
                channelSource ==
                    (entity['definitionVersion'] == 2 &&
                            parameters is Map &&
                            parameters['axis'] == 'horizontal'
                        ? ChannelSource.tiltX
                        : ChannelSource.tiltY)
          : definition.sources.contains(channelSource);
      if (channel == null || !compatibleSource) {
        issue(
          '$path.binding',
          'BINDING',
          'Expected a compatible declared channel',
        );
      } else {
        usedChannels.add(channel['id'] as String);
      }
      final activation = entity['activation'];
      if (entity['definitionVersion'] == 2 &&
          (isMovingMarkedShore(kind, 2) || kind == ComponentKind.windField)) {
        if (activation != null) {
          issue(
            '$path.activation',
            'ACTIVATION',
            'Version 2 control regions are automatic and require null activation',
          );
        }
      } else if (activation is! Map) {
        issue(
          '$path.activation',
          'ACTIVATION',
          'Sensor components require an explicit activation area',
        );
      } else {
        exact(activation, ['x', 'y', 'width', 'height'], '$path.activation');
        if (rectangle(activation, '$path.activation') && travelling) {
          travellingArea = GridRect.fromJson(activation);
          if (bounds != null &&
              (travellingArea.y >= bounds.y ||
                  travellingArea.y + travellingArea.height < bounds.y ||
                  travellingArea.x + travellingArea.width <= bounds.x ||
                  travellingArea.x >= bounds.x + bounds.width)) {
            issue(
              '$path.activation',
              'ACTIVATION_DECK',
              'The travelling activation area must reach the deck from above and overlap its width',
            );
          }
        }
      }
    } else if (entity['binding'] != null || entity['activation'] != null) {
      issue(path, 'UNEXPECTED_BINDING', 'This component has no sensor input');
    }
    final track = boundedArray(entity['track'], 'trackPoints', '$path.track');
    if (definition.track == 'none') {
      if (track.isNotEmpty) {
        issue(
          '$path.track',
          'TRACK',
          'This component does not support a track',
        );
      }
    } else {
      if (track.length < 2) {
        issue('$path.track', 'TRACK', 'Expected at least two track points');
      }
      GridPoint? previous;
      var travelDirection = 0;
      for (var pointIndex = 0; pointIndex < track.length; pointIndex++) {
        final point = track[pointIndex];
        final pointPath = '$path.track[$pointIndex]';
        if (point is! Map) {
          issue(pointPath, 'TYPE', 'Expected track point');
          continue;
        }
        exact(point, ['x', 'y'], pointPath);
        if (bounds == null ||
            !boundedInteger(point['x'], 0, width - bounds.width) ||
            !boundedInteger(point['y'], 0, height - bounds.height)) {
          issue(
            pointPath,
            'TRACK_BOUNDS',
            'Track footprint must remain inside the map',
          );
          continue;
        }
        final current = GridPoint.fromJson(point);
        if ((definition.track == 'horizontal' && current.y != bounds.y) ||
            (definition.track == 'vertical' && current.x != bounds.x)) {
          issue(pointPath, 'TRACK_AXIS', 'Track must follow its declared axis');
        }
        if (pointIndex == 0 &&
            (current.x != bounds.x || current.y != bounds.y)) {
          issue(pointPath, 'TRACK_ANCHOR', 'Track starts at the entity anchor');
        }
        if (travellingArea != null) {
          final ax = travellingArea.x + current.x - bounds.x;
          final ay = travellingArea.y + current.y - bounds.y;
          if (ax < 0 ||
              ay < 0 ||
              ax + travellingArea.width > width ||
              ay + travellingArea.height > height) {
            issue(
              pointPath,
              'TRACK_ACTIVATION_BOUNDS',
              'The travelling activation area must remain inside the map along the full track',
            );
          }
        }
        if (previous != null) {
          if (current.x == previous.x && current.y == previous.y) {
            issue(
              pointPath,
              'TRACK_SEGMENT',
              'Adjacent track points must differ',
            );
          }
          if (travelling) {
            final direction =
                (definition.track == 'horizontal'
                        ? current.x - previous.x
                        : current.y - previous.y)
                    .sign;
            if (direction != 0 &&
                travelDirection != 0 &&
                direction != travelDirection) {
              issue(
                pointPath,
                'TRACK_DIRECTION',
                'Vehicle tracks must progress in one direction without reversing or overlapping',
              );
            }
            if (direction != 0) travelDirection = direction;
          }
          if (current.x == previous.x || current.y == previous.y) {
            checkTerrain(
              math.min(previous.x, current.x),
              math.min(previous.y, current.y),
              (current.x - previous.x).abs() + bounds.width,
              (current.y - previous.y).abs() + bounds.height,
              pointPath,
            );
          }
        }
        previous = current;
      }
    }
  }
  if (spawns > 1 || (playable && spawns != 1)) {
    issue(
      r'$.entities',
      'SPAWN_COUNT',
      'Playable levels require exactly one spawn; drafts allow at most one',
    );
  }
  if (goals > 1 || (playable && goals != 1)) {
    issue(
      r'$.entities',
      'GOAL_COUNT',
      'Playable levels require exactly one goal; drafts allow at most one',
    );
  }
  if (playable) {
    for (final id in channelMap.keys) {
      if (!usedChannels.contains(id)) {
        issue(r'$.channels', 'UNUSED_CHANNEL', 'Remove unused channel $id');
      }
    }
  }
  final linkIds = <String>{};
  final destinations = <String>{};
  final fanOut = <String, int>{};
  final graph = <String, List<String>>{};
  final linkValues = boundedArray(value['links'], 'links', r'$.links');
  for (var index = 0; index < linkValues.length; index++) {
    final link = linkValues[index];
    final path =
        r'$.links['
        '$index]';
    if (link is! Map) {
      issue(path, 'TYPE', 'Expected signal link');
      continue;
    }
    exact(link, ['id', 'from', 'output', 'to', 'input'], path);
    if (!identifier(link['id'])) {
      issue('$path.id', 'ID', 'Expected a stable identifier');
    } else if (!linkIds.add(link['id'] as String)) {
      issue('$path.id', 'DUPLICATE_ID', 'Duplicate link ID');
    }
    final from = entityMap[link['from']];
    final to = entityMap[link['to']];
    if (from == null ||
        to == null ||
        !kinds.containsKey(from['kind']) ||
        !kinds.containsKey(to['kind'])) {
      issue(
        path,
        'LINK_TARGET',
        'Both endpoints must identify existing components',
      );
      continue;
    }
    final outputs = catalogue.components[kinds[from['kind']]]!.outputs;
    final inputs = catalogue.components[kinds[to['kind']]]!.inputs;
    if (!outputs.containsKey(link['output']) ||
        !inputs.containsKey(link['input'])) {
      issue(path, 'LINK_PORT', 'Unknown source or target port');
    } else if (outputs[link['output']] != inputs[link['input']]) {
      issue(
        path,
        'SIGNAL_TYPE',
        'Connected ports must have the same signal type',
      );
    }
    if (!destinations.add('${to['id']}:${link['input']}')) {
      issue(path, 'FAN_IN', 'A target port accepts only one source');
    }
    final id = from['id'] as String;
    fanOut[id] = (fanOut[id] ?? 0) + 1;
    if (fanOut[id]! > catalogue.limit('fanOut')) {
      issue(path, 'FAN_OUT', 'A source component supports at most eight links');
    }
    (graph[id] ??= []).add(to['id'] as String);
  }
  final visiting = <String>{};
  final visited = <String>{};
  bool cyclic(String id) {
    if (visiting.contains(id)) return true;
    if (visited.contains(id)) return false;
    visiting.add(id);
    for (final next in graph[id] ?? <String>[]) {
      if (cyclic(next)) return true;
    }
    visiting.remove(id);
    visited.add(id);
    return false;
  }

  if (entityMap.keys.any(cyclic)) {
    issue(
      r'$.links',
      'SIGNAL_CYCLE',
      'Signal links must form an acyclic graph',
    );
  }
  return issues;
}
