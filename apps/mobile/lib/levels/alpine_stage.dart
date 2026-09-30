import 'dart:convert';

import 'package:crypto/crypto.dart';

import 'level_document_v2.dart';
import 'level_json.dart';

class AlpineSection {
  AlpineSection(this.metadata, this.document);
  final Map<String, dynamic> metadata;
  final LevelDocumentV2 document;
  String get id => metadata['id'] as String;
  String get zone => metadata['zone'] as String;
  String get label => metadata['label'] as String;
  String get hint => metadata['hint'] as String;
  bool get scenic => metadata['scenic'] as bool;
}

/// Bundled sequence of ordinary bounded V2 maps; not a public level format.
class AlpineStage {
  AlpineStage._(this.sections, this.contentHash);
  final List<AlpineSection> sections;
  final String contentHash;
  String get title => 'Alpine Ascent';
  String get id => 'alpine-ascent';
  static Future<AlpineStage> load(Future<String> Function(String) read) async {
    final raw = jsonDecode(
      await read('assets/levels/alpine-ascent.stage.json'),
    );
    if (raw is! Map<String, dynamic> ||
        raw.length != 5 ||
        raw['schemaVersion'] != 1 ||
        raw['id'] != 'alpine-ascent' ||
        raw['rulesVersion'] != 'swaybound-1/alpine-1' ||
        raw['assetPackId'] != 'alpine-gouache-v1' ||
        raw['sections'] is! List) {
      throw const FormatException('Unsupported alpine stage.');
    }
    const zones = ['foothills', 'snowline', 'camp', 'upper', 'cliff', 'summit'];
    final rows = raw['sections'] as List;
    if (rows.length != zones.length) {
      throw const FormatException('Incomplete alpine route.');
    }
    final sections = <AlpineSection>[];
    for (var i = 0; i < rows.length; i++) {
      final row = rows[i];
      if (row is! Map<String, dynamic> ||
          row.length != 7 ||
          row['zone'] != zones[i] ||
          row['id'] != 'alpine-${zones[i]}' ||
          row['asset'] != 'assets/levels/alpine-${zones[i]}.region.json' ||
          row['scenic'] != (i == 2 || i == 5) ||
          row['label'] is! String ||
          row['hint'] is! String) {
        throw const FormatException('Invalid alpine region metadata.');
      }
      final level = LevelDocumentV2.parse(
        jsonDecode(await read(row['asset'] as String)),
      );
      if (level.contentHash != row['sha256'] ||
          level.assetPackId != 'alpine-gouache-v1') {
        throw const FormatException('Alpine region integrity mismatch.');
      }
      sections.add(AlpineSection(Map.unmodifiable(row), level));
    }
    return AlpineStage._(
      List.unmodifiable(sections),
      sha256.convert(utf8.encode(canonicalLevelJson(raw))).toString(),
    );
  }
}
