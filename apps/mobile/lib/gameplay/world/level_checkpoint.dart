import 'dart:convert';

import '../run_completion.dart';

/// Portable checkpoint data. Native sessions, held input and raw media never
/// enter this record. Map-specific validation belongs to LevelSimulation.
class LevelCheckpoint {
  LevelCheckpoint._(this._data);
  static const formatVersion = 1;
  static const rulesVersion = 'swaybound-1/checkpoint-1';
  static const maxBytes = 131072;
  final Map<String, Object?> _data;

  factory LevelCheckpoint.decode(Object? value) {
    final encoded = jsonEncode(value);
    if (utf8.encode(encoded).length > maxBytes) {
      throw const FormatException('Checkpoint is too large.');
    }
    final row = checkpointMap(jsonDecode(encoded));
    if (row['version'] == 2) {
      if (row.length !=
              10 +
                  (row.containsKey('scenicFurthest') ? 1 : 0) +
                  (row.containsKey('scenicCameos') ? 1 : 0) ||
          row['rules'] != 'swaybound-1/section-checkpoint-1' ||
          row['contentHash'] is! String ||
          !RegExp(r'^[a-f0-9]{64}$').hasMatch(row['contentHash'] as String)) {
        throw const FormatException('Unsupported section checkpoint.');
      }
      checkpointInt(row['section'], 0, 47);
      checkpointInt(row['ticks'], 0, 72576000);
      checkpointInt(row['attempts'], 1, 999999);
      checkpointInt(row['deaths'], 0, 999999);
      if (row['local'] != null &&
          LevelCheckpoint.decode(row['local']).sectioned) {
        throw const FormatException('Nested stage checkpoint.');
      }
      if (row['scenicMark'] != null) checkpointInt(row['scenicMark'], 0, 3);
      if (row.containsKey('scenicFurthest')) {
        if (row['scenicMark'] == null) {
          throw const FormatException('Missing scenic marker.');
        }
        checkpointNumber(row['scenicFurthest'], min: 0, max: 2048);
      }
      if (row.containsKey('scenicCameos')) {
        final cameos = row['scenicCameos'];
        if (!row.containsKey('scenicFurthest') ||
            cameos is! List ||
            cameos.length != 4) {
          throw const FormatException('Invalid scenic cameos.');
        }
        for (final actor in cameos) {
          checkpointMap(actor);
        }
      }
      if (row['inputModes'] is! List ||
          (row['inputModes'] as List).any((e) => e is! String)) {
        throw const FormatException('Invalid stage input modes.');
      }
      RunInputUsage.fromModes((row['inputModes'] as List).cast<String>());
      return LevelCheckpoint._(row);
    }
    if (row.length != (row.containsKey('alpine') ? 11 : 10) ||
        row['version'] != formatVersion ||
        row['rules'] != rulesVersion ||
        row['contentHash'] is! String ||
        !RegExp(r'^[a-f0-9]{64}$').hasMatch(row['contentHash'] as String)) {
      throw const FormatException('Unsupported checkpoint.');
    }
    checkpointInt(row['checkpoint'], 0, 255);
    checkpointInt(row['ticks'], 0, 72576000);
    checkpointInt(row['attempts'], 1, 999999);
    checkpointInt(row['deaths'], 0, 999999);
    final visited = row['visited'];
    if (visited is! List ||
        visited.isEmpty ||
        visited.length > 256 ||
        visited.toSet().length != visited.length ||
        !visited.contains(row['checkpoint'])) {
      throw const FormatException('Invalid checkpoint markers.');
    }
    for (final index in visited) {
      checkpointInt(index, 0, 255);
    }
    final mechanisms = checkpointMap(row['mechanisms']);
    if (mechanisms.length > 256) {
      throw const FormatException('Too many checkpoint mechanisms.');
    }
    if (row.containsKey('alpine')) checkpointMap(row['alpine']);
    final modes = row['inputModes'];
    if (modes is! List || modes.any((e) => e is! String)) {
      throw const FormatException('Invalid checkpoint input modes.');
    }
    RunInputUsage.fromModes(modes.cast<String>());
    return LevelCheckpoint._(row);
  }

  bool get sectioned => _data['version'] == 2;
  int get section => _data['section'] as int;
  double? get scenicFurthest => (_data['scenicFurthest'] as num?)?.toDouble();
  List<Object?>? get scenicCameos => toJson()['scenicCameos'] as List<Object?>?;
  int? get scenicMark => _data['scenicMark'] as int?;
  LevelCheckpoint? get local =>
      _data['local'] == null ? null : LevelCheckpoint.decode(_data['local']);

  String get contentHash => _data['contentHash'] as String;
  int get checkpoint => _data['checkpoint'] as int;
  int get ticks => _data['ticks'] as int;
  int get attempts => _data['attempts'] as int;
  int get deaths => _data['deaths'] as int;
  List<int> get visited => List<int>.from(_data['visited'] as List);
  List<String> get inputModes => List<String>.from(_data['inputModes'] as List);
  Map<String, Object?>? get alpine =>
      _data['alpine'] == null ? null : checkpointMap(toJson()['alpine']);
  Map<String, Object?> get mechanisms => checkpointMap(toJson()['mechanisms']);
  Map<String, Object?> toJson() => checkpointMap(jsonDecode(jsonEncode(_data)));
}

Map<String, Object?> checkpointMap(Object? value) {
  if (value is! Map || value.keys.any((key) => key is! String)) {
    throw const FormatException('Invalid checkpoint object.');
  }
  return Map<String, Object?>.from(value);
}

int checkpointInt(Object? value, int min, int max) {
  if (value is! int || value < min || value > max) {
    throw const FormatException('Invalid checkpoint integer.');
  }
  return value;
}

double checkpointNumber(Object? value, {double min = -1e9, double max = 1e9}) {
  if (value is! num || !value.isFinite || value < min || value > max) {
    throw const FormatException('Invalid checkpoint number.');
  }
  return value.toDouble();
}

bool checkpointBool(Object? value) {
  if (value is! bool) throw const FormatException('Invalid checkpoint flag.');
  return value;
}
