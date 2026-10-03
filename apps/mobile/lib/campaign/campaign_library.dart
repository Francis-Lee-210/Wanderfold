import 'dart:convert';

import 'package:flutter/services.dart';

import '../levels/level_document_v2.dart';
import '../levels/sectioned_stage.dart';
import '../levels/alpine_stage.dart';
import '../levels/round_door_stage.dart';
import '../levels/scenic_stage.dart';

class OfficialLevel {
  OfficialLevel({
    required this.id,
    required this.chapter,
    required this.number,
    required this.laboratory,
    required this.summary,
    required Iterable<String> briefing,
    required this.document,
    this.sectioned,
    this.alpine,
    this.roundDoor,
    this.scenic,
  }) : briefing = List.unmodifiable(briefing);
  final String id, summary;
  final int chapter, number;
  final bool laboratory;
  final List<String> briefing;
  final LevelDocumentV2 document;
  final SectionedStage? sectioned;
  final AlpineStage? alpine;
  final RoundDoorStage? roundDoor;
  final ScenicStage? scenic;
  static final _storyTitlePrefix = RegExp(r'^[1-9][0-9]*-[1-9][0-9]* · ');

  /// Journey positions can change without rewriting a map or its saved hash.
  String get title => laboratory
      ? document.title
      : (scenic != null
                ? '$chapter-$number · ${scenic!.title}'
                : roundDoor != null
                ? '$chapter-$number · ${roundDoor!.title}'
                : alpine != null
                ? '$chapter-$number · ${alpine!.title}'
                : sectioned?.title ?? document.title)
            .replaceFirst(_storyTitlePrefix, '$chapter-$number · ');
  String get contentHash =>
      scenic?.contentHash ??
      roundDoor?.contentHash ??
      alpine?.contentHash ??
      sectioned?.contentHash ??
      document.contentHash;
}

/// Curated metadata surrounds ordinary editor documents; it adds no world rules.
class CampaignLibrary {
  /// Explicit removals, unlike a stage temporarily absent from this build.
  static const retiredStageIds = {'colour-garden', 'three-bearings'};

  CampaignLibrary({
    required Map<int, String> chapters,
    required Iterable<OfficialLevel> levels,
  }) : chapters = Map.unmodifiable(chapters),
       levels = List.unmodifiable(levels) {
    if (this.levels.isEmpty ||
        this.levels.length > 64 ||
        this.levels.map((e) => e.id).toSet().length != this.levels.length) {
      throw const FormatException('Invalid official level collection.');
    }
    for (final level in this.levels) {
      if (!RegExp(r'^[a-z][a-z0-9-]{0,63}$').hasMatch(level.id) ||
          !this.chapters.containsKey(level.chapter) ||
          level.number < 1 ||
          level.number > 16) {
        throw const FormatException('Invalid official level identity.');
      }
    }
    final positions = this.levels
        .map((e) => '${e.laboratory}:${e.chapter}:${e.number}')
        .toSet();
    if (positions.length != this.levels.length) {
      throw const FormatException('Repeated official position.');
    }
  }
  final Map<int, String> chapters;
  final List<OfficialLevel> levels;
  List<OfficialLevel> get story =>
      levels.where((e) => !e.laboratory).toList(growable: false);
  OfficialLevel byId(String id) => levels.firstWhere((e) => e.id == id);
  OfficialLevel? next(OfficialLevel level) {
    if (level.laboratory) return null;
    final ordered = story;
    final index = ordered.indexWhere((e) => e.id == level.id);
    return index >= 0 && index + 1 < ordered.length ? ordered[index + 1] : null;
  }

