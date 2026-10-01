import 'dart:convert';
import 'dart:math' as math;

import 'package:crypto/crypto.dart';

import '../gameplay/run_completion.dart';
import '../gameplay/world/level_checkpoint.dart';
import '../levels/component_catalogue.dart';
import '../gameplay/input/world_input_frame.dart';
import '../levels/level_json.dart';
import 'campaign_library.dart';

class ClearedStage {
  ClearedStage({
    required this.id,
    required this.contentHash,
    required this.bestDurationMs,
    required this.fewestAttempts,
    required this.clears,
    required Iterable<String> lastInputModes,
  }) : lastInputModes = List.unmodifiable(lastInputModes);
  final String id, contentHash;
  final int bestDurationMs, fewestAttempts, clears;
  final List<String> lastInputModes;
  Map<String, Object?> toJson() => {
    'id': id,
    'contentHash': contentHash,
    'bestDurationMs': bestDurationMs,
    'fewestAttempts': fewestAttempts,
    'clears': clears,
    'lastInputModes': lastInputModes,
  };
}

/// Stable IDs retain unlocks after a content update. Bests belong to one hash.
class CampaignProgress {
  CampaignProgress({
    this.generation = 0,
    this.lastStage,
    this.legacyRoundDoorAccess = false,
    this.legacyResumePending = false,
    Iterable<ClearedStage> cleared = const [],
    Map<String, LevelCheckpoint> resumes = const {},
    Iterable<String> changedRuns = const [],
    Iterable<String> invalidResumes = const [],
  }) : cleared = Map.unmodifiable({for (final e in cleared) e.id: e}),
       resumes = Map.unmodifiable(resumes),
       changedRuns = Set.unmodifiable(changedRuns),
       invalidResumes = Set.unmodifiable(invalidResumes);
  final int generation;
  final bool legacyRoundDoorAccess;
  // A legacy resume grants access only after the controller validates its map.
  final bool legacyResumePending;
  final String? lastStage;
  final Map<String, ClearedStage> cleared;
  final Map<String, LevelCheckpoint> resumes;
  // Session-only tombstones prevent a delayed reload reviving a completed or
  // explicitly restarted run. They are not part of the disk format.
  final Set<String> changedRuns, invalidResumes;
  static const schemaVersion = 3;
  static const maxBytes = 2097152;
  bool unlocked(CampaignLibrary library, OfficialLevel level) {
    if (level.laboratory ||
        cleared.containsKey(level.id) ||
        (level.id == 'round-door-journey' && legacyRoundDoorAccess)) {
      return true;
    }
    final story = library.story;
    final index = story.indexWhere((e) => e.id == level.id);
    return index == 0 ||
        (index > 0 && cleared.containsKey(story[index - 1].id));
  }

  OfficialLevel suggested(CampaignLibrary library) {
    for (final level in library.levels) {
      if (level.id == lastStage &&
          resumes.containsKey(level.id) &&
          unlocked(library, level)) {
        return level;
      }
    }
    for (final level in library.story) {
      if (!cleared.containsKey(level.id) && unlocked(library, level)) {
        return level;
      }
    }
    return library.levels.firstWhere(
      (e) => e.id == lastStage,
      orElse: () => library.levels.first,
    );
  }

  CampaignProgress grantLegacyRoundDoorAccess() => CampaignProgress(
    generation: generation + 1,
    legacyRoundDoorAccess: true,
    lastStage: lastStage,
    cleared: cleared.values,
    resumes: resumes,
    changedRuns: changedRuns,
    invalidResumes: invalidResumes,
  );

  CampaignProgress entered(String id) => CampaignProgress(
    legacyRoundDoorAccess: legacyRoundDoorAccess,
    legacyResumePending: legacyResumePending,
    generation: generation + 1,
    lastStage: id,
    cleared: cleared.values,
    resumes: resumes,
    changedRuns: changedRuns,
    invalidResumes: invalidResumes,
  );

