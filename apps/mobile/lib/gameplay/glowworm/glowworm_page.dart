import 'dart:async';
import 'dart:ui' show ViewFocusEvent, ViewFocusState;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../../levels/component_catalogue.dart';
import '../../levels/sectioned_stage.dart';
import '../../preferences/preferences_page.dart';
import '../../preferences/preferences_controller.dart';
import '../../preferences/preferences_scope.dart';
import '../input/keyboard_input_adapter.dart';
import '../input/touch_input_adapter.dart';
import '../input/player_input_aggregator.dart';
import '../input/world_input_frame.dart';
import '../run_completion.dart';
import '../thumb_controls.dart';
import '../level_menu.dart';
import '../../presentation/paper_palette.dart';
import '../world/level_checkpoint.dart';
import 'glowworm_controller.dart';
import 'sectioned_run.dart';
import 'gouache_scene.dart';

enum _CaveMenu { pause, restart, leave, unsaved, guide, help, completed }

class GlowwormPage extends StatefulWidget {
  const GlowwormPage({
    super.key,
    required this.stage,
    this.checkpoint,
    required this.saveCheckpoint,
    required this.onCompleted,
    this.controller,
    this.diagnostics = false,
  });
  final SectionedStage stage;
  final LevelCheckpoint? checkpoint;
  final Future<bool> Function(LevelCheckpoint?) saveCheckpoint;
  final ValueChanged<RunCompletion> onCompleted;
  final GlowwormController? controller;
  final bool diagnostics;
  @override
  State<GlowwormPage> createState() => _GlowwormPageState();
}

