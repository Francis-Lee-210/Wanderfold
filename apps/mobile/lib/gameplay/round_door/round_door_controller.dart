import 'dart:async';

import '../game_haptics.dart';
import '../audio/chapter_soundscapes.dart';
import '../audio/background_music.dart';

import '../easter_eggs/cameo.dart';

import 'package:flutter/foundation.dart';

import '../../levels/component_catalogue.dart';
import '../../levels/round_door_stage.dart';
import '../../preferences/player_preferences.dart';
import '../../sensors/synthetic_sensor_device.dart';
import '../glowworm/cavern_capture.dart';
import '../audio/game_audio.dart';
import '../audio/audioplayers_game_audio.dart';
import '../glowworm/gouache_assets.dart';
import '../input/world_input_frame.dart';
import '../movement/player_input_frame.dart';
import '../run_completion.dart';
import '../world/level_checkpoint.dart';
import '../world/level_simulation.dart';
import 'round_door_run.dart';
import 'echo_chime.dart';

class RoundDoorController extends ChangeNotifier {
  RoundDoorController({
    required RoundDoorStage stage,
    LevelCheckpoint? checkpoint,
    this.resumeNotice,
    CavernCapture? capture,
    GameAudio? audio,
    EchoChime? echoChime,
    required this.saveCheckpoint,
    required this.onCompleted,
  }) : run = RoundDoorRun(stage),
       audio = audio ?? AudioplayersGameAudio(),
       echoChime = echoChime ?? NativeEchoChime(),
       capture =
           capture ??
           CavernCapture(
             author: kIsWeb,
             device: kIsWeb ? SyntheticSensorDevice() : null,
             soundEnvironment: 'the round door',
             playbackWhenListening: false,
           ) {
    if (checkpoint != null) run.restore(checkpoint);
    this.capture.addListener(_notify);
  }
  final RoundDoorRun run;
  final CavernCapture capture;
  final GameAudio audio;
  final EchoChime echoChime;
  final _announcedEchoes = <int>{};
  Object? _echoAttempt;
  bool _chimePending = false;
  int _chimeGuard = 0, _chimeEpoch = 0, _mutedSequence = -1;
  bool get _chimeEnabled =>
      microphone && preferences.soundEffects && preferences.volume > 0;

  Future<void> _announceEcho() async {
    final epoch = ++_chimeEpoch;
    _chimePending = true;
    try {
      await echoChime.ring();
    } catch (_) {
      // A missing output device must not prevent the voice-only encounter.
    } finally {
      if (epoch == _chimeEpoch) {
        _chimePending = false;
        _chimeGuard = 288; // Two-second melody plus 400 ms acoustic tail.
      }
    }
  }

  WorldInputFrame _echoSignals(WorldInputFrame frame) {
    final rescue = run.rescue;
    if (!identical(rescue, _echoAttempt)) {
      _echoAttempt = rescue;
      _announcedEchoes
        ..clear()
        ..addAll(rescue?.usedEchoes ?? const <int>{});
      _mutedSequence = -1;
    }
    final pulse = frame.samples[ChannelSource.audioPulse];
    final suppress = _chimePending || _chimeGuard > 0;
    if (_chimeGuard > 0) _chimeGuard--;
    if (suppress && pulse != null && pulse.sequence > _mutedSequence) {
      _mutedSequence = pulse.sequence;
    }
    if (suppress || (pulse != null && pulse.sequence <= _mutedSequence)) {
      return WorldInputFrame(
        {
          for (final entry in frame.samples.entries)
            if (entry.key != ChannelSource.audioPulse) entry.key: entry.value,
        },
        targets: {
          for (final entry in frame.targets.entries)
            if (entry.key != ChannelSource.audioPulse) entry.key: entry.value,
        },
      );
    }
    return frame;
  }

  final Future<bool> Function(LevelCheckpoint?) saveCheckpoint;
  final void Function(RunCompletion) onCompleted;
  late final haptics = GameHaptics(onPulse: () => capture.guardSound());
  PlayerPreferences preferences = const PlayerPreferences();
  GouacheAssets? assets;
  bool busy = false, closed = false, saving = false, _notified = false;
  String? error, saveError, resumeNotice, _zone;
  int _generation = 0;
  String _configuration = '';
  Future<void> _saveTail = Future.value();
  Future<void>? _loading;
  bool get artReady => assets != null && _zone == run.section.zone;
  ComponentKind? get stationKind {
    if (run.cinematic) return null;
    if (run.rescue case final rescue?) {
      if (!rescue.closed && !rescue.closing && rescue.atFarControl(run.world)) {
        return ComponentKind.foldingBridge;
      }
    }
    if (run.section.course.watermill case final id?) {
      final state = run.world.mechanisms!.view(id);
      if (run.player.grounded &&
          (state.activationBounds?.overlaps(
                run.player.hitbox(run.world.tuning),
              ) ??
              false)) {
        return ComponentKind.tiltElevator;
      }
    }
    for (final id in run.world.nearbyStations) {
      final v = run.world.mechanisms!.view(id);
      if (!v.active) return v.entity.kind;
    }
    return null;
  }

