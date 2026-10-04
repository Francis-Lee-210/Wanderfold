import 'dart:async';

import '../game_haptics.dart';
import '../audio/chapter_soundscapes.dart';
import '../audio/background_music.dart';

import 'package:flutter/foundation.dart';

import '../../levels/sectioned_stage.dart';
import '../../preferences/player_preferences.dart';
import '../input/world_input_frame.dart';
import '../movement/player_input_frame.dart';
import '../run_completion.dart';
import '../world/level_checkpoint.dart';
import '../world/level_simulation.dart';
import 'cavern_capture.dart';
import 'gouache_assets.dart';
import 'sectioned_run.dart';
import '../easter_eggs/cameo.dart';

class GlowwormController extends ChangeNotifier {
  /// Artwork shared by the story handoff and ordinary stage entry.
  static Future<GouacheAssets> loadArtwork() => GouacheAssets.load(
    chapterCues: true,
    extraRoot: cameoArtRoot,
    extraAssetIds: cameoMeetingAssets,
    extraMaxDecodeWidth: 1024,
  );

  GlowwormController({
    required SectionedStage stage,
    LevelCheckpoint? checkpoint,
    CavernCapture? capture,
    required this.saveCheckpoint,
    required this.onCompleted,
  }) : run = SectionedRun(stage),
       capture = capture ?? CavernCapture(author: kIsWeb) {
    if (checkpoint != null) run.restore(checkpoint);
    this.capture.addListener(_notify);
  }
  final SectionedRun run;
  final CavernCapture capture;
  final Future<bool> Function(LevelCheckpoint?) saveCheckpoint;
  final void Function(RunCompletion) onCompleted;
  GouacheAssets? assets;
  late final haptics = GameHaptics(onPulse: () => capture.guardSound());
  PlayerPreferences preferences = const PlayerPreferences();
  bool busy = false, closed = false, saving = false;
  bool reconfiguring = false;
  String? error, saveError;
  int _generation = 0;
  String _configuration = '';
  Future<void> _saveTail = Future.value();
  bool get microphone =>
      !run.inMeeting &&
      run.section.zone != 'pasture' &&
      !run.cinematic &&
      !run.section.ferry;
  bool get tilt => !run.inMeeting && !run.cinematic;
  // Keep one continuous capture across each environment. Entering the mirror
  // reach must not silently restart the already calibrated microphone.
  bool get heading => !run.inMeeting && run.section.zone == 'pasture';
  bool get rotation => microphone;
  bool get preparingSound => microphone && capture.calibratingSound;
  String get config =>
      '$microphone/$tilt/$heading/$rotation/${run.section.zone == 'pasture'}/${run.onBoat}';
  void _notify() {
    if (!closed) notifyListeners();
  }

  Future<void> initialize() async {
    if (assets != null) return;
    try {
      final result = await loadArtwork();
      if (closed) {
        result.dispose();
        return;
      }
      assets = result;
    } catch (_) {
      error = 'Artwork could not be loaded. Leave and reopen the stage.';
    }
    _notify();
  }

  Future<void> resume() async {
    if (closed || busy || assets == null || run.completed) return;
    final generation = ++_generation;
    busy = true;
    error = null;
    _notify();
    capture.audible = preferences.music;
    capture.volume = .25 * preferences.volume / 100;
    capture.backgroundVolume = backgroundMusicVolume(
      chapterSoundscapes['5-1/${run.section.zone}']!,
      preferences.volume,
    );
    capture.feedbackEnabled = preferences.soundEffects;
    capture.motionSensitivity = preferences.motionSensitivity;
    await capture.start(
      microphone: microphone,
      tilt: tilt,
      heading: heading,
      rotation: rotation,
      caveAmbience: run.section.zone != 'pasture',
      ambienceAssetOverride: chapterSoundscapes['5-1/${run.section.zone}'],
      checkpointSound: chapterCheckpointSounds['5-1/${run.section.zone}'],
    );
    if (closed || generation != _generation) return;
    busy = false;
    if (capture.error != null) {
      error = capture.error;
      run.setPaused(true);
    } else {
      _configuration = config;
      run.setPaused(false);
    }
    _notify();
  }

  Future<void> pause({bool save = true}) async {
    haptics.cancel();
    reconfiguring = false;
    ++_generation;
    busy = false;
    run.setPaused(true);
    _notify();
    await capture.stop();
    if (save) await persist();
  }

  void step(
    PlayerInputFrame input, {
    WorldInputFrame? authorInput,
    MovementInputMode movementMode = MovementInputMode.touch,
  }) {
    if (closed || busy || run.paused || run.completed) return;
    if (!capture.author && !run.cinematic && run.deathSeconds == 0) {
      final blocked = capture.blockedReason(microphone: microphone, tilt: tilt);
      if (blocked != null) {
        error = blocked;
        unawaited(pause());
        return;
      }
      // Native capture keeps collecting while the safe game view holds still.
      // Calibration cannot consume lamp time or advance into an unseen hazard.
      if (preparingSound) return;
    }
    final revision = run.revision, saveRevision = run.saveRevision;
    final events = run.step(
      input,
      authorInput ?? capture.frame(run.ticks + 1),
      movementMode: movementMode,
    );
    haptics.enabled = preferences.haptics;
    haptics.events(events);
    if (events.contains(LevelEvent.checkpoint)) {
      unawaited(capture.checkpointMusic());
    }
    if (events.contains(LevelEvent.died)) {
      _configuration = '';
      unawaited(capture.session.stop());
    }
    if (run.saveRevision != saveRevision) unawaited(persist());
    if (run.completed) {
      onCompleted(run.completion);
      unawaited(persist());
      unawaited(capture.stop());
    } else if (run.revision != revision) {
      if (run.cinematic) {
        unawaited(capture.session.stop());
        _configuration = config;
      } else if (run.deathSeconds == 0 && config != _configuration) {
        unawaited(_reconfigure());
      }
    }
  }

  Future<void> _reconfigure() async {
    reconfiguring = true;
    final generation = ++_generation;
    busy = true;
    haptics.cancel();
    run.world.clearInput();
    _notify();
    await capture.session.stop();
    if (closed || generation != _generation) return;
    busy = false;
    await resume();
    reconfiguring = false;
    _notify();
  }

  Future<void> persist() {
    final checkpoint = run.completed ? null : run.snapshot();
    final op = _saveTail.then((_) async {
      if (closed) return;
      saving = true;
      _notify();
      try {
        saveError = await saveCheckpoint(checkpoint)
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

  Future<void> inspectSection(int index) async {
    await pause(save: false);
    run.restart();
    run.inspectSection(index);
    error = null;
    await persist();
    _notify();
  }

  Future<void> restart() async {
    await pause(save: false);
    run.restart();
    await persist();
    _notify();
  }

  Future<void> returnToRest() async {
    await pause();
    run.returnToRest();
    _notify();
  }

  Future<void> skip() async {
    await pause();
    run.skipToDock();
    await persist();
    _notify();
  }

  Future<void> close() async {
    if (closed) return;
    await pause();
    closed = true;
    haptics.cancel();
    capture.removeListener(_notify);
    await capture.close();
    assets?.dispose();
    super.dispose();
  }
}
