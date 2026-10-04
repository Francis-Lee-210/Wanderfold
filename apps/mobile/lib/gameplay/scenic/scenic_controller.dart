import 'dart:async';

import '../game_haptics.dart';
import '../audio/chapter_soundscapes.dart';

import 'package:flutter/foundation.dart';

import '../../levels/scenic_stage.dart';
import '../../levels/component_catalogue.dart';
import '../glowworm/cavern_capture.dart';
import '../../preferences/player_preferences.dart';
import '../audio/game_audio.dart';
import '../audio/audioplayers_game_audio.dart';
import '../glowworm/gouache_assets.dart';
import '../easter_eggs/cameo.dart';
import '../movement/player_input_frame.dart';
import '../run_completion.dart';
import '../world/level_checkpoint.dart';
import 'scenic_run.dart';
import 'scenic_transition.dart';

enum ScenicCover { none, closing, holding, opening }

typedef ScenicArtLoader = Future<GouacheAssets> Function(ScenicSection section);

/// A transition is a transaction: old run+art remain committed until the mask
/// is opaque AND new art is ready. Lifecycle pause wins even if decode finishes.
class ScenicController extends ChangeNotifier {
  ScenicController({
    required ScenicStage stage,
    required this.saveCheckpoint,
    required this.onCompleted,
    this.beforeTowerDeparture,
    this.onOrchardCommitted,
    bool resumeStoryDeparture = false,
    LevelCheckpoint? checkpoint,
    ScenicArtLoader? loadArt,
    GameAudio? audio,
    GameHaptics? haptics,
    CavernCapture Function()? captureFactory,
  }) : run = ScenicRun(stage),
       _captureFactory =
           captureFactory ?? (() => CavernCapture(author: kIsWeb)),
       _loadArt =
           loadArt ??
           ((s) => GouacheAssets.load(
             root: 'assets/art/scenic',
             assetIds: s.artIds,
             maxDecodeWidth: 1024,
             extraRoot: s.zone == 'orchard' ? cameoArtRoot : null,
             extraAssetIds: cameoCharacterAssets,
           )),
       haptics = haptics ?? GameHaptics(),
       audio = audio ?? AudioplayersGameAudio() {
    if (checkpoint != null) {
      try {
        run.restore(checkpoint);
        _lastLocalCheckpoint = run.snapshot();
        if (resumeStoryDeparture && run.sectionIndex == 9) {
          run.restoreStoryDeparture();
        }
      } on FormatException {
        resumeNotice =
            'The saved scenic progress is unavailable. Starting at the forest.';
      }
    }
  }
  bool _performanceActive = false;
  Future<void> _syncPerformance() async {
    final playing =
        !run.paused &&
        !transitioning &&
        run.section.zone == 'napier' &&
        run.sequence == ScenicSequence.moment &&
        !run.approachingMoment;
    if (playing == _performanceActive) return;
    _performanceActive = playing;
    if (audio case final PerformanceGameAudio performance) {
      final token = _activity;
      if (playing) {
        await _audio(audio.setScene(active: true, music: false));
        if (closed || token != _activity || !_performanceActive) return;
        await _audio(
          performance.playPerformance(
            'audio/scenic-duet.wav',
            position: Duration(
              milliseconds: (run.momentSeconds * 1000).round(),
            ),
          ),
        );
      } else {
        await _audio(performance.stopPerformance());
        if (closed || token != _activity || run.paused) return;
        await _audio(audio.setScene(active: true, music: true));
      }
    }
  }

  final ScenicRun run;
  final Future<bool> Function()? beforeTowerDeparture;
  final Future<void> Function()? onOrchardCommitted;
  bool storyPending = false, _towerStoryHandled = false, _orchardSaving = false;

  Future<void> _towerStory() async {
    if (storyPending || beforeTowerDeparture == null) return;
    storyPending = true;
    final activity = ++_activity;
    haptics.cancel();
    _performanceActive = false;
    run.world.clearInput();
    _notify();
    try {
      await _stopRowing();
      await _audio(audio.stop());
      await persist();
      if (closed || activity != _activity) return;
      final proceed = await beforeTowerDeparture!();
      if (closed) return;
      _towerStoryHandled = proceed;
      if (activity == _activity) {
        if (proceed) {
          await resume();
        } else {
          run.setPaused(true);
        }
      }
    } catch (_) {
      run.setPaused(true);
      saveError = 'The story could not be opened. Continue to retry; your tower progress is kept.';
    } finally {
      storyPending = false;
      _notify();
    }
  }