  bool get verticalTilt => stationKind == ComponentKind.tiltElevator;
  bool get tilt => stationKind == ComponentKind.foldingBridge;
  bool get rotation => stationKind == ComponentKind.prismBridge;
  bool get microphone => run.rescue != null;
  bool get preparingSound => microphone && capture.calibratingSound;
  // Keep the native session alive across hint/station/scene changes. The
  // mechanism itself still owns proximity and fresh-neutral requirements.
  String get configuration => run.section.zone;
  void _notify() {
    if (!closed) notifyListeners();
  }

  Set<String> get _assetIds => {
    'terrain-props-v1',
    'orchard-fittings-v1', // Checkpoint lamps are shared by every region.
    if (run.section.zone == 'village') ...{
      'village-props-v2',
      'painted-fluids-v1',
    },
    if (['threshold', 'feast'].contains(run.section.zone)) ...{
      'hero-cloak-v1',
      'hero-motion-v2',
      'portal-feast-v1',
      'hero-gifts-v1',
      'grey-wizard-v5',
      'hero-story-v2',
    },
    if (run.section.zone == 'threshold') 'threshold-mound-v1',
    if (run.section.zone == 'ash') 'portal-feast-v1',
    if (['village', 'threshold', 'feast'].contains(run.section.zone)) ...{
      'hero-bare-v1',
      run.section.zone == 'feast'
          ? 'meadow-village-night-v2'
          : 'meadow-village-day-v2',
    } else ...{
      'hero-cloak-v1',
      'hero-motion-v2',
      'mordor-distance-v1',
      'volcanic-props-v2',
      'flame-frames-v1',
    },
    if (run.section.document.entities.any(
      (entity) => entity.kind == ComponentKind.crumblingLedge,
    ))
      'basalt-crumble-v2',
    if (run.section.zone == 'causeway') 'painted-fluids-v1',
    if (['ash', 'companions'].contains(run.section.zone)) 'pressure-plate-v1',
    if (run.section.zone == 'return') ...{
      'obsidian-portal-v1',
      'volcanic-spikes-v1',
    },
    if (run.section.zone == 'companions') ...{
      'village-friends-v4',
      'rescue-gate-v1',
      'cinder-beast-v3',
    },
    if (run.section.zone == 'feast') ...{
      'feast-cottage-v1',
      'feast-table-v3',
      'hero-brush-raise-v2',
      'hero-brush-motion-v1',
    },
  };
  Future<void> initialize() async {
    if (_loading case final pending?) await pending;
    if (closed || artReady) return;
    final zone = run.section.zone;
    final operation = () async {
      try {
        final next = await GouacheAssets.load(
          chapterCues: !{'threshold', 'feast'}.contains(zone),
          root: 'assets/art/round-door',
          maxDecodeWidth: 1024,
          extraRoot: zone == 'feast' ? cameoArtRoot : null,
          extraAssetIds: cameoBanquetAssets,
          extraMaxDecodeWidth: 1024,
          assetIds: _assetIds,
        );
        if (closed || run.section.zone != zone) {
          next.dispose();
          return;
        }
        final old = assets;
        assets = next;
        _zone = zone;
        old?.dispose();
        error = null;
      } catch (_) {
        error = 'Artwork could not load. Tap Continue to retry.';
      }
    }();
    _loading = operation;
    await operation;
    if (identical(_loading, operation)) _loading = null;
    _notify();
  }

  Future<void> resume() async {
    if (closed || busy || run.completed) return;
    await _activate();
  }

  // Resource/input transitions freeze stepping through busy, without claiming
  // the user's pause state. A real pause invalidates the pending activation.
  Future<void> _activate({bool reconfigure = false}) async {
    final generation = ++_generation;
    busy = true;
    error = null;
    resumeNotice = null;
    _notify();
    try {
      if (reconfigure) {
        await capture.stop();
        await audio.stop();
        if (closed || generation != _generation) return;
      }
      await initialize();
      if (closed || generation != _generation) return;
      if (!artReady) {
        busy = false;
        run.setPaused(true);
        _notify();
        return;
      }
      capture.audible = preferences.music;
      capture.volume = .23 * preferences.volume / 100;
      capture.backgroundVolume = backgroundMusicVolume(
        chapterSoundscapes['5-4/${run.section.zone}']!,
        preferences.volume,
      );
      capture.feedbackEnabled = preferences.soundEffects;
      capture.motionSensitivity = preferences.motionSensitivity;
      await audio.configure(preferences);
      if (closed || generation != _generation) return;
      await audio.setScene(active: !microphone, music: false);
      if (closed || generation != _generation) return;
      // Prepare the optional hint before starting the shared recording route.
      try {
        await echoChime.prepare(
          _chimeEnabled ? preferences.volume / 100 * .45 : 0,
        );
      } catch (_) {
        /* The stone's in-world glow remains the silent fallback. */
      }
      if (closed || generation != _generation) return;
      await capture.start(
        microphone: microphone,
        tilt: ['causeway', 'companions'].contains(run.section.zone),
        rotation: run.section.zone == 'causeway',
        verticalTilt: run.section.zone == 'village',
        ambienceAssetOverride: chapterSoundscapes['5-4/${run.section.zone}'],
        checkpointSound: chapterCheckpointSounds['5-4/${run.section.zone}'],
      );
      if (closed || generation != _generation) return;
      _configuration = configuration;
      busy = false;
      error = capture.error;
      run.setPaused(error != null);
      _notify();
    } catch (_) {
      if (closed || generation != _generation) return;
      busy = false;
      error = 'The journey could not resume. Tap Continue to retry.';
      run.setPaused(true);
      _notify();
    }
  }