  CampaignProgress checkpointSaved(String id, LevelCheckpoint? checkpoint) =>
      CampaignProgress(
        legacyRoundDoorAccess: legacyRoundDoorAccess,
        legacyResumePending: legacyResumePending,
        generation: generation + 1,
        lastStage: lastStage,
        cleared: cleared.values,
        resumes: {...resumes}
          ..remove(id)
          ..addAll({id: ?checkpoint}),
        changedRuns: {...changedRuns, id},
        invalidResumes: {...invalidResumes}..remove(id),
      );
  CampaignProgress completed(OfficialLevel level, RunCompletion run) {
    if (run.attempts < 1 ||
        run.attempts > 1000000 ||
        run.durationMs < 0 ||
        run.durationMs > 604800000) {
      throw const FormatException('Invalid completion statistics.');
    }
    final previous = cleared[level.id];
    final same = previous?.contentHash == level.contentHash;
    final modes = <String>{
      for (final mode in run.movement) 'movement:${mode.name}',
      for (final entry in run.world.entries)
        for (final origin in entry.value) '${entry.key.name}:${origin.name}',
    }.toList()..sort();
    final record = ClearedStage(
      id: level.id,
      contentHash: level.contentHash,
      bestDurationMs: same
          ? math.min(previous!.bestDurationMs, run.durationMs)
          : run.durationMs,
      fewestAttempts: same
          ? math.min(previous!.fewestAttempts, run.attempts)
          : run.attempts,
      clears: same ? math.min(previous!.clears + 1, 1000000) : 1,
      lastInputModes: modes,
    );
    final updated = {...cleared, level.id: record};
    return CampaignProgress(
      legacyRoundDoorAccess: legacyRoundDoorAccess,
      legacyResumePending: legacyResumePending,
      generation: generation + 1,
      lastStage: level.id,
      cleared: updated.values,
      resumes: {...resumes}..remove(level.id),
      changedRuns: {...changedRuns, level.id},
      invalidResumes: {...invalidResumes}..remove(level.id),
    );
  }

  /// Merge play completed while the initial disk read was unavailable.
  CampaignProgress mergeSession(CampaignProgress session) {
    final merged = {...cleared};
    for (final current in session.cleared.values) {
      final saved = cleared[current.id];
      merged[current.id] = saved?.contentHash == current.contentHash
          ? ClearedStage(
              id: current.id,
              contentHash: current.contentHash,
              bestDurationMs: math.min(
                saved!.bestDurationMs,
                current.bestDurationMs,
              ),
              fewestAttempts: math.min(
                saved.fewestAttempts,
                current.fewestAttempts,
              ),
              clears: math.min(saved.clears + current.clears, 1000000),
              lastInputModes: current.lastInputModes,
            )
          : current;
    }
    return CampaignProgress(
      legacyRoundDoorAccess:
          legacyRoundDoorAccess || session.legacyRoundDoorAccess,
      legacyResumePending: legacyResumePending || session.legacyResumePending,
      generation: math.max(generation, session.generation) + 1,
      lastStage: session.lastStage ?? lastStage,
      cleared: merged.values,
      resumes: {...resumes}
        ..removeWhere((id, _) => session.changedRuns.contains(id))
        ..addAll({
          for (final id in session.changedRuns)
            if (session.resumes[id] case final LevelCheckpoint checkpoint)
              id: checkpoint,
        }),
      changedRuns: session.changedRuns,
      invalidResumes: {...invalidResumes, ...session.invalidResumes}
        ..removeAll(session.changedRuns),
    );
  }

  String encode() {
    final rows = cleared.values.toList()..sort((a, b) => a.id.compareTo(b.id));
    final body = {
      'schemaVersion': schemaVersion,
      'legacyRoundDoorAccess': legacyRoundDoorAccess,
      'generation': generation,
      'lastStage': lastStage,
      'cleared': rows.map((e) => e.toJson()).toList(),
      'resumes': {
        for (final id in resumes.keys.toList()..sort())
          id: resumes[id]!.toJson(),
      },
    };
    final text = jsonEncode({
      ...body,
      'checksum': sha256
          .convert(utf8.encode(canonicalLevelJson(body)))
          .toString(),
    });
    CampaignProgress.decode(text);
    return text;
  }

