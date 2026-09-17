import 'dart:convert';

import 'package:crypto/crypto.dart';

enum TerrainKind { empty, solid, oneWay }

enum ObjectKindV1 {
  playerSpawn,
  goal,
  spikeUp,
  spikeDown,
  spikeLeft,
  spikeRight,
}

class LevelIssue {
  const LevelIssue(this.path, this.code, this.message);
  final String path;
  final String code;
  final String message;
}

class LevelFormatException implements Exception {
  const LevelFormatException(this.issues);
  final List<LevelIssue> issues;

  @override
  String toString() =>
      issues.map((issue) => '${issue.path}: ${issue.message}').join('; ');
}

class LevelObjectV1 {
  const LevelObjectV1({required this.kind, required this.x, required this.y});
  final ObjectKindV1 kind;
  final int x;
  final int y;

  Map<String, Object> toJson() => {'kind': kind.name, 'x': x, 'y': y};
}

/// The immutable historical room format. Parsing is independent of Flutter,
/// assets, network access and gameplay construction.
class LevelDocumentV1 {
  LevelDocumentV1._(List<TerrainKind> terrain, List<LevelObjectV1> objects)
    : terrain = List.unmodifiable(terrain),
      objects = List.unmodifiable(objects);

  static const width = 32;
  static const height = 18;
  static const tileSize = 32;
  static const maxBytes = 65536;
  final List<TerrainKind> terrain;
  final List<LevelObjectV1> objects;

  LevelObjectV1 get spawn =>
      objects.singleWhere((o) => o.kind == ObjectKindV1.playerSpawn);
  LevelObjectV1 get goal =>
      objects.singleWhere((o) => o.kind == ObjectKindV1.goal);

  factory LevelDocumentV1.parse(Object? value) {
    final issues = validateLevelV1(value);
    if (issues.isNotEmpty) throw LevelFormatException(issues);
    final map = value! as Map;
    return LevelDocumentV1._(
      (map['terrain'] as List)
          .map((kind) => TerrainKind.values.byName(kind as String))
          .toList(),
      (map['objects'] as List).map((value) {
        final object = value as Map;
        return LevelObjectV1(
          kind: ObjectKindV1.values.byName(object['kind'] as String),
          x: (object['x'] as num).toInt(),
          y: (object['y'] as num).toInt(),
        );
      }).toList(),
    );
  }

  /// Keys are explicitly in JCS order. All V1 numbers are bounded integers;
  /// this is not a general floating-point JCS encoder for future schemas.
  Map<String, Object> toJson() => {
    'dimensions': {'height': height, 'tileSize': tileSize, 'width': width},
    'objects': objects.map((object) => object.toJson()).toList(),
    'schemaVersion': 1,
    'terrain': terrain.map((kind) => kind.name).toList(),
  };

  String get canonical => jsonEncode(toJson());
  String get contentHash => sha256.convert(utf8.encode(canonical)).toString();
}

