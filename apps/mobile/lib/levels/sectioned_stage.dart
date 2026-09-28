import 'dart:convert';

import 'package:crypto/crypto.dart';

import 'level_document_v2.dart';
import 'level_json.dart';

/// Official offline composition. Version 2 contains four bounded regions;
/// ordinary V2 maps and the first-stage manifest retain their original limits.
class StageSection {
  StageSection(this.metadata, this.document);
  final Map<String, Object?> metadata;
  final LevelDocumentV2 document;
  String get id => metadata['id']! as String;
  String get zone => metadata['zone']! as String;
  String get label => metadata['label']! as String;
  String get hint => metadata['hint']! as String;
  int? get checkpoint => metadata['checkpoint'] as int?;
  bool get ferry => zone == 'ferry';
}

class SectionedStage {
  SectionedStage._(this.manifest, this.sections);
  final Map<String, Object?> manifest;
  final List<StageSection> sections;
  String get contentHash =>
      sha256.convert(utf8.encode(canonicalLevelJson(manifest))).toString();
  String get id => manifest['id']! as String;
  String get title => manifest['title']! as String;
  int get scenicSeconds => manifest['scenicSeconds']! as int;

  static Future<SectionedStage> load(
    String text,
    Future<String> Function(String asset) read,
  ) async {
    if (utf8.encode(text).length > 65536) {
      throw const FormatException('Stage manifest exceeds its limit.');
    }
    final raw = jsonDecode(text);
    if (raw is! Map<String, dynamic> ||
        raw.length != 7 ||
        ![1, 2].contains(raw['schemaVersion']) ||
        raw['id'] != 'glowworm-cavern' ||
        raw['rulesVersion'] != 'swaybound-1/cavern-1' ||
        raw['assetPackId'] != 'glowworm-gouache-v1' ||
        raw['title'] is! String ||
        (raw['title'] as String).length > 80 ||
        raw['scenicSeconds'] is! int ||
        raw['scenicSeconds'] < 90 ||
        raw['scenicSeconds'] > 180 ||
        raw['sections'] is! List ||
        raw['sections'].isEmpty ||
        raw['sections'].length > 48) {
      throw const FormatException('Unsupported sectioned stage.');
    }
    final sections = <StageSection>[];
    final regions = raw['schemaVersion'] == 2;
    if (regions && raw['sections'].length != 4) {
      throw const FormatException('Glowworm requires four continuous regions.');
    }
    final ids = <String>{};
    final checkpoints = <int>[];
    for (final row in raw['sections'] as List) {
      if (row is! Map<String, dynamic> ||
          row.length != 7 ||
          row['id'] is! String ||
          !ids.add(row['id']) ||
          row['asset'] is! String ||
          !(regions
                  ? RegExp(r'^glowworm-[a-z0-9-]+\.region\.json$')
                  : RegExp(r'^glowworm-[a-z0-9-]+\.v2\.json$'))
              .hasMatch(row['asset']) ||
          row['hash'] is! String ||
          ![
            'pasture',
            'entrance',
            'cave',
            'colony',
            'trial',
            'ferry',
          ].contains(row['zone']) ||
          row['label'] is! String ||
          (row['label'] as String).length > 80 ||
          row['hint'] is! String ||
          (row['hint'] as String).length > 600 ||
          (row['checkpoint'] != null &&
              (row['checkpoint'] is! int ||
                  row['checkpoint'] < 1 ||
                  row['checkpoint'] > 6))) {
        throw const FormatException('Invalid stage section.');
      }
      final data = jsonDecode(await read(row['asset']));
      final document = regions
          ? LevelDocumentV2.officialGlowwormRegion(data)
          : LevelDocumentV2.parse(data);
      if (document.contentHash != row['hash'] ||
          document.assetPackId != raw['assetPackId']) {
        throw const FormatException('Section content changed.');
      }
      final count = document.entities
          .where((e) => e.kind.name == 'checkpoint')
          .length;
      if (regions
          ? (count == 0 || row['checkpoint'] == null)
          : count != (row['checkpoint'] == null ? 0 : 1)) {
        throw const FormatException('Checkpoint metadata differs from map.');
      }
      if (row['checkpoint'] != null) {
        checkpoints.addAll(
          List.generate(count, (i) => (row['checkpoint'] as int) + i),
        );
      }
      sections.add(
        StageSection(freezeLevelJson(row)! as Map<String, Object?>, document),
      );
    }
    if (checkpoints.join(',') != '1,2,3,4,5,6' ||
        (regions &&
            sections.map((s) => s.zone).join(',') !=
                'pasture,entrance,colony,ferry') ||
        sections.last.zone != 'ferry' ||
        sections.where((s) => s.ferry).length != 1) {
      throw const FormatException(
        'Stage requires six ordered rests and a final ferry.',
      );
    }
    return SectionedStage._(
      freezeLevelJson(raw)! as Map<String, Object?>,
      List.unmodifiable(sections),
    );
  }
}
