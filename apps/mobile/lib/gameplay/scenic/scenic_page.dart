import 'dart:async';
import 'dart:ui' show ViewFocusEvent, ViewFocusState;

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
import '../level_menu.dart';
import '../thumb_controls.dart';
import 'scenic_controller.dart';
import 'scenic_scene.dart';

enum _Menu { pause, help, restart, leave }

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
          jumpPressed: a.jumpPressed || b.jumpPressed,
          jumpHeld: a.jumpHeld || b.jumpHeld,
          jumpReleased: a.jumpReleased || b.jumpReleased,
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

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    final key = event.logicalKey;
    if (event is KeyDownEvent && key == LogicalKeyboardKey.escape) {
      if (c.run.paused) {
        unawaited(_resume());
      } else {
        unawaited(_pause());
      }
      return KeyEventResult.handled;
    }
    if (event is KeyDownEvent &&
        key == LogicalKeyboardKey.keyE &&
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
      LogicalKeyboardKey.space,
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
    if (actionBusy) return;
    setState(() => actionBusy = true);
    _clear();
    await c.pause(save: !withoutSaving);
    if (!mounted) return;
    if (!withoutSaving && c.saveError != null) {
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

  @override
  Widget build(BuildContext context) {
    final preferences = PreferencesScope.maybeOf(context);
    if (preferences != null) c.preferences = preferences.value;
    final p = c.preferences, r = c.run;
    final reduced = p.reducedMotion || MediaQuery.disableAnimationsOf(context);
    final action = r.canBoard
        ? 'Board'
        : r.canLand
        ? 'Disembark'
        : r.nearbyMoment != null
        ? 'Take a moment'
        : null;
    return PopScope(
      canPop: leaving,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) unawaited(_pause(_Menu.leave));
      },
      child: Scaffold(
        backgroundColor: PaperPalette.paper,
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
                    Positioned(
                      top: 8,
                      left: 12,
                      right: 12,
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          color: PaperPalette.paper.withValues(alpha: .84),
                          borderRadius: BorderRadius.circular(24),
                        ),
                        child: LevelHud(
                          title: r.section.label,
                          attempts: r.attempts,
                          paused: r.paused,
                          textColor: PaperPalette.ink,
                          onExit: () => _pause(_Menu.leave),
                          onRestart: () => _pause(_Menu.restart),
                          onTogglePause: !c.artReady || r.completed
                              ? null
                              : r.paused
                              ? _resume
                              : _pause,
                        ),
                      ),
                    ),
                    if (!r.paused && !c.transitioning)
                      Positioned(
                        top: 62,
                        left: 16,
                        right: 16,
                        child: Align(
                          alignment: Alignment.topCenter,
                          child: ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 620),
                            child: Material(
                              color: PaperPalette.paper.withValues(alpha: .88),
                              borderRadius: BorderRadius.circular(12),
                              child: InkWell(
                                onTap: () => _pause(_Menu.help),
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 14,
                                    vertical: 8,
                                  ),
                                  child: Text(
                                    r.cinematic ? r.caption : r.section.hint,
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      color: PaperPalette.ink,
                                      fontSize: 13,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    if (!r.paused && !c.transitioning && !r.cinematic)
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
                        !c.transitioning &&
                        (action != null || r.cinematic))
                      Positioned(
                        bottom: p.controlHeight + p.controlLift + 24,
                        left: 20,
                        right: 20,
                        child: Center(
                          child: Wrap(
                            spacing: 12,
                            alignment: WrapAlignment.center,
                            children: [
                              FilledButton.icon(
                                onPressed: () {
                                  _clear();
                                  if (r.cinematic) {
                                    c.skip();
                                  } else {
                                    c.interact();
                                  }
                                },
                                icon: Icon(
                                  r.cinematic
                                      ? Icons.skip_next
                                      : Icons.auto_awesome,
                                ),
                                label: Text(
                                  r.cinematic ? 'Continue walking' : action!,
                                ),
                              ),
                              if (!r.cinematic &&
                                  r.canBoard &&
                                  r.nearbyMoment != null)
                                OutlinedButton(
                                  onPressed: () {
                                    _clear();
                                    c.enjoy();
                                  },
                                  child: const Text('Take a moment'),
                                ),
                            ],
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
                            ),
                          ),
                        ),
                      ),
                    if (c.saveError != null && !r.paused)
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
    final r = c.run;
    final title = r.completed
        ? 'The next page awaits'
        : c.error != null
        ? 'Scene unavailable'
        : switch (menu) {
            _Menu.pause => widget.title,
            _Menu.help => 'Take your time',
            _Menu.restart => 'Restart this journey?',
            _Menu.leave => 'Leave this page?',
          };
    return LevelMenuPanel(
      page: '${menu.name}:${r.completed}:${c.error}',
      title: title,
      footer:
          !r.completed &&
              c.error == null &&
              (menu == _Menu.pause || menu == _Menu.help)
          ? FilledButton(
              onPressed: c.artReady && !actionBusy ? _resume : null,
              child: Text(c.artReady ? 'Continue' : 'Loading artwork…'),
            )
          : null,
      children: [
        if (c.resumeNotice != null) Text(c.resumeNotice!),
        if (c.error != null) ...[
          Text(c.error!),
          FilledButton(
            onPressed: c.busy ? null : c.retry,
            child: Text(c.busy ? 'Loading…' : 'Retry scene'),
          ),
          TextButton(
            onPressed: actionBusy ? null : () => _leave(),
            child: Text(widget.exitLabel),
          ),
        ] else if (r.completed) ...[
          const Text(
            'Nine places, a pocketful of colours. Beyond the green hills, a round door is waiting.',
          ),
          if (widget.completionDetails != null) widget.completionDetails!,
          FilledButton(
            onPressed: () => _leave(withoutSaving: true),
            child: Text(widget.exitLabel),
          ),
        ] else if (menu == _Menu.restart) ...[
          const Text(
            'Restart 5-3 from Waipoua? Completed stages remain saved.',
          ),
          FilledButton(
            onPressed: actionBusy
                ? null
                : () async {
                    setState(() => actionBusy = true);
                    await c.restart();
                    if (mounted) {
                      setState(() {
                        actionBusy = false;
                        menu = _Menu.pause;
                      });
                    }
                  },
            child: const Text('Restart 5-3'),
          ),
          TextButton(
            onPressed: () => setState(() => menu = _Menu.pause),
            child: const Text('Keep exploring'),
          ),
        ] else if (menu == _Menu.leave) ...[
          const Text(
            'Your latest safe marker in the current region will be kept.',
          ),
          FilledButton(
            onPressed: actionBusy ? null : () => _leave(),
            child: Text(widget.exitLabel),
          ),
          TextButton(onPressed: _resume, child: const Text('Keep exploring')),
        ] else ...[
          Text(r.section.label),
          const SizedBox(height: 8),
          Text(r.section.hint),
          const SizedBox(height: 12),
          if (menu == _Menu.help)
            const Text(
              'Touch arrows or A/D to move. Space/Jump hops on land. E or the action button boards, disembarks or starts an optional moment. Release direction to coast; the opposite direction brakes and returns. All routes are safe. Pause freezes travel, moments and transitions. Only the final hill exit finishes the stage.',
            ),

          TextButton(
            onPressed: () => setState(
              () => menu = menu == _Menu.help ? _Menu.pause : _Menu.help,
            ),
            child: Text(menu == _Menu.help ? 'Back' : 'Controls and journey'),
          ),
          if (preferences != null)
            TextButton(
              onPressed: () async {
                await Navigator.push(
                  context,
                  MaterialPageRoute<void>(
                    builder: (_) => PreferencesPage(controller: preferences),
                  ),
                );
                _changed();
              },
              child: const Text('Settings'),
            ),
          if (widget.diagnostics)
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
              onChanged: c.busy
                  ? null
                  : (i) {
                      if (i != null) unawaited(c.inspect(i));
                    },
            ),
        ],
        if (c.saveError != null) ...[
          Text(c.saveError!),
          OutlinedButton(
            onPressed: c.persist,
            child: const Text('Retry saving'),
          ),
          TextButton(
            onPressed: () => _leave(withoutSaving: true),
            child: const Text('Leave without saving'),
          ),
        ],
      ],
    );
  }
}