  static Future<CampaignLibrary> bundled({AssetBundle? bundle}) async {
    final assets = bundle ?? rootBundle;
    final text = await assets.loadString('assets/levels/campaign.json');
    if (utf8.encode(text).length > 65536) {
      throw const FormatException('Official manifest is too large.');
    }
    final value = jsonDecode(text);
    if (value is! Map ||
        value['schemaVersion'] != 1 ||
        value['campaignId'] != 'swaybound' ||
        value['chapters'] is! List ||
        value['levels'] is! List ||
        (value['levels'] as List).length > 64) {
      throw const FormatException('Unsupported official manifest.');
    }
    final chapters = <int, String>{};
    for (final row in value['chapters'] as List) {
      if (row is! Map ||
          row['number'] is! int ||
          row['title'] is! String ||
          chapters.containsKey(row['number']) ||
          (row['number'] as int) < 1 ||
          (row['number'] as int) > 16 ||
          (row['title'] as String).length > 80) {
        throw const FormatException('Invalid chapter.');
      }
      chapters[row['number'] as int] = row['title'] as String;
    }
    final levels = <OfficialLevel>[];
    for (final row in value['levels'] as List) {
      if (row is! Map ||
          row['id'] is! String ||
          row['chapter'] is! int ||
          row['number'] is! int ||
          !['story', 'laboratory'].contains(row['kind']) ||
          row['asset'] is! String ||
          !RegExp(r'^[a-z][a-z0-9-]{0,63}\.(v2|stage)\.json$')
              .hasMatch(row['asset'] as String) ||
          row['title'] is! String ||
          row['summary'] is! String ||
          (row['summary'] as String).length > 240 ||
          row['briefing'] is! List ||
          (row['briefing'] as List).length > 8 ||
          (row['briefing'] as List).any(
            (e) => e is! String || e.length > 500,
          )) {
        throw const FormatException('Invalid official level metadata.');
      }
      final mapText = await assets.loadString('assets/levels/${row['asset']}');
      if (utf8.encode(mapText).length > 2097152) {
        throw const FormatException('Official map is too large.');
      }
      final alpine =
          row['id'] == 'alpine-ascent' &&
              row['asset'] == 'alpine-ascent.stage.json'
          ? await AlpineStage.load(assets.loadString)
          : null;
      final scenic =
          row['id'] == 'nz-scenic-journey' &&
              row['asset'] == 'nz-scenic-journey.stage.json'
          ? await ScenicStage.load(assets.loadString)
          : null;
      final roundDoor =
          row['id'] == 'round-door-journey' &&
              row['asset'] == 'round-door-journey.stage.json'
          ? await RoundDoorStage.load(assets.loadString)
          : null;
      final sectioned =
          scenic == null &&
              alpine == null &&
              roundDoor == null &&
              (row['asset'] as String).endsWith('.stage.json')
          ? await SectionedStage.load(
              mapText,
              (asset) => assets.loadString('assets/levels/$asset'),
            )
          : null;
      final document =
          scenic?.sections.first.document ??
          roundDoor?.sections.first.document ??
          alpine?.sections.first.document ??
          sectioned?.sections.first.document ??
          LevelDocumentV2.parse(jsonDecode(mapText));
      if ((scenic?.contentHash ??
                  roundDoor?.contentHash ??
                  alpine?.contentHash ??
                  sectioned?.contentHash ??
                  document.contentHash) !=
              row['contentHash'] ||
          (scenic?.title ??
                  roundDoor?.title ??
                  alpine?.title ??
                  sectioned?.title ??
                  document.title) !=
              row['title']) {
        throw const FormatException('Official map identity mismatch.');
      }
      levels.add(
        OfficialLevel(
          id: row['id'] as String,
          chapter: row['chapter'] as int,
          number: row['number'] as int,
          laboratory: row['kind'] == 'laboratory',
          summary: row['summary'] as String,
          briefing: (row['briefing'] as List).cast<String>(),
          document: document,
          sectioned: sectioned,
          alpine: alpine,
          roundDoor: roundDoor,
          scenic: scenic,
        ),
      );
    }
    levels.sort(
      (a, b) => a.laboratory == b.laboratory
          ? (a.chapter == b.chapter
                ? a.number.compareTo(b.number)
                : a.chapter.compareTo(b.chapter))
          : (a.laboratory ? 1 : -1),
    );
    return CampaignLibrary(chapters: chapters, levels: levels);
  }
}
