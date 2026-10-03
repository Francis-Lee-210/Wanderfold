import 'dart:async';
import 'dart:ui' show ViewFocusEvent, ViewFocusState;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';

import '../../preferences/preferences_scope.dart';
import '../../preferences/preferences_controller.dart';
import '../../preferences/preferences_page.dart';
import '../../presentation/paper_palette.dart';
import '../input/keyboard_input_adapter.dart';
import '../input/touch_input_adapter.dart';
import '../movement/player_input_frame.dart';
import '../run_completion.dart';
import '../level_hud.dart';
import '../scene_readability.dart';
import '../level_menu.dart';
import '../thumb_controls.dart';
import '../sensor_gameplay_hint.dart';
import 'scenic_controller.dart';
import 'scenic_scene.dart';

enum _Menu { pause, restart, leave, unsaved, guide, help }

class ScenicPage extends StatefulWidget {
  const ScenicPage({
    super.key,
    required this.controller,
    this.title = '5-3 · The Colours Along the Way',
    this.exitLabel = 'Return to journey',
    this.completionDetails,
    this.diagnostics = false,
  });
  final ScenicController controller;
  final String title, exitLabel;
  final Widget? completionDetails;
  final bool diagnostics;
  @override
  State<ScenicPage> createState() => _ScenicPageState();
}