List<LevelIssue> validateLevelV1(Object? value) {
  final issues = <LevelIssue>[];
  void issue(String path, String code, String message) =>
      issues.add(LevelIssue(path, code, message));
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

  if (value is! Map) {
    return [const LevelIssue(r'$', 'TYPE', 'Expected level object')];
  }
  try {
    _checkJson(value, <Object>{}, 0);
    if (utf8.encode(jsonEncode(value)).length > LevelDocumentV1.maxBytes) {
      return [
        const LevelIssue(
          r'$',
          'DOCUMENT_SIZE',
          'Level exceeds 65536 UTF-8 bytes',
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
  exact(value, ['schemaVersion', 'dimensions', 'terrain', 'objects'], r'$');
  if (value['schemaVersion'] != 1) {
    issue(r'$.schemaVersion', 'VERSION', 'Expected schemaVersion 1');
  }
  final dimensions = value['dimensions'];
  if (dimensions is! Map) {
    issue(r'$.dimensions', 'TYPE', 'Expected dimensions');
  } else {
    exact(dimensions, ['width', 'height', 'tileSize'], r'$.dimensions');
    for (final entry in {'width': 32, 'height': 18, 'tileSize': 32}.entries) {
      if (dimensions[entry.key] != entry.value) {
        issue(
          r'$.dimensions.' + entry.key,
          'DIMENSIONS',
          'Expected ${entry.value}',
        );
      }
    }
  }
  final terrain = value['terrain'];
  if (terrain is! List || terrain.length != 576) {
    issue(r'$.terrain', 'TILE_COUNT', 'Expected 576 row-major cells');
  } else {
    for (var index = 0; index < terrain.length; index++) {
      if (!TerrainKind.values.any((kind) => kind.name == terrain[index])) {
        issue(
          r'$.terrain['
              '$index]',
          'TERRAIN_KIND',
          'Unknown terrain',
        );
      }
    }
  }
  final objects = value['objects'];
  if (objects is! List || objects.length > 576) {
    issue(r'$.objects', 'OBJECT_COUNT', 'Expected at most 576 objects');
    return issues;
  }
  final positions = <String>{};
  var spawns = 0;
  var goals = 0;
  for (var index = 0; index < objects.length; index++) {
    final object = objects[index];
    final path =
        r'$.objects['
        '$index]';
    if (object is! Map) {
      issue(path, 'TYPE', 'Expected object');
      continue;
    }
    exact(object, ['kind', 'x', 'y'], path);
    final kind = object['kind'];
    if (!ObjectKindV1.values.any((item) => item.name == kind)) {
      issue('$path.kind', 'OBJECT_KIND', 'Unknown object kind');
    }
    if (kind == 'playerSpawn') spawns++;
    if (kind == 'goal') goals++;
    final x = object['x'];
    final y = object['y'];
    if (x is! num ||
        y is! num ||
        x != x.roundToDouble() ||
        y != y.roundToDouble() ||
        x < 0 ||
        x >= 32 ||
        y < 0 ||
        y >= 18) {
      issue(path, 'BOUNDS', 'Expected integer coordinates inside 32 × 18');
      continue;
    }
    if (!positions.add('${x.toInt()},${y.toInt()}')) {
      issue(path, 'OCCUPANCY', 'Only one object may occupy a cell');
    }
    final cell = y.toInt() * 32 + x.toInt();
    if ((kind == 'playerSpawn' || kind == 'goal') &&
        terrain is List &&
        cell < terrain.length &&
        terrain[cell] == 'solid') {
      issue(
        path,
        'SOLID_OCCUPANCY',
        'Spawn and goal cannot occupy solid terrain',
      );
    }
  }
  if (spawns != 1) {
    issue(r'$.objects', 'SPAWN_COUNT', 'Exactly one playerSpawn required');
  }
  if (goals != 1) {
    issue(r'$.objects', 'GOAL_COUNT', 'Exactly one goal required');
  }
  return issues;
}

void _checkJson(Object? value, Set<Object> ancestors, int depth) {
  if (depth > 64) throw const FormatException('JSON nesting exceeds 64');
  if (value == null || value is bool) return;
  if (value is num) {
    if (!value.isFinite) throw const FormatException('Nonfinite number');
    return;
  }
  if (value is String) {
    final units = value.codeUnits;
    for (var index = 0; index < units.length; index++) {
      final unit = units[index];
      if (unit >= 0xd800 && unit <= 0xdbff) {
        if (++index == units.length ||
            units[index] < 0xdc00 ||
            units[index] > 0xdfff) {
          throw const FormatException('Unpaired surrogate');
        }
      } else if (unit >= 0xdc00 && unit <= 0xdfff) {
        throw const FormatException('Unpaired surrogate');
      }
    }
    return;
  }
  if (!ancestors.add(value)) throw const FormatException('Cyclic JSON');
  try {
    if (value is List) {
      for (final child in value) {
        _checkJson(child, ancestors, depth + 1);
      }
    } else if (value is Map) {
      for (final entry in value.entries) {
        if (entry.key is! String) throw const FormatException('Non-string key');
        _checkJson(entry.key, ancestors, depth + 1);
        _checkJson(entry.value, ancestors, depth + 1);
      }
    } else {
      throw const FormatException('Non-JSON value');
    }
  } finally {
    ancestors.remove(value);
  }
}
