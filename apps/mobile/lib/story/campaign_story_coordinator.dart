import 'dart:async';

import 'package:flutter/foundation.dart';

import '../campaign/campaign_controller.dart';
import 'story_catalogue.dart';
import 'story_progress.dart';
import 'story_storage.dart';

/// Owns story entitlements and transactions; never manufactures a stage clear.
class CampaignStoryCoordinator extends ChangeNotifier {
  CampaignStoryCoordinator(
    this.campaign, {
    Future<StoryStorage> Function()? storage,
  }) : _loader = storage ?? FileStoryStorage.inAppSupport;
  final CampaignController campaign;
  final Future<StoryStorage> Function() _loader;
  StoryStorage? _storage;
  StoryProgress progress = StoryProgress();
  bool initialized = false, readFailed = false, recovered = false;
  bool sessionActive = false, openingJourney = false, _closed = false;
  String? error;
  Future<void>? _loading, _writer;
  int _saved = 0;
  final Set<String> _sessionEdits = {};
  bool _sessionPendingTouched = false;
  bool get dirty => progress.generation != _saved;
  bool handled(int index) => progress.records[storyIds[index]]?.outcome != null;
  bool unlocked(int index) => progress.records.containsKey(storyIds[index]);
  void _notify() {
    if (!_closed) notifyListeners();
  }

  Set<int> _earned() {
    final p = campaign.progress;
    final library = campaign.library;
    final result = <int>{};
    if (p.lastStage != null ||
        p.cleared.isNotEmpty ||
        p.resumes.isNotEmpty ||
        p.legacyRoundDoorAccess) {
      result.add(0);
    }
    if (library != null &&
        library.levels.any(
          (level) => level.id == 'glowworm-cavern' && campaign.canPlay(level),
        )) {
      result.add(1);
    }
    if (p.cleared.containsKey('glowworm-cavern')) result.add(2);
    if (p.cleared.containsKey('alpine-ascent')) result.add(3);
    if (p.cleared.containsKey('nz-scenic-journey') ||
        (p.resumes['nz-scenic-journey']?.section ?? -1) >= 10) {
      result.add(4);
    }
    if (p.cleared.containsKey('round-door-journey')) result.add(5);
    return result;
  }

  Future<void> initialize() =>
      _loading ??= _initialize().whenComplete(() => _loading = null);
  Future<void> _initialize() async {
    if (_closed || initialized) return;
    await campaign.load();
    if (campaign.library == null) return;
    final session = readFailed ? progress : null;
    try {
      _storage ??= await _loader();
      final loaded = await _storage!.read();
      progress = loaded.progress;
      _saved = progress.generation;
      recovered = loaded.recovered;
      readFailed = false;
      error = null;
      if (progress.resetPending) {
        await _finishReset();
      } else {
        final earned = _earned();
        final legacy =
            !loaded.exists && (earned.contains(0) || campaign.readFailed);
        // A reset performed by a pre-CG build has no story transaction. Only a
        // backwards generation with an empty, readable campaign proves reset.
        if (loaded.exists &&
            !campaign.readFailed &&
            earned.isEmpty &&
            campaign.progress.generation < progress.campaignGeneration) {
          progress = StoryProgress(
            generation: progress.generation + 1,
            campaignGeneration: campaign.progress.generation,
          );
        }
        final records = {...progress.records};
        for (final i in earned) {
          records.putIfAbsent(
            storyIds[i],
            () => StoryRecord(
              outcome: legacy ? StoryOutcome.legacyHandled : null,
            ),
          );
        }
        if (session != null) {
          for (final id in _sessionEdits) {
            final record = session.records[id];
            if (record != null) records[id] = record;
          }
        }
        if (legacy) {
          records.putIfAbsent(
            storyIds[0],
            () => const StoryRecord(outcome: StoryOutcome.legacyHandled),
          );
        }
        progress = progress.change(
          records: records,
          campaignGeneration: campaign.progress.generation,
          pending: _sessionPendingTouched ? session?.pending : null,
          clearPending: _sessionPendingTouched && session?.pending == null,
        );
        _sessionEdits.clear();
        _sessionPendingTouched = false;
        await reconcile();
        await save();
      }
    } catch (_) {
      readFailed = true;
      error = 'Story progress could not be read. Existing files are kept. Stories are available for this session; retry loading to recover bookmarks.';
      // Preserve unreadable bytes and avoid a backlog of automatic stories.
      progress =
          session ??
          StoryProgress(
            records: {
              for (final i in {..._earned(), 0})
                storyIds[i]: const StoryRecord(
                  outcome: StoryOutcome.legacyHandled,
                ),
            },
          );
    }
    initialized = true;
    _notify();
  }

