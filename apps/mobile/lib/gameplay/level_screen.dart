import 'dart:async';
import 'dart:convert';
import 'dart:ui' show ViewFocusEvent, ViewFocusState;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../levels/level_document_v1.dart';
import '../levels/level_document_v2.dart';
import '../levels/component_catalogue.dart';
import '../preferences/player_preferences.dart';
import '../preferences/preferences_controller.dart';
import '../preferences/preferences_page.dart';
import '../preferences/preferences_scope.dart';
import 'input/gameplay_sensor_input.dart';
import 'input/world_input_frame.dart';
import '../sensors/sensor_signal.dart';
import 'sensor_gameplay_hint.dart';
import 'colour_camera_preview.dart';
import 'microphone_gameplay_status.dart';
import 'level_recovery_dialog.dart';
import 'thumb_controls.dart';
import 'world/transport_motion.dart';
import 'world/mechanism_simulation.dart';
import 'mechanism_lesson.dart';
import '../presentation/paper_palette.dart';
import 'flame/level_game.dart';
import 'input/keyboard_input_adapter.dart';
import 'input/player_input_aggregator.dart';
import 'input/touch_input_adapter.dart';
import 'world/level_simulation.dart';
import 'world/level_checkpoint.dart';
import 'movement/player_input_frame.dart';
import 'run_completion.dart';
import 'input/run_replay.dart';
import 'audio/game_audio.dart';
import 'audio/audioplayers_game_audio.dart';

class BundledLevelPage extends StatefulWidget {
  const BundledLevelPage({super.key, this.workshop = false});
  final bool workshop;
  @override
  State<BundledLevelPage> createState() => _BundledLevelPageState();
}

class _BundledLevelPageState extends State<BundledLevelPage> {
  late final Future<Object> _document = rootBundle
      .loadString(
        widget.workshop
            ? 'assets/levels/workshop-trial.v2.json'
            : 'assets/levels/first-fold.v1.json',
      )
      .then(
        (text) => widget.workshop
            ? LevelDocumentV2.parse(jsonDecode(text))
            : LevelDocumentV1.parse(jsonDecode(text)),
      );
  @override
  Widget build(BuildContext context) => FutureBuilder<Object>(
    future: _document,
    builder: (context, snapshot) {
      if (snapshot.hasData) {
        final document = snapshot.requireData;
        if (document is LevelDocumentV2) {
          return LevelScreen.v2(document: document);
        }
        return LevelScreen(
          document: document as LevelDocumentV1,
          title: 'The first fold',
        );
      }
      return Scaffold(
        body: Center(
          child: snapshot.hasError
              ? Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text('This level could not be loaded.'),
                    TextButton(
                      onPressed: () => Navigator.of(context).pop(),
                      child: const Text('Return home'),
                    ),
                  ],
                )
              : const CircularProgressIndicator(),
        ),
      );
    },
  );
}

class LevelScreen extends StatefulWidget {
  const LevelScreen({
    super.key,
    required LevelDocumentV1 this.document,
    required this.title,
    this.onCompleted,
    this.completionDetails,
    this.instructions = const [],
    this.exitLabel = 'Return home',
    this.restartEnabled = true,
    this.exitEnabled = true,
    this.audio,
    this.sensorDevice,
    this.sensorClockUs,
  }) : documentV2 = null,
       runReplay = null,
       initialCheckpoint = null,
       onSaveCheckpoint = null;
  LevelScreen.v2({
    super.key,
    required LevelDocumentV2 document,
    String? title,
    this.runReplay,
    this.initialCheckpoint,
    this.onSaveCheckpoint,
    this.onCompleted,
    this.completionDetails,
    this.instructions = const [],
    this.exitLabel = 'Return home',
    this.restartEnabled = true,
    this.exitEnabled = true,
    this.audio,
    this.sensorDevice,
    this.sensorClockUs,
  }) : document = null,
       documentV2 = document,
       title = title ?? document.title;
  final LevelDocumentV1? document;
  final LevelDocumentV2? documentV2;
  final RunReplay? runReplay;

  /// Only the official campaign supplies persistence. Workshop/public runs
  /// retain their existing session and completion-delivery lifecycle.
  final LevelCheckpoint? initialCheckpoint;
  final Future<bool> Function(LevelCheckpoint?)? onSaveCheckpoint;
  final String title;
  final ValueChanged<RunCompletion>? onCompleted;
  final Widget? completionDetails;
  final List<String> instructions;
  final String exitLabel;
  final bool restartEnabled;
  final bool exitEnabled;

  /// Owned for this route's lifetime, including an injected implementation.
  final GameAudio? audio;
  final SensorDevice Function()? sensorDevice;
  final int Function()? sensorClockUs;
  @override
  State<LevelScreen> createState() => _LevelScreenState();
}

class _LevelScreenState extends State<LevelScreen> with WidgetsBindingObserver {
  final _keyboard = KeyboardInputAdapter();
  final _touch = TouchInputAdapter();
  late final LevelGame _game;
  late final GameAudio _audio;
  late final GameplaySensorInput _sensorInput;
  (String, ChannelSource)? _sensorBinding;
  String? _selectedMechanismId;
  String? _colourCameraIntent;
  int _microphoneClosures = 0;
  bool _pendingMechanismSuccess = false;
  bool _disposing = false;
  PlayerPreferences _preferences = const PlayerPreferences();
  PreferencesController? _preferencesController;
  bool _systemReducedMotion = false;
  bool get _tapControls => _preferences.tapToHold;
  final _usage = RunInputUsage();
  int _minimumSampleTick = 0;
  bool _accessPromptInFlight = false;
  bool _permissionResumePending = false;
  bool _accessRequestBackgrounded = false;
  bool _delayedBarometerAlert = false;
  Object? _lastSensorCue;
  bool get _permissionIntentActive =>
      (_accessPromptInFlight || _delayedBarometerAlert) &&
      !_accessRequestBackgrounded;
  bool _foreground = true;
  bool _routeCurrent = true;
  bool _exiting = false;
  bool _restarting = false;
  bool _settingsOpen = false;
  bool _checkpointSaveFailed = false;
  bool _checkpointSaving = false;
  String? _checkpointMessage;
  Timer? _checkpointNoticeTimer;
  bool _checkpointSavedVisible = false;
  int _checkpointSaveRevision = 0;
  bool _viewFocused = true;
  int _suspensionRevision = 0;
  bool get _transitioning => _settingsOpen || _restarting || _exiting;