  Future<void> _saveOrchard() async {
    try {
      await persist();
      if (!closed && saveError == null) await onOrchardCommitted?.call();
    } finally {
      _orchardSaving = false;
      _notify();
    }
  }

  final CavernCapture Function() _captureFactory;
  CavernCapture? _capture;
  int _motionGeneration = 0;
  bool _motionRequested = false, motionStarting = false;
  bool get rowing =>
      run.section.zone == 'milford' && run.ride == ScenicRide.riding;
  String? get rowingHint => !rowing
      ? null
      : motionStarting
      ? 'Hold still briefly to prepare tilt rowing'
      : _capture?.author == true || _capture?.error != null
      ? 'Tilt unavailable · use the arrows to row'
      : 'Tilt right to row toward the open water';

  Future<void> _startRowing() async {
    if (_motionRequested || closed || run.paused || !rowing) return;
    final generation = ++_motionGeneration;
    _motionRequested = true;
    motionStarting = true;
    final capture = _capture ??= _captureFactory();
    capture.audible = false;
    capture.motionSensitivity = preferences.motionSensitivity;
    try {
      await capture.start(microphone: false, tilt: true);
    } catch (_) {
      capture.error = 'Tilt could not start. Use arrows to row.';
    } finally {
      if (!closed && generation == _motionGeneration) {
        motionStarting = false;
        _notify();
      }
    }
  }

  Future<void> _stopRowing() async {
    ++_motionGeneration;
    _motionRequested = false;
    motionStarting = false;
    try {
      await _capture?.stop();
    } catch (_) {
      resumeNotice =
          'Tilt capture is unavailable. Your journey can continue with arrows.';
    }
  }

  final ScenicArtLoader _loadArt;
  final GameAudio audio;
  final Future<bool> Function(LevelCheckpoint?) saveCheckpoint;
  final void Function(RunCompletion) onCompleted;
  final GameHaptics haptics;
  PlayerPreferences preferences = const PlayerPreferences();
  GouacheAssets? assets, _pending;
  ScenicCover cover = ScenicCover.none;
  String transitionKind = 'kiwi';
  double coverSeconds = 0, ambientSeconds = 0, _cueAt = 0;
  bool busy = false, closed = false;
  String? error, saveError, resumeNotice;
  int _generation = 0, _activity = 0;
  int? _nextIndex;
  Future<void> _saveTail = Future.value();
  LevelCheckpoint? _lastLocalCheckpoint;
  int _pendingSaves = 0;
  bool get saving => _pendingSaves > 0;
  bool get hasCheckpoint =>
      !run.completed && (run.sectionIndex > 0 || run.world.hasCheckpoint);
  bool get artReady => assets != null;
  bool get transitioning => cover != ScenicCover.none;
  double get coverProgress => switch (cover) {
    ScenicCover.none => 0,
    ScenicCover.closing => (coverSeconds / ScenicTransition.coverSeconds).clamp(
      0.0,
      1.0,
    ),
    ScenicCover.holding => 1,
    ScenicCover.opening =>
      1 - (coverSeconds / ScenicTransition.revealSeconds).clamp(0.0, 1.0),
  };
  void _notify() {
    if (!closed) notifyListeners();
  }

  Future<void> _audio(Future<void> operation) async {
    try {
      await operation;
    } catch (_) {
      resumeNotice =
          'Sound is unavailable. You can continue the journey silently.';
    }
  }

  Future<void> initialize() async {
    if (closed || busy || assets != null) return;
    await _decode(run.sectionIndex, initial: true);
  }

  Future<void> _decode(int index, {bool initial = false}) async {
    if (closed || busy) return;
    final token = ++_generation;
    if (!initial) _nextIndex = index;
    busy = true;
    error = null;
    _notify();
    try {
      final next = await _loadArt(run.stage.sections[index]);
      if (closed || token != _generation) {
        next.dispose();
        return;
      }
      if (initial) {
        assets?.dispose();
        assets = next;
      } else {
        _pending?.dispose();
        _pending = next;
      }
    } catch (_) {
      if (!closed && token == _generation) {
        error = 'This painted scene could not be loaded. Retry, or return to the journey. Your last committed region is kept.';
        run.setPaused(true);
        unawaited(_stopRowing());
        unawaited(_audio(audio.stop()));
      }
    } finally {
      if (!closed && token == _generation) {
        busy = false;
        _notify();
      }
    }
  }

