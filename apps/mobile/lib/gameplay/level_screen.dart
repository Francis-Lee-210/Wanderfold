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
import 'input/live_world_mechanisms.dart';
import 'input/world_input_frame.dart';
import '../sensors/sensor_signal.dart';
import 'sensor_gameplay_hint.dart';
import 'level_hud.dart';
import 'microphone_gameplay_status.dart';
import 'level_menu.dart';
import 'thumb_controls.dart';
import 'world/transport_motion.dart';
import 'world/mechanism_simulation.dart';
import 'mechanism_lesson.dart';
import '../presentation/paper_palette.dart';
import 'flame/level_game.dart';
import 'campus/campus_appearance.dart';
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
       campusAppearance = null,
       runReplay = null,
       initialCheckpoint = null,
       onSaveCheckpoint = null;
  LevelScreen.v2({
    super.key,
    required LevelDocumentV2 document,
    String? title,
    this.runReplay,
    this.campusAppearance,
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
  final CampusAppearance? campusAppearance;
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

enum _LevelMenu { pause, restart, leave, unsaved, guide, sensorHelp, completed }

class _LevelScreenState extends State<LevelScreen> with WidgetsBindingObserver {
  final _climbPointers = <int, double>{};
  bool _climbUp = false, _climbDown = false;
  bool get _hasClimb =>
      widget.documentV2?.entities.any(
        (e) => e.kind == ComponentKind.climbWall,
      ) ??
      false;
  double get _climbIntent => (_climbPointers.isNotEmpty
      ? _climbPointers.values.last
      : (_climbDown ? 1.0 : 0.0) - (_climbUp ? 1.0 : 0.0));
  final _keyboard = KeyboardInputAdapter();
  final _touch = TouchInputAdapter();
  late final LevelGame _game;
  late final GameAudio _audio;
  late final GameplaySensorInput _sensorInput;
  (String, ChannelSource)? _sensorBinding;
  final _movingNeedsFreshInputIds = <String>{};
  Set<String> _previousMovingEligibleIds = {};
  String? _pendingMovingUseId;
  String? _selectedMechanismId;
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
  _LevelMenu? _menu;
  _LevelMenu _unsavedReturnMenu = _LevelMenu.pause;
  bool _menuOpenedFromPause = false;
  int _menuSuspension = 0;
  String? _menuError;
  String _sensorHelpTitle = '';
  String _sensorHelpMessage = '';
  bool _menuSaveFailed = false;
  bool get _menuBusy => _restarting || _exiting || _checkpointSaving;
  bool get _menuReturnsToPause =>
      _menuOpenedFromPause || _menuSuspension != _suspensionRevision;
  bool _checkpointSaveFailed = false;
  bool _checkpointSaving = false;
  String? _checkpointMessage;
  Timer? _checkpointNoticeTimer;
  bool _checkpointSavedVisible = false;
  int _checkpointSaveRevision = 0;
  bool _viewFocused = true;
  int _suspensionRevision = 0;
  bool get _transitioning =>
      _settingsOpen || _restarting || _exiting || _menu != null;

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

  void _openMenu(_LevelMenu menu) {
    _menuOpenedFromPause = _game.simulation.paused;
    _menuSuspension = _suspensionRevision;
    _cancelPermissionResume();
    ScaffoldMessenger.of(context).removeCurrentSnackBar();
    setState(() {
      _menu = menu;
      _menuError = null;
      _menuSaveFailed = false;
    });
    _game.setUserPaused(true);
  }

  void _closeMenu() {
    if (_menuBusy || _settingsOpen) return;
    if (_menu == _LevelMenu.unsaved) {
      setState(() {
        _menu = _unsavedReturnMenu == _LevelMenu.pause
            ? null
            : _unsavedReturnMenu;
      });
      return;
    }
    final resume = !_menuReturnsToPause;
    setState(() {
      _menu = null;
      _menuError = null;
    });
    if (resume) _resume();
  }

  Future<void> _restart() async {
    if (_transitioning || !widget.restartEnabled || widget.runReplay != null) {
      return;
    }
    _openMenu(_LevelMenu.restart);
    if (_game.simulation.phase == LevelPhase.completed) {
      await _recover(LevelRecoveryAction.restart);
    }
  }

  Future<void> _recover(LevelRecoveryAction action) async {
    if (_menuBusy || !widget.restartEnabled || widget.runReplay != null) return;
    final suspension = _menuSuspension;
    var recovered = false;
    setState(() {
      _restarting = true;
      _menuError = null;
    });
    try {
      // Finish native shutdown before restoring the world. Late captured
      // input must never drive the restored checkpoint or a fresh run.
      await _sensorInput.stop();
      await _audio.stop();
      if (!mounted || _disposing || !widget.restartEnabled) return;
      if (action == LevelRecoveryAction.checkpoint) {
        recovered = _game.returnToCheckpoint();
      } else {
        if (widget.onSaveCheckpoint != null && !await _writeCheckpoint(null)) {
          return;
        }
        if (!mounted || _disposing) return;
        _game.restart();
        _checkpointMessage = null;
        recovered = true;
      }
      // A recovery can clear the simulation's pause flag. Keep it suspended
      // until the UI transition and the lifecycle guard below both finish.
      _game.setUserPaused(true);
    } catch (_) {
      if (mounted && !_disposing) {
        _menuError = 'Game audio could not stop. Try again before continuing.';
      }
    } finally {
      if (mounted && !_disposing) {
        setState(() {
          _restarting = false;
          if (recovered) _menu = null;
        });
        if (recovered && suspension == _suspensionRevision) _resume();
      }
    }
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
            : checkpoint == null
            ? 'Restart not saved. Try again.'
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
    if (_menu != null) {
      _closeMenu();
      return;
    }
    if (_transitioning || (_menuBusy && _game.simulation.paused)) return;
    _cancelPermissionResume();
    if (_game.simulation.paused) {
      _resume();
    } else {
      _game.setUserPaused(true);
      if (!_transitioning) unawaited(_persistCheckpoint());
    }
  }

  void _leaveWithoutSaving() {
    if (_menuBusy || _settingsOpen || !widget.exitEnabled) return;
    _unsavedReturnMenu = _menu ?? _LevelMenu.pause;
    if (_menu == null) {
      _openMenu(_LevelMenu.unsaved);
    } else {
      setState(() => _menu = _LevelMenu.unsaved);
    }
  }

  Future<void> _exit() async {
    if (_transitioning || !widget.exitEnabled) return;
    _openMenu(_LevelMenu.leave);
    if (widget.runReplay != null ||
        _game.simulation.phase == LevelPhase.completed ||
        _game.simulation.ticks == 0) {
      await _confirmExit();
    }
  }

  Future<void> _confirmExit({bool withoutSaving = false}) async {
    if (_menuBusy || !widget.exitEnabled) return;
    setState(() {
      _exiting = true;
      _menuError = null;
    });
    try {
      await _sensorInput.stop();
      await _audio.stop();
      if (!mounted || _disposing) return;
      if (!withoutSaving && !await _persistCheckpoint()) {
        _menuSaveFailed = true;
        return;
      }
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
      if (mounted && !_disposing) {
        _menuError = 'Game audio could not stop. Try again before continuing.';
      }
    } finally {
      if (mounted && !_disposing) setState(() => _exiting = false);
    }
  }

  void _back() {
    if (_menu != null) {
      _closeMenu();
    } else {
      unawaited(_exit());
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
            campusAppearance: widget.campusAppearance,
            document: v2,
            checkpoint: widget.initialCheckpoint,
            climbInputProvider: () => _climbIntent,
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
              _refreshMovingInputEligibility();
              final target = _liveSensorTarget;
              _game.controlTargetId = target?.$1;
              if (_sensorBinding != target) {
                _releaseSensor(
                  preservePendingMovingUse:
                      target != null && _pendingMovingUseId == target.$1,
                );
                _sensorBinding = target;
                if (target != null) {
                  // Start after this frame, never while Flutter is building.
                  // One attempt per visit also prevents permission/failure loops.
                  WidgetsBinding.instance.addPostFrameCallback((_) {
                    if (mounted && !_disposing && _sensorBinding == target) {
                      final explicitUse = _pendingMovingUseId == target.$1;
                      unawaited(
                        _startLiveSensor(
                          target.$1,
                          target.$2,
                          requestAccess: explicitUse,
                          freshOperation: explicitUse,
                        ),
                      );
                    }
                  });
                }
              }
              final cue = (
                target,
                _eligibleSensorTarget,
                _sensorInput.signalState,
                _sensorInput.busy,
                target != null &&
                        _game.simulation.mechanisms!
                            .view(target.$1)
                            .entity
                            .fieldWindControl
                    ? (_game.simulation.mechanisms!
                                  .view(target.$1)
                                  .windStrength *
                              100)
                          .round()
                    : null,
                target != null && GameplaySensorInput.isMicrophone(target.$2)
                    ? microphoneGameplayStatus(
                        _game.simulation.mechanisms!.view(target.$1),
                        _sensorInput.signal,
                        world: _game.simulation,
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
              final captured = _sensorInput.takeFrame(
                tick,
                target?.$1,
                WorldInputFrame.empty,
              );
              final frame = _movingNeedsFreshInputIds.isEmpty
                  ? captured
                  : WorldInputFrame(
                      captured.samples,
                      targets: captured.targets,
                      excludedEntityIds: _movingNeedsFreshInputIds,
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
    final nearby = simulation.nearbyStations.toList()
      ..sort((a, b) => _compareControlDistance(world.view(a), world.view(b)));
    if (nearby.contains(_selectedMechanismId)) {
      final selected = world.view(_selectedMechanismId!);
      if (!_crossingReady(selected)) return selected;
    }
    for (final id in nearby) {
      final view = world.view(id);
      if (!_crossingReady(view)) return view;
    }
    if (nearby.isNotEmpty) return world.view(nearby.first);
    final candidates = world.views.where(
      (v) =>
          v.entity.binding != null && !liveWorldKinds.contains(v.entity.kind),
    );
    MechanismView? nearest;
    for (final view in candidates) {
      if (nearest == null || _compareControlDistance(view, nearest) < 0) {
        nearest = view;
      }
    }
    return nearest;
  }

  int _compareControlDistance(MechanismView a, MechanismView b) {
    final player = _game.simulation.player;
    double distance(MechanismView view) =>
        (view.x - player.x) * (view.x - player.x) +
        (view.y - player.y) * (view.y - player.y);
    final order = distance(a).compareTo(distance(b));
    return order != 0 ? order : a.entity.id.compareTo(b.entity.id);
  }

  /// Keep the selected owner during a jump inside its moving Marked shore.
  /// A physically boarded platform takes priority over overlapping regions.
  MechanismView? get _controlView {
    final simulation = _game.simulation;
    final world = simulation.mechanisms;
    if (world == null) return null;
    final ride = simulation.riddenMovingMechanism;
    if (ride != null) return ride;
    final moving = simulation.eligibleMovingIds;
    final winds = simulation.eligibleWindIds;
    final worldActions = eligibleWorldMechanisms(simulation);
    final eligible = {
      ...moving,
      ...winds,
      ...simulation.nearbyStations,
      for (final view in worldActions) view.entity.id,
    };
    for (final id in [
      _sensorInput.targetId ?? _sensorBinding?.$1,
      _selectedMechanismId,
    ]) {
      if (id != null && eligible.contains(id)) {
        final view = world.view(id);
        // An automatic world prompt may appear during the initial fall. Keep
        // grounded station priority unless the player explicitly chose it.
        if (!_crossingReady(view) &&
            (!liveWorldKinds.contains(view.entity.kind) ||
                id == _selectedMechanismId)) {
          return view;
        }
      }
    }
    for (final group in [moving, winds]) {
      if (group.isNotEmpty) {
        final candidates = group.map(world.view).toList()
          ..sort(_compareControlDistance);
        return candidates.first;
      }
    }
    final station = _stationView;
    if (station != null &&
        simulation.nearbyStations.contains(station.entity.id) &&
        !_crossingReady(station)) {
      return station;
    }
    return worldActions.isNotEmpty ? worldActions.first : station;
  }

  void _refreshMovingInputEligibility() {
    final eligible = _game.simulation.eligibleMovingIds;
    _movingNeedsFreshInputIds.addAll(
      _previousMovingEligibleIds.difference(eligible),
    );
    _previousMovingEligibleIds = eligible;
    if (!eligible.contains(_pendingMovingUseId) ||
        _eligibleSensorTarget?.$1 != _pendingMovingUseId) {
      _pendingMovingUseId = null;
    }
  }

  (String, ChannelSource)? get _liveSensorTarget {
    final target = _eligibleSensorTarget;
    return target != null &&
            (!_movingNeedsFreshInputIds.contains(target.$1) ||
                _pendingMovingUseId == target.$1)
        ? target
        : null;
  }

  // Geometric ownership is separate from permission to restart capture. A
  // returning v2 platform still owns its hint, but waits for a deliberate Use.
  (String, ChannelSource)? get _eligibleSensorTarget {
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
    final ride = simulation.riddenMovingMechanism;
    final target = _controlView;
    if (target == null ||
        (ride == null &&
            (!_liveSensorMechanism(target) ||
                _crossingReady(target) ||
                (!simulation.nearbyStations.contains(target.entity.id) &&
                    !simulation.eligibleMovingIds.contains(target.entity.id) &&
                    !simulation.eligibleWindIds.contains(target.entity.id) &&
                    !eligibleWorldMechanisms(simulation)
                        .any((view) => view.entity.id == target.entity.id))))) {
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
      for (final id in {
        ..._game.simulation.nearbyStations,
        ..._game.simulation.eligibleMovingIds,
        ..._game.simulation.eligibleWindIds,
      })
        if (_liveSensorMechanism(world.view(id)) &&
            !_crossingReady(world.view(id)))
          id: _mechanismLabel(world.view(id)),
      for (final view in eligibleWorldMechanisms(_game.simulation))
        view.entity.id: _mechanismLabel(view),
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
      if (_game.simulation.mechanisms!.view(id).entity.movingMarkedShore) {
        _pendingMovingUseId = id;
      }
      _game.controlTargetId = id;
    });
  }

  Future<void> _startLiveSensor(
    String id,
    ChannelSource source, {
    bool requestAccess = false,
    bool freshOperation = false,
  }) async {
    final target = (id, source);
    if (_transitioning ||
        !_foreground ||
        !_viewFocused ||
        !_routeCurrent ||
        _game.simulation.paused ||
        _eligibleSensorTarget != target ||
        (!freshOperation && _movingNeedsFreshInputIds.contains(id))) {
      return;
    }
    if (_pendingMovingUseId == id) _pendingMovingUseId = null;
    if (_sensorBinding != target) {
      _releaseSensor();
      _sensorBinding = target;
    }
    if (freshOperation) _movingNeedsFreshInputIds.remove(id);
    if (requestAccess) {
      _accessPromptInFlight = true;
      _accessRequestBackgrounded = false;
      _delayedBarometerAlert = false;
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
      // Core Motion may present its access alert after start has returned.
      // Read the new capture's capability, since reentry cleared the old one.
      if (requestAccess && _sensorBinding == target) {
        _delayedBarometerAlert = _sensorInput.pendingPressureAccess;
      }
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

  void _releaseSensor({
    bool preserveMovingIntent = false,
    bool preservePendingMovingUse = false,
  }) {
    if (!preserveMovingIntent && !preservePendingMovingUse) {
      _pendingMovingUseId = null;
    }
    final releasedId = _sensorBinding?.$1 ?? _sensorInput.targetId;
    if (releasedId != null) {
      _game.simulation.mechanisms?.releaseWind(releasedId);
    }
    if (!preserveMovingIntent &&
        releasedId != null &&
        (widget.documentV2?.entities.any(
              (entity) => entity.id == releasedId && entity.movingMarkedShore,
            ) ??
            false)) {
      _movingNeedsFreshInputIds.add(releasedId);
    }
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
    _climbPointers.clear();
    _climbUp = _climbDown = false;
    final preserveIntent = _permissionIntentActive || _permissionResumePending;
    if (!preserveIntent) {
      _movingNeedsFreshInputIds.addAll([
        for (final entity in widget.documentV2?.entities ?? <LevelEntity>[])
          if (entity.movingMarkedShore) entity.id,
      ]);
      _previousMovingEligibleIds = {};
    }
    _releaseSensor(preserveMovingIntent: preserveIntent);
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
      final key = event.logicalKey;
      if (_hasClimb &&
          [LogicalKeyboardKey.keyW, LogicalKeyboardKey.arrowUp].contains(key)) {
        _climbUp = event is KeyDownEvent;
      } else if (_hasClimb &&
          [
            LogicalKeyboardKey.keyS,
            LogicalKeyboardKey.arrowDown,
          ].contains(key)) {
        _climbDown = event is KeyDownEvent;
      } else {
        _keyboard.handleKey(key, isDown: event is KeyDownEvent);
      }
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
    _game.campusBackdropSafeInsets = MediaQuery.viewPaddingOf(context);
    _game.bottomOverlayPixels =
        _preferences.controlHeight +
        ThumbControls.bottomInset +
        _preferences.controlLift +
        MediaQuery.viewPaddingOf(context).bottom;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) _back();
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
                          child: LevelHud(
                            title: widget.title,
                            attempts: simulation.attempts,
                            paused: simulation.paused,
                            onExit: widget.exitEnabled ? _exit : null,
                            onRestart:
                                widget.restartEnabled &&
                                    widget.runReplay == null
                                ? _restart
                                : null,
                            onTogglePause: _game.replayEnded
                                ? null
                                : _togglePause,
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
                        if (_menu != null ||
                            simulation.paused ||
                            simulation.phase == LevelPhase.completed)
                          _buildMenu(),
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

  Widget _buildMenu() {
    final simulation = _game.simulation;
    final menu =
        _menu ??
        (simulation.phase == LevelPhase.completed
            ? _LevelMenu.completed
            : _LevelMenu.pause);
    final title = switch (menu) {
      _LevelMenu.pause => 'Take a breath',
      _LevelMenu.restart => 'Restart options',
      _LevelMenu.leave => 'Leave this level?',
      _LevelMenu.unsaved => 'Leave without saving?',
      _LevelMenu.completed => 'Light restored',
      _LevelMenu.guide => 'Stage guide',
      _LevelMenu.sensorHelp => _sensorHelpTitle,
    };
    final cancelLabel = menu == _LevelMenu.unsaved
        ? (_unsavedReturnMenu == _LevelMenu.pause ? 'Back to pause' : 'Back')
        : _menuReturnsToPause
        ? 'Back to pause'
        : 'Keep playing';
    final saveAndLeave =
        widget.onSaveCheckpoint != null && simulation.hasCheckpoint;
    return Positioned.fill(
      child: BlockSemantics(
        child: Stack(
          children: [
            const ModalBarrier(
              dismissible: false,
              color: LevelMenuPanel.barrierColor,
            ),
            LevelMenuPanel(
              page: menu,
              title: title,
              footer: _menu == null
                  ? null
                  : Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (_menuBusy ||
                            _checkpointSaveFailed ||
                            _menuError != null)
                          Semantics(
                            liveRegion: true,
                            child: Text(
                              _menuError != null
                                  ? 'Could not stop audio. Try again.'
                                  : _checkpointSaving
                                  ? 'Saving…'
                                  : _restarting
                                  ? 'Restoring level…'
                                  : _exiting
                                  ? 'Leaving…'
                                  : 'Not saved. Please retry.',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                color:
                                    _menuError != null || _checkpointSaveFailed
                                    ? PaperPalette.danger
                                    : PaperPalette.ink,
                              ),
                            ),
                          ),
                        OutlinedButton.icon(
                          onPressed: _menuBusy ? null : _closeMenu,
                          icon: const Icon(Icons.arrow_back),
                          label: Text(cancelLabel),
                        ),
                      ],
                    ),
              children: [
                if (menu == _LevelMenu.pause || menu == _LevelMenu.completed)
                  ..._pauseMenuChildren(),
                if (menu == _LevelMenu.guide) ...[
                  Text(
                    widget.title,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  for (var i = 0; i < widget.instructions.length; i++)
                    LevelGuideStep(number: i + 1, text: widget.instructions[i]),
                ],
                if (menu == _LevelMenu.sensorHelp) Text(_sensorHelpMessage),
                if (menu == _LevelMenu.restart) ...[
                  Text(
                    simulation.hasCheckpoint
                        ? 'Restore your position and mechanisms to the last checkpoint.'
                        : 'No checkpoint reached yet.',
                  ),
                  FilledButton.icon(
                    onPressed: !_menuBusy && simulation.hasCheckpoint
                        ? () => _recover(LevelRecoveryAction.checkpoint)
                        : null,
                    icon: const Icon(Icons.flag_outlined),
                    label: const Text('Return to checkpoint'),
                  ),
                  const Text(
                    'Clears this run’s checkpoints and mechanisms. Completed stages stay saved.',
                  ),
                  OutlinedButton.icon(
                    style: LevelMenuPanel.warningStyle,
                    onPressed: _menuBusy
                        ? null
                        : () => _recover(LevelRecoveryAction.restart),
                    icon: const Icon(Icons.restart_alt),
                    label: const Text('Restart entire level'),
                  ),
                ],
                if (menu == _LevelMenu.leave) ...[
                  Text(
                    widget.onSaveCheckpoint != null
                        ? simulation.hasCheckpoint
                              ? 'Continue later from your last checkpoint. Changes after that checkpoint will be rolled back.'
                              : 'No checkpoint reached yet. Next time this stage starts from the beginning. Completed stages stay saved.'
                        : 'This run’s checkpoints and mechanism progress will be lost. Completed stages stay saved.',
                  ),
                  FilledButton.icon(
                    onPressed: _menuBusy ? null : _confirmExit,
                    icon: Icon(
                      saveAndLeave ? Icons.save_outlined : Icons.exit_to_app,
                    ),
                    label: Text(
                      _menuSaveFailed && saveAndLeave
                          ? 'Retry saving checkpoint'
                          : saveAndLeave
                          ? 'Save and leave'
                          : 'Leave level',
                    ),
                  ),
                  if (_checkpointSaveFailed)
                    OutlinedButton(
                      style: LevelMenuPanel.warningStyle,
                      onPressed: _menuBusy ? null : _leaveWithoutSaving,
                      child: const Text('Leave without saving'),
                    ),
                ],
                if (menu == _LevelMenu.unsaved) ...[
                  const Text(
                    'Only the last successfully saved checkpoint will be available after closing the app. Go back to retry saving and protect this run.',
                  ),
                  OutlinedButton(
                    style: LevelMenuPanel.warningStyle,
                    onPressed: _menuBusy
                        ? null
                        : () => _confirmExit(withoutSaving: true),
                    child: const Text('Leave without saving'),
                  ),
                ],
              ],
            ),
          ],
        ),
      ),
    );
  }

  List<Widget> _pauseMenuChildren() {
    final simulation = _game.simulation;
    return [
      Text(
        simulation.phase == LevelPhase.completed
            ? '${simulation.attempts} attempt${simulation.attempts == 1 ? '' : 's'} · ${simulation.elapsedSeconds.toStringAsFixed(1)} seconds'
            : 'Your place is waiting.',
        style: const TextStyle(color: PaperPalette.ink),
      ),
      if (simulation.paused && _checkpointMessage != null)
        SizedBox(
          width: 280,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(_checkpointMessage!, textAlign: TextAlign.center),
              if (_checkpointSaveFailed)
                OutlinedButton.icon(
                  onPressed: _checkpointSaving || _transitioning
                      ? null
                      : () => unawaited(_persistCheckpoint()),
                  icon: const Icon(Icons.save_outlined),
                  label: const Text('Retry saving checkpoint'),
                ),
              if (_checkpointSaveFailed)
                OutlinedButton.icon(
                  style: LevelMenuPanel.warningStyle,
                  onPressed: _checkpointSaving || _transitioning
                      ? null
                      : _leaveWithoutSaving,
                  icon: const Icon(Icons.exit_to_app),
                  label: const Text('Leave without saving'),
                ),
            ],
          ),
        ),
      FilledButton(
        onPressed: _menuBusy
            ? null
            : simulation.phase == LevelPhase.completed
            ? (widget.restartEnabled && widget.runReplay == null
                  ? _restart
                  : null)
            : (_game.replayEnded ? null : _resume),
        child: Text(
          simulation.phase == LevelPhase.completed ? 'Play again' : 'Continue',
        ),
      ),
      if (simulation.paused &&
          simulation.phase != LevelPhase.completed &&
          widget.runReplay == null)
        OutlinedButton.icon(
          onPressed: !_menuBusy && widget.restartEnabled ? _restart : null,
          icon: const Icon(Icons.restart_alt),
          label: const Text('Restart options'),
        ),
      if (simulation.paused && widget.instructions.isNotEmpty)
        OutlinedButton.icon(
          onPressed: _menuBusy ? null : () => _openMenu(_LevelMenu.guide),
          icon: const Icon(Icons.menu_book),
          label: const Text('Stage guide'),
        ),
      if (simulation.paused && _preferencesController != null)
        OutlinedButton.icon(
          onPressed: _menuBusy ? null : _openSettings,
          icon: const Icon(Icons.tune),
          label: const Text('Settings'),
        ),
      OutlinedButton.icon(
        onPressed: !_menuBusy && widget.exitEnabled ? _exit : null,
        icon: const Icon(Icons.arrow_back),
        label: Text(widget.exitLabel),
      ),
      if (simulation.phase == LevelPhase.completed &&
          widget.completionDetails != null)
        SizedBox(width: 310, child: widget.completionDetails!),
      if (widget.documentV2 != null)
        Text(
          'Local map · ${_game.contentHash.substring(0, 12)}',
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 11, color: PaperPalette.ink),
        ),
    ];
  }

  Widget _sensorPrompt() {
    final world = _game.simulation.mechanisms!;
    final view = _controlView;
    if (view == null) return const SizedBox.shrink();
    final lesson = MechanismLesson.forEntity(
      view.entity,
      world: world,
      clockBridge: widget.campusAppearance?.clockBridge ?? false,
    );
    final source = _sourceOf(view);
    final ready = _crossingReady(view);
    final eligible = _liveSensorTarget?.$1 == view.entity.id;
    final requiresOperation =
        _movingNeedsFreshInputIds.contains(view.entity.id) &&
        _eligibleSensorTarget?.$1 == view.entity.id;
    final selected = _sensorInput.targetId == view.entity.id;
    final transport = isRideableTransport(view.entity.kind);
    final ride = transport && eligible ? view : null;
    final microphone = GameplaySensorInput.isMicrophone(source);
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
    } else if (requiresOperation) {
      text = 'Ready when you are';
      icon = Icons.touch_app_outlined;
      onTap = () => _startLiveSensor(
        view.entity.id,
        source,
        requestAccess: true,
        freshOperation: true,
      );
    } else if (!eligible) {
      text = view.entity.fieldWindControl
          ? 'Move into the wind field'
          : view.entity.movingMarkedShore
          ? 'Move into the gold area above the platform'
          : transport
          ? view.entity.kind == ComponentKind.ferryPlatform
                ? 'Step onto the ferry to begin'
                : 'Step onto the lift to begin'
          : 'Stand on the gold mark';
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
      } else if (view.entity.fieldWindControl &&
          state == SensorSignalState.ready) {
        text = lesson.status(view, running: true);
      } else if (microphone) {
        text = microphoneGameplayStatus(
          view,
          _sensorInput.signal,
          world: _game.simulation,
        );
        if (view.active) icon = Icons.check_circle_outline;
      } else if (state == SensorSignalState.calibrating) {
        text = switch (source) {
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
          _ => 'Wait for a clear $name reading',
        };
      } else if (view.blocked) {
        text = 'Move clear of the mechanism';
      } else if (view.entity.kind == ComponentKind.pressureLift) {
        text = view.active
            ? view.entity.movingMarkedShore
                  ? 'Leave the gold area to stop the island'
                  : 'Step off the gold mark to stop the island'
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
      action: requiresOperation
          ? TextButton.icon(
              key: const ValueKey('use-moving-platform'),
              onPressed: onTap,
              style: TextButton.styleFrom(
                foregroundColor: PaperPalette.ink,
                minimumSize: const Size(48, 48),
                padding: const EdgeInsets.symmetric(horizontal: 8),
              ),
              icon: const Icon(Icons.play_arrow, size: 18),
              label: const Text('Use platform'),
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
          _game.simulation.riddenMovingMechanism == null &&
              _mechanismChoices.containsKey(view.entity.id)
          ? _mechanismChoices
          : const {},
      selectedId: view.entity.id,
      onSelect: _selectMechanism,
    );
    return hint;
  }

  Future<void> _showSensorHelp() async {
    if (_transitioning) return;
    final name = _sensorInput.inputName;
    final unavailable = _sensorInput.unsupported;
    _sensorHelpTitle = name;
    _sensorHelpMessage = unavailable
        ? '$name is not available on this device. This level needs that hardware; you can return to the level list.'
        : 'Allow $name for Swaybound in the phone’s Settings, then return and continue playing.';
    _openMenu(_LevelMenu.sensorHelp);
    // Reading hardware help never restarts capture. As before, the player
    // explicitly resumes from Pause after checking device settings.
    _menuOpenedFromPause = true;
  }

  Widget _controls() => Stack(
    clipBehavior: Clip.none,
    children: [
      Positioned.fill(child: _groundControls()),
      if (_hasClimb)
        Align(
          alignment: Alignment.bottomCenter,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (final direction in [-1.0, 1.0])
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: Listener(
                    onPointerDown: _tapControls
                        ? null
                        : (e) => setState(
                            () => _climbPointers[e.pointer] = direction,
                          ),
                    onPointerUp: (e) =>
                        setState(() => _climbPointers.remove(e.pointer)),
                    onPointerCancel: (e) =>
                        setState(() => _climbPointers.remove(e.pointer)),
                    child: TouchActionButton(
                      label: direction < 0 ? 'CLIMB UP' : 'CLIMB DOWN',
                      icon: direction < 0
                          ? Icons.arrow_upward
                          : Icons.arrow_downward,
                      held: _climbIntent == direction,
                      size: 58,
                      tapToHold: _tapControls,
                      onToggle: () => setState(() {
                        final active = _climbIntent == direction;
                        _climbPointers.clear();
                        if (!active) _climbPointers[-4] = direction;
                      }),
                    ),
                  ),
                ),
            ],
          ),
        ),
    ],
  );

  Widget _groundControls() => ThumbControls(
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
