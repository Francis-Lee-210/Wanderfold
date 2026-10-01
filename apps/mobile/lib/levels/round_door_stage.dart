import 'dart:convert';

import 'package:crypto/crypto.dart';

import 'level_document_v2.dart';
import 'level_json.dart';
import 'round_door_course.dart';

class RoundDoorSection {
  RoundDoorSection(this.metadata, this.document)
    : course = RoundDoorCourse.parse(metadata['course'], document);
  final Map<String, dynamic> metadata;
  final LevelDocumentV2 document;
  final RoundDoorCourse course;
  String get zone => metadata['zone'] as String;
  String get label => metadata['label'] as String;
  String get hint => metadata['hint'] as String;
  bool get scenic => metadata['scenic'] as bool;
}

/// Official story metadata; maps retain the ordinary V2 size and component rules.
class RoundDoorStage {
  RoundDoorStage._(this.sections, this.contentHash);
  final List<RoundDoorSection> sections;
  final String contentHash;
  String get title => 'Beyond the Round Door';
  String get id => 'round-door-journey';
  static const zones = [
    'village',
    'threshold',
    'ash',
    'causeway',
    'companions',
    'return',
    'feast',
  ];
  static Future<RoundDoorStage> load(
    Future<String> Function(String) read,
  ) async {
    final raw = jsonDecode(
      await read('assets/levels/round-door-journey.stage.json'),
    );
    if (raw is! Map<String, dynamic> ||
        raw.length != 5 ||
        raw['schemaVersion'] != 1 ||
        raw['id'] != 'round-door-journey' ||
        raw['rulesVersion'] != 'swaybound-1/round-door-2' ||
        raw['assetPackId'] != 'round-door-gouache-v1' ||
        raw['sections'] is! List ||
        (raw['sections'] as List).length != zones.length) {
      throw const FormatException('Unsupported round-door stage.');
    }
    final sections = <RoundDoorSection>[];
    for (var i = 0; i < zones.length; i++) {
      final row = raw['sections'][i];
      if (row is! Map<String, dynamic> ||
          row.length != 8 ||
          row['zone'] != zones[i] ||
          row['id'] != 'round-door-${zones[i]}' ||
          row['asset'] != 'assets/levels/round-door-${zones[i]}.region.json' ||
          row['scenic'] !=
              ['threshold', 'companions', 'feast'].contains(zones[i]) ||
          row['label'] is! String ||
          row['hint'] is! String) {
        throw const FormatException('Invalid round-door region.');
      }
      final level = LevelDocumentV2.officialRoundDoorRegion(
        jsonDecode(await read(row['asset'] as String)),
      );
      if (level.contentHash != row['sha256'] ||
          level.assetPackId != 'round-door-gouache-v1') {
        throw const FormatException('Round-door region integrity mismatch.');
      }
      sections.add(RoundDoorSection(Map.unmodifiable(row), level));
    }
    return RoundDoorStage._(
      List.unmodifiable(sections),
      sha256.convert(utf8.encode(canonicalLevelJson(raw))).toString(),
    );
  }
}
