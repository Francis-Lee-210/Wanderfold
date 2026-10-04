import 'dart:async';

import '../game_haptics.dart';
import '../audio/chapter_soundscapes.dart';
import '../audio/background_music.dart';

import 'dart:ui' show Rect;

import 'package:flutter/foundation.dart';

import '../../levels/alpine_stage.dart';
import '../../preferences/player_preferences.dart';
import '../glowworm/cavern_capture.dart';
import '../glowworm/gouache_assets.dart';
import '../input/world_input_frame.dart';
import '../movement/player_input_frame.dart';
import '../run_completion.dart';
import '../world/level_checkpoint.dart';
import '../world/level_simulation.dart';
import 'alpine_run.dart';
import 'alpine_art.dart';
import 'alpine_landscape_cache.dart';

class AlpineController extends ChangeNotifier {
  AlpineController({
    required AlpineStage stage,
    LevelCheckpoint? checkpoint,
    this.resumeNotice,
    CavernCapture? capture,
    required this.saveCheckpoint,
    required this.onCompleted,
  }) : run = AlpineRun(stage),
       capture =
           capture ??
           CavernCapture(
             author: kIsWeb,
             soundEnvironment: 'the mountain',
             playbackWhenListening: true,
           ) {
    if (checkpoint != null) run.restore(checkpoint);
    this.capture.addListener(_notify);
  }
  final AlpineRun run;
  final CavernCapture capture;
  final Future<bool> Function(LevelCheckpoint?) saveCheckpoint;
  final void Function(RunCompletion) onCompleted;
  GouacheAssets? assets;
  AlpineLandscapeCache? landscape;
  String? _assetZone;
  Future<void>? _artLoad;
  bool get artReady => assets != null && _assetZone == run.section.zone;
  late final haptics = GameHaptics(onPulse: () => capture.guardSound());
  PlayerPreferences preferences = const PlayerPreferences();
  bool busy = false, closed = false, saving = false;
  String? error, saveError, resumeNotice;
  int _generation = 0;
  String _configuration = '';
  Future<void> _saveTail = Future.value();
  bool get microphone => !run.section.scenic && run.section.zone != 'foothills';
  bool get tilt => !run.section.scenic && run.section.zone != 'cliff';
  bool get rotation =>
      run.section.document.entities.any((e) => e.kind.name == 'prismBridge');
  String get configuration => '$microphone/$tilt/$rotation/${run.section.zone}';
  bool get preparingSound => microphone && capture.calibratingSound;
  void _notify() {
    if (!closed) notifyListeners();
  }

  Future<void> initialize() async {
    if (artReady || closed) return;
    try {
      await _prepareScene();
    } catch (_) {
      error = 'Artwork could not be loaded. Leave and reopen the stage.';
    }
    _notify();
  }

  Future<void> _prepareScene() async {
    if (_artLoad case final pending?) await pending;
    if (closed || artReady) return;
    final zone = run.section.zone, level = run.section.document;
    final operation = () async {
      final next = await GouacheAssets.load(
        chapterCues: !run.section.scenic,
        root: 'assets/art/alpine',
        assetIds: AlpineArt.assetsFor(zone),
      );
      AlpineLandscapeCache? baked;
      try {
        baked = await AlpineLandscapeCache.build(next, level, zone);
        if (baked?.streamsWholePainting == true) {
          final top = (run.world.player.y - 450 * .72).clamp(
            0.0,
            level.height * 32.0 - 450,
          );
          await baked!.prepare(Rect.fromLTWH(0, top, 1024, 450), 3);
        }
        if (closed || run.section.zone != zone) {
          baked?.dispose();
          next.dispose();
          return;
        }
        final previous = assets, previousLandscape = landscape;
        assets = next;
        landscape = baked;
        _assetZone = zone;
        previousLandscape?.dispose();
        previous?.dispose();
      } catch (_) {
        baked?.dispose();
        next.dispose();
        rethrow;
      }
    }();
    _artLoad = operation;
    try {
      await operation;
    } finally {
      if (identical(_artLoad, operation)) _artLoad = null;
    }
  }

  Future<void> resume() async {
    if (closed || busy || assets == null || run.completed) return;
    await _activate();
  }

