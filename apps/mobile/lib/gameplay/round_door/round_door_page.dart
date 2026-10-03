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
import '../scene_readability.dart';
import '../death_notice.dart';
import '../level_menu.dart';
import '../run_completion.dart';
import '../sensor_gameplay_hint.dart';
import '../thumb_controls.dart';
import 'round_door_controller.dart';
import 'round_door_scene.dart';

enum _Menu { pause, restart, leave, unsaved, guide, help }

class RoundDoorPage extends StatefulWidget {
  const RoundDoorPage({
    super.key,
    required this.controller,
    this.diagnostics = false,
    this.title = 'Beyond the Round Door',
    this.exitLabel = 'Leave level',
    this.completionDetails,
  });
  final RoundDoorController controller;
  final bool diagnostics;
  final String title, exitLabel;
  final Widget? completionDetails;
  @override
  State<RoundDoorPage> createState() => _RoundDoorPageState();
}

class _RoundDoorPageState extends State<RoundDoorPage>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  RoundDoorController get c => widget.controller;
  final keyboard = KeyboardInputAdapter(),
      touch = TouchInputAdapter(),
      focus = FocusNode();
  final paintTick = ValueNotifier(0);
  late final Ticker ticker;
  Duration? last;
  double accumulator = 0, authorTilt = 0, authorRotation = 0;
  int lastUi = 0, frameCount = 0, overBudget = 0;
  final buildMs = <double>[], rasterMs = <double>[];
  void _timings(List<FrameTiming> frames) {
    if (c.run.paused || c.busy) return;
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

  String get _frameReport =>
      'Build: ${kProfileMode ? "profile" : "debug"}; active frames $frameCount; over 16.67 ms $overBudget; last ${buildMs.length} build p95 ${_p95(buildMs).toStringAsFixed(2)} ms; raster p95 ${_p95(rasterMs).toStringAsFixed(2)} ms. Web/debug timings are not device acceptance.';
  bool leaving = false, actionBusy = false;
  _Menu menu = _Menu.pause;
  @override
  void initState() {
    super.initState();
    c.addListener(_changed);
    if (widget.diagnostics) {
      SchedulerBinding.instance.addTimingsCallback(_timings);
    }
    WidgetsBinding.instance.addObserver(this);
    unawaited(c.initialize());
    ticker = createTicker(_tick)..start();
  }

  void _changed() {
    if (mounted) setState(() {});
  }

  void _clear() {
    keyboard.clear();
    touch.clear();
    authorTilt = authorRotation = accumulator = 0;
    c.run.world.clearInput();
  }

  void _tick(Duration now) {
    final dt = last == null ? 0.0 : (now - last!).inMicroseconds / 1e6;
    last = now;
    if (c.run.paused || c.busy) {
      accumulator = 0;
      return;
    }
    accumulator += dt.clamp(0, .1);
    while (accumulator >= 1 / 120 && !c.run.paused && !c.busy) {
      final revision = c.run.revision, key = keyboard.takeFrame();
      c.step(
        PlayerInputAggregator.merge([key, touch.takeFrame()]),
        movementMode: key.horizontal != 0 || key.jumpHeld
            ? MovementInputMode.keyboard
            : c.preferences.tapToHold
            ? MovementInputMode.tapHold
            : MovementInputMode.touch,
        authorInput: c.capture.author
            ? WorldInputFrame({
                ChannelSource.tiltX: WorldSample(
                  value: (authorTilt * 1000).round(),
                  tick: c.run.ticks + 1,
                  origin: WorldInputOrigin.equivalent,
                ),
                ChannelSource.tiltY: WorldSample(
                  value: (authorTilt * 1000).round(),
                  tick: c.run.ticks + 1,
                  origin: WorldInputOrigin.equivalent,
                ),
                ChannelSource.relativeRotation: WorldSample(
                  value: authorRotation.round(),
                  tick: c.run.ticks + 1,
                  origin: WorldInputOrigin.equivalent,
                ),
              })
            : null,
      );
      accumulator -= 1 / 120;
      if (revision != c.run.revision) {
        _clear();
        break;
      }
    }
    paintTick.value++;
    if (now.inMilliseconds - lastUi >= 100) {
      lastUi = now.inMilliseconds;
      _changed();
    }
  }

  Future<void> _pause([_Menu next = _Menu.pause]) async {
    _clear();
    menu = next;
    await c.pause();
  }

  Future<void> _resume() async {
    _clear();
    menu = _Menu.pause;
    await c.resume();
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

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    final key = event.logicalKey;
    if (event is KeyDownEvent && key == LogicalKeyboardKey.escape) {
      if (c.run.paused && menu != _Menu.pause) {
        setState(() => menu = _Menu.pause);
      } else if (c.run.paused) {
        unawaited(_resume());
      } else {
        unawaited(_pause());
      }
      return KeyEventResult.handled;
    }
    if (event is KeyDownEvent && key == LogicalKeyboardKey.keyR) {
      unawaited(_pause(_Menu.restart));
      return KeyEventResult.handled;
    }
    if (c.run.paused) return KeyEventResult.ignored;
    if ({
      LogicalKeyboardKey.arrowLeft,
      LogicalKeyboardKey.arrowRight,
      LogicalKeyboardKey.keyA,
      LogicalKeyboardKey.keyD,
      LogicalKeyboardKey.space,
    }.contains(key)) {
      keyboard.handleKey(key, isDown: event is! KeyUpEvent);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  Future<void> _recover(bool entire) async {
    _clear();
    actionBusy = true;
    _changed();
    if (entire) {
      await c.restart();
    } else {
      await c.returnToRest();
    }
    actionBusy = false;
    menu = _Menu.pause;
    _changed();
  }

  Future<void> _leave({bool withoutSaving = false}) async {
    actionBusy = true;
    _changed();
    await c.pause(save: !withoutSaving);
    if (!mounted) return;
    if (!withoutSaving && c.saveError != null) {
      actionBusy = false;
      _changed();
      return;
    }
    leaving = true;
    _changed();
    if (Navigator.canPop(context)) {
      Navigator.pop(context);
    } else {
      leaving = false;
      actionBusy = false;
      menu = _Menu.pause;
      _changed();
    }
  }

  String get _detailedInstruction {
    if (c.preparingSound) return c.capture.soundPreparationHint!;
    if (c.run.cinematic) return RoundDoorScene.caption(c.run);
    if (c.run.glide.active) {
      return c.run.glide.inThermal
          ? 'Hold Jump: the warm ash lifts your cloak.'
          : 'Hold Jump to glide. Release to descend.';
    }
    if (c.run.rescue case final rescue?) {
      if (rescue.closing) return 'The bridge is rising. Everyone is clear.';
      if (!rescue.closed && rescue.atFarControl(c.run.world)) {
        return rescue.allFar(c.run.world)
            ? (rescue.reverseReady
                  ? 'Ready · tilt left and hold to raise the bridge.'
                  : 'Hold the phone level · preparing the far-bank crank.')
            : 'Wait for both friends to reach this bank.';
      }
      if (rescue.nearbyEcho(c.run.world) != null) {
        return c.capture.soundPreparationHint ??
            'Clap once near the glowing stone. The echo calls from the far bank.';
      }
    }
    if (c.verticalTilt) {
      return 'Hold neutral, then tilt forward to raise the water. Tilt back to lower it.';
    }
    if (c.tilt) {
      return 'Hold neutral briefly, then tilt right to unfold the bridge.';
    }
    if (c.rotation) {
      return 'Rotate like a steering wheel. Align the beam and hold.';
    }
    if (c.run.sceneDone && c.run.section.zone == 'threshold') {
      return 'The cloak is yours. Climb the steps and enter the glowing round door.';
    }
    if (c.run.sceneDone && c.run.section.zone == 'companions') {
      return 'The companions are safely across. Follow the passage to the right.';
    }
    if (c.run.sceneDone && c.run.section.zone == 'feast') {
      return 'The brush is yours. Walk into the glowing round door to finish.';
    }
    return c.run.section.hint;
  }

  String get instruction => conciseGameplayText(_detailedInstruction);

  IconData get _instructionIcon {
    if (c.preparingSound) return Icons.mic_none;
    if (c.run.cinematic) return Icons.chat_bubble_outline;
    if (c.run.glide.active) return Icons.arrow_upward;
    final rescue = c.run.rescue;
    if (rescue != null && !rescue.closed && rescue.atFarControl(c.run.world)) {
      return Icons.screen_rotation;
    }
    if (rescue?.nearbyEcho(c.run.world) != null) return Icons.mic_none;
    if (c.stationKind case final kind?) return mechanismHintIcon(kind);
    return Icons.hiking;
  }

  @override
  Widget build(BuildContext context) {
    final prefs = PreferencesScope.maybeOf(context);
    if (prefs != null) c.preferences = prefs.value;
    final p = c.preferences, r = c.run;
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
              if (c.artReady)
                RepaintBoundary(
                  child: CustomPaint(
                    painter: RoundDoorScene(
                      assets: c.assets!,
                      run: r,
                      reducedMotion:
                          p.reducedMotion ||
                          MediaQuery.disableAnimationsOf(context),
                      repaint: paintTick,
                    ),
                  ),
                ),
              if (!c.artReady) const Center(child: CircularProgressIndicator()),
              SafeArea(
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    if (!r.paused && !r.cinematic)
                      Positioned(
                        left: 0,
                        right: 0,
                        top: 96,
                        bottom: 0,
                        child: ThumbControls(
                          input: touch,
                          onChanged: _changed,
                          onToggle: _toggle,
                          tapToHold: p.tapToHold,
                          mirrored: p.mirrorControls,
                          preferences: p,
                        ),
                      ),

                    Positioned.fill(
                      child: DeathNotice(
                        deaths: r.deaths,
                        active: !r.paused,
                        color: sceneTextColor(r.section.zone),
                      ),
                    ),
                    Positioned(
                      top: 8,
                      left: 12,
                      right: 12,
                      child: LevelHud(
                        title: chapterSceneTitle('5-4', r.section.zone),
                        attempts: r.attempts,
                        paused: r.paused,
                        textColor: sceneTextColor(r.section.zone),
                        onExit: () => _pause(_Menu.leave),
                        onRestart: () => _pause(_Menu.restart),
                        onTogglePause: c.busy || r.completed
                            ? null
                            : r.paused
                            ? _resume
                            : _pause,
                      ),
                    ),
                    if (!r.paused)
                      Positioned(
                        top: 54,
                        left: 12,
                        right: 12,
                        child: Align(
                          alignment: Alignment.topRight,
                          child: SensorGameplayHint(
                            text: instruction,
                            icon: _instructionIcon,
                            onTap: () => _pause(_Menu.help),
                          ),
                        ),
                      ),
                    if (!r.paused &&
                        c.capture.author &&
                        (c.tilt || c.verticalTilt || c.rotation))
                      Positioned(
                        left: 16,
                        top: 100,
                        width: 230,
                        child: Material(
                          color: PaperPalette.paper.withValues(alpha: .9),
                          borderRadius: BorderRadius.circular(12),
                          child: Column(
                            children: [
                              Text(
                                (c.tilt || c.verticalTilt)
                                    ? 'Tilt · equivalent input'
                                    : 'Mirror · equivalent input',
                              ),
                              Slider(
                                value: (c.tilt || c.verticalTilt)
                                    ? authorTilt
                                    : authorRotation,
                                min: (c.tilt || c.verticalTilt) ? -1 : -1000,
                                max: (c.tilt || c.verticalTilt) ? 1 : 1000,
                                onChanged: (v) => setState(() {
                                  if (c.tilt || c.verticalTilt) {
                                    authorTilt = v;
                                  } else {
                                    authorRotation = v;
                                  }
                                }),
                              ),
                            ],
                          ),
                        ),
                      ),
                    if (!r.paused && c.saveError != null)
                      Positioned(
                        top: 92,
                        left: 16,
                        right: 16,
                        child: Text(
                          '${c.saveError} Pause to review your save.',
                          style: const TextStyle(
                            color: PaperPalette.paper,
                            backgroundColor: Color(0xee4c3030),
                          ),
                        ),
                      ),
                    if (r.paused) _panel(),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _panel() {
    final r = c.run,
        prefs = PreferencesScope.maybeOf(context),
        busy = c.busy || c.saving || actionBusy;
    final title = switch (menu) {
      _Menu.pause =>
        r.completed ? 'A brush for the next journey' : 'Take a breath',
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
              if (c.resumeNotice case final text?) Text(text),
              if (c.error case final text?)
                Text(text, style: const TextStyle(color: PaperPalette.danger)),
              if (c.saveError case final text?)
                Text(text, style: const TextStyle(color: PaperPalette.danger)),
              if (c.saving) const Text('Saving checkpoint…'),
              if (menu == _Menu.pause) ...[
                if (r.completed && widget.completionDetails != null)
                  widget.completionDetails!,
                Text(
                  r.completed
                      ? '${r.attempts} attempts · ${r.elapsedSeconds.toStringAsFixed(1)} seconds'
                      : 'Your place is waiting.',
                ),
                FilledButton(
                  onPressed: busy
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
                    onPressed: busy ? null : c.skip,
                    child: const Text('Skip scene'),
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
                              unawaited(c.inspectSection(i));
                            }
                          },
                  ),
                if (widget.diagnostics && !kReleaseMode)
                  OutlinedButton(
                    onPressed: () => Clipboard.setData(
                      ClipboardData(
                        text:
                            'Round-door ${r.stage.contentHash}\nRegion ${r.section.zone}; ticks ${r.ticks}; deaths ${r.deaths}; cloak ${r.hasCloak}; brush ${r.hasBrush}\nCapture ${c.capture.status}; audio ${c.capture.audioDiagnostic ?? "none"}\n$_frameReport\nUser/device acceptance remains unverified.',
                      ),
                    ),
                    child: const Text('Copy diagnostic report'),
                  ),
              ],
              if (menu == _Menu.restart) ...[
                const Text(
                  'Restore the last safe checkpoint, or restart the complete journey.',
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
                Text('Here: $_detailedInstruction'),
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
                  'Hold neutral at a crank, then tilt right to lower its bridge. On the final far bank, tilt left to raise it. Rotate to align a mirror. In the friends’ passage, clap or make one short sound near an echo marker. Echo stones respond only to your voice or clap. Stay quiet for the initial sound calibration. A brief bell and a glowing stone announce an unused echo. Music and other effects stay muted while listening.',
                ),
                Text(c.capture.status),
                if (c.capture.author)
                  const Text(
                    'A/D or Left/Right moves; Space jumps; Escape pauses. Browser sliders are equivalent controls, not hardware evidence.',
                  ),
                if (!c.capture.author)
                  OutlinedButton(
                    onPressed: busy
                        ? null
                        : () =>
                              c.capture.permission(SensorFamily.accelerometer),
                    child: const Text('Motion access'),
                  ),
                if (!c.capture.author && c.microphone)
                  OutlinedButton(
                    onPressed: busy
                        ? null
                        : () => c.capture.permission(SensorFamily.microphone),
                    child: const Text('Microphone access'),
                  ),
              ],
              if (menu == _Menu.leave) ...[
                Text(
                  r.hasRest
                      ? 'Continue later from the last safe checkpoint. Later changes roll back.'
                      : 'No checkpoint reached yet. This journey will start from the beginning.',
                ),
                FilledButton(
                  onPressed: busy ? null : _leave,
                  child: Text(
                    c.saveError == null
                        ? 'Leave level'
                        : 'Retry saving checkpoint',
                  ),
                ),
                if (c.saveError != null)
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
    ticker.dispose();
    if (widget.diagnostics) {
      SchedulerBinding.instance.removeTimingsCallback(_timings);
    }
    WidgetsBinding.instance.removeObserver(this);
    c.removeListener(_changed);
    unawaited(c.close(save: !leaving));
    focus.dispose();
    paintTick.dispose();
    super.dispose();
  }
}
