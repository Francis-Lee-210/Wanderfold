import 'dart:convert';
import 'dart:io';

import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

class V2Room {
  V2Room() {
    data =
        jsonDecode(
              File(
                '../../docs/evidence/2026-09-08-editor/authored-map.v2.json',
              ).readAsStringSync(),
            )
            as Map<String, dynamic>;
    data['terrain'] = List.generate(
      576,
      (index) => index >= 17 * 32 ? 'solid' : 'empty',
    );
    data['entities'] = [];
    data['channels'] = [];
    data['links'] = [];
    add(ComponentKind.playerSpawn, 'start', 2, 16);
    add(ComponentKind.goal, 'exit', 29, 16);
  }
  late final Map<String, dynamic> data;
  Map<String, Object?> add(
    ComponentKind kind,
    String id,
    int x,
    int y, {
    Map<String, Object?> parameters = const {},
    List<Map<String, int>>? track,
  }) {
    final def = ComponentCatalogue.standard.components[kind]!;
    final source = kind == ComponentKind.windField
        ? ChannelSource.tiltY
        : def.sources.isEmpty
        ? null
        : def.sources.first;
    final binding = source == null ? null : 'channel-${source.name}';
    if (source != null &&
        !(data['channels'] as List).any(
          (channel) => channel['id'] == binding,
        )) {
      data['channels'].add({
        'id': binding,
        'source': source.name,
        'fallback': ComponentCatalogue.standard.channels[source]!['fallback'],
      });
    }
    final entity = <String, Object?>{
      'id': id,
      'kind': kind.name,
      'definitionVersion': 1,
      'x': x,
      'y': y,
      'width': def.width[2],
      'height': def.height[2],
      'rotation': 0,
      'parameters': {...def.defaults, ...parameters},
      'binding': binding,
      'activation': source == null
          ? null
          : {'x': 0, 'y': 0, 'width': 32, 'height': 18},
      'track':
          track ??
          (def.track == 'none'
              ? []
              : [
                  {'x': x, 'y': y},
                  {
                    'x': x + (def.track == 'horizontal' ? 6 : 0),
                    'y': y - (def.track == 'vertical' ? 6 : 0),
                  },
                ]),
    };
    data['entities'].add(entity);
    return entity;
  }

  Map<String, dynamic> entity(String id) =>
      (data['entities'] as List).singleWhere((entity) => entity['id'] == id)
          as Map<String, dynamic>;
  void link(String from, String output, String to, String input) {
    data['links'].add({
      'id': '$from-$output-$to-$input',
      'from': from,
      'output': output,
      'to': to,
      'input': input,
    });
  }

  LevelDocumentV2 get level => LevelDocumentV2.parse(data);
}
