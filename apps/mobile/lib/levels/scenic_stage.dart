import 'dart:convert';

import 'package:crypto/crypto.dart';

import '../gameplay/scenic/scenic_fireworks.dart';
import '../gameplay/scenic/scenic_transition.dart';
import 'component_catalogue.dart';
import 'level_document_v2.dart';
import 'level_json.dart';
import 'level_document_v1.dart' show TerrainKind;

class ScenicSection {
  ScenicSection(this.metadata, this.document);
  final Map<String, dynamic> metadata;
  final LevelDocumentV2 document;
  String get zone => metadata['zone'] as String;
  String get label => metadata['label'] as String;
  String get hint => metadata['hint'] as String;
  String get travel => metadata['travel'] as String;
  String get transition => metadata['transition'] as String;
  List<String> get moments => (metadata['moments'] as List).cast<String>();
  // The incoming curtain must survive disposal of the previous region's art.
  String? get incomingTransition => switch (zone) {
    'dunes' => 'kiwi',
    'beach' => 'sand',
    'geothermal' => 'wave',
    'napier' => 'steam',
    'queenstown' => 'confetti',
    'milford' => 'mist',
    'tekapo' => 'waterfall',
    'street' => 'stars',
    'tower' => 'light',
    'orchard' => 'leaves',
    _ => null,
  };
  Set<String> get artIds => {
    'hero-${zone == 'orchard' ? 'forest' : zone}',
    'walk-${zone == 'orchard' ? 'forest' : zone}',
    zone == 'street' ? 'view-street-calm' : 'view-$zone',
    // Auckland's whole-scene plates already include its platform and crowd.
    // Avoid decoding unused prop atlases beside the high-resolution curtains.
    if (zone != 'street') ...{'nature', 'town', 'terrain', 'paths'},
    if (zone == 'tower') 'view-tower-outside',
    if (zone == 'street') ...ScenicFireworks.artIds,
    ...ScenicTransition.artIds(transition),
    if (incomingTransition != null)
      ...ScenicTransition.artIds(incomingTransition!),
    if (zone == 'tekapo') ...{'sky-meteor', 'sky-aurora'},
    if (zone == 'napier') 'napier-performance',
    if (zone == 'queenstown') 'lookout-queenstown',
    if (zone == 'beach') ...{'view-open-sea', 'carry-surf', 'surf-waves'},
    if (zone == 'orchard') ...{'orchard-visitors', 'orchard-terrain-props-v1'},
    if (travel != 'walk') 'ride-$travel',
  };
}

/// Private campaign composition over ordinary V2 maps, with no editor contract.
class ScenicStage {
  ScenicStage._(this.sections, this.contentHash);
  final List<ScenicSection> sections;
  final String contentHash;
  String get title => 'The Colours Along the Way';
  String get id => 'nz-scenic-journey';
  static const zones = [
    'forest',
    'dunes',
    'beach',
    'geothermal',
    'napier',
    'queenstown',
    'milford',
    'tekapo',
    'street',
    'tower',
    'orchard',
  ];
  static Future<ScenicStage> load(Future<String> Function(String) read) async {
    final text = await read('assets/levels/nz-scenic-journey.stage.json');
    if (utf8.encode(text).length > 65536) {
      throw const FormatException('Scenic manifest is too large.');
    }
    final raw = jsonDecode(text);
    if (raw is! Map<String, dynamic> ||
        raw.length != 5 ||
        raw['schemaVersion'] != 1 ||
        raw['id'] != 'nz-scenic-journey' ||
        raw['rulesVersion'] != 'swaybound-1/scenic-2' ||
        raw['assetPackId'] != 'nz-scenic-gouache-v1' ||
        raw['sections'] is! List ||
        (raw['sections'] as List).length != zones.length) {
      throw const FormatException('Unsupported scenic stage.');
    }
    final sections = <ScenicSection>[];
    for (var i = 0; i < zones.length; i++) {
      final row = raw['sections'][i];
      final zone = zones[i];
      if (row is! Map<String, dynamic> ||
          row.length != 8 ||
          row['zone'] != zone ||
          row['asset'] != 'assets/levels/scenic-$zone.region.json' ||
          row['label'] is! String ||
          row['hint'] is! String ||
          !['walk', 'sand', 'surf', 'row'].contains(row['travel']) ||
          ![
            'kiwi',
            'sand',
            'wave',
            'steam',
            'confetti',
            'mist',
            'waterfall',
            'stars',
            'light',
            'leaves',
          ].contains(row['transition']) ||
          row['moments'] is! List ||
          (row['moments'] as List).length > 2 ||
          (row['moments'] as List).any((e) => e is! String || e.length > 160)) {
        throw const FormatException('Invalid scenic region.');
      }
      final mapText = await read(row['asset'] as String);
      if (utf8.encode(mapText).length > 524288) {
        throw const FormatException('Scenic map is too large.');
      }
      final document = LevelDocumentV2.parse(jsonDecode(mapText));
      if (document.width < 16 ||
          document.width > 64 ||
          document.height != 18 ||
          document.contentHash != row['sha256'] ||
          document.entities.any(
            (e) => ![
              ComponentKind.playerSpawn,
              ComponentKind.goal,
              ComponentKind.checkpoint,
            ].contains(e.kind),
          ) ||
          document.terrain.any(
            (e) => ![TerrainKind.empty, TerrainKind.solid].contains(e),
          )) {
        throw const FormatException(
          'Scenic region integrity or safety mismatch.',
        );
      }
      // A complete supported corridor with closed side boundaries. No recovery
      // teleport or hidden death surface is used to make this route safe.
      for (var x = 0; x < document.width; x++) {
        if (document.terrain[15 * document.width + x] != TerrainKind.solid) {
          throw const FormatException(
            'Scenic corridor requires continuous support.',
          );
        }
      }
      for (var y = 0; y < 15; y++) {
        if (document.terrain[y * document.width] != TerrainKind.solid ||
            document.terrain[y * document.width + document.width - 1] !=
                TerrainKind.solid) {
          throw const FormatException('Scenic boundary is open.');
        }
      }
      sections.add(ScenicSection(Map.unmodifiable(row), document));
    }
    return ScenicStage._(
      List.unmodifiable(sections),
      sha256.convert(utf8.encode(canonicalLevelJson(raw))).toString(),
    );
  }
}