  Future<void> retry() async {
    if (busy || closed) return;
    await _decode(_nextIndex ?? run.sectionIndex, initial: _nextIndex == null);
  }

  Future<void> resume() async {
    if (closed || error != null || !artReady || run.completed) return;
    final token = ++_activity;
    await _audio(audio.configure(preferences));
    if (closed || token != _activity) return;
    if (audio case final RegionalGameAudio regional) {
      await _audio(
        regional.setAmbience(chapterSoundscapes['5-3/${run.section.zone}']!),
      );
    }
    await _audio(audio.setScene(active: true, music: true));
    if (closed || token != _activity) return;
    run.setPaused(false);
    if (rowing) await _startRowing();
    await _syncPerformance();
    _notify();
  }

  Future<void> pause({bool save = true}) async {
    haptics.cancel();
    ++_activity;
    _performanceActive = false;
    run.setPaused(true);
    _notify();
    await _stopRowing();
    await _audio(audio.stop());
    if (save) await persist();
  }

  void step(
    PlayerInputFrame input, {
    MovementInputMode movementMode = MovementInputMode.touch,
  }) {
    if (closed ||
        run.paused ||
        !artReady ||
        error != null ||
        run.completed ||
        storyPending ||
        _orchardSaving) {
      return;
    }
    ambientSeconds += 1 / 120;
    if (transitioning) {
      coverSeconds += 1 / 120;
      if (cover == ScenicCover.closing &&
          coverSeconds >= ScenicTransition.coverSeconds) {
        cover = ScenicCover.holding;
        coverSeconds = 0;
      }
      if (cover == ScenicCover.holding &&
          coverSeconds >= ScenicTransition.displaySeconds &&
          _pending != null) {
        final previous = assets;
        assets = _pending;
        _pending = null;
        _nextIndex = null;
        run.commitNext();
        if (audio case final RegionalGameAudio regional) {
          unawaited(
            _audio(
              regional.setAmbience(
                chapterSoundscapes['5-3/${run.section.zone}']!,
              ),
            ),
          );
        }
        previous?.dispose();
        cover = ScenicCover.opening;
        coverSeconds = 0;
        if (run.sectionIndex == 10 && onOrchardCommitted != null) {
          _orchardSaving = true;
          unawaited(_saveOrchard());
        } else {
          unawaited(persist());
        }
        _notify();
      } else if (cover == ScenicCover.opening &&
          coverSeconds >= ScenicTransition.revealSeconds) {
        cover = ScenicCover.none;
        coverSeconds = 0;
        run.revision++;
        _notify();
      }
      return;
    }
    if (rowing && !_motionRequested) {
      unawaited(_startRowing());
      return;
    }
    if (motionStarting) return;
    final save = run.saveRevision;
    var delivered = input;
    if (rowing &&
        _capture != null &&
        !_capture!.author &&
        _capture!.error == null) {
      final frame = _capture!.frame(run.ticks);
      final value = frame.usable(ChannelSource.tiltX, run.ticks)?.value ?? 0;
      // The established cave ferry maps a positive tiltX to rightward rowing.
      // Deadband removes resting drift; stale/denied samples never move the boat.
      delivered = PlayerInputFrame(
        horizontal: value <= 100 ? 0 : (value / 1000).clamp(0.0, 1.0),
      );
      run.usage.world(frame, run.ticks);
    }
    run.step(delivered, movementMode: movementMode);
    unawaited(_syncPerformance());
    if (run.sectionIndex < run.stage.sections.length - 1 &&
        run.x > run.width - 1000 &&
        !busy &&
        _pending == null) {
      unawaited(_decode(run.sectionIndex + 1));
    }
    final surf = run.sequence == ScenicSequence.surf;
    final fireworks = run.sequence == ScenicSequence.fireworks;
    final rowingSound =
        run.ride == ScenicRide.riding &&
        run.section.travel == 'row' &&
        run.world.player.velocityX.abs() > 20 &&
        !run.cinematic;
    if ((surf || fireworks || rowingSound) &&
        ambientSeconds >= _cueAt &&
        audio is RegionalGameAudio) {
      final cue = fireworks
          ? 'fireworks'
          : surf
          ? 'surf'
          : 'row';
      _cueAt = ambientSeconds + (fireworks ? 2 : 1.2);
      unawaited(
        _audio(
          (audio as RegionalGameAudio).playAmbientCue('audio/scenic-$cue.wav'),
        ),
      );
    }
    if (run.saveRevision != save) {
      unawaited(persist());
    }
    if (run.departure) {
      if (run.sectionIndex == 9 &&
          beforeTowerDeparture != null &&
          !_towerStoryHandled) {
        unawaited(_towerStory());
        return;
      }
      unawaited(_stopRowing());
      if (run.sectionIndex == run.stage.sections.length - 1) {
        run.finish();
        onCompleted(run.completion);
        unawaited(_audio(audio.play(SoundCue.completion)));
        _notify();
      } else {
        transitionKind = run.section.transition;
        cover = ScenicCover.closing;
        coverSeconds = 0;
        run.world.clearInput();
        if (_pending == null && !busy) {
          unawaited(_decode(run.sectionIndex + 1));
        }
        _notify();
      }
    }
  }