  void _audioTask(Future<void> task) {
    unawaited(
      task.catchError((Object error) {
        debugPrint('Game audio unavailable: $error');
      }),
    );
  }

  void _syncAudio() {
    final sceneActive =
        !_disposing &&
        _foreground &&
        _viewFocused &&
        _routeCurrent &&
        !_transitioning &&
        !_game.simulation.paused;
    if (!sceneActive || _game.simulation.phase != LevelPhase.playing) {
      _pendingMechanismSuccess = false;
    }
    final audible =
        sceneActive && !_sensorInput.usesMicrophone && _microphoneClosures == 0;
    _audioTask(
      _audio.setScene(
        active: audible,
        music: _game.simulation.phase != LevelPhase.completed,
      ),
    );
    if (audible && _pendingMechanismSuccess) {
      _pendingMechanismSuccess = false;
      _audioTask(_audio.play(SoundCue.mechanismSuccess));
    }
  }

  Future<void> _restart() async {
    if (_transitioning || !widget.restartEnabled || widget.runReplay != null) {
      return;
    }
    final wasPaused = _game.simulation.paused;
    final suspension = _suspensionRevision;
    var resume = false;
    _cancelPermissionResume();
    _restarting = true;
    _game.setUserPaused(true);
    try {
      final action = _game.simulation.phase == LevelPhase.completed
          ? LevelRecoveryAction.restart
          : await showDialog<LevelRecoveryAction>(
              context: context,
              builder: (_) => LevelRecoveryDialog(
                hasCheckpoint: _game.simulation.hasCheckpoint,
              ),
            );
      if (!mounted || _disposing) return;
      if (action == null) {
        resume = !wasPaused;
        return;
      }
      // Wait for the full native shutdown as well as audio before restoring
      // any world state. Late captured input cannot drive the restored world.
      await _sensorInput.stop();
      await _audio.stop();
      if (!mounted || _disposing || !widget.restartEnabled) return;
      if (action == LevelRecoveryAction.checkpoint) {
        resume = _game.returnToCheckpoint();
      } else {
        if (widget.onSaveCheckpoint != null && !await _writeCheckpoint(null)) {
          return;
        }
        if (!mounted || _disposing) return;
        _game.restart();
        _game.setUserPaused(true);
        _checkpointMessage = null;
        resume = true;
      }
    } catch (_) {
      _audioStopError();
    } finally {
      _restarting = false;
      if (resume) _resumeAfterDialog(suspension);
    }
  }