class _GlowwormPageState extends State<GlowwormPage>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  late final GlowwormController controller;
  late final Ticker ticker;
  final keyboard = KeyboardInputAdapter(), touch = TouchInputAdapter();
  final focus = FocusNode();
  Duration? last;
  double accumulator = 0, authorTilt = 0, authorHeading = 0, authorRotation = 0;
  int pulse = 0, sequence = 0;
  bool leaving = false, actionBusy = false, returnsToPause = true;
  _CaveMenu menu = _CaveMenu.pause;
  final paintTick = ValueNotifier<int>(0);
  int lastUiMs = 0;
  bool inspectionLighting = false;
  int frameCount = 0, overBudget = 0;
  final buildMs = <double>[], rasterMs = <double>[];
  void _timings(List<FrameTiming> frames) {
    for (final frame in frames) {
      final build = frame.buildDuration.inMicroseconds / 1000;
      final raster = frame.rasterDuration.inMicroseconds / 1000;
      frameCount++;
      if (build > 16.67 || raster > 16.67) overBudget++;
      buildMs.add(build);
      rasterMs.add(raster);
      if (buildMs.length > 3600) {
        buildMs.removeAt(0);
        rasterMs.removeAt(0);
      }
    }
  }

  double _p95(List<double> values) {
    if (values.isEmpty) return 0;
    final ordered = [...values]..sort();
    return ordered[((ordered.length - 1) * .95).round()];
  }

  Future<void> _copyReport() async {
    final r = controller.run;
    await Clipboard.setData(
      ClipboardData(
        text:
            'Glowworm production | ${r.stage.contentHash}\n'
            'Build: ${kProfileMode
                ? "profile"
                : kReleaseMode
                ? "release"
                : "debug"}; input: ${controller.capture.author ? "AUTHOR" : "NATIVE"}\n'
            'Section: ${r.sectionIndex + 1}; rest: ${r.restNumber}; ferry: ${r.ferryPhase.name}; complete: ${r.completed}\n'
            'Ticks: ${r.ticks}; deaths: ${r.deaths}; attempts: ${r.attempts}; detector: water-envelope-v2\n'
            'Lighting: ${inspectionLighting ? "inspection (darkness off)" : "normal"}\n'
            'Frames: $frameCount; over 16.67ms: $overBudget; last ${buildMs.length} build p95=${_p95(buildMs).toStringAsFixed(2)}ms; raster p95=${_p95(rasterMs).toStringAsFixed(2)}ms\n'
            'Device/OS, audible water, false pulses, lifecycle recovery and comfort: MANUAL EVIDENCE REQUIRED',
      ),
    );
  }

  @override
  void initState() {
    super.initState();
    inspectionLighting = widget.diagnostics && !kReleaseMode;
    controller =
        widget.controller ??
        GlowwormController(
          stage: widget.stage,
          checkpoint: widget.checkpoint,
          saveCheckpoint: widget.saveCheckpoint,
          onCompleted: widget.onCompleted,
        );
    controller.addListener(_changed);
    WidgetsBinding.instance.addObserver(this);
    if (widget.diagnostics) {
      SchedulerBinding.instance.addTimingsCallback(_timings);
    }
    unawaited(controller.initialize());
    ticker = createTicker(_tick)..start();
  }

  void _changed() {
    if (mounted) setState(() {});
  }

  void _clear() {
    keyboard.clear();
    touch.clear();
    pulse = 0;
    authorTilt = 0;
    accumulator = 0;
  }

  void _tick(Duration now) {
    final dt = last == null ? 0.0 : (now - last!).inMicroseconds / 1e6;
    last = now;
    if (controller.run.paused || controller.busy) {
      accumulator = 0;
      return;
    }
    accumulator += dt.clamp(0, .1);
    while (accumulator >= 1 / 120 && !controller.run.paused) {
      final revision = controller.run.revision;
      final key = keyboard.takeFrame();
      controller.step(
        PlayerInputAggregator.merge([key, touch.takeFrame()]),
        movementMode:
            key.horizontal != 0 ||
                key.jumpPressed ||
                key.jumpHeld ||
                key.jumpReleased
            ? MovementInputMode.keyboard
            : controller.preferences.tapToHold
            ? MovementInputMode.tapHold
            : MovementInputMode.touch,
        authorInput: controller.capture.author
            ? WorldInputFrame({
                for (final value in [
                  (ChannelSource.tiltX, (authorTilt * 1000).round()),
                  (ChannelSource.heading, authorHeading.round()),
                  (ChannelSource.relativeRotation, authorRotation.round()),
                ])
                  value.$1: WorldSample(
                    value: value.$2,
                    tick: controller.run.ticks + 1,
                    origin: WorldInputOrigin.equivalent,
                  ),
                if (pulse > 0)
                  ChannelSource.audioPulse: WorldSample(
                    value: 1,
                    tick: controller.run.ticks + 1,
                    sequence: sequence,
                    origin: WorldInputOrigin.equivalent,
                  ),
              })
            : null,
      );
      pulse = 0;
      accumulator -= 1 / 120;
      if (controller.run.revision != revision) {
        _clear();
        if (mounted) setState(() {});
        break;
      }
    }
    paintTick.value++;
    if (mounted && now.inMilliseconds - lastUiMs >= 100) {
      lastUiMs = now.inMilliseconds;
      setState(() {});
    }
  }

  Future<void> _pause({bool interrupted = false}) async {
    _clear();
    if (interrupted) returnsToPause = true;
    await controller.pause();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) {
      unawaited(_pause(interrupted: true));
    }
  }

  @override
  void didChangeViewFocus(ViewFocusEvent event) {
    if (event.state == ViewFocusState.unfocused) {
      unawaited(_pause(interrupted: true));
    }
  }

  Future<void> _permission(SensorFamily family) async {
    await _pause();
    await controller.capture.permission(family);
  }

  void _toggle(String name) {
    final active = switch (name) {
      'LEFT' => touch.leftHeld,
      'RIGHT' => touch.rightHeld,
      _ => touch.jumpHeld,
    };
    final id = switch (name) {
      'LEFT' => -101,
      'RIGHT' => -102,
      _ => -103,
    };
    if (active) {
      touch.pointerUp(id);
    } else {
      touch.pointerDown(
        id,
        localX: name == 'LEFT'
            ? 10
            : name == 'RIGHT'
            ? 30
            : 70,
        safeWidth: 100,
      );
    }
    setState(() {});
  }

  bool get _menuBusy => controller.busy || controller.saving || actionBusy;

  void _showMenu(_CaveMenu value) {
    returnsToPause = controller.run.paused;
    menu = value;
    unawaited(_pause());
    setState(() {});
  }

  Future<void> _resume() async {
    _clear();
    menu = _CaveMenu.pause;
    await controller.resume();
    focus.requestFocus();
  }

  void _backMenu() {
    if (menu == _CaveMenu.unsaved) {
      setState(() => menu = _CaveMenu.leave);
    } else if (returnsToPause) {
      setState(() => menu = _CaveMenu.pause);
    } else {
      unawaited(_resume());
    }
  }

  Future<void> _recover({required bool entire}) async {
    if (_menuBusy) return;
    setState(() => actionBusy = true);
    _clear();
    if (entire) {
      await controller.restart();
    } else {
      await controller.returnToRest();
    }
    if (!mounted) return;
    setState(() {
      actionBusy = false;
      menu = _CaveMenu.pause;
    });
  }

  Future<void> _confirmLeave({bool withoutSaving = false}) async {
    if (_menuBusy) return;
    setState(() => actionBusy = true);
    if (!withoutSaving) await controller.persist();
    if (!mounted) return;
    if (!withoutSaving && controller.saveError != null) {
      setState(() {
        actionBusy = false;
        menu = _CaveMenu.leave;
      });
      return;
    }
    setState(() => leaving = true);
    Navigator.pop(context);
  }

  Future<void> _settings(PreferencesController preferences) async {
    await _pause();
    if (!mounted) return;
    await Navigator.push<void>(
      context,
      MaterialPageRoute(
        builder: (_) => PreferencesPage(controller: preferences),
      ),
    );
    if (mounted) setState(() => menu = _CaveMenu.pause);
  }

  String get _instruction {
    final r = controller.run;
    if (r.ferryPhase == FerryPhase.shore) return 'Walk right onto the shore.';
    if (r.onBoat) {
      return r.npcAboard
          ? 'Enjoy the underground river.'
          : 'Tilt gently right toward the waiting guide.';
    }
    final stations = r.world.nearbyStations;
    if (stations.isNotEmpty) {
      final v = r.world.mechanisms!.view(stations.first);
      if (v.active) return 'The bridge is locked. Cross when ready.';
      return switch (v.entity.kind) {
        ComponentKind.foldingBridge =>
          'Hold neutral, then tilt right until the bridge locks.',
        ComponentKind.compassBridge =>
          'Turn away from north, then return and hold.',
        ComponentKind.prismBridge =>
          'Rotate like a steering wheel. Align the beam and hold.',
        _ => r.section.hint,
      };
    }
    if (r.world.cavern!
        .of(ComponentKind.slideZone)
        .any(
          (e) => r.player.x >= e.x * 32 && r.player.x <= (e.x + e.width) * 32,
        )) {
      return 'Hold neutral briefly, then tilt right to slide.';
    }
    return r.section.zone == 'pasture'
        ? 'Climb toward the cave. Jump from the edge; gold arrows mark slide passages.'
        : 'Make a short sound for light. Walk under silk; jump only where the roof is clear.';
  }

  @override
  Widget build(BuildContext context) {
    final preferences = PreferencesScope.maybeOf(context);
    if (preferences != null) controller.preferences = preferences.value;
    final p = controller.preferences, r = controller.run;
    return PopScope(
      canPop: leaving,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) {
          if (r.paused && menu != _CaveMenu.pause) {
            _backMenu();
          } else {
            _showMenu(_CaveMenu.leave);
          }
        }
      },
      child: Scaffold(
        backgroundColor: PaperPalette.mist,
        body: Focus(
          focusNode: focus,
          autofocus: true,
          onKeyEvent: (node, event) {
            if (event is KeyDownEvent &&
                event.logicalKey == LogicalKeyboardKey.escape) {
              if (r.paused && menu != _CaveMenu.pause) {
                _backMenu();
              } else if (r.paused) {
                unawaited(_resume());
              } else {
                _showMenu(_CaveMenu.pause);
              }
              return KeyEventResult.handled;
            }
            if (event is KeyDownEvent &&
                event.logicalKey == LogicalKeyboardKey.keyR) {
              _showMenu(_CaveMenu.restart);
              return KeyEventResult.handled;
            }
            if (!{
              LogicalKeyboardKey.arrowLeft,
              LogicalKeyboardKey.arrowRight,
              LogicalKeyboardKey.keyA,
              LogicalKeyboardKey.keyD,
              LogicalKeyboardKey.space,
            }.contains(event.logicalKey)) {
              return KeyEventResult.ignored;
            }
            if (!r.paused) {
              keyboard.handleKey(
                event.logicalKey,
                isDown: event is! KeyUpEvent,
              );
            }
            return KeyEventResult.handled;
          },
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (controller.assets case final assets?)
                RepaintBoundary(
                  child: CustomPaint(
                    painter: GouacheScene(
                      assets: assets,
                      world: r.world,
                      run: r,
                      reducedMotion: p.reducedMotion,
                      inspectionLighting: inspectionLighting,
                      repaint: paintTick,
                    ),
                  ),
                ),
              if (controller.assets == null)
                const Center(child: CircularProgressIndicator()),
              SafeArea(
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    Positioned(
                      top: 8,
                      left: 12,
                      right: 12,
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          color: PaperPalette.paper.withValues(alpha: .94),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Row(
                          children: [
                            IconButton.filledTonal(
                              tooltip: 'Exit level',
                              onPressed: () => _showMenu(_CaveMenu.leave),
                              icon: const Icon(Icons.arrow_back),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                widget.stage.title,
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
                              'Attempt ${r.attempts}',
                              style: const TextStyle(color: PaperPalette.ink),
                            ),
                            IconButton.filledTonal(
                              tooltip: 'Restart options',
                              onPressed: () => _showMenu(_CaveMenu.restart),
                              icon: const Icon(Icons.replay),
                            ),
                            IconButton.filledTonal(
                              tooltip: r.paused
                                  ? 'Resume level'
                                  : 'Pause level',
                              onPressed: r.completed
                                  ? null
                                  : r.paused
                                  ? _resume
                                  : () => _showMenu(_CaveMenu.pause),
                              icon: Icon(
                                r.paused ? Icons.play_arrow : Icons.pause,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    if (!r.paused)
                      Positioned(
                        top: 66,
                        right: 16,
                        child: GestureDetector(
                          onTap: () => _showMenu(_CaveMenu.help),
                          child: Container(
                            constraints: BoxConstraints(
                              maxWidth: (MediaQuery.sizeOf(context).width * .50)
                                  .clamp(180, 380),
                            ),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 8,
                            ),
                            decoration: BoxDecoration(
                              color: PaperPalette.light,
                              border: Border.all(color: PaperPalette.ink),
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: Text(
                              _instruction,
                              style: const TextStyle(
                                color: PaperPalette.ink,
                                fontSize: 12,
                              ),
                            ),
                          ),
                        ),
                      ),
                    if (!r.paused)
                      Positioned(
                        top: 66,
                        left: 20,
                        child: Text(
                          '${r.section.label} · Rest ${r.restNumber}/6${inspectionLighting ? " · FULL LIGHT TEST" : ""}',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 11,
                            shadows: [Shadow(blurRadius: 4)],
                          ),
                        ),
                      ),
                    if (!r.paused &&
                        (!r.cinematic || r.ferryPhase == FerryPhase.shore))
                      Positioned(
                        left: ThumbControls.edgeInset + p.controlInset,
                        right: ThumbControls.edgeInset + p.controlInset,
                        bottom: ThumbControls.bottomInset + p.controlLift,
                        height: p.controlHeight,
                        child: ThumbControls(
                          input: touch,
                          onChanged: _changed,
                          onToggle: _toggle,
                          tapToHold: p.tapToHold,
                          mirrored: p.mirrorControls,
                        ),
                      ),
                    if (!r.paused && controller.capture.author && !r.cinematic)
                      Positioned(
                        left: 100,
                        right: 100,
                        bottom: p.controlHeight + p.controlLift + 12,
                        child: _authorControls(),
                      ),
                    if (!r.paused && controller.saveError != null)
                      Align(
                        alignment: Alignment.center,
                        child: FilledButton(
                          onPressed: () => _showMenu(_CaveMenu.leave),
                          child: const Text('Progress not saved · retry'),
                        ),
                      ),
                    if (r.paused || controller.busy) _menu(preferences),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _menu(PreferencesController? preferences) {
    final r = controller.run;
    final page = r.completed && menu == _CaveMenu.pause
        ? _CaveMenu.completed
        : menu;
    final title = switch (page) {
      _CaveMenu.pause => 'Take a breath',
      _CaveMenu.restart => 'Restart options',
      _CaveMenu.leave => 'Leave this level?',
      _CaveMenu.unsaved => 'Leave without saving?',
      _CaveMenu.guide => 'Stage guide',
      _CaveMenu.help => 'Sensor help',
      _CaveMenu.completed => 'Light restored',
    };
    return BlockSemantics(
      child: Stack(
        children: [
          const ModalBarrier(
            dismissible: false,
            color: LevelMenuPanel.barrierColor,
          ),
          LevelMenuPanel(
            page: page,
            title: title,
            footer: page == _CaveMenu.pause || page == _CaveMenu.completed
                ? null
                : OutlinedButton.icon(
                    onPressed: _menuBusy ? null : _backMenu,
                    icon: const Icon(Icons.arrow_back),
                    label: Text(
                      returnsToPause ? 'Back to pause' : 'Keep playing',
                    ),
                  ),
            children: [
              if (controller.error case final error?)
                Text(error, style: const TextStyle(color: PaperPalette.danger)),
              if (controller.saveError case final error?)
                Text(error, style: const TextStyle(color: PaperPalette.danger)),
              if (_menuBusy) const Text('Preparing…'),
              if (page == _CaveMenu.pause || page == _CaveMenu.completed) ...[
                Text(
                  r.completed
                      ? '${r.attempts} attempts · ${r.elapsedSeconds.toStringAsFixed(1)} seconds'
                      : 'Your place is waiting.',
                ),
                FilledButton(
                  onPressed: _menuBusy || controller.assets == null
                      ? null
                      : r.completed
                      ? () => _recover(entire: true)
                      : _resume,
                  child: Text(r.completed ? 'Play again' : 'Continue'),
                ),
                if (!r.completed)
                  OutlinedButton.icon(
                    onPressed: _menuBusy
                        ? null
                        : () => _showMenu(_CaveMenu.restart),
                    icon: const Icon(Icons.restart_alt),
                    label: const Text('Restart options'),
                  ),
                OutlinedButton.icon(
                  onPressed: _menuBusy
                      ? null
                      : () => _showMenu(_CaveMenu.guide),
                  icon: const Icon(Icons.menu_book),
                  label: const Text('Stage guide'),
                ),
                if (preferences != null)
                  OutlinedButton.icon(
                    onPressed: _menuBusy ? null : () => _settings(preferences),
                    icon: const Icon(Icons.tune),
                    label: const Text('Settings'),
                  ),
                OutlinedButton.icon(
                  onPressed: _menuBusy
                      ? null
                      : () => _showMenu(_CaveMenu.leave),
                  icon: const Icon(Icons.arrow_back),
                  label: const Text('Return to journey'),
                ),
                if (!r.completed && r.ferryPhase == FerryPhase.cruise)
                  OutlinedButton(
                    onPressed: _menuBusy ? null : controller.skip,
                    child: const Text('Skip to dock'),
                  ),
                if (widget.diagnostics && !kReleaseMode) ...[
                  Material(
                    color: Colors.transparent,
                    child: SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Full cave lighting · test only'),
                      value: inspectionLighting,
                      onChanged: (v) => setState(() => inspectionLighting = v),
                    ),
                  ),
                  DropdownButton<int>(
                    hint: const Text('Inspect region · fresh run'),
                    isExpanded: true,
                    items: [
                      for (var i = 0; i < r.stage.sections.length; i++)
                        DropdownMenuItem(
                          value: i,
                          child: Text(
                            '${i + 1}. ${r.stage.sections[i].label}',
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                    ],
                    onChanged: _menuBusy
                        ? null
                        : (i) async {
                            if (i != null) {
                              _clear();
                              await controller.inspectSection(i);
                            }
                          },
                  ),
                  TextButton(
                    onPressed: _copyReport,
                    child: const Text('Copy test report'),
                  ),
                ],
                Text(
                  'Local map · ${r.stage.contentHash.substring(0, 12)}',
                  style: const TextStyle(fontSize: 11),
                ),
              ],
              if (page == _CaveMenu.restart) ...[
                Text(
                  r.snapshot() == null ? 'No checkpoint reached yet.' : 'Restore your position and mechanisms to the last checkpoint.',
                ),
                FilledButton.icon(
                  onPressed: _menuBusy || r.snapshot() == null
                      ? null
                      : () => _recover(entire: false),
                  icon: const Icon(Icons.flag_outlined),
                  label: const Text('Return to checkpoint'),
                ),
                const Text(
                  'Clears this run’s checkpoints and mechanisms. Completed stages stay saved.',
                ),
                OutlinedButton.icon(
                  style: LevelMenuPanel.warningStyle,
                  onPressed: _menuBusy ? null : () => _recover(entire: true),
                  icon: const Icon(Icons.restart_alt),
                  label: const Text('Restart entire level'),
                ),
              ],
              if (page == _CaveMenu.guide) ...[
                Text(
                  widget.stage.title,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                for (var i = 0; i < widget.stage.sections.length; i++)
                  LevelGuideStep(
                    number: i + 1,
                    text:
                        '${widget.stage.sections[i].label}: ${widget.stage.sections[i].hint}',
                  ),
                OutlinedButton(
                  onPressed: () => _showMenu(_CaveMenu.help),
                  child: const Text('Sensor help'),
                ),
              ],
              if (page == _CaveMenu.help) ...[
                const Text(
                  'Hold your normal playing grip. Keep quiet for the first three seconds in the cave, then make a short sound and pause. The lamp is brief; nearby guiding lights reach farther.',
                ),
                Text(controller.capture.status),
                if (!controller.capture.author) ...[
                  OutlinedButton(
                    onPressed: _menuBusy
                        ? null
                        : () => _permission(SensorFamily.microphone),
                    child: const Text('Microphone access'),
                  ),
                  OutlinedButton(
                    onPressed: _menuBusy
                        ? null
                        : () => _permission(SensorFamily.accelerometer),
                    child: const Text('Motion access'),
                  ),
                ],
              ],
              if (page == _CaveMenu.leave) ...[
                Text(
                  r.snapshot() == null
                      ? 'No checkpoint reached yet. Next time this stage starts from the beginning. Completed stages stay saved.'
                      : 'Continue later from your last checkpoint. Changes after that checkpoint will be rolled back.',
                ),
                FilledButton.icon(
                  onPressed: _menuBusy ? null : _confirmLeave,
                  icon: const Icon(Icons.save_outlined),
                  label: Text(
                    controller.saveError != null
                        ? 'Retry saving checkpoint'
                        : r.snapshot() != null
                        ? 'Save and leave'
                        : 'Leave level',
                  ),
                ),
                if (controller.saveError != null)
                  OutlinedButton(
                    style: LevelMenuPanel.warningStyle,
                    onPressed: _menuBusy
                        ? null
                        : () => setState(() => menu = _CaveMenu.unsaved),
                    child: const Text('Leave without saving'),
                  ),
              ],
              if (page == _CaveMenu.unsaved) ...[
                const Text(
                  'Only the last successfully saved checkpoint will be available after closing the app. Go back to retry saving and protect this run.',
                ),
                OutlinedButton(
                  style: LevelMenuPanel.warningStyle,
                  onPressed: _menuBusy
                      ? null
                      : () => _confirmLeave(withoutSaving: true),
                  child: const Text('Leave without saving'),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }

  Widget _authorControls() => Wrap(
    alignment: WrapAlignment.center,
    crossAxisAlignment: WrapCrossAlignment.center,
    children: [
      const Text('Tilt', style: TextStyle(color: Colors.white)),
      SizedBox(
        width: 140,
        child: Slider(
          value: authorTilt,
          min: -1,
          max: 1,
          onChanged: (v) => setState(() => authorTilt = v),
        ),
      ),
      TextButton(
        onPressed: () {
          sequence++;
          pulse = 1;
        },
        child: const Text('Sound pulse'),
      ),
      if (controller.run.section.document.entities.any(
        (e) => e.kind == ComponentKind.compassBridge,
      ))
        SizedBox(
          width: 140,
          child: Slider(
            value: authorHeading,
            min: 0,
            max: 1000,
            onChanged: (v) => setState(() => authorHeading = v),
          ),
        ),
      if (controller.run.section.document.entities.any(
        (e) => e.kind == ComponentKind.prismBridge,
      ))
        SizedBox(
          width: 140,
          child: Slider(
            value: authorRotation,
            min: -1000,
            max: 1000,
            onChanged: (v) => setState(() => authorRotation = v),
          ),
        ),
    ],
  );
  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    if (widget.diagnostics) {
      SchedulerBinding.instance.removeTimingsCallback(_timings);
    }
    ticker.dispose();
    paintTick.dispose();
    focus.dispose();
    controller.removeListener(_changed);
    unawaited(controller.close());
    super.dispose();
  }
}