  void interact() {
    if (closed ||
        error != null ||
        run.completed ||
        run.paused ||
        transitioning ||
        !artReady ||
        storyPending ||
        _orchardSaving) {
      return;
    }
    if (run.canInteract) {
      haptics.enabled = preferences.haptics;
      haptics.interact();
      if (audio case final RegionalGameAudio regional) {
        final action = run.canBoard
            ? 'board'
            : run.canLand
            ? 'land'
            : run.sequence == ScenicSequence.boardReady
            ? 'put-down'
            : 'moment-${run.nearbyMoment}';
        final sound = scenicInteractionSounds['${run.section.zone}/$action'];
        if (sound != null) {
          unawaited(_audio(regional.playAmbientCue(sound)));
        }
      }
    }
    run.interact();
    _notify();
  }

  void enjoy() => interact();

  Future<void> persist() {
    if (closed || run.completed) return _saveTail;
    final snapshot = run.snapshot();
    if (snapshot?.local != null) _lastLocalCheckpoint = snapshot;
    _pendingSaves++;
    _notify();
    _saveTail = _saveTail.then((_) async {
      try {
        if (closed || run.completed) return;
        saveError = await saveCheckpoint(snapshot) ? null : 'Progress could not be saved. Retry before leaving, or leave without saving.';
      } catch (_) {
        saveError = 'Progress could not be saved. Retry before leaving, or leave without saving.';
      } finally {
        _pendingSaves--;
        _notify();
      }
    });
    return _saveTail;
  }

  /// Reuse campaign checkpoint recovery while discarding any uncommitted page.
  Future<void> returnToCheckpoint() async {
    if (!hasCheckpoint || closed) return;
    await pause(save: false);
    if (closed) return;
    var checkpoint = run.snapshot()!;
    // The ordinary world stops exporting once its goal is crossed. During the
    // outgoing curtain, retain the last safe local marker from this region.
    if (checkpoint.local == null &&
        _lastLocalCheckpoint?.section == checkpoint.section) {
      checkpoint = LevelCheckpoint.decode({
        ...checkpoint.toJson(),
        'local': _lastLocalCheckpoint!.local?.toJson(),
      });
    }
    ++_generation;
    busy = false;
    _pending?.dispose();
    _pending = null;
    _nextIndex = null;
    cover = ScenicCover.none;
    coverSeconds = 0;
    error = null;
    run.restore(checkpoint);
    await persist();
    _notify();
  }

  Future<void> restart() async {
    await pause(save: false);
    _lastLocalCheckpoint = null;
    ++_generation;
    busy = false;
    _pending?.dispose();
    _pending = null;
    _nextIndex = null;
    assets?.dispose();
    assets = null;
    cover = ScenicCover.none;
    run.restart();
    await persist();
    await initialize();
  }

  Future<void> inspect(int index) async {
    await pause(save: false);
    _lastLocalCheckpoint = null;
    ++_generation;
    busy = false;
    _pending?.dispose();
    _pending = null;
    _nextIndex = null;
    assets?.dispose();
    assets = null;
    cover = ScenicCover.none;
    run.inspect(index);
    await initialize();
  }

  Future<void> close() async {
    if (closed) return;
    ++_activity;
    _performanceActive = false;
    run.setPaused(true);
    closed = true;
    haptics.cancel();
    ++_generation;
    await _stopRowing();
    try {
      await _capture?.close();
    } catch (_) {
      // Adapter invalidation above already prevents late motion from arriving.
      // Still release audio and images if the native plugin cannot tear down.
    }
    await _saveTail;
    await _audio(audio.dispose());
    assets?.dispose();
    _pending?.dispose();
    super.dispose();
  }
}