  void _resumeAfterDialog(int suspension) {
    // ModalRoute's inherited current-state notification settles on the next
    // frame. A background/focus interruption during the dialog still needs
    // an explicit Continue, even if the app has already returned foreground.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && !_disposing && suspension == _suspensionRevision) {
        _resume();
      }
    });
  }

  Future<void> _openSettings() async {
    _cancelPermissionResume();
    if (_transitioning || _preferencesController == null) return;
    _settingsOpen = true;
    _game.setUserPaused(true);
    try {
      // Settings can open device calibration, including microphone input.
      await _sensorInput.stop();
      await _audio.stop();
      if (!mounted || !_foreground || !_viewFocused || !_routeCurrent) return;
      await Navigator.of(context).push<void>(
        MaterialPageRoute(
          builder: (_) => PreferencesPage(controller: _preferencesController!),
        ),
      );
    } catch (_) {
      _audioStopError();
    } finally {
      _settingsOpen = false;
    }
  }

  void _resume() {
    if (_foreground && _viewFocused && _routeCurrent && !_transitioning) {
      _game.setUserPaused(false);
    }
  }

  void _cancelPermissionResume() {
    _colourCameraIntent = null;
    _permissionResumePending = false;
    _delayedBarometerAlert = false;
    _accessRequestBackgrounded = true;
  }

  void _showCheckpointSavedNotice() {
    _checkpointNoticeTimer?.cancel();
    setState(() => _checkpointSavedVisible = true);
    _checkpointNoticeTimer = Timer(const Duration(milliseconds: 2700), () {
      if (mounted && !_disposing) {
        setState(() => _checkpointSavedVisible = false);
      }
    });
  }

  Future<bool> _writeCheckpoint(
    LevelCheckpoint? checkpoint, {
    bool announce = false,
  }) async {
    final save = widget.onSaveCheckpoint;
    if (save == null) return true;
    final revision = ++_checkpointSaveRevision;
    _checkpointNoticeTimer?.cancel();
    if (mounted && !_disposing) {
      setState(() {
        _checkpointSavedVisible = false;
        _checkpointSaving = true;
        _checkpointSaveFailed = false;
        _checkpointMessage = checkpoint == null
            ? 'Saving restart…'
            : 'Saving checkpoint…';
      });
    }
    var saved = false;
    try {
      saved = await save(checkpoint);
    } on Object {
      saved = false;
    }
    if (mounted && !_disposing && revision == _checkpointSaveRevision) {
      setState(() {
        _checkpointSaving = false;
        _checkpointSaveFailed = !saved;
        _checkpointMessage = saved
            ? 'Checkpoint saved'
            : 'Checkpoint not saved. Retry before leaving.';
      });
      if (announce && _foreground && _routeCurrent && !_transitioning) {
        ScaffoldMessenger.of(context).removeCurrentSnackBar();
        if (saved) {
          _showCheckpointSavedNotice();
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(_checkpointMessage!),
              duration: const Duration(seconds: 3),
              action: SnackBarAction(
                label: 'Retry',
                onPressed: () => unawaited(_persistCheckpoint(announce: true)),
              ),
            ),
          );
        }
      }
    }
    return saved;
  }

  Future<bool> _persistCheckpoint({bool announce = false}) async {
    if (widget.onSaveCheckpoint == null || _disposing) return true;
    final checkpoint = _game.simulation.exportCheckpoint(
      inputModes: _usage.modes,
    );
    if (checkpoint == null) return true;
    return _writeCheckpoint(checkpoint, announce: announce);
  }

  void _levelEvents(List<LevelEvent> events) {
    if (events.contains(LevelEvent.checkpoint)) {
      unawaited(_persistCheckpoint(announce: true));
    }
    _feedback(events);
  }

  void _togglePause() {
    _cancelPermissionResume();
    if (_game.simulation.paused) {
      _resume();
    } else {
      _game.setUserPaused(true);
      if (!_transitioning) unawaited(_persistCheckpoint());
    }
  }

  Future<void> _leaveWithoutSaving() async {
    if (_transitioning) return;
    _exiting = true;
    try {
      final leave = await showDialog<bool>(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('Leave without saving?'),
          scrollable: true,
          content: const Text(
            'Only the last successfully saved checkpoint will be available after closing the app. Keep playing or retry saving to protect this run.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Keep playing'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Leave without saving'),
            ),
          ],
        ),
      );
      if (!mounted || _disposing || leave != true) return;
      _exiting = false;
      await _exit(withoutSaving: true);
    } finally {
      _exiting = false;
    }
  }

  Future<void> _exit({bool withoutSaving = false}) async {
    _cancelPermissionResume();
    if (_transitioning || !widget.exitEnabled) return;
    final wasPaused = _game.simulation.paused;
    final suspension = _suspensionRevision;
    var resume = false;
    _exiting = true;
    _game.setUserPaused(true);
    try {
      if (!withoutSaving &&
          widget.runReplay == null &&
          _game.simulation.phase != LevelPhase.completed &&
          _game.simulation.ticks > 0) {
        final leave = await showDialog<bool>(
          context: context,
          builder: (_) => LeaveLevelDialog(
            checkpointPersistence: widget.onSaveCheckpoint != null,
            hasCheckpoint: _game.simulation.hasCheckpoint,
          ),
        );
        if (!mounted || _disposing) return;
        if (leave != true) {
          resume = !wasPaused;
          return;
        }
      }
      await _sensorInput.stop();
      await _audio.stop();
      if (!withoutSaving && !await _persistCheckpoint()) return;
      if (mounted &&
          !_disposing &&
          widget.exitEnabled &&
          Navigator.of(context).canPop()) {
        if (widget.onSaveCheckpoint != null) {
          ScaffoldMessenger.of(context).removeCurrentSnackBar();
        }
        Navigator.of(context).pop();
      }
    } catch (_) {
      _audioStopError();
    } finally {
      _exiting = false;
      if (resume) _resumeAfterDialog(suspension);
    }
  }

  void _audioStopError() {
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Game audio could not stop. Try again before continuing.',
          ),
        ),
      );
    }
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _audio = widget.audio ?? AudioplayersGameAudio();
    _sensorInput = GameplaySensorInput(
      device: widget.sensorDevice,
      clockUs: widget.sensorClockUs,
    );
    final v2 = widget.documentV2;
    PlayerInputFrame movement() {
      final keyboard = _keyboard.takeFrame();
      final touch = _touch.takeFrame();
      if (_game.simulation.phase == LevelPhase.playing) {
        _usage.movement(MovementInputMode.keyboard, keyboard);
        _usage.movement(
          _tapControls ? MovementInputMode.tapHold : MovementInputMode.touch,
          touch,
        );
      }
      return PlayerInputAggregator.merge([keyboard, touch]);
    }

    void completed() => widget.onCompleted?.call(
      _usage.completed(
        attempts: _game.simulation.attempts,
        durationMs: (_game.simulation.elapsedSeconds * 1000).round(),
      ),
    );
    _game = v2 == null
        ? LevelGame(
            document: widget.document!,
            inputProvider: movement,
            onInputClear: _clearAdapters,
            onCompleted: completed,
            onEvents: _levelEvents,
          )
        : LevelGame.v2(
            document: v2,
            checkpoint: widget.initialCheckpoint,
            runReplay: widget.runReplay,
            onReplayInput: (frame) {
              _usage.movement(MovementInputMode.replay, frame.movement);
              _usage.world(
                frame.world,
                _game.simulation.ticks + 1,
                minimumTick: _minimumSampleTick,
              );
            },
            inputProvider: movement,
            onInputClear: _clearAdapters,
            onCompleted: completed,
            onEvents: _levelEvents,
            worldInputProvider: (tick) {
              final target = _liveSensorTarget;
              _game.controlTargetId = target?.$1;
              if (_sensorBinding != target) {
                final resumeColour =
                    target != null && _colourCameraIntent == target.$1;
                _releaseSensor(preserveColourIntent: resumeColour);
                _sensorBinding = target;
                if (target != null &&
                    (target.$2 != ChannelSource.cameraHue || resumeColour)) {
                  // Start after this frame, never while Flutter is building.
                  // One attempt per visit also prevents permission/failure loops.
                  WidgetsBinding.instance.addPostFrameCallback((_) {
                    if (mounted && !_disposing && _sensorBinding == target) {
                      unawaited(_startLiveSensor(target.$1, target.$2));
                    }
                  });
                }
              }
              final cue = (
                target,
                _sensorInput.signalState,
                _sensorInput.busy,
                target != null && GameplaySensorInput.isMicrophone(target.$2)
                    ? microphoneGameplayStatus(
                        _game.simulation.mechanisms!.view(target.$1),
                        _sensorInput.signal,
                      )
                    : null,
              );
              if (cue != _lastSensorCue) {
                _lastSensorCue = cue;
                if (const {
                  SensorSignalState.ready,
                  SensorSignalState.denied,
                  SensorSignalState.unsupported,
                  SensorSignalState.stale,
                  SensorSignalState.interrupted,
                }.contains(_sensorInput.signalState)) {
                  _delayedBarometerAlert = false;
                }
                WidgetsBinding.instance.addPostFrameCallback((_) {
                  if (mounted && !_disposing) _game.hudRevision.value++;
                });
              }
              final frame = _sensorInput.takeFrame(
                tick,
                target?.$1,
                WorldInputFrame.empty,
              );
              if (_game.simulation.phase == LevelPhase.playing) {
                _usage.world(frame, tick, minimumTick: _minimumSampleTick);
              }
              return frame;
            },
          );
    if (widget.initialCheckpoint case final LevelCheckpoint checkpoint) {
      _usage.include(RunInputUsage.fromModes(checkpoint.inputModes));
      _checkpointMessage = 'Restored to your last checkpoint';
    }
    _game.hudRevision.addListener(_syncAudio);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final controller = PreferencesScope.maybeOf(context);
    if (controller != _preferencesController) {
      _preferencesController?.removeListener(_preferencesChanged);
      _preferencesController = controller;
      controller?.addListener(_preferencesChanged);
      _preferences = controller?.value ?? const PlayerPreferences();
    }
    _systemReducedMotion = MediaQuery.disableAnimationsOf(context);
    _game.reducedMotion = _systemReducedMotion || _preferences.reducedMotion;
    _audioTask(_audio.configure(_preferences));
    _syncAudio();
  }

  void _preferencesChanged() {
    final next = _preferencesController!.value;
    if (next.encode() == _preferences.encode()) {
      setState(() {});
      return;
    }
    _game.setUserPaused(true);
    setState(() {
      _preferences = next;
      _game.reducedMotion = _systemReducedMotion || next.reducedMotion;
    });
    _audioTask(_audio.configure(next));
  }

  void _feedback(List<LevelEvent> events) {
    if (!_foreground ||
        _disposing ||
        !_routeCurrent ||
        !_viewFocused ||
        _transitioning ||
        _game.simulation.paused) {
      return;
    }
    final success = events.contains(LevelEvent.mechanismActivated);
    if (_game.simulation.phase != LevelPhase.playing ||
        events.contains(LevelEvent.respawned)) {
      _pendingMechanismSuccess = false;
    }
    if (_sensorInput.usesMicrophone || _microphoneClosures > 0) {
      // A completed microphone latch releases capture on the next world step.
      // Preserve its confirmation through the full native shutdown barrier;
      // never feed our own success sound back into a still-running microphone.
      if (success && _game.simulation.phase == LevelPhase.playing) {
        _pendingMechanismSuccess = true;
      }
      return;
    }
    for (final event in events) {
      final cue = switch (event) {
        LevelEvent.jumped => SoundCue.jump,
        LevelEvent.landed => SoundCue.landing,
        LevelEvent.checkpoint => SoundCue.checkpoint,
        LevelEvent.died => SoundCue.death,
        LevelEvent.gateOpened => success ? null : SoundCue.gate,
        LevelEvent.mechanismActivated => SoundCue.mechanismSuccess,
        LevelEvent.completed => SoundCue.completion,
        LevelEvent.respawned => null,
      };
      if (cue != null) _audioTask(_audio.play(cue));
    }
    if (!_preferences.haptics) return;
    final feedback = events.contains(LevelEvent.completed)
        ? HapticFeedback.heavyImpact()
        : events.contains(LevelEvent.died)
        ? HapticFeedback.mediumImpact()
        : events.contains(LevelEvent.checkpoint)
        ? HapticFeedback.lightImpact()
        : null;
    if (feedback != null) unawaited(feedback.catchError((Object _) {}));
  }

  bool _crossingReady(MechanismView view) =>
      view.active &&
      (const {
            ComponentKind.foldingBridge,
            ComponentKind.prismBridge,
            ComponentKind.compassBridge,
            ComponentKind.regionStar,
          }.contains(view.entity.kind) ||
          (view.entity.parameters['latch'] == true));

  bool _liveSensorMechanism(MechanismView view) =>
      view.entity.binding != null &&
      GameplaySensorInput.supports(_sourceOf(view));

  ChannelSource _sourceOf(MechanismView view) => widget.documentV2!.channels
      .firstWhere((channel) => channel.id == view.entity.binding)
      .source;

  /// The visible prompt and native owner always refer to the same mechanism,
  /// even where an authored level has overlapping activation regions.
  MechanismView? get _stationView {
    final simulation = _game.simulation;
    final world = simulation.mechanisms;
    if (world == null) return null;
    final nearby = simulation.nearbyStations;
    if (nearby.contains(_selectedMechanismId)) {
      final selected = world.view(_selectedMechanismId!);
      if (!_crossingReady(selected)) return selected;
    }
    for (final id in nearby) {
      final view = world.view(id);
      if (!_crossingReady(view)) return view;
    }
    if (nearby.isNotEmpty) return world.view(nearby.first);
    final candidates = world.views.where((v) => v.entity.binding != null);
    final player = simulation.player;
    double distance(MechanismView view) {
      final x = (view.activationBounds?.left ?? view.x) - player.x;
      final y = (view.activationBounds?.top ?? view.y) - player.y;
      return x * x + y * y;
    }

    MechanismView? nearest;
    for (final view in candidates) {
      if (nearest == null || distance(view) < distance(nearest)) nearest = view;
    }
    return nearest;
  }

  (String, ChannelSource)? get _liveSensorTarget {
    final simulation = _game.simulation;
    final document = widget.documentV2;
    if (document == null ||
        widget.runReplay != null ||
        simulation.paused ||
        simulation.phase != LevelPhase.playing ||
        _transitioning ||
        !_foreground ||
        !_viewFocused ||
        !_routeCurrent) {
      return null;
    }
    final ride = simulation.riddenTransport;
    final target = ride ?? _stationView;
    if (target == null ||
        (ride == null &&
            (!_liveSensorMechanism(target) ||
                _crossingReady(target) ||
                !simulation.nearbyStations.contains(target.entity.id)))) {
      return null;
    }
    final source = document.channels
        .firstWhere((channel) => channel.id == target.entity.binding)
        .source;
    return GameplaySensorInput.supports(source)
        ? (target.entity.id, source)
        : null;
  }

  Map<String, String> get _mechanismChoices {
    final world = _game.simulation.mechanisms!;
    return {
      for (final id in _game.simulation.nearbyStations)
        if (_liveSensorMechanism(world.view(id)) &&
            !_crossingReady(world.view(id)))
          id: _mechanismLabel(world.view(id)),
    };
  }

  String _mechanismLabel(MechanismView view) {
    final kind = view.entity.kind;
    final peers = widget.documentV2!.entities
        .where((entity) => entity.kind == kind)
        .toList();
    final label = ComponentCatalogue.standard.components[kind]!.label;
    return peers.length == 1
        ? label
        : '$label ${peers.indexWhere((entity) => entity.id == view.entity.id) + 1}';
  }

  void _selectMechanism(String id) {
    if (!_mechanismChoices.containsKey(id) || _transitioning) return;
    setState(() {
      _releaseSensor();
      _selectedMechanismId = id;
      _game.controlTargetId = id;
    });
  }

  Future<void> _startLiveSensor(
    String id,
    ChannelSource source, {
    bool requestAccess = false,
  }) async {
    final target = (id, source);
    if (_transitioning ||
        !_foreground ||
        !_viewFocused ||
        !_routeCurrent ||
        _game.simulation.paused ||
        _liveSensorTarget != target) {
      return;
    }
    if (_sensorBinding != target) {
      _releaseSensor();
      _sensorBinding = target;
    }
    if (source == ChannelSource.cameraHue) _colourCameraIntent = id;
    if (requestAccess) {
      _accessPromptInFlight = true;
      _accessRequestBackgrounded = false;
      // Core Motion can display its first permission alert after start returns.
      _delayedBarometerAlert =
          source == ChannelSource.pressure && _sensorInput.permissionRequired;
    }
    final starting = _sensorInput.start(
      id,
      source,
      sensitivity: _preferences.motionSensitivity,
      requestAccess: requestAccess,
      rotationRangeDegrees:
          source == ChannelSource.relativeRotation &&
              _game.simulation.mechanisms!.view(id).entity.kind ==
                  ComponentKind.prismBridge &&
              _game.simulation.mechanisms!.view(id).entity.definitionVersion >=
                  2
          ? 180
          : 25,
      beforeCapture: GameplaySensorInput.isMicrophone(source)
          ? _audio.stop
          : null,
    );
    _syncAudio();
    setState(() {});
    try {
      await starting;
    } catch (_) {
      _releaseSensor();
    } finally {
      if (requestAccess) _accessPromptInFlight = false;
      _resumeAfterPermission();
    }
    if (mounted && !_disposing) {
      _syncAudio();
      setState(() {});
    }
  }

  void _toggleColourCamera(String id) {
    if (_sensorInput.busy ||
        _liveSensorTarget != (id, ChannelSource.cameraHue)) {
      return;
    }
    if (_sensorInput.running && _sensorInput.targetId == id) {
      setState(_releaseSensor);
    } else if (_sensorInput.targetId == id &&
        (_sensorInput.denied || _sensorInput.unsupported)) {
      unawaited(_showSensorHelp());
    } else {
      unawaited(
        _startLiveSensor(id, ChannelSource.cameraHue, requestAccess: true),
      );
    }
  }

  void _recalibrateMicrophone(String id, ChannelSource source) {
    if (!GameplaySensorInput.isMicrophone(source) ||
        _sensorInput.targetId != id ||
        _sensorInput.busy ||
        _sensorInput.signalState == SensorSignalState.calibrating ||
        _sensorInput.permissionRequired ||
        _sensorInput.denied ||
        _sensorInput.unsupported) {
      return;
    }
    // start invalidates old samples synchronously, then awaits native closure.
    // Empty fixed-step input resets only the unfinished attempt; completed
    // latches, checkpoint state and the player position remain in the world.
    unawaited(_startLiveSensor(id, source));
  }

  void _releaseSensor({bool preserveColourIntent = false}) {
    if (!preserveColourIntent) _colourCameraIntent = null;
    _sensorBinding = null;
    final microphone = _sensorInput.usesMicrophone;
    if (microphone) _microphoneClosures++;
    final closing = _sensorInput.stop();
    if (microphone) {
      unawaited(
        closing.whenComplete(() {
          _microphoneClosures--;
          if (mounted && !_disposing) {
            _syncAudio();
            setState(() {});
          }
        }),
      );
    } else {
      unawaited(closing);
    }
  }

  void _clearAdapters() {
    _pendingMechanismSuccess = false;
    _releaseSensor(
      preserveColourIntent: _permissionIntentActive || _permissionResumePending,
    );
    _minimumSampleTick = _game.simulation.ticks + 1;
    final active = _touch.leftHeld || _touch.rightHeld || _touch.jumpHeld;
    _keyboard.clear();
    _touch.clear();
    if (active && mounted && !_disposing) setState(() {});
  }

  // System permission alerts temporarily take focus. Resume that one explicit
  // request when the alert returns; a real background transition still pauses.
  void _resumeAfterPermission() {
    if (!_permissionResumePending ||
        _disposing ||
        !mounted ||
        !_foreground ||
        !_viewFocused ||
        !_routeCurrent ||
        _transitioning) {
      return;
    }
    // Keep the explicit camera intent through the permission alert's input
    // reset. A genuine background or user pause has already cancelled it.
    _game.setUserPaused(false);
    _permissionResumePending = false;
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.inactive && _permissionIntentActive) {
      _permissionResumePending = true;
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.hidden ||
        state == AppLifecycleState.detached) {
      _permissionResumePending = false;
      _accessRequestBackgrounded = true;
      _delayedBarometerAlert = false;
    }
    _foreground = state == AppLifecycleState.resumed;
    if (!_foreground) _suspensionRevision++;
    if (!_foreground) {
      _game.setUserPaused(true);
      if (!_transitioning) unawaited(_persistCheckpoint());
    }
    _resumeAfterPermission();
    _syncAudio();
  }

  @override
  void didChangeViewFocus(ViewFocusEvent event) {
    if (event.viewId == View.of(context).viewId) {
      _viewFocused = event.state == ViewFocusState.focused;
      if (!_viewFocused) {
        _suspensionRevision++;
        if (_permissionIntentActive) _permissionResumePending = true;
        _game.setUserPaused(true);
      }
      _resumeAfterPermission();
      _syncAudio();
    }
  }

  @override
  void dispose() {
    _disposing = true;
    _checkpointNoticeTimer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    _preferencesController?.removeListener(_preferencesChanged);
    _game.hudRevision.removeListener(_syncAudio);
    _audioTask(_audio.dispose());
    _game.clearInput();
    super.dispose();
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (event is KeyDownEvent &&
        event.logicalKey == LogicalKeyboardKey.escape) {
      _togglePause();
    } else if (widget.runReplay == null &&
        !_game.simulation.paused &&
        (event is KeyDownEvent || event is KeyUpEvent)) {
      _keyboard.handleKey(event.logicalKey, isDown: event is KeyDownEvent);
      if (_keyboard.takeResetRequest() && widget.restartEnabled) {
        unawaited(_restart());
      }
    }
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final current = ModalRoute.isCurrentOf(context) ?? true;
    if (current != _routeCurrent) {
      _routeCurrent = current;
      if (!current) {
        _releaseSensor();
      }
      _syncAudio();
    }
    _game.bottomOverlayPixels =
        _preferences.controlHeight +
        ThumbControls.bottomInset +
        _preferences.controlLift +
        MediaQuery.viewPaddingOf(context).bottom;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) unawaited(_exit());
      },
      child: Scaffold(
        backgroundColor: PaperPalette.mist,
        body: Focus(
          autofocus: true,
          onKeyEvent: _key,
          onFocusChange: (focused) {
            if (!focused) _game.clearInput();
          },
          child: Stack(
            fit: StackFit.expand,
            children: [
              GameWidget(game: _game, autofocus: false),
              SafeArea(
                child: ValueListenableBuilder<int>(
                  valueListenable: _game.hudRevision,
                  builder: (context, revision, child) {
                    final simulation = _game.simulation;
                    final showCheckpointSaved =
                        _checkpointSavedVisible &&
                        !simulation.paused &&
                        simulation.phase == LevelPhase.playing;
                    return Stack(
                      children: [
                        Positioned(
                          top: 54,
                          left: 12,
                          right: 12,
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              IgnorePointer(
                                child: AnimatedSwitcher(
                                  duration: const Duration(milliseconds: 300),
                                  switchInCurve: Curves.easeOut,
                                  switchOutCurve: Curves.easeIn,
                                  child: showCheckpointSaved
                                      ? Padding(
                                          key: ValueKey(
                                            _checkpointSaveRevision,
                                          ),
                                          padding: const EdgeInsets.only(
                                            top: 10,
                                            bottom: 8,
                                          ),
                                          child: Semantics(
                                            liveRegion: true,
                                            child: const Text(
                                              'Checkpoint saved',
                                              textAlign: TextAlign.center,
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: TextStyle(
                                                color: Colors.white,
                                                fontSize: 16,
                                                height: 1.25,
                                                fontWeight: FontWeight.w700,
                                              ),
                                            ),
                                          ),
                                        )
                                      : const SizedBox.shrink(),
                                ),
                              ),
                              // AnimatedSwitcher keeps the outgoing notice in
                              // this column until its fade finishes, so sensor
                              // instructions cannot overlap the fading text.
                              if (widget.runReplay == null &&
                                  widget.documentV2 != null &&
                                  widget.documentV2!.channels.isNotEmpty &&
                                  !simulation.paused &&
                                  simulation.phase == LevelPhase.playing)
                                Align(
                                  alignment: Alignment.topRight,
                                  child: _sensorPrompt(),
                                ),
                            ],
                          ),
                        ),
                        Positioned(
                          top: 8,
                          left: 12,
                          right: 12,
                          child: Row(
                            children: [
                              IconButton.filledTonal(
                                tooltip: 'Exit level',
                                onPressed: widget.exitEnabled ? _exit : null,
                                icon: const Icon(Icons.arrow_back),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Text(
                                  widget.title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: PaperPalette.ink,
                                    fontSize: 18,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                              Text(
                                'Attempt ${simulation.attempts}',
                                style: const TextStyle(color: PaperPalette.ink),
                              ),
                              const SizedBox(width: 8),
                              IconButton.filledTonal(
                                tooltip: 'Restart options',
                                onPressed:
                                    widget.restartEnabled &&
                                        widget.runReplay == null
                                    ? _restart
                                    : null,
                                icon: const Icon(Icons.replay),
                              ),
                              IconButton.filledTonal(
                                tooltip: simulation.paused
                                    ? 'Resume level'
                                    : 'Pause level',
                                onPressed: _game.replayEnded
                                    ? null
                                    : _togglePause,
                                icon: Icon(
                                  simulation.paused
                                      ? Icons.play_arrow
                                      : Icons.pause,
                                ),
                              ),
                            ],
                          ),
                        ),
                        if (widget.runReplay == null &&
                            !simulation.paused &&
                            simulation.phase != LevelPhase.completed)
                          Positioned(
                            left:
                                ThumbControls.edgeInset +
                                _preferences.controlInset,
                            right:
                                ThumbControls.edgeInset +
                                _preferences.controlInset,
                            bottom:
                                ThumbControls.bottomInset +
                                _preferences.controlLift,
                            height: _preferences.controlHeight,
                            child: _controls(),
                          ),
                        if (widget.runReplay != null)
                          Positioned(
                            left: 12,
                            top: 64,
                            child: Material(
                              color: PaperPalette.paper,
                              child: Padding(
                                padding: const EdgeInsets.all(8),
                                child: Text(
                                  _game.replayEnded &&
                                          simulation.phase !=
                                              LevelPhase.completed
                                      ? 'Run replay ended before the exit'
                                      : 'Run replay · recorded inputs',
                                ),
                              ),
                            ),
                          ),
                        if (simulation.phase == LevelPhase.respawning)
                          const Center(
                            child: Text(
                              'Another fold. Try again.',
                              style: TextStyle(
                                color: PaperPalette.ink,
                                fontSize: 22,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        if (simulation.paused ||
                            simulation.phase == LevelPhase.completed)
                          Center(
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 32,
                                vertical: 20,
                              ),
                              decoration: BoxDecoration(
                                color: PaperPalette.paper,
                                border: Border.all(
                                  color: PaperPalette.ink,
                                  width: 2,
                                ),
                                boxShadow: const [
                                  BoxShadow(
                                    color: Color(0x33223C42),
                                    offset: Offset(6, 6),
                                  ),
                                ],
                              ),
                              child: SingleChildScrollView(
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      simulation.phase == LevelPhase.completed
                                          ? 'Light restored'
                                          : 'Take a breath',
                                      style: const TextStyle(
                                        fontSize: 28,
                                        fontWeight: FontWeight.w700,
                                        color: PaperPalette.ink,
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                    Text(
                                      simulation.phase == LevelPhase.completed
                                          ? '${simulation.attempts} attempt${simulation.attempts == 1 ? '' : 's'} · ${simulation.elapsedSeconds.toStringAsFixed(1)} seconds'
                                          : 'Your place is waiting.',
                                      style: const TextStyle(
                                        color: PaperPalette.ink,
                                      ),
                                    ),
                                    if (simulation.paused &&
                                        _checkpointMessage != null)
                                      SizedBox(
                                        width: 280,
                                        child: Column(
                                          children: [
                                            Text(
                                              _checkpointMessage!,
                                              textAlign: TextAlign.center,
                                            ),
                                            if (_checkpointSaveFailed)
                                              TextButton(
                                                onPressed:
                                                    _checkpointSaving ||
                                                        _transitioning
                                                    ? null
                                                    : () => unawaited(
                                                        _persistCheckpoint(),
                                                      ),
                                                child: const Text(
                                                  'Retry saving checkpoint',
                                                ),
                                              ),
                                            if (_checkpointSaveFailed)
                                              TextButton(
                                                onPressed:
                                                    _checkpointSaving ||
                                                        _transitioning
                                                    ? null
                                                    : _leaveWithoutSaving,
                                                child: const Text(
                                                  'Leave without saving',
                                                ),
                                              ),
                                          ],
                                        ),
                                      ),
                                    if (widget.documentV2 != null)
                                      Text(
                                        'Local map · ${_game.contentHash.substring(0, 12)}',
                                        style: const TextStyle(
                                          fontSize: 11,
                                          color: PaperPalette.ink,
                                        ),
                                      ),
                                    if (simulation.paused &&
                                        widget.runReplay == null)
                                      SizedBox(
                                        width: 280,
                                        child: Material(
                                          color: Colors.transparent,
                                          child: SwitchListTile(
                                            contentPadding: EdgeInsets.zero,
                                            title: const Text(
                                              'Tap to hold controls',
                                              style: TextStyle(fontSize: 14),
                                            ),
                                            subtitle: const Text(
                                              'Tap again to release.',
                                              style: TextStyle(fontSize: 11),
                                            ),
                                            value: _tapControls,
                                            onChanged:
                                                _preferencesController
                                                        ?.loading ==
                                                    true
                                                ? null
                                                : (value) {
                                                    _game.clearInput();
                                                    final next = _preferences
                                                        .copyWith(
                                                          tapToHold: value,
                                                        );
                                                    if (_preferencesController
                                                        case final PreferencesController
                                                            controller) {
                                                      controller.update(next);
                                                    } else {
                                                      setState(
                                                        () =>
                                                            _preferences = next,
                                                      );
                                                    }
                                                  },
                                          ),
                                        ),
                                      ),
                                    const SizedBox(height: 16),
                                    if (simulation.paused &&
                                        widget.instructions.isNotEmpty)
                                      TextButton.icon(
                                        onPressed: () => showDialog<void>(
                                          context: context,
                                          builder: (context) => AlertDialog(
                                            title: Text(widget.title),
                                            scrollable: true,
                                            content: SizedBox(
                                              width: 480,
                                              child: Column(
                                                mainAxisSize: MainAxisSize.min,
                                                crossAxisAlignment:
                                                    CrossAxisAlignment.start,
                                                children: [
                                                  for (final line
                                                      in widget.instructions)
                                                    Padding(
                                                      padding:
                                                          const EdgeInsets.only(
                                                            bottom: 12,
                                                          ),
                                                      child: Text(line),
                                                    ),
                                                ],
                                              ),
                                            ),
                                            actions: [
                                              TextButton(
                                                onPressed: () =>
                                                    Navigator.pop(context),
                                                child: const Text(
                                                  'Back to pause',
                                                ),
                                              ),
                                            ],
                                          ),
                                        ),
                                        icon: const Icon(Icons.menu_book),
                                        label: const Text('Stage guide'),
                                      ),
                                    if (simulation.paused &&
                                        _preferencesController != null)
                                      TextButton.icon(
                                        onPressed: _openSettings,
                                        icon: const Icon(Icons.tune),
                                        label: const Text('Settings'),
                                      ),
                                    if (simulation.phase ==
                                            LevelPhase.completed &&
                                        widget.completionDetails != null)
                                      SizedBox(
                                        width: 310,
                                        child: widget.completionDetails!,
                                      ),
                                    FilledButton(
                                      onPressed:
                                          simulation.phase ==
                                              LevelPhase.completed
                                          ? (widget.restartEnabled &&
                                                    widget.runReplay == null
                                                ? _restart
                                                : null)
                                          : (_game.replayEnded
                                                ? null
                                                : _resume),
                                      child: Text(
                                        simulation.phase == LevelPhase.completed
                                            ? 'Play again'
                                            : 'Continue',
                                      ),
                                    ),
                                    if (simulation.paused &&
                                        simulation.phase !=
                                            LevelPhase.completed &&
                                        widget.runReplay == null)
                                      TextButton.icon(
                                        onPressed: widget.restartEnabled
                                            ? _restart
                                            : null,
                                        icon: const Icon(Icons.restart_alt),
                                        label: const Text('Restart options'),
                                      ),
                                    TextButton(
                                      onPressed: widget.exitEnabled
                                          ? _exit
                                          : null,
                                      child: Text(widget.exitLabel),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                      ],
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _sensorPrompt() {
    final world = _game.simulation.mechanisms!;
    final ride = _game.simulation.riddenTransport;
    final view = ride ?? _stationView;
    if (view == null) return const SizedBox.shrink();
    final lesson = MechanismLesson.forEntity(view.entity, world: world);
    final source = _sourceOf(view);
    final ready = _crossingReady(view);
    final eligible = _liveSensorTarget?.$1 == view.entity.id;
    final selected = _sensorInput.targetId == view.entity.id;
    final transport = isRideableTransport(view.entity.kind);
    final microphone = GameplaySensorInput.isMicrophone(source);
    final colourCamera = source == ChannelSource.cameraHue;
    var text = lesson.action;
    var icon = lesson.icon;
    VoidCallback? onTap;
    if (ready) {
      text = lesson.ready;
      if (view.entity.kind == ComponentKind.echoBellows &&
          widget.documentV2!.links.any(
            (link) =>
                link.from == view.entity.id &&
                world.view(link.to).entity.kind == ComponentKind.gate &&
                world.view(link.to).active,
          )) {
        text = 'Door open';
      }
      icon = Icons.check_circle_outline;
    } else if (!eligible) {
      text = transport
          ? view.entity.kind == ComponentKind.ferryPlatform
                ? 'Step onto the ferry to begin'
                : 'Step onto the lift to begin'
          : 'Stand on the gold mark';
    } else if (colourCamera && !selected) {
      text = 'Start aiming at the target colour';
    } else if (selected) {
      final state = _sensorInput.signalState;
      final name = _sensorInput.inputName.toLowerCase();
      if (_sensorInput.permissionRequired) {
        text = 'Tap to allow $name';
        icon = Icons.touch_app_outlined;
        onTap = () =>
            _startLiveSensor(view.entity.id, source, requestAccess: true);
      } else if (_sensorInput.denied) {
        text = '${_sensorInput.inputName} is off in Settings';
        icon = Icons.lock_outline;
        onTap = () => _showSensorHelp();
      } else if (_sensorInput.unsupported) {
        text = '${_sensorInput.inputName} is unavailable here';
        icon = Icons.info_outline;
        onTap = () => _showSensorHelp();
      } else if (_sensorInput.failed ||
          state == SensorSignalState.stale ||
          state == SensorSignalState.interrupted) {
        text = 'Tap to retry $name';
        if (microphone && !_sensorInput.failed) {
          text = state == SensorSignalState.stale
              ? 'No audio · tap to retry'
              : 'Microphone paused · tap to retry';
        }
        icon = Icons.refresh;
        onTap = () =>
            _startLiveSensor(view.entity.id, source, requestAccess: true);
      } else if (_sensorInput.busy) {
        text = 'Starting $name…';
      } else if (microphone) {
        text = microphoneGameplayStatus(view, _sensorInput.signal);
        if (view.active) icon = Icons.check_circle_outline;
      } else if (state == SensorSignalState.calibrating) {
        text = switch (source) {
          ChannelSource.cameraHue => 'Aim the rear camera at a bright colour',
          ChannelSource.cameraLuminance =>
            'Aim the rear camera at a lit surface',
          ChannelSource.pressure => 'Let the air-pressure reading settle',
          ChannelSource.regionSeed => 'Reading your local star chart…',
          ChannelSource.heading => lesson.action,
          ChannelSource.proximityRelease ||
          ChannelSource.ambientLux => lesson.action,
          _ => 'Hold your playing pose briefly',
        };
      } else if (state == SensorSignalState.degraded) {
        text = switch (source) {
          ChannelSource.heading => 'Move the phone away from magnets',
          ChannelSource.cameraHue => 'Aim the rear camera at one bright colour',
          ChannelSource.cameraLuminance =>
            'Aim at a lit surface before shading',
          _ => 'Wait for a clear $name reading',
        };
      } else if (view.blocked) {
        text = 'Move clear of the mechanism';
      } else if (view.entity.kind == ComponentKind.pressureLift) {
        text = view.active
            ? 'Step off the gold mark to stop the island'
            : 'Waiting for air pressure to move the island';
      } else if (view.entity.kind == ComponentKind.regionStar) {
        text = 'Reading your local star chart…';
      } else if (ride != null) {
        text = ride.reboardRequired
            ? 'Step ashore before sailing again'
            : ride.docked
            ? 'Centre the phone, then tilt to depart'
            : view.entity.kind == ComponentKind.ferryPlatform
            ? 'Tilt left or right to sail'
            : 'Tilt forward to rise, back to descend';
      } else if (view.active) {
        text = lesson.ready;
      }
    }
    final hint = SensorGameplayHint(
      key: const ValueKey('sensor-gameplay-hint'),
      text: text,
      icon: icon,
      onTap: onTap,
      action: colourCamera && eligible && !ready
          ? TextButton.icon(
              key: const ValueKey('aim-colour-camera'),
              onPressed: _sensorInput.busy
                  ? null
                  : () => _toggleColourCamera(view.entity.id),
              style: TextButton.styleFrom(
                foregroundColor: PaperPalette.ink,
                minimumSize: const Size(48, 48),
                padding: const EdgeInsets.symmetric(horizontal: 8),
              ),
              icon: Icon(
                selected && _sensorInput.running
                    ? Icons.stop_circle_outlined
                    : Icons.camera_alt_outlined,
                size: 18,
              ),
              label: Text(
                _sensorInput.busy
                    ? 'Starting…'
                    : selected && _sensorInput.running
                    ? 'Stop aiming'
                    : selected &&
                          (_sensorInput.denied || _sensorInput.unsupported)
                    ? 'Camera help'
                    : 'Start aiming',
              ),
            )
          : null,
      showRecalibrate:
          microphone &&
          eligible &&
          selected &&
          !ready &&
          !_sensorInput.permissionRequired &&
          !_sensorInput.denied &&
          !_sensorInput.unsupported,
      onRecalibrate:
          _sensorInput.busy ||
              _sensorInput.signalState == SensorSignalState.calibrating
          ? null
          : () => _recalibrateMicrophone(view.entity.id, source),
      // Keep this button mounted while its own popup covers the route;
      // otherwise PopupMenuButton loses the pending selection callback.
      choices:
          ride == null &&
              _game.simulation.nearbyStations.contains(view.entity.id)
          ? _mechanismChoices
          : const {},
      selectedId: view.entity.id,
      onSelect: _selectMechanism,
    );
    final preview = _sensorInput.cameraPreview;
    // Keep the hint under the same parent while a popup temporarily stops
    // capture, so mechanism selection retains its pending callback.
    return Row(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (colourCamera &&
            eligible &&
            selected &&
            !ready &&
            _sensorInput.running &&
            preview != null)
          Padding(
            padding: const EdgeInsets.only(right: 8),
            child: ColourCameraPreview(
              key: const ValueKey('colour-camera-preview'),
              preview: preview,
            ),
          ),
        Flexible(child: hint),
      ],
    );
  }

  Future<void> _showSensorHelp() async {
    final name = _sensorInput.inputName;
    final unavailable = _sensorInput.unsupported;
    _game.setUserPaused(true);
    await showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(name),
        content: Text(
          unavailable
              ? '$name is not available on this device. This level needs that hardware; you can return to the level list.'
              : 'Allow $name for Swaybound in the phone’s Settings, then return and continue playing.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Got it'),
          ),
        ],
      ),
    );
  }

  Widget _controls() => ThumbControls(
    input: _touch,
    tapToHold: _tapControls,
    mirrored: _preferences.mirrorControls,
    onChanged: () => setState(() {}),
    onToggle: _toggleControl,
  );

  void _toggleControl(String label) {
    if (_game.simulation.paused ||
        _game.simulation.phase != LevelPhase.playing) {
      return;
    }
    setState(() {
      final pointer = label == 'LEFT'
          ? -1
          : label == 'RIGHT'
          ? -2
          : -3;
      final held = label == 'LEFT'
          ? _touch.leftHeld
          : label == 'RIGHT'
          ? _touch.rightHeld
          : _touch.jumpHeld;
      if (held) {
        _touch.pointerUp(pointer);
      } else {
        if (label == 'LEFT') _touch.pointerUp(-2);
        if (label == 'RIGHT') _touch.pointerUp(-1);
        _touch.pointerDown(
          pointer,
          localX: label == 'LEFT'
              ? 10
              : label == 'RIGHT'
              ? 30
              : 70,
          safeWidth: 100,
        );
      }
    });
  }
}