  factory CampaignProgress.decode(String text) {
    const invalid = FormatException(
      'Unsupported or damaged campaign progress.',
    );
    if (utf8.encode(text).length > maxBytes) throw invalid;
    final row = jsonDecode(text);
    if (row is! Map<String, dynamic> ||
        ![1, 2, schemaVersion].contains(row['schemaVersion']) ||
        row.length !=
            (row['schemaVersion'] == 1
                ? 5
                : row['schemaVersion'] == 2
                ? 6
                : 7) ||
        row['generation'] is! int ||
        (row['generation'] as int) < 0 ||
        (row['generation'] as int) > 9007199254740000 ||
        row['cleared'] is! List ||
        (row['cleared'] as List).length > 256 ||
        !row.containsKey('lastStage')) {
      throw invalid;
    }
    final checksum = row.remove('checksum');
    if (checksum !=
        sha256.convert(utf8.encode(canonicalLevelJson(row))).toString()) {
      throw invalid;
    }
    bool id(Object? v) =>
        v is String && RegExp(r'^[a-z][a-z0-9-]{0,63}$').hasMatch(v);
    bool number(Object? v, int min, int max) =>
        v is int && v >= min && v <= max;
    if (row['lastStage'] != null && !id(row['lastStage'])) throw invalid;
    final allowed = {
      for (final mode in MovementInputMode.values) 'movement:${mode.name}',
      for (final source in ChannelSource.values)
        for (final origin in WorldInputOrigin.values)
          '${source.name}:${origin.name}',
    };
    final records = <ClearedStage>[];
    final seen = <String>{};
    for (final e in row['cleared'] as List) {
      if (e is! Map ||
          e.length != 6 ||
          !id(e['id']) ||
          !seen.add(e['id'] as String) ||
          e['contentHash'] is! String ||
          !RegExp(r'^[a-f0-9]{64}$').hasMatch(e['contentHash'] as String) ||
          !number(e['bestDurationMs'], 0, 604800000) ||
          !number(e['fewestAttempts'], 1, 1000000) ||
          !number(e['clears'], 1, 1000000) ||
          e['lastInputModes'] is! List ||
          (e['lastInputModes'] as List).length > allowed.length ||
          (e['lastInputModes'] as List).any((v) => !allowed.contains(v)) ||
          (e['lastInputModes'] as List).toSet().length !=
              (e['lastInputModes'] as List).length) {
        throw invalid;
      }
      records.add(
        ClearedStage(
          id: e['id'] as String,
          contentHash: e['contentHash'] as String,
          bestDurationMs: e['bestDurationMs'] as int,
          fewestAttempts: e['fewestAttempts'] as int,
          clears: e['clears'] as int,
          lastInputModes: (e['lastInputModes'] as List).cast<String>(),
        ),
      );
    }
    final resumes = <String, LevelCheckpoint>{};
    final invalidResumes = <String>{};
    if (row['schemaVersion'] != 1) {
      final savedRuns = checkpointMap(row['resumes']);
      if (savedRuns.length > 64 || savedRuns.keys.any((key) => !id(key))) {
        throw invalid;
      }
      for (final entry in savedRuns.entries) {
        try {
          resumes[entry.key] = LevelCheckpoint.decode(entry.value);
        } on FormatException {
          invalidResumes.add(entry.key);
        }
      }
    }
    if (row['schemaVersion'] == schemaVersion &&
        row['legacyRoundDoorAccess'] is! bool) {
      throw invalid;
    }
    return CampaignProgress(
      legacyRoundDoorAccess: row['schemaVersion'] == schemaVersion
          ? row['legacyRoundDoorAccess'] as bool
          : records.any(
              (e) => e.id == 'alpine-ascent' || e.id == 'round-door-journey',
            ),
      legacyResumePending:
          row['schemaVersion'] != schemaVersion &&
          resumes.containsKey('round-door-journey'),
      generation: row['generation'] as int,
      lastStage: row['lastStage'] as String?,
      cleared: records,
      resumes: resumes,
      invalidResumes: invalidResumes,
    );
  }
}
