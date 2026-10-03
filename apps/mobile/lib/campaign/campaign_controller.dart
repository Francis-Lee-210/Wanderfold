import 'dart:async';

import 'package:flutter/foundation.dart';

import '../gameplay/run_completion.dart';
import '../gameplay/world/level_checkpoint.dart';
import '../gameplay/world/level_simulation.dart';
import '../gameplay/glowworm/sectioned_run.dart';
import '../gameplay/alpine/alpine_run.dart';
import '../gameplay/round_door/round_door_run.dart';
import '../gameplay/scenic/scenic_run.dart';
import 'campaign_library.dart';
import 'campaign_progress.dart';
import 'campaign_storage.dart';
import '../story/campaign_story_coordinator.dart';
import '../story/story_storage.dart';

class CampaignController extends ChangeNotifier {
  CampaignController({
    Future<CampaignLibrary> Function()? library,
    Future<CampaignStorage> Function()? storage,
    Future<StoryStorage> Function()? storyStorage,
  }) : _libraryLoader = library ?? CampaignLibrary.bundled,
       _storyLoader = storyStorage,
       _storageLoader = storage ?? FileCampaignStorage.inAppSupport;
  final Future<CampaignLibrary> Function() _libraryLoader;
  final Future<CampaignStorage> Function() _storageLoader;
  final Future<StoryStorage> Function()? _storyLoader;
  late final stories = CampaignStoryCoordinator(this, storage: _storyLoader);
  CampaignStorage? _storage;
  CampaignLibrary? library;
  CampaignProgress _progress = CampaignProgress();
  CampaignProgress get progress => _progress;
  bool loading = false, saving = false, readFailed = false, recovered = false;
  bool initialized = false, _closed = false;
  int _savedGeneration = 0;
  String? error;
  final Map<String, String> resumeWarnings = {};
  Future<void>? _writer, _loadInFlight;
  bool get dirty => progress.generation != _savedGeneration;
  void _notify() {
    if (!_closed) notifyListeners();
  }

  Future<void> load() =>
      _loadInFlight ??= _load().whenComplete(() => _loadInFlight = null);

  Future<void> _load() async {
    if (_closed || loading || _writer != null) return;
    if (initialized && library != null && !readFailed) return;
    loading = true;
    error = null;
    _notify();
    try {
      library ??= await _libraryLoader();
      _storage ??= await _storageLoader();
      final loaded = await _storage!.read();
      if (_closed) return;
      final pending = dirty;
      _savedGeneration = loaded.progress.generation;
      _progress = pending
          ? loaded.progress.mergeSession(progress)
          : loaded.progress;
      resumeWarnings.clear();
      for (final id in progress.invalidResumes) {
        resumeWarnings[id] = 'The saved checkpoint is unavailable. Start this stage again; completed stages are kept.';
      }
      for (final entry in progress.resumes.entries.toList()) {
        if (CampaignLibrary.retiredExperimentStageIds.contains(entry.key)) {
          // Keep completion history and lastStage as historical records; only
          // discard continuations that can no longer be opened by this build.
          resumeWarnings[entry.key] =
              'This stage has been retired. Its completion history is kept.';
          _progress = _progress.checkpointSaved(entry.key, null);
          continue;
        }
        // Another local content branch may own this checkpoint. Keep it on
        // disk without making it playable or silently erasing its progress.
        if (!library!.levels.any((level) => level.id == entry.key) &&
            !CampaignLibrary.retiredStageIds.contains(entry.key)) {
          continue;
        }
        try {
          final level = library!.byId(entry.key);
          if (level.scenic case final stage?) {
            final migrated = ScenicRun.migrateSaved(stage, entry.value);
            ScenicRun.validateSaved(stage, migrated);
            if (!identical(migrated, entry.value)) {
              _progress = _progress.checkpointSaved(entry.key, migrated);
              resumeWarnings[entry.key] = 'This scenic route has been refined. Resume at the entrance to your saved scene; completed stages are kept.';
            }
          } else if (level.roundDoor case final stage?) {
            RoundDoorRun.validateSaved(stage, entry.value);
            if (progress.legacyResumePending &&
                !progress.legacyRoundDoorAccess) {
              _progress = progress.grantLegacyRoundDoorAccess();
            }
          } else if (level.alpine case final stage?) {
            AlpineRun.validateSaved(stage, entry.value);
          } else if (level.sectioned case final stage?) {
            final migrated = SectionedRun.migrateSaved(stage, entry.value);
            SectionedRun.validateSaved(stage, migrated);
            if (!identical(migrated, entry.value)) {
              _progress = _progress.checkpointSaved(entry.key, migrated);
            }
          } else {
            LevelSimulation.fromV2(level.document)
                .restoreSavedCheckpoint(entry.value);
          }
        } on Object {
          resumeWarnings[entry.key] = 'This stage or its checkpoint has changed. Start again; completed stages are kept.';
          _progress = _progress.checkpointSaved(entry.key, null);
        }
      }
      recovered = loaded.recovered;
      readFailed = false;
    } catch (_) {
      if (!_closed) {
        readFailed = library != null;
        error = library == null
            ? 'The journey could not be opened. Try loading again.'
            : 'Saved progress could not be read. You can play for this session. Retry loading or explicitly reset progress.';
      }
    } finally {
      initialized = true;
      loading = false;
      _notify();
    }
    if (!_closed && !readFailed && dirty) await retrySave();
  }

