import 'dart:async';
import 'dart:ui' show ViewFocusEvent, ViewFocusState, FrameTiming;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../../levels/component_catalogue.dart';
import '../../preferences/preferences_page.dart';
import '../../preferences/preferences_scope.dart';
import '../../presentation/paper_palette.dart';
import '../input/keyboard_input_adapter.dart';
import '../input/player_input_aggregator.dart';
import '../input/touch_input_adapter.dart';
import '../input/world_input_frame.dart';
import '../level_hud.dart';
import '../level_menu.dart';
import '../run_completion.dart';
import '../sensor_gameplay_hint.dart';
import '../thumb_controls.dart';
import 'alpine_controller.dart';
import 'alpine_scene.dart';

enum _Menu { pause, restart, leave, unsaved, guide, help }

class AlpinePage extends StatefulWidget {
  const AlpinePage({
    super.key,
    required this.controller,
    this.diagnostics = false,
    this.title = 'Alpine Ascent',
    this.exitLabel = 'Leave level',
    this.completionDetails,
  });
  final AlpineController controller;
  final bool diagnostics;
  final String title, exitLabel;
  final Widget? completionDetails;
  @override
  State<AlpinePage> createState() => _AlpinePageState();
}

class _AlpinePageState extends State<AlpinePage>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  AlpineController get controller => widget.controller;
  final keyboard = KeyboardInputAdapter(), touch = TouchInputAdapter();
  final focus = FocusNode();
  final paintTick = ValueNotifier<int>(0);
  final climbPointers = <int, double>{};
  final climbKeys = <LogicalKeyboardKey>{};
  late final Ticker ticker;
  Duration? last;
  double accumulator = 0, authorTilt = 0, authorRotation = 0, climbToggle = 0;
  bool authorVoice = false, leaving = false, actionBusy = false;
  int pulse = 0, sequence = 0, lastUi = 0;
  int frameCount = 0, overBudget = 0;
  final buildMs = <double>[], rasterMs = <double>[];
  void _timings(List<FrameTiming> frames) {
    if (controller.run.paused || controller.busy) return;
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
    final sorted = [...values]..sort();
    return sorted[((sorted.length - 1) * .95).round()];
  }

  Future<void> _copyReport() async {
    final r = controller.run;
    final bytes =
        controller.assets?.images.values.fold<int>(
          0,
          (sum, image) => sum + image.width * image.height * 4,
        ) ??
        0;
    await Clipboard.setData(
      ClipboardData(
        text:
            'Alpine revision 5 | ${r.stage.contentHash}\n'
            'Build: ${kProfileMode
                ? "profile"
                : kReleaseMode
                ? "release"
                : "debug"}; input: ${controller.capture.author ? "AUTHOR" : "NATIVE"}\n'
            'Section: ${r.section.zone}; ticks: ${r.ticks}; deaths: ${r.deaths}\n'
            'Decoded source RGBA: ${(bytes / 1048576).toStringAsFixed(1)} MiB; landscape: ${((controller.landscape?.rgbaBytes ?? 0) / 1048576).toStringAsFixed(1)} MiB (not process RSS)\n'
            'Active-play frames: $frameCount; over 16.67ms: $overBudget; last ${buildMs.length} build p95=${_p95(buildMs).toStringAsFixed(2)}ms; raster p95=${_p95(rasterMs).toStringAsFixed(2)}ms\n'
            'Capture: ${controller.capture.status}; audio: ${controller.capture.audioDiagnostic ?? "none"}\n'
            'Device/OS, input feel and visual acceptance: MANUAL EVIDENCE REQUIRED',
      ),
    );
  }

  _Menu menu = _Menu.pause;
  double get climbIntent {
    if (climbPointers.isNotEmpty) return climbPointers.values.last;
    if (climbKeys.isEmpty) return climbToggle;
    final up = climbKeys.any(
      (k) => k == LogicalKeyboardKey.keyW || k == LogicalKeyboardKey.arrowUp,
    );
    final down = climbKeys.any(
      (k) => k == LogicalKeyboardKey.keyS || k == LogicalKeyboardKey.arrowDown,
    );
    return (down ? 1.0 : 0.0) - (up ? 1.0 : 0.0);
  }

  @override
  void initState() {
    super.initState();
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
    climbPointers.clear();
    climbKeys.clear();
    climbToggle = 0;
    authorVoice = false;
    pulse = 0;
    authorTilt = authorRotation = 0;
    accumulator = 0;
    controller.run.world.clearInput();
  }

  void _tick(Duration now) {
    final dt = last == null ? 0.0 : (now - last!).inMicroseconds / 1e6;
    last = now;
    final run = controller.run;
    if (run.paused || controller.busy) {
      accumulator = 0;
      return;
    }
    accumulator += dt.clamp(0, .1);
    while (accumulator >= 1 / 120 && !run.paused && !controller.busy) {
      final revision = run.revision;
      final key = keyboard.takeFrame();
      controller.step(
        PlayerInputAggregator.merge([key, touch.takeFrame()]),
        climbIntent: climbIntent,
        movementMode:
            climbKeys.isNotEmpty || key.horizontal != 0 || key.jumpHeld
            ? MovementInputMode.keyboard
            : controller.preferences.tapToHold
            ? MovementInputMode.tapHold
            : MovementInputMode.touch,
        authorInput: controller.capture.author
            ? WorldInputFrame({
                for (final value in [
                  (ChannelSource.tiltX, (authorTilt * 1000).round()),
                  (ChannelSource.relativeRotation, authorRotation.round()),
                  (ChannelSource.audioLevel, authorVoice ? 700 : 0),
                ])
                  value.$1: WorldSample(
                    value: value.$2,
                    tick: run.ticks + 1,
                    origin: WorldInputOrigin.equivalent,
                  ),
                ChannelSource.audioPulse: WorldSample(
                  value: pulse,
                  sequence: sequence,
                  tick: run.ticks + 1,
                  origin: WorldInputOrigin.equivalent,
                ),
              })
            : null,
      );
      pulse = 0;
      accumulator -= 1 / 120;
      if (run.revision != revision) {
        _clear();
        break;
      }
    }
    paintTick.value++;
    if (mounted && now.inMilliseconds - lastUi >= 100) {
      lastUi = now.inMilliseconds;
      setState(() {});
    }
  }

  Future<void> _pause([_Menu next = _Menu.pause]) async {
    _clear();
    menu = next;
    await controller.pause();
  }

  Future<void> _resume() async {
    _clear();
    menu = _Menu.pause;
    await controller.resume();
    focus.requestFocus();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) unawaited(_pause());
  }

  @override
  void didChangeViewFocus(ViewFocusEvent event) {
    if (event.state == ViewFocusState.unfocused) unawaited(_pause());
  }

  void _toggle(String name) {
    final active = name == 'LEFT'
        ? touch.leftHeld
        : name == 'RIGHT'
        ? touch.rightHeld
        : touch.jumpHeld;
    final id = name == 'LEFT'
        ? -101
        : name == 'RIGHT'
        ? -102
        : -103;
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
    _changed();
  }

  Future<void> _recover(bool entire) async {
    _clear();
    actionBusy = true;
    _changed();
    if (entire) {
      await controller.restart();
    } else {
      await controller.returnToRest();
    }
    actionBusy = false;
    menu = _Menu.pause;
    _changed();
  }

  Future<void> _leave({bool withoutSaving = false}) async {
    actionBusy = true;
    _changed();
    if (!withoutSaving) await controller.persist();
    actionBusy = false;
    if (!mounted) return;
    if (controller.saveError != null && !withoutSaving) {
      _changed();
      return;
    }
    leaving = true;
    setState(() {});
    if (Navigator.canPop(context)) {
      Navigator.pop(context);
    } else {
      menu = _Menu.pause;
      leaving = false;
      setState(() {});
    }
  }

  String get instruction {
    final r = controller.run, alpine = r.world.alpine;
    if (r.cinematic) {
      return r.section.zone == 'camp'
          ? 'A little warmth before the climb.'
          : 'Let the morning arrive.';
    }
    if (controller.preparingSound) {
      return controller.capture.soundPreparationHint ??
          'Stay quiet while sound calibrates.';
    }
    if (alpine?.climbing == true) {
      return alpine!.anchorId == null
          ? 'Up / Down to climb. A short sound beside a piton secures your rope.'
          : 'Rope secured. Hold Left / Right + Jump to cross to the next peak; Up grips the wall.';
    }
    if (alpine?.ropeTaut == true) {
      return 'The rope caught you. Hold Up to regain the wall.';
    }
    if (alpine?.storm != null) {
      return alpine!.resisting
          ? 'Keep walking uphill. Your voice resists the wind; brief breathing pauses are safe.'
          : 'On this snow slope, keep your voice steady to resist sliding downhill.';
    }
    if (r.world.nearbyStations.isNotEmpty) {
      final bridge = r.world.mechanisms!.view(r.world.nearbyStations.first);
      if (bridge.active) {
        return bridge.entity.kind == ComponentKind.prismBridge
            ? 'The rock bridge is formed. Cross when ready.'
            : 'The timber bridge is locked. Cross when ready.';
      }
      return bridge.entity.kind == ComponentKind.foldingBridge
          ? 'Hold neutral briefly, then tilt right to unfold the bridge.'
          : 'Rotate like a steering wheel. Align the beam and hold.';
    }
    return r.section.hint;
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    final key = event.logicalKey, down = event is! KeyUpEvent;
    if (event is KeyDownEvent && key == LogicalKeyboardKey.escape) {
      if (controller.run.paused && menu != _Menu.pause) {
        setState(() => menu = _Menu.pause);
      } else if (controller.run.paused) {
        unawaited(_resume());
      } else {
        unawaited(_pause());
      }
      return KeyEventResult.handled;
    }
    if (controller.run.paused) return KeyEventResult.ignored;
    if ({
      LogicalKeyboardKey.arrowUp,
      LogicalKeyboardKey.arrowDown,
      LogicalKeyboardKey.keyW,
      LogicalKeyboardKey.keyS,
    }.contains(key)) {
      if (down) {
        climbKeys.add(key);
      } else {
        climbKeys.remove(key);
      }
      return KeyEventResult.handled;
    }
    if (controller.capture.author && key == LogicalKeyboardKey.keyV) {
      authorVoice = down;
      if (event is KeyDownEvent) {
        pulse = 1;
        sequence++;
      }
      return KeyEventResult.handled;
    }
    if ({
      LogicalKeyboardKey.arrowLeft,
      LogicalKeyboardKey.arrowRight,
      LogicalKeyboardKey.keyA,
      LogicalKeyboardKey.keyD,
      LogicalKeyboardKey.space,
    }.contains(key)) {
      keyboard.handleKey(key, isDown: down);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    final preferences = PreferencesScope.maybeOf(context);
    if (preferences != null) controller.preferences = preferences.value;
    final p = controller.preferences, r = controller.run;
    return PopScope(
      canPop: leaving,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) unawaited(_pause(_Menu.leave));
      },
      child: Scaffold(
        backgroundColor: PaperPalette.mist,
        body: Focus(
          focusNode: focus,
          autofocus: true,
          onKeyEvent: _key,
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (controller.artReady && controller.assets != null)
                RepaintBoundary(
                  child: CustomPaint(
                    painter: AlpineScene(
                      assets: controller.assets!,
                      landscape: controller.landscape,
                      world: r.world,
                      run: r,
                      reducedMotion: p.reducedMotion,
                      devicePixelRatio: MediaQuery.devicePixelRatioOf(context),
                      repaint: paintTick,
                    ),
                  ),
                ),
              if (!controller.artReady)
                const Center(child: CircularProgressIndicator()),
              SafeArea(
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    Positioned(
                      top: 8,
                      left: 12,
                      right: 12,
                      child: LevelHud(
                        title: '${widget.title} · ${r.section.label}',
                        attempts: r.attempts,
                        paused: r.paused,
                        textColor: PaperPalette.paper,
                        onExit: () => _pause(_Menu.leave),
                        onRestart: () => _pause(_Menu.restart),
                        onTogglePause: controller.busy || r.completed
                            ? null
                            : r.paused
                            ? _resume
                            : _pause,
                      ),
                    ),
                    if (!r.paused)
                      Positioned(
                        top: 54,
                        right: 12,
                        left: 12,
                        child: Align(
                          alignment: Alignment.topRight,
                          child: SensorGameplayHint(
                            text: instruction,
                            icon: r.section.scenic
                                ? Icons.landscape_outlined
                                : Icons.mic_none,
                            onTap: () => _pause(_Menu.help),
                          ),
                        ),
                      ),
                    if (!r.paused && !r.cinematic)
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
                    if (!r.paused &&
                        !r.cinematic &&
                        r.section.document.entities.any(
                          (e) => e.kind == ComponentKind.climbWall,
                        ))
                      Positioned(
                        bottom: p.controlHeight + p.controlLift + 18,
                        left: p.mirrorControls ? null : 16,
                        right: p.mirrorControls ? 16 : null,
                        child: Row(
                          children: [
                            _climbButton(-1, p.tapToHold),
                            const SizedBox(width: 8),
                            _climbButton(1, p.tapToHold),
                          ],
                        ),
                      ),
                    if (!r.paused &&
                        controller.capture.author &&
                        !r.section.scenic)
                      Positioned(
                        left: 16,
                        width: 240,
                        top: 80,
                        child: _authorControls(),
                      ),
                    if (r.paused || controller.busy) _panel(),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _climbButton(double value, bool tapToHold) => Listener(
    onPointerDown: tapToHold
        ? null
        : (e) {
            climbPointers[e.pointer] = value;
            _changed();
          },
    onPointerUp: (e) {
      climbPointers.remove(e.pointer);
      _changed();
    },
    onPointerCancel: (e) {
      climbPointers.remove(e.pointer);
      _changed();
    },
    child: TouchActionButton(
      label: value < 0 ? 'CLIMB UP' : 'CLIMB DOWN',
      icon: value < 0
          ? Icons.keyboard_double_arrow_up
          : Icons.keyboard_double_arrow_down,
      held: climbIntent == value,
      size: 64,
      tapToHold: tapToHold,
      onToggle: () =>
          setState(() => climbToggle = climbToggle == value ? 0 : value),
    ),
  );
  Widget _authorControls() => Material(
    color: PaperPalette.paper.withValues(alpha: .85),
    borderRadius: BorderRadius.circular(12),
    child: Wrap(
      alignment: WrapAlignment.center,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        if (controller.tilt) ...[
          const Text('Tilt'),
          SizedBox(
            width: 110,
            child: Slider(
              value: authorTilt,
              min: -1,
              max: 1,
              onChanged: (v) => setState(() => authorTilt = v),
            ),
          ),
        ],
        if (controller.rotation) ...[
          const Text('Mirror'),
          SizedBox(
            width: 110,
            child: Slider(
              value: authorRotation,
              min: -1000,
              max: 1000,
              onChanged: (v) => setState(() => authorRotation = v),
            ),
          ),
        ],
        if (controller.microphone) ...[
          TextButton(
            onPressed: () {
              pulse = 1;
              sequence++;
              focus.requestFocus();
            },
            child: const Text('Short sound'),
          ),
          FilterChip(
            label: const Text('Sustain voice · V'),
            selected: authorVoice,
            onSelected: (v) => setState(() => authorVoice = v),
          ),
        ],
      ],
    ),
  );
  Widget _panel() {
    final r = controller.run,
        busy = actionBusy || controller.busy || controller.saving;
    final prefs = PreferencesScope.maybeOf(context);
    final title = switch (menu) {
      _Menu.pause => r.completed ? 'First light' : 'Take a breath',
      _Menu.restart => 'Restart options',
      _Menu.leave => 'Leave this level?',
      _Menu.unsaved => 'Leave without saving?',
      _Menu.guide => 'Stage guide',
      _Menu.help => 'Sensor help',
    };
    return BlockSemantics(
      child: Stack(
        children: [
          const ModalBarrier(
            dismissible: false,
            color: LevelMenuPanel.barrierColor,
          ),
          LevelMenuPanel(
            page: menu,
            title: title,
            footer: menu == _Menu.pause
                ? null
                : OutlinedButton.icon(
                    onPressed: busy
                        ? null
                        : () => setState(() => menu = _Menu.pause),
                    icon: const Icon(Icons.arrow_back),
                    label: const Text('Back to pause'),
                  ),
            children: [
              if (controller.resumeNotice case final notice?) Text(notice),
              if (controller.error case final text?)
                Text(text, style: const TextStyle(color: PaperPalette.danger)),
              if (controller.saveError case final text?)
                Text(text, style: const TextStyle(color: PaperPalette.danger)),
              if (menu == _Menu.pause) ...[
                if (r.completed && widget.completionDetails != null)
                  widget.completionDetails!,
                Text(
                  r.completed
                      ? '${r.attempts} attempts · ${r.elapsedSeconds.toStringAsFixed(1)} seconds'
                      : 'Your place is waiting.',
                ),
                FilledButton(
                  onPressed: busy || controller.assets == null
                      ? null
                      : r.completed
                      ? () => _recover(true)
                      : _resume,
                  child: Text(r.completed ? 'Play again' : 'Continue'),
                ),
                OutlinedButton.icon(
                  onPressed: busy
                      ? null
                      : () => setState(() => menu = _Menu.restart),
                  icon: const Icon(Icons.restart_alt),
                  label: const Text('Restart options'),
                ),
                OutlinedButton.icon(
                  onPressed: busy
                      ? null
                      : () => setState(() => menu = _Menu.guide),
                  icon: const Icon(Icons.menu_book),
                  label: const Text('Stage guide'),
                ),
                if (prefs != null)
                  OutlinedButton.icon(
                    onPressed: busy
                        ? null
                        : () async {
                            await Navigator.push<void>(
                              context,
                              MaterialPageRoute(
                                builder: (_) =>
                                    PreferencesPage(controller: prefs),
                              ),
                            );
                            _changed();
                          },
                    icon: const Icon(Icons.tune),
                    label: const Text('Settings'),
                  ),
                OutlinedButton.icon(
                  onPressed: busy
                      ? null
                      : () => setState(() => menu = _Menu.leave),
                  icon: const Icon(Icons.arrow_back),
                  label: Text(widget.exitLabel),
                ),
                if (r.cinematic && r.sceneSeconds >= 3)
                  OutlinedButton(
                    onPressed: busy ? null : controller.skip,
                    child: const Text('Skip scene'),
                  ),
                if (widget.diagnostics && !kReleaseMode)
                  OutlinedButton.icon(
                    onPressed: _copyReport,
                    icon: const Icon(Icons.copy),
                    label: const Text('Copy diagnostic report'),
                  ),
                if (widget.diagnostics && !kReleaseMode)
                  DropdownButton<int>(
                    isExpanded: true,
                    hint: const Text('Inspect region · fresh run'),
                    items: [
                      for (var i = 0; i < r.stage.sections.length; i++)
                        DropdownMenuItem(
                          value: i,
                          child: Text('${i + 1}. ${r.stage.sections[i].label}'),
                        ),
                    ],
                    onChanged: busy
                        ? null
                        : (i) {
                            if (i != null) {
                              _clear();
                              unawaited(controller.inspectSection(i));
                            }
                          },
                  ),
              ],
              if (menu == _Menu.restart) ...[
                const Text(
                  'Restore the last safe checkpoint, or start the complete ascent again.',
                ),
                FilledButton(
                  onPressed: busy || !r.hasRest ? null : () => _recover(false),
                  child: const Text('Return to checkpoint'),
                ),
                OutlinedButton(
                  style: LevelMenuPanel.warningStyle,
                  onPressed: busy ? null : () => _recover(true),
                  child: const Text('Restart entire level'),
                ),
              ],
              if (menu == _Menu.guide) ...[
                for (var i = 0; i < r.stage.sections.length; i++)
                  LevelGuideStep(
                    number: i + 1,
                    text:
                        '${r.stage.sections[i].label}: ${r.stage.sections[i].hint}',
                  ),
                OutlinedButton(
                  onPressed: () => setState(() => menu = _Menu.help),
                  child: const Text('Sensor help'),
                ),
              ],
              if (menu == _Menu.help) ...[
                const Text(
                  'Keep quiet during microphone calibration. Short sounds light the torch and set a nearby piton. On the exposed snow slope, maintain a comfortable voice; brief pauses let you breathe. Wind resistance ends when jumping or climbing. Up/Down climbs walls, while sound never moves you. Jump releases the wall.',
                ),
                Text(controller.capture.status),
                if (controller.capture.author)
                  const Text(
                    'Keyboard: A/D or Left/Right, Space to jump, W/S or Up/Down to climb, V for voice. Browser controls are equivalent input, not hardware evidence.',
                  ),
                if (!controller.capture.author)
                  for (final family in [
                    SensorFamily.microphone,
                    SensorFamily.accelerometer,
                  ])
                    OutlinedButton(
                      onPressed: busy
                          ? null
                          : () => controller.capture.permission(family),
                      child: Text(
                        family == SensorFamily.microphone
                            ? 'Microphone access'
                            : 'Motion access',
                      ),
                    ),
              ],
              if (menu == _Menu.leave) ...[
                Text(
                  r.hasRest
                      ? 'Continue later from the last safe checkpoint. Later changes will be rolled back.'
                      : 'No checkpoint reached yet. Next time this stage starts from the beginning.',
                ),
                FilledButton(
                  onPressed: busy ? null : _leave,
                  child: Text(
                    controller.saveError != null
                        ? 'Retry saving checkpoint'
                        : 'Leave level',
                  ),
                ),
                if (controller.saveError != null)
                  OutlinedButton(
                    onPressed: busy
                        ? null
                        : () => setState(() => menu = _Menu.unsaved),
                    child: const Text('Leave without saving'),
                  ),
              ],
              if (menu == _Menu.unsaved) ...[
                const Text(
                  'Only the last successfully saved checkpoint will remain.',
                ),
                OutlinedButton(
                  style: LevelMenuPanel.warningStyle,
                  onPressed: busy ? null : () => _leave(withoutSaving: true),
                  child: const Text('Leave without saving'),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    if (widget.diagnostics) {
      SchedulerBinding.instance.removeTimingsCallback(_timings);
    }
    ticker.dispose();
    WidgetsBinding.instance.removeObserver(this);
    controller.removeListener(_changed);
    unawaited(controller.close(save: !leaving));
    focus.dispose();
    paintTick.dispose();
    super.dispose();
  }
}
