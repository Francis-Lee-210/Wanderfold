import 'dart:convert';

import 'package:flutter/services.dart';

const storyIds = [
  'cg01-campus-days',
  'cg02-the-open-book',
  'cg03-a-small-light',
  'cg04-snow-white',
  'cg05-colours-along-the-way',
  'cg06-your-own-story',
];

class StoryPanel {
  const StoryPanel({
    required this.id,
    required this.image,
    required this.transcript,
    required this.focus,
    required this.essential,
    required this.hold,
  });
  final String id, image, transcript;
  final Rect focus, essential;
  final Duration hold;
}

class StoryPage {
  const StoryPage({
    required this.id,
    required this.image,
    required this.panels,
  });
  final String id, image;
  final List<StoryPanel> panels;
}

class StorySequence {
  const StorySequence({
    required this.id,
    required this.title,
    required this.style,
    required this.pages,
    this.revision = 1,
  });
  final String id, title, style;
  final int revision;
  final List<StoryPage> pages;
  int get steps => pages.fold(0, (n, p) => n + 1 + p.panels.length);
  ({int page, int panel}) at(int step) {
    if (step < 0 || step >= steps) throw RangeError.range(step, 0, steps - 1);
    for (var i = 0; i < pages.length; i++) {
      if (step <= pages[i].panels.length) return (page: i, panel: step - 1);
      step -= pages[i].panels.length + 1;
    }
    throw StateError('Invalid story step.');
  }

  String get transcript =>
      pages.expand((p) => p.panels).map((p) => p.transcript).join('\n\n');
}

class StoryCatalogue {
  StoryCatalogue(this.sequences);
  final List<StorySequence> sequences;
  StorySequence byId(String id) => sequences.singleWhere((s) => s.id == id);
  static Future<StoryCatalogue> bundled({AssetBundle? bundle}) async => decode(
    await (bundle ?? rootBundle).loadString(
      'assets/art/story-cg/catalogue.json',
    ),
  );

  static StoryCatalogue decode(String text) {
    final root = jsonDecode(text);
    if (root is! Map ||
        root['schemaVersion'] != 1 ||
        root['sequences'] is! List) {
      throw const FormatException('Unsupported story catalogue.');
    }
    final ids = <String>{};
    String identity(Object? value) {
      if (value is! String || value.isEmpty || !ids.add(value)) {
        throw const FormatException('Duplicate or missing story identity.');
      }
      return value;
    }

    String string(Object? value) {
      if (value is! String || value.trim().isEmpty) {
        throw const FormatException('Missing story text.');
      }
      return value;
    }

    String asset(Object? value) {
      final path = string(value);
      if (!RegExp(r'^assets/art/story-cg/cg0[1-6]/[a-z0-9-]+\.png$')
          .hasMatch(path)) {
        throw const FormatException('Invalid local story artwork.');
      }
      return path;
    }

    Rect rect(Object? value) {
      if (value is! List ||
          value.length != 4 ||
          value.any((n) => n is! num || !n.isFinite)) {
        throw const FormatException('Invalid story bounds.');
      }
      final v = value.cast<num>().map((n) => n.toDouble()).toList();
      if (v[0] < 0 ||
          v[1] < 0 ||
          v[2] <= 0 ||
          v[3] <= 0 ||
          v[0] + v[2] > 1.000001 ||
          v[1] + v[3] > 1.000001) {
        throw const FormatException('Story bounds exceed artwork.');
      }
      return Rect.fromLTWH(v[0], v[1], v[2], v[3]);
    }

    final sequences = <StorySequence>[];
    for (final raw in root['sequences'] as List) {
      if (raw is! Map ||
          !storyIds.contains(raw['id']) ||
          raw['revision'] != 1 ||
          !['comic', 'gouache', 'mixed'].contains(raw['style']) ||
          raw['pages'] is! List) {
        throw const FormatException('Invalid story sequence.');
      }
      final id = identity(raw['id']);
      final pages = <StoryPage>[];
      for (final page in raw['pages'] as List) {
        if (page is! Map || page['panels'] is! List) {
          throw const FormatException('Invalid story page.');
        }
        final panels = <StoryPanel>[];
        final pageId = identity(page['id']);
        for (final panel in page['panels'] as List) {
          if (panel is! Map ||
              panel['holdMs'] is! int ||
              (panel['holdMs'] as int) < 1000 ||
              (panel['holdMs'] as int) > 15000) {
            throw const FormatException('Invalid panel timing.');
          }
          panels.add(
            StoryPanel(
              id: identity(panel['id']),
              image: asset(panel['image']),
              transcript: string(panel['transcript']),
              focus: rect(panel['focus']),
              essential: rect(panel['essential']),
              hold: Duration(milliseconds: panel['holdMs'] as int),
            ),
          );
        }
        if (panels.isEmpty || panels.length > 16) {
          throw const FormatException('Invalid panel count.');
        }
        pages.add(
          StoryPage(
            id: pageId,
            image: asset(page['image']),
            panels: List.unmodifiable(panels),
          ),
        );
      }
      if (pages.isEmpty || pages.length > 8) {
        throw const FormatException('Invalid page count.');
      }
      sequences.add(
        StorySequence(
          id: id,
          title: string(raw['title']),
          style: raw['style'] as String,
          pages: List.unmodifiable(pages),
        ),
      );
    }
    if (sequences.length != 6) {
      throw const FormatException('Six stories are required.');
    }
    return StoryCatalogue(List.unmodifiable(sequences));
  }
}