  Future<void> _activate({bool reconfigure = false}) async {
    final generation = ++_generation;
    busy = true;
    error = null;
    resumeNotice = null;
    _notify();
    try {
      if (reconfigure) {
        haptics.cancel();
        run.world.clearInput();
        await capture.stop();
        if (closed || generation != _generation) return;
      }
      await _prepareScene();
    } catch (_) {
      if (!closed && generation == _generation) {
        busy = false;
        error = 'Artwork could not be loaded. Retry or leave the stage.';
        run.setPaused(true);
        _notify();
      }
      return;
    }
    if (closed || generation != _generation) return;
    capture.audible = preferences.music;
    capture.volume = .25 * preferences.volume / 100;
    capture.backgroundVolume = backgroundMusicVolume(
      chapterSoundscapes['5-2/${run.section.zone}']!,
      preferences.volume,
    );
    capture.feedbackEnabled = preferences.soundEffects;
    capture.motionSensitivity = preferences.motionSensitivity;
    await capture.start(
      microphone: microphone,
      tilt: tilt,
      rotation: rotation,
      preserveRecordingRoute: true,
      ambienceAssetOverride: chapterSoundscapes['5-2/${run.section.zone}'],
      checkpointSound: chapterCheckpointSounds['5-2/${run.section.zone}'],
    );
    if (closed || generation != _generation) return;
    busy = false;
    error = capture.error;
    _configuration = configuration;
    run.setPaused(error != null);
    _notify();
  }

  Future<void> pause({bool save = true}) async {
    haptics.cancel();
    ++_generation;
    busy = false;
    run.setPaused(true);
    _notify();
    await capture.stop();
    if (save) await persist();
  }

  void step(
    PlayerInputFrame input, {
    double climbIntent = 0,
    WorldInputFrame? authorInput,
    MovementInputMode movementMode = MovementInputMode.touch,
  }) {
    if (closed || busy || run.paused || run.completed) return;
    if (!capture.author && !run.section.scenic) {
      final blocked = capture.blockedReason(microphone: microphone, tilt: tilt);
      if (blocked != null) {
        error = blocked;
        unawaited(pause());
        return;
      }
      if (preparingSound) return;
    }
    final saveRevision = run.saveRevision, revision = run.revision;
    final events = run.step(
      input,
      authorInput ?? capture.frame(run.ticks + 1),
      climbIntent: climbIntent,
      movementMode: movementMode,
    );
    haptics.enabled = preferences.haptics;
    haptics.events(events);
    if (events.contains(LevelEvent.checkpoint)) {
      unawaited(capture.checkpointMusic());
    }
    if (saveRevision != run.saveRevision) unawaited(persist());
    if (run.completed) {
      onCompleted(run.completion);
      unawaited(capture.stop());
      _notify();
    } else if (run.revision != revision &&
        (configuration != _configuration || events.contains(LevelEvent.died))) {
      unawaited(_reconfigure());
    }
  }

  Future<void> _reconfigure() async {
    if (closed || busy || run.paused) return;
    // A region handover freezes stepping through busy. Only a real pause or
    // failure opens the pause menu; pause still invalidates this activation.
    await _activate(reconfigure: true);
  }

  Future<void> persist() {
    final snapshot = run.snapshot();
    final op = _saveTail.then((_) async {
      if (closed) return;
      saving = true;
      _notify();
      try {
        saveError = await saveCheckpoint(snapshot)
            ? null
            : 'Progress could not be saved. Retry before leaving.';
      } catch (_) {
        saveError = 'Progress could not be saved. Retry before leaving.';
      }
      saving = false;
      _notify();
    });
    _saveTail = op.catchError((Object _) {});
    return op;
  }

  Future<void> restart() async {
    await pause(save: false);
    run.restart();
    await initialize();
    await persist();
    _notify();
  }

  Future<void> returnToRest() async {
    await pause();
    run.returnToRest();
    await initialize();
    _notify();
  }

  Future<void> inspectSection(int index) async {
    await pause(save: false);
    run.restart();
    run.inspectSection(index);
    await initialize();
    await persist();
    _notify();
  }

  Future<void> skip() async {
    if (!run.cinematic || run.sceneSeconds < 3) return;
    await pause();
    if (!run.cinematic) return;
    run.skipScene();
    await initialize();
    await persist();
    if (run.completed) onCompleted(run.completion);
    _notify();
  }

  Future<void> close({bool save = true}) async {
    if (closed) return;
    await pause(save: save);
    closed = true;
    haptics.cancel();
    capture.removeListener(_notify);
    await capture.close();
    assets?.dispose();
    landscape?.dispose();
    super.dispose();
  }
}
