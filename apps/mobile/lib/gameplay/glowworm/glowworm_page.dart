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
import '../world/level_checkpoint.dart';
import 'glowworm_controller.dart';
import 'sectioned_run.dart';
import 'gouache_scene.dart';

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
  bool leaving = false;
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
        break;
      }
    }
    if (mounted) setState(() {});
  }

  Future<void> _pause() async {
    _clear();
    await controller.pause();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) unawaited(_pause());
  }

  @override
  void didChangeViewFocus(ViewFocusEvent event) {
    if (event.state == ViewFocusState.unfocused) unawaited(_pause());
  }

  Future<void> _leave() async {
    await _pause();
    if (!mounted) return;
    if (controller.saveError != null) {
      final leave = await showDialog<bool>(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('Progress is not saved'),
          content: Text(controller.saveError!),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(c, false),
              child: const Text('Stay and retry'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(c, true),
              child: const Text('Leave without saving'),
            ),
          ],
        ),
      );
      if (leave != true || !mounted) return;
    }
    setState(() => leaving = true);
    Navigator.pop(context);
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

  @override
  Widget build(BuildContext context) {
    final preferences = PreferencesScope.maybeOf(context);
    if (preferences != null) controller.preferences = preferences.value;
    final p = controller.preferences, r = controller.run;
    return PopScope(
      canPop: leaving,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) unawaited(_leave());
      },
      child: Scaffold(
        backgroundColor: const Color(0xff101b2d),
        body: SafeArea(
          child: Focus(
            focusNode: focus,
            autofocus: true,
            onKeyEvent: (node, event) {
              if (event.logicalKey == LogicalKeyboardKey.escape &&
                  event is KeyDownEvent) {
                unawaited(_pause());
                return KeyEventResult.handled;
              }
              if (!{
                LogicalKeyboardKey.arrowLeft,
                LogicalKeyboardKey.arrowRight,
                LogicalKeyboardKey.keyA,
                LogicalKeyboardKey.keyD,
                LogicalKeyboardKey.space,
                LogicalKeyboardKey.arrowUp,
                LogicalKeyboardKey.keyW,
              }.contains(event.logicalKey)) {
                return KeyEventResult.ignored;
              }
              keyboard.handleKey(
                event.logicalKey,
                isDown: event is! KeyUpEvent,
              );
              return KeyEventResult.handled;
            },
            child: Column(
              children: [
                Container(
                  color: const Color(0xff101b2d),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 4,
                  ),
                  child: Row(
                    children: [
                      IconButton(
                        tooltip: 'Pause',
                        onPressed: _pause,
                        icon: const Icon(Icons.pause, color: Colors.white),
                      ),
                      Expanded(
                        child: Text(
                          '5-1 · ${r.section.label}${inspectionLighting ? " · FULL LIGHT TEST" : ""}',
                          style: const TextStyle(color: Color(0xffeee7d7)),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      if (r.section.zone != 'pasture' && !r.section.ferry)
                        Text(
                          'Lamp ${r.world.cavern!.lampSeconds.ceil()}s',
                          style: const TextStyle(color: Color(0xfff1d9ab)),
                        ),
                      const SizedBox(width: 12),
                      Text(
                        'Rest ${r.restNumber}/6',
                        style: const TextStyle(color: Colors.white70),
                      ),
                    ],
                  ),
                ),
                if (controller.saveError != null && !r.paused)
                  MaterialBanner(
                    content: Text(controller.saveError!),
                    actions: [
                      TextButton(
                        onPressed: controller.persist,
                        child: const Text('Retry save'),
                      ),
                    ],
                  ),
                Expanded(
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
                              time: r.elapsedSeconds,
                            ),
                          ),
                        ),
                      if (controller.assets == null)
                        const Center(child: CircularProgressIndicator()),
                      if (r.paused || controller.busy) _menu(preferences),
                    ],
                  ),
                ),
                if (!r.paused && r.ferryPhase == FerryPhase.shore)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 4),
                    child: Text(
                      'Walk right off the ferry and onto the shore.',
                      style: TextStyle(color: Color(0xffeee7d7)),
                    ),
                  ),
                if (!r.paused && !r.cinematic && r.world.ticks < 120 * 8)
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: Text(
                      r.section.hint,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Color(0xffeee7d7),
                        fontSize: 12,
                      ),
                    ),
                  ),
                if (!r.paused && !r.cinematic)
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: Text(
                      controller.capture.author
                          ? 'Author controls · session-only save · not hardware evidence'
                          : controller.capture.status,
                      style: const TextStyle(
                        color: Colors.white70,
                        fontSize: 11,
                      ),
                      maxLines: 2,
                    ),
                  ),
                if (!r.paused &&
                    (!r.cinematic || r.ferryPhase == FerryPhase.shore))
                  SizedBox(
                    height: p.controlHeight + p.controlLift,
                    child: Padding(
                      padding: EdgeInsets.fromLTRB(
                        12 + p.controlInset.toDouble(),
                        0,
                        12 + p.controlInset.toDouble(),
                        8 + p.controlLift.toDouble(),
                      ),
                      child: ThumbControls(
                        input: touch,
                        onChanged: _changed,
                        onToggle: _toggle,
                        tapToHold: p.tapToHold,
                        mirrored: p.mirrorControls,
                      ),
                    ),
                  ),
                if (controller.capture.author && !r.paused && !r.cinematic)
                  _authorControls(),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _menu(PreferencesController? preferences) {
    final r = controller.run;
    return ColoredBox(
      color: Colors.black54,
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 570),
          child: Card(
            color: const Color(0xffeee7d7),
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    r.completed
                        ? 'The cave remembers your light'
                        : r.section.label,
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    r.completed ? 'Glowworm Cavern complete.' : r.section.hint,
                  ),
                  if (!r.completed && r.section.zone != 'pasture')
                    const Padding(
                      padding: EdgeInsets.only(top: 8),
                      child: Text(
                        'Make a short sound, then pause. Keep quiet for the first 3 seconds of microphone calibration. Water and silk can be dangerous; rest lanterns are safe.',
                      ),
                    ),
                  if (controller.error case final error?)
                    Text(error, style: const TextStyle(color: Colors.red)),
                  if (controller.saveError case final error?)
                    Text(error, style: const TextStyle(color: Colors.red)),
                  const SizedBox(height: 10),
                  if (widget.diagnostics && !kReleaseMode)
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Full cave lighting · test only'),
                      value: inspectionLighting,
                      onChanged: (value) =>
                          setState(() => inspectionLighting = value),
                    ),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      if (!r.completed)
                        FilledButton(
                          onPressed:
                              controller.busy || controller.assets == null
                              ? null
                              : () {
                                  _clear();
                                  unawaited(controller.resume());
                                  focus.requestFocus();
                                },
                          child: Text(
                            controller.busy ? 'Preparing…' : 'Continue',
                          ),
                        ),
                      TextButton(
                        onPressed: _leave,
                        child: const Text('Return to journey'),
                      ),
                      if (controller.saveError != null)
                        TextButton(
                          onPressed: controller.persist,
                          child: const Text('Retry save'),
                        ),
                      if (!r.completed && r.snapshot() != null)
                        TextButton(
                          onPressed: () {
                            _clear();
                            unawaited(controller.returnToRest());
                          },
                          child: const Text('Return to last rest'),
                        ),
                      if (!r.completed && r.onBoat && r.npcAboard)
                        TextButton(
                          onPressed: () {
                            _clear();
                            unawaited(controller.skip());
                          },
                          child: const Text('Skip to dock'),
                        ),
                      TextButton(
                        onPressed: controller.restart,
                        child: const Text('Restart stage'),
                      ),
                      if (widget.diagnostics && !kReleaseMode)
                        DropdownButton<int>(
                          hint: const Text('Test section · fresh run'),
                          items: [
                            for (var i = 0; i < r.stage.sections.length; i++)
                              DropdownMenuItem(
                                value: i,
                                child: Text(
                                  '${i + 1}. ${r.stage.sections[i].label}',
                                ),
                              ),
                          ],
                          onChanged: controller.busy
                              ? null
                              : (index) async {
                                  if (index == null) return;
                                  _clear();
                                  await controller.inspectSection(index);
                                },
                        ),
                      if (widget.diagnostics)
                        TextButton(
                          onPressed: _copyReport,
                          child: const Text('Copy test report'),
                        ),
                      if (preferences != null)
                        TextButton(
                          onPressed: () async {
                            await _pause();
                            if (!mounted) return;
                            await Navigator.push(
                              context,
                              MaterialPageRoute<void>(
                                builder: (_) =>
                                    PreferencesPage(controller: preferences),
                              ),
                            );
                            if (mounted) setState(() {});
                          },
                          child: const Text('Settings'),
                        ),
                      if (!controller.capture.author && !r.completed)
                        TextButton(
                          onPressed: () => _permission(SensorFamily.microphone),
                          child: const Text('Microphone access'),
                        ),
                      if (!controller.capture.author && !r.completed)
                        TextButton(
                          onPressed: () =>
                              _permission(SensorFamily.accelerometer),
                          child: const Text('Motion access'),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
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
    focus.dispose();
    controller.removeListener(_changed);
    unawaited(controller.close());
    super.dispose();
  }
}
