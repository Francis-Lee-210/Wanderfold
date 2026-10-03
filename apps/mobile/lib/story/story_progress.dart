import 'dart:convert';

import 'package:crypto/crypto.dart';

import 'story_catalogue.dart';

enum StoryOutcome { watched, skipped, legacyHandled }

enum StoryDestination {
  journey,
  glowworm,
  glowwormResult,
  alpineResult,
  orchard,
  journeyComplete,
}

class StoryRecord {
  const StoryRecord({
    this.outcome,
    this.step = 0,
    this.revision = 1,
    this.started = false,
  });
  final StoryOutcome? outcome;
  final int step, revision;
  final bool started;
  Map<String, Object?> toJson() => {
    'outcome': outcome?.name,
    'step': step,
    'revision': revision,
    'started': started,
  };
}

class StoryIntent {
  const StoryIntent(this.id, this.destination, {this.handoff = false});
  final String id;
  final StoryDestination destination;
  final bool handoff;
  Map<String, Object?> toJson() => {
    'id': id,
    'destination': destination.name,
    'handoff': handoff,
  };
}

/// Small, independent sidecar. Never contains campaign clears or checkpoints.
class StoryProgress {
  StoryProgress({
    this.generation = 0,
    this.campaignGeneration = 0,
    this.resetPending = false,
    this.pending,
    Map<String, StoryRecord> records = const {},
  }) : records = Map.unmodifiable(records);
  final int generation, campaignGeneration;
  final bool resetPending;
  final StoryIntent? pending;
  final Map<String, StoryRecord> records;
  static const schemaVersion = 1, maxBytes = 65536;
  StoryProgress change({
    Map<String, StoryRecord>? records,
    StoryIntent? pending,
    bool clearPending = false,
    int? campaignGeneration,
    bool? resetPending,
  }) => StoryProgress(
    generation: generation + 1,
    campaignGeneration: campaignGeneration ?? this.campaignGeneration,
    resetPending: resetPending ?? this.resetPending,
    records: records ?? this.records,
    pending: clearPending ? null : pending ?? this.pending,
  );

  String encode() {
    final payload = jsonEncode({
      'generation': generation,
      'campaignGeneration': campaignGeneration,
      'resetPending': resetPending,
      'records': {
        for (final id in storyIds)
          if (records.containsKey(id)) id: records[id]!.toJson(),
      },
      'pending': pending?.toJson(),
    });
    return jsonEncode({
      'schemaVersion': schemaVersion,
      'payload': payload,
      'checksum': sha256.convert(utf8.encode(payload)).toString(),
    });
  }

  static StoryProgress decode(String text) {
    if (utf8.encode(text).length > maxBytes) {
      throw const FormatException('Story save exceeds limit.');
    }
    try {
      final envelope = jsonDecode(text) as Map;
      final payload = envelope['payload'] as String;
      if (envelope['schemaVersion'] != schemaVersion ||
          envelope.length != 3 ||
          envelope['checksum'] !=
              sha256.convert(utf8.encode(payload)).toString()) {
        throw const FormatException('Invalid story save checksum/version.');
      }
      final raw = jsonDecode(payload) as Map;
      final generation = raw['generation'] as int,
          campaignGeneration = raw['campaignGeneration'] as int;
      if (raw.length != 5 ||
          generation < 0 ||
          campaignGeneration < 0 ||
          raw['resetPending'] is! bool) {
        throw const FormatException('Invalid story generation.');
      }
      final records = <String, StoryRecord>{};
      for (final e in (raw['records'] as Map).entries) {
        final value = e.value as Map;
        if (!storyIds.contains(e.key) ||
            value.length != (value.containsKey('started') ? 4 : 3) ||
            (value.containsKey('started') && value['started'] is! bool) ||
            value['step'] is! int ||
            (value['step'] as int) < 0 ||
            (value['step'] as int) > 200 ||
            value['revision'] is! int ||
            (value['revision'] as int) < 1) {
          throw const FormatException('Invalid story bookmark.');
        }
        records[e.key as String] = StoryRecord(
          step: value['step'] as int,
          revision: value['revision'] as int,
          started: value['started'] as bool? ?? true,
          outcome: value['outcome'] == null
              ? null
              : StoryOutcome.values.byName(value['outcome'] as String),
        );
      }
      StoryIntent? intent;
      if (raw['pending'] case final Map p) {
        final id = p['id'] as String;
        final destination = StoryDestination.values.byName(
          p['destination'] as String,
        );
        if (p.length != 3 ||
            !records.containsKey(id) ||
            p['handoff'] is! bool ||
            storyIds.indexOf(id) != destination.index ||
            (p['handoff'] == true && records[id]!.outcome == null)) {
          throw const FormatException('Invalid story handoff.');
        }
        intent = StoryIntent(id, destination, handoff: p['handoff'] as bool);
      } else if (raw['pending'] != null) {
        throw const FormatException('Invalid story intent.');
      }
      return StoryProgress(
        generation: generation,
        campaignGeneration: campaignGeneration,
        resetPending: raw['resetPending'] as bool,
        records: records,
        pending: intent,
      );
    } on FormatException {
      rethrow;
    } on Object {
      throw const FormatException('Invalid story save.');
    }
  }
}
