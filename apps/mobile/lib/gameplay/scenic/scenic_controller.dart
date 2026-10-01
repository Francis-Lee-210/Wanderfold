import 'dart:async';

import 'package:flutter/foundation.dart';

import '../../levels/scenic_stage.dart';
import '../../preferences/player_preferences.dart';
import '../audio/game_audio.dart';
import '../audio/audioplayers_game_audio.dart';
import '../glowworm/gouache_assets.dart';
import '../movement/player_input_frame.dart';
import '../run_completion.dart';
import '../world/level_checkpoint.dart';
import 'scenic_run.dart';

const _ambience = [
  'forest',
  'dunes',
  'sea',
  'steam',
  'town',
  'lake',
  'fjord',
  'stars',
  'city',
  'tower',
];

enum ScenicCover { none, closing, holding, opening }

typedef ScenicArtLoader = Future<GouacheAssets> Function(ScenicSection section);

/// A transition is a transaction: old run+art remain committed until the mask
/// is opaque AND new art is ready. Lifecycle pause wins even if decode finishes.
class ScenicController extends ChangeNotifier {
  ScenicController({
    required ScenicStage stage,
    required this.saveCheckpoint,
    required this.onCompleted,
    LevelCheckpoint? checkpoint,
    ScenicArtLoader? loadArt,
    GameAudio? audio,
  }) : run = ScenicRun(stage),
       _loadArt =
           loadArt ??
           ((s) => GouacheAssets.load(
             root: 'assets/art/scenic',
             assetIds: s.artIds,
           )),
       audio = audio ?? AudioplayersGameAudio() {
    if (checkpoint != null) {
      try {
        run.restore(checkpoint);
      } on FormatException {
        resumeNotice = 'The saved scenic checkpoint is unavailable. Starting at the forest.';
      }
    }
  }
  final ScenicRun run;
  final ScenicArtLoader _loadArt;
  final GameAudio audio;
  final Future<bool> Function(LevelCheckpoint?) saveCheckpoint;
  final void Function(RunCompletion) onCompleted;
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
  bool get artReady => assets != null;
  bool get transitioning => cover != ScenicCover.none;
  double get coverProgress => switch (cover) {
    ScenicCover.none => 0,
    ScenicCover.closing => (coverSeconds / .9).clamp(0.0, 1.0),
    ScenicCover.holding => 1,
    ScenicCover.opening => 1 - (coverSeconds / .9).clamp(0.0, 1.0),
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
        regional.setAmbience('audio/scenic-${_ambience[run.sectionIndex]}.wav'),
      );
    }
    await _audio(audio.setScene(active: true, music: true));
    if (closed || token != _activity) return;
    run.setPaused(false);
    _notify();
  }

  Future<void> pause({bool save = true}) async {
    ++_activity;
    run.setPaused(true);
    _notify();
    await _audio(audio.stop());
    if (save) await persist();
  }

  void step(
    PlayerInputFrame input, {
    MovementInputMode movementMode = MovementInputMode.touch,
  }) {
    if (closed || run.paused || !artReady || error != null || run.completed) {
      return;
    }
    ambientSeconds += 1 / 120;
    if (transitioning) {
      coverSeconds += 1 / 120;
      if (cover == ScenicCover.closing && coverSeconds >= .9) {
        cover = ScenicCover.holding;
        coverSeconds = 0;
      }
      if (cover == ScenicCover.holding &&
          coverSeconds >= .65 &&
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
                'audio/scenic-${_ambience[run.sectionIndex]}.wav',
              ),
            ),
          );
        }
        previous?.dispose();
        cover = ScenicCover.opening;
        coverSeconds = 0;
        unawaited(persist());
        _notify();
      } else if (cover == ScenicCover.opening && coverSeconds >= .9) {
        cover = ScenicCover.none;
        coverSeconds = 0;
        run.revision++;
        _notify();
      }
      return;
    }
    final save = run.saveRevision;
    run.step(input, movementMode: movementMode);
    if (run.sectionIndex < run.stage.sections.length - 1 &&
        run.x > run.width - 1000 &&
        !busy &&
        _pending == null) {
      unawaited(_decode(run.sectionIndex + 1));
    }
    if (run.world.player.velocityX.abs() > 20 &&
        ambientSeconds >= _cueAt &&
        !run.cinematic &&
        audio is RegionalGameAudio) {
      final riding = run.ride == ScenicRide.riding;
      final cue = riding ? run.section.travel : 'footstep';
      _cueAt = ambientSeconds + (riding ? 1.5 : .4);
      unawaited(
        _audio(
          (audio as RegionalGameAudio).playAmbientCue('audio/scenic-$cue.wav'),
        ),
      );
    }
    if (run.saveRevision != save) unawaited(persist());
    if (run.departure) {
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
    if (run.paused || transitioning) return;
    if (run.cinematic) {
      skip();
    } else if (run.canBoard) {
      run.board();
    } else if (run.canLand) {
      run.land();
    } else {
      run.enjoy();
    }
    _notify();
  }

  void enjoy() {
    if (run.paused || transitioning) return;
    run.enjoy();
    _notify();
  }

  void skip() {
    if (run.paused || transitioning) return;
    run.finishMoment();
    unawaited(persist());
    _notify();
  }

  Future<void> persist() {
    if (closed || run.completed) return _saveTail;
    final snapshot = run.snapshot();
    _saveTail = _saveTail.then((_) async {
      if (closed) return;
      try {
        saveError = await saveCheckpoint(snapshot) ? null : 'Progress could not be saved. Retry before leaving, or leave without saving.';
      } catch (_) {
        saveError = 'Progress could not be saved. Retry before leaving, or leave without saving.';
      }
      _notify();
    });
    return _saveTail;
  }

  Future<void> restart() async {
    await pause(save: false);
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
    run.setPaused(true);
    closed = true;
    ++_generation;
    await _saveTail;
    await _audio(audio.dispose());
    assets?.dispose();
    _pending?.dispose();
    super.dispose();
  }
}