class _ScenicPageState extends State<ScenicPage>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  ScenicController get c => widget.controller;
  final keyboard = KeyboardInputAdapter(), touch = TouchInputAdapter();
  final focus = FocusNode(), paintTick = ValueNotifier(0);
  late Ticker ticker;
  Duration? last;
  double accumulator = 0;
  int lastUi = 0;
  bool leaving = false, actionBusy = false;
  _Menu menu = _Menu.pause;
  bool get menuBusy => c.saving || actionBusy;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    c.addListener(_changed);
    ticker = createTicker(_tick)..start();
    unawaited(c.initialize());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    ticker.dispose();
    c.removeListener(_changed);
    unawaited(c.close());
    focus.dispose();
    paintTick.dispose();
    super.dispose();
  }

  void _changed() {
    if (mounted) {
      paintTick.value++;
      setState(() {});
    }
  }

  void _clear() {
    keyboard.clear();
    touch.clear();
    accumulator = 0;
    c.run.world.clearInput();
  }

  void _tick(Duration now) {
    final previous = last;
    last = now;
    if (previous == null) return;
    if (c.run.paused || !c.artReady) {
      accumulator = 0;
      return;
    }
    accumulator += ((now - previous).inMicroseconds / 1e6).clamp(0, .1);
    for (var n = 0; accumulator >= 1 / 120 && n < 12; n++) {
      accumulator -= 1 / 120;
      final a = keyboard.takeFrame(),
          b = touch.takeFrame(),
          revision = c.run.revision;
      c.step(
        PlayerInputFrame(
          horizontal: (a.horizontal + b.horizontal).clamp(-1.0, 1.0),
        ),
        movementMode: a.horizontal != 0 || a.jumpHeld
            ? MovementInputMode.keyboard
            : c.preferences.tapToHold
            ? MovementInputMode.tapHold
            : MovementInputMode.touch,
      );
      if (c.run.revision != revision) {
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
    if (menuBusy) return;
    _clear();
    menu = _Menu.pause;
    await c.resume();
    if (mounted) focus.requestFocus();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) unawaited(_pause());
  }

  @override
  void didChangeViewFocus(ViewFocusEvent event) {
    if (event.state == ViewFocusState.unfocused) unawaited(_pause());
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    final key = event.logicalKey;
    if (event is KeyDownEvent && key == LogicalKeyboardKey.escape) {
      if (actionBusy || (c.run.paused && c.saving)) {
        return KeyEventResult.handled;
      }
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
      if (!actionBusy) unawaited(_pause(_Menu.restart));
      return KeyEventResult.handled;
    }
    if (event is KeyDownEvent &&
        (key == LogicalKeyboardKey.keyE || key == LogicalKeyboardKey.space) &&
        !c.run.paused) {
      _clear();
      c.interact();
      return KeyEventResult.handled;
    }
    if (c.run.paused || c.transitioning) return KeyEventResult.ignored;
    if ({
      LogicalKeyboardKey.arrowLeft,
      LogicalKeyboardKey.arrowRight,
      LogicalKeyboardKey.keyA,
      LogicalKeyboardKey.keyD,
    }.contains(key)) {
      keyboard.handleKey(key, isDown: event is! KeyUpEvent);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  void _toggle(String name) {
    final held = name == 'LEFT'
        ? touch.leftHeld
        : name == 'RIGHT'
        ? touch.rightHeld
        : touch.jumpHeld;
    final id = name == 'LEFT'
        ? -101
        : name == 'RIGHT'
        ? -102
        : -103;
    if (held) {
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

  Future<void> _leave({bool withoutSaving = false}) async {
    if (menuBusy) return;
    setState(() => actionBusy = true);
    _clear();
    await c.pause(save: !withoutSaving && !c.run.completed);
    if (!mounted) return;
    if (!withoutSaving && !c.run.completed && c.saveError != null) {
      setState(() => actionBusy = false);
      return;
    }
    setState(() => leaving = true);
    if (Navigator.canPop(context)) {
      Navigator.pop(context);
    } else {
      setState(() {
        leaving = false;
        actionBusy = false;
        menu = _Menu.pause;
      });
    }
  }

  Future<void> _recover(bool entire) async {
    if (menuBusy) return;
    _clear();
    setState(() => actionBusy = true);
    try {
      if (entire) {
        await c.restart();
      } else {
        await c.returnToCheckpoint();
      }
    } finally {
      if (mounted) {
        setState(() {
          actionBusy = false;
          menu = _Menu.pause;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final preferences = PreferencesScope.maybeOf(context);
    if (preferences != null) c.preferences = preferences.value;
    final p = c.preferences, r = c.run;
    final reduced = p.reducedMotion || MediaQuery.disableAnimationsOf(context);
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
                    painter: ScenicScene(
                      controller: c,
                      reducedMotion: reduced,
                      repaint: paintTick,
                    ),
                  ),
                )
              else
                const Center(child: CircularProgressIndicator()),
              SafeArea(
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    if (!r.paused && !c.transitioning && !r.cinematic)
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
                          actionLabel: 'INTERACT',
                          actionIcon: Icons.auto_awesome,
                          onAction: () {
                            c.interact();
                          },
                        ),
                      ),

                    if (!c.transitioning)
                      Positioned(
                        top: 8,
                        left: 12,
                        right: 12,
                        child: LevelHud(
                          title: chapterSceneTitle('5-3', r.section.zone),
                          attempts: r.attempts,
                          paused: r.paused,
                          textColor: sceneTextColor(r.section.zone),
                          // Waipoua has dark bark under the title but a bright
                          // canopy opening behind the right-hand status label.
                          attemptTextColor: r.section.zone == 'forest'
                              ? PaperPalette.ink
                              : null,
                          onExit: actionBusy ? null : () => _pause(_Menu.leave),
                          onRestart: actionBusy
                              ? null
                              : () => _pause(_Menu.restart),
                          onTogglePause:
                              !c.artReady ||
                                  r.completed ||
                                  actionBusy ||
                                  (r.paused && c.saving)
                              ? null
                              : r.paused
                              ? _resume
                              : _pause,
                        ),
                      ),
                    if (!r.paused && !c.transitioning)
                      Positioned(
                        top: 54,
                        left: 12,
                        right: 12,
                        child: Align(
                          alignment: Alignment.topRight,
                          child: SensorGameplayHint(
                            text: r.cinematic
                                ? r.caption
                                : c.rowingHint ?? r.interactionHint,
                            icon: r.cinematic
                                ? Icons.auto_awesome
                                : c.rowing
                                ? Icons.screen_rotation
                                : Icons.landscape_outlined,
                            onTap: () => _pause(_Menu.help),
                          ),
                        ),
                      ),
                    if (c.transitioning && !r.paused)
                      Positioned(
                        bottom: 32,
                        left: 20,
                        right: 20,
                        child: Center(
                          child: Text(
                            c.busy
                                ? 'Painting the next page…'
                                : 'A new colour along the way',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                    if (c.saveError != null && !r.paused && !c.transitioning)
                      Positioned(
                        top: 112,
                        left: 20,
                        right: 20,
                        child: TextButton(
                          onPressed: () => _pause(),
                          child: const Text('Progress is not saved · Retry'),
                        ),
                      ),
                    if (r.paused || r.completed || c.error != null)
                      _panel(preferences),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _panel(PreferencesController? preferences) {
    final r = c.run, busy = menuBusy;
    final title = c.error != null && menu != _Menu.unsaved
        ? 'Scene unavailable'
        : switch (menu) {
            _Menu.pause =>
              r.completed ? 'The next page awaits' : 'Take a breath',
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
            page: '${menu.name}:${r.completed}:${c.error}',
            title: title,
            footer:
                menu == _Menu.pause ||
                    (c.error != null && menu != _Menu.unsaved)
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
              if (c.saving) const Text('Saving progress…'),
              if (c.error != null && menu != _Menu.unsaved) ...[
                FilledButton(
                  onPressed: busy || c.busy ? null : c.retry,
                  child: Text(c.busy ? 'Loading…' : 'Retry scene'),
                ),
                OutlinedButton.icon(
                  onPressed: busy ? null : () => _leave(),
                  icon: const Icon(Icons.arrow_back),
                  label: Text(widget.exitLabel),
                ),
                if (c.saveError != null)
                  OutlinedButton(
                    onPressed: busy
                        ? null
                        : () => setState(() => menu = _Menu.unsaved),
                    child: const Text('Leave without saving'),
                  ),
              ] else if (menu == _Menu.pause) ...[
                if (r.completed && widget.completionDetails != null)
                  widget.completionDetails!,
                Text(
                  r.completed
                      ? '${r.attempts} attempts · ${r.elapsedSeconds.toStringAsFixed(1)} seconds'
                      : 'Your place is waiting.',
                ),
                FilledButton(
                  onPressed: busy || !c.artReady
                      ? null
                      : r.completed
                      ? () => _recover(true)
                      : _resume,
                  child: Text(
                    !c.artReady
                        ? 'Loading artwork…'
                        : r.completed
                        ? 'Play again'
                        : 'Continue',
                  ),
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
                if (preferences != null)
                  OutlinedButton.icon(
                    onPressed: busy
                        ? null
                        : () async {
                            await Navigator.push<void>(
                              context,
                              MaterialPageRoute(
                                builder: (_) =>
                                    PreferencesPage(controller: preferences),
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
                if (widget.diagnostics && !kReleaseMode)
                  DropdownButton<int>(
                    value: r.sectionIndex,
                    isExpanded: true,
                    items: [
                      for (var i = 0; i < r.stage.sections.length; i++)
                        DropdownMenuItem(
                          value: i,
                          child: Text(r.stage.sections[i].label),
                        ),
                    ],
                    onChanged: busy
                        ? null
                        : (i) {
                            if (i != null) {
                              _clear();
                              unawaited(c.inspect(i));
                            }
                          },
                  ),
              ] else if (menu == _Menu.restart) ...[
                const Text(
                  'Restore the last saved scene, or restart the complete journey.',
                ),
                FilledButton(
                  onPressed: busy || !c.hasCheckpoint
                      ? null
                      : () => _recover(false),
                  child: const Text('Resume saved scene'),
                ),
                OutlinedButton(
                  style: LevelMenuPanel.warningStyle,
                  onPressed: busy ? null : () => _recover(true),
                  child: const Text('Restart entire level'),
                ),
              ] else if (menu == _Menu.guide) ...[
                const Text(
                  'Slide the joystick or use A/D to walk. Interact, E or Space starts the nearby experience. There is no jumping. Performances finish naturally; forest, geothermal, music and telescope moments can be repeated.',
                ),
                for (var i = 0; i < r.stage.sections.length; i++)
                  LevelGuideStep(
                    number: i + 1,
                    text:
                        '${r.stage.sections[i].label}: ${r.stage.sections[i].hint}',
                  ),
                OutlinedButton(
                  onPressed: busy
                      ? null
                      : () => setState(() => menu = _Menu.help),
                  child: const Text('Sensor help'),
                ),
              ] else if (menu == _Menu.help) ...[
                const Text(
                  'At Milford, board the boat with Interact. Hold the phone level briefly, then tilt right to row. Left tilt does not move the boat. If tilt is unavailable, use the right arrow. Pause stops motion capture; Continue prepares it again. No microphone or camera input is needed in 5-3.',
                ),
                if (c.rowingHint case final hint?) Text(hint),
              ] else if (menu == _Menu.leave) ...[
                Text(
                  r.completed
                      ? 'This stage is complete. Return to the journey to explore the next page.'
                      : c.hasCheckpoint
                      ? 'Continue later from the last saved scene. Later changes roll back.'
                      : 'No scene progress saved yet. This journey will start from the beginning.',
                ),
                FilledButton(
                  onPressed: busy ? null : () => _leave(),
                  child: Text(
                    c.saveError == null || r.completed
                        ? 'Leave level'
                        : 'Retry saving progress',
                  ),
                ),
                if (c.saveError != null && !r.completed)
                  OutlinedButton(
                    onPressed: busy
                        ? null
                        : () => setState(() => menu = _Menu.unsaved),
                    child: const Text('Leave without saving'),
                  ),
              ] else if (menu == _Menu.unsaved) ...[
                const Text(
                  'Only the last successfully saved progress will remain.',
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
}