  Future<void> retry() async {
    if (readFailed) {
      initialized = false;
      await initialize();
    } else if (progress.resetPending) {
      await _finishReset();
    } else {
      await save();
    }
  }

  Future<void> reconcile() async {
    final records = {...progress.records};
    for (final i in _earned()) {
      records.putIfAbsent(storyIds[i], () => const StoryRecord());
    }
    final orchardCommitted =
        _earned().contains(4) && progress.pending?.id == storyIds[4];
    // A changed/removed stage checkpoint cannot be used to jump to the orchard.
    final missingTower =
        progress.pending?.id == storyIds[4] &&
        campaign.progress.resumes['nz-scenic-journey']?.section != 9;
    progress = progress.change(
      records: records,
      campaignGeneration: campaign.progress.generation,
      clearPending: orchardCommitted || missingTower,
    );
    await save();
  }

  /// Called only from trusted official boundaries, never from asset metadata.
  Future<bool> queue(int index, {bool towerDeparture = false}) async {
    await initialize();
    if (!initialized || handled(index) || progress.resetPending) return false;
    if (index != 0 &&
        !(index == 4 && towerDeparture) &&
        !_earned().contains(index)) {
      return false;
    }
    if (progress.pending != null && progress.pending!.id != storyIds[index]) {
      return false;
    }
    _markSessionEdit(storyIds[index]);
    progress = progress.change(
      records: {
        ...progress.records,
        storyIds[index]:
            progress.records[storyIds[index]] ?? const StoryRecord(),
      },
      pending: StoryIntent(storyIds[index], StoryDestination.values[index]),
      campaignGeneration: campaign.progress.generation,
    );
    await save();
    return true;
  }

  Future<void> bookmark(String id, int step, int revision) async {
    if (progress.pending?.id != id) return;
    _markSessionEdit(id);
    progress = progress.change(
      records: {
        ...progress.records,
        id: StoryRecord(
          step: step,
          revision: revision,
          started: true,
          outcome: progress.records[id]?.outcome,
        ),
      },
    );
    await save();
  }

  Future<void> outcome(String id, StoryOutcome outcome) async {
    if (progress.pending?.id != id) return;
    _markSessionEdit(id);
    final previous = progress.records[id]!;
    progress = progress.change(
      records: {
        ...progress.records,
        id: StoryRecord(
          outcome: outcome,
          step: previous.step,
          revision: previous.revision,
          started: true,
        ),
      },
      pending: StoryIntent(id, progress.pending!.destination, handoff: true),
    );
    await save();
  }

  Future<void> handedOff(String id) async {
    if (progress.pending?.id != id) return;
    _markSessionEdit(id);
    progress = progress.change(
      clearPending: true,
      campaignGeneration: campaign.progress.generation,
    );
    await save();
  }

  Future<void> save() {
    if (_closed || readFailed || _storage == null || !dirty) {
      return Future.value();
    }
    return _writer ??= Future<void>.microtask(() async {
      try {
        while (dirty && !_closed) {
          final value = progress;
          await _storage!.write(value);
          _saved = value.generation;
        }
        error = null;
      } catch (_) {
        error = 'Story progress is active for this session but could not be saved. Retry saving before closing the app.';
      }
      _notify();
    }).whenComplete(() => _writer = null);
  }

  void _markSessionEdit(String id) {
    if (!readFailed) return;
    _sessionEdits.add(id);
    _sessionPendingTouched = true;
  }

  Future<void> reset() async {
    await initialize();
    await _writer;
    try {
      _storage ??= await _loader();
      // An explicit reset may archive unreadable files, ordinary loading may not.
      if (readFailed) {
        await _storage!.preserveBeforeReset();
        readFailed = false;
      }
      progress = progress.change(resetPending: true);
      await save();
      if (dirty) return;
      await _finishReset();
    } catch (_) {
      error =
          'The journey could not be reset. Retry; existing progress is kept.';
    }
    _notify();
  }

  Future<void> _finishReset() async {
    await campaign.retrySave();
    await campaign.reset();
    if (campaign.error != null || campaign.dirty) {
      error = 'Journey reset is pending. Retry to finish resetting both saves.';
      return;
    }
    progress = StoryProgress(
      generation: progress.generation + 1,
      campaignGeneration: campaign.progress.generation,
    );
    await save();
  }

  @override
  void dispose() {
    _closed = true;
    super.dispose();
  }
}