  Future<void> pause({bool save = true}) async {
    haptics.cancel();
    ++_generation;
    busy = false;
    run.setPaused(true);
    ++_chimeEpoch;
    _chimePending = false;
    _chimeGuard = 0;
    _notify();
    await echoChime.stop();
    await capture.stop();
    await audio.stop();
    if (save) await persist();
  }

  void step(
    PlayerInputFrame input, {
    WorldInputFrame? authorInput,
    MovementInputMode movementMode = MovementInputMode.touch,
  }) {
    if (closed || busy || run.paused || !artReady) return;
    if (!capture.author && !run.cinematic) {
      final blocked = capture.blockedReason(
        microphone: microphone,
        tilt: tilt,
        verticalTilt: verticalTilt,
      );
      if (blocked != null) {
        error = blocked;
        unawaited(pause());
        return;
      }
    }
    if (preparingSound) return;
    final saveRevision = run.saveRevision, sceneBefore = run.sceneSeconds;
    final events = run.step(
      input,
      _echoSignals(authorInput ?? capture.frame(run.ticks + 1)),
      movementMode: movementMode,
    );
    // Only a newly accepted player pulse earns the melodic answer. Merely
    // entering a stone's range, restoring a save or resuming stays silent.
    for (final echo in run.rescue?.usedEchoes ?? const <int>{}) {
      if (_announcedEchoes.add(echo) && _chimeEnabled) {
        unawaited(_announceEcho());
      }
    }
    haptics.enabled = preferences.haptics;
    haptics.events(events);
    if (events.contains(LevelEvent.checkpoint)) {
      unawaited(capture.checkpointMusic());
    }
    for (final event in events) {
      final cue = switch (event) {
        LevelEvent.jumped => null,
        LevelEvent.landed => SoundCue.landing,
        LevelEvent.checkpoint => null,
        LevelEvent.died => SoundCue.death,
        LevelEvent.mechanismActivated => null,
        _ => null,
      };
      if (cue != null) unawaited(audio.play(cue));
    }
    if (run.cinematic &&
        ((sceneBefore < 11 && run.sceneSeconds >= 11) ||
            (sceneBefore < 26 && run.sceneSeconds >= 26))) {
      unawaited(audio.play(SoundCue.gate));
    }
    if (events.contains(LevelEvent.died)) {
      _announcedEchoes.clear();
      ++_chimeEpoch;
      _chimePending = false;
      _chimeGuard = 0;
      unawaited(echoChime.stop());
    }
    if (run.saveRevision != saveRevision) unawaited(persist());
    if (run.completed) {
      _complete();
      return;
    }
    // A microphone retry still invalidates native callbacks/buffers. Ordinary
    // hint and cinematic changes keep the same region session uninterrupted.
    if (configuration != _configuration ||
        (microphone && events.contains(LevelEvent.died))) {
      unawaited(_reconfigure());
    }
  }

  Future<void> _reconfigure() async {
    if (closed || busy || run.paused) return;
    await _activate(reconfigure: true);
  }

  void _complete() {
    if (_notified) return;
    _notified = true;
    onCompleted(run.completion);
    unawaited(audio.play(SoundCue.completion));
    unawaited(capture.stop());
    _notify();
  }

  Future<void> persist() {
    final snapshot = run.snapshot();
    final operation = _saveTail.then((_) async {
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
    _saveTail = operation.catchError((Object _) {});
    return operation;
  }

  Future<void> restart() async {
    await pause(save: false);
    _notified = false;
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
    _notified = false;
    run.restart();
    run.inspectSection(index);
    await initialize();
    await persist();
    _notify();
  }

  Future<void> skip() async {
    if (!run.cinematic || run.sceneSeconds < 3) return;
    await pause();
    run.skipScene();
    await persist();
    if (run.completed) _complete();
    _notify();
  }

  Future<void> close({bool save = true}) async {
    if (closed) return;
    await pause(save: save);
    closed = true;
    haptics.cancel();
    capture.removeListener(_notify);
    await capture.close();
    await audio.dispose();
    await echoChime.dispose();
    assets?.dispose();
    super.dispose();
  }
}