  bool canPlay(OfficialLevel level) =>
      !loading &&
      library != null &&
      !CampaignLibrary.retiredExperimentStageIds.contains(level.id) &&
      progress.unlocked(library!, level);
  void enter(OfficialLevel level) {
    _check(level);
    _progress = progress.entered(level.id);
    _notify();
    unawaited(retrySave());
  }

  void complete(OfficialLevel level, RunCompletion run) {
    if (_closed) return;
    _check(level);
    _progress = progress.completed(level, run);
    _notify();
    unawaited(retrySave());
  }

  LevelCheckpoint? resumeFor(OfficialLevel level) => progress.resumes[level.id];

  Future<bool> saveCheckpoint(
    OfficialLevel level,
    LevelCheckpoint? checkpoint,
  ) async {
    if (_closed) return false;
    _check(level);
    if (checkpoint != null && checkpoint.contentHash != level.contentHash) {
      return false;
    }
    _progress = progress.checkpointSaved(level.id, checkpoint);
    resumeWarnings.remove(level.id);
    _notify();
    await retrySave();
    return !_closed && !dirty && !readFailed && error == null;
  }

  void _check(OfficialLevel level) {
    if (_closed ||
        !canPlay(level) ||
        library!.byId(level.id).contentHash != level.contentHash) {
      throw StateError('This official stage is not available.');
    }
  }

  Future<void> retrySave() {
    if (_closed || loading || readFailed || !dirty || _storage == null) {
      return Future.value();
    }
    return _writer ??= Future<void>.microtask(_flush).whenComplete(() {
      _writer = null;
      if (!_closed && dirty && error == null) unawaited(retrySave());
    });
  }

  Future<void> _flush() async {
    saving = true;
    error = null;
    _notify();
    try {
      while (!_closed && dirty) {
        final value = progress;
        await _storage!.write(value);
        _savedGeneration = value.generation;
      }
    } catch (_) {
      error = 'Progress is active for this session but could not be saved. Retry saving before closing the app.';
    } finally {
      saving = false;
      _notify();
    }
  }

  Future<void> reset() async {
    if (_closed || loading || _writer != null) return;
    loading = true;
    _notify();
    try {
      _storage ??= await _storageLoader();
      await _storage!.preserveBeforeReset();
      if (_closed) return;
      _progress = CampaignProgress(generation: 1);
      _savedGeneration = 0;
      readFailed = false;
      recovered = false;
      resumeWarnings.clear();
      error = null;
    } catch (_) {
      error = 'Progress could not be reset. Existing files have been kept.';
    } finally {
      loading = false;
      _notify();
    }
    if (error == null) await retrySave();
  }

  @override
  void dispose() {
    _closed = true;
    stories.dispose();
    super.dispose();
  }
}
